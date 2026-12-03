const { z } = require('zod');
const { SecurityReport, AuditLog } = require('../models');
const { redactPII } = require('../utils/piiRedactor');
const { generateDocumentationReport } = require('../services/agents/docGenAgent');

const generateDocSchema = z.object({
  reportType: z.enum(['EJECUTIVO_CIBERSEGURIDAD', 'INCIDENTES_Y_REPORTES', 'AUDITORIA_LEY_8968']).optional(),
  customNotes: z.string().max(600, 'Las notas no deben superar los 600 caracteres').optional()
});

const createReportSchema = z.object({
  incidentType: z.string().min(3, 'Tipo de incidente requerido'),
  suspectEntity: z.string().min(2, 'Entidad o remitente sospechoso requerido').optional(),
  scamEvidence: z.string().min(5, 'Detalle de la evidencia requerido'),
  lossAmountCrc: z.union([z.number(), z.string()]).optional(),
  reporterContact: z.string().optional()
});

const updateStatusSchema = z.object({
  status: z.enum(['RECIBIDO', 'EN_REVISION', 'CONFIRMADO', 'DESCARTADO'])
});

/**
 * Listar reportes ciudadanos desde MySQL (Sequelize)
 */
async function getReports(req, res) {
  try {
    const reports = await SecurityReport.findAll({
      order: [['created_at', 'DESC']],
      limit: 50
    });

    const formatted = reports.map(r => ({
      id: r.id,
      incidentType: r.incidentType,
      suspectEntity: r.suspectEntity || 'Desconocido',
      scamEvidence: r.scamEvidence,
      lossAmountCrc: Number(r.lossAmountCrc) || 0,
      status: r.status,
      createdAt: r.get('created_at') || r.createdAt
    }));

    res.json({
      success: true,
      total: formatted.length,
      data: formatted
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error al consultar reportes ciudadanos desde MySQL.',
      error: error.message
    });
  }
}

/**
 * Crear un nuevo reporte ciudadano en MySQL (con sanitización PII Ley 8968)
 */
async function createReport(req, res) {
  try {
    const { incidentType, suspectEntity, scamEvidence, lossAmountCrc, reporterContact } = req.body;

    const newReport = await SecurityReport.create({
      userId: req.user ? req.user.id : null,
      reporterContactRedacted: reporterContact ? redactPII(reporterContact) : null,
      incidentType,
      suspectEntity: suspectEntity ? redactPII(suspectEntity) : 'Desconocido',
      scamEvidence: redactPII(scamEvidence),
      lossAmountCrc: Number(lossAmountCrc) || 0,
      status: 'RECIBIDO'
    });

    await AuditLog.create({
      userId: req.user ? req.user.id : null,
      action: 'SECURITY_REPORT_CREATED',
      resourceType: 'SECURITY_REPORT',
      resourceId: String(newReport.id),
      details: { incidentType, status: 'RECIBIDO' }
    });

    res.status(201).json({
      success: true,
      message: 'Reporte preventivo guardado en MySQL. Nuestro equipo evaluará los indicadores.',
      data: {
        id: newReport.id,
        incidentType: newReport.incidentType,
        suspectEntity: newReport.suspectEntity,
        scamEvidence: newReport.scamEvidence,
        lossAmountCrc: Number(newReport.lossAmountCrc) || 0,
        status: newReport.status,
        createdAt: newReport.get('created_at') || new Date().toISOString()
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error al guardar el reporte ciudadano.',
      error: error.message
    });
  }
}

/**
 * Actualizar estado de un reporte (Solo ROLE_ADMIN y ROLE_SECURITY_ANALYST)
 */
async function updateReportStatus(req, res) {
  try {
    const { id } = req.params;
    const { status } = req.body;

    const report = await SecurityReport.findByPk(Number(id));
    if (!report) {
      return res.status(404).json({ success: false, message: 'Reporte no encontrado.' });
    }

    report.status = status;
    report.assignedAdminId = req.user ? req.user.id : null;
    await report.save();

    await AuditLog.create({
      userId: req.user ? req.user.id : null,
      action: 'SECURITY_REPORT_STATUS_UPDATED',
      resourceType: 'SECURITY_REPORT',
      resourceId: String(report.id),
      details: { status }
    });

    res.json({
      success: true,
      message: 'Estado del reporte actualizado en MySQL.',
      data: {
        id: report.id,
        incidentType: report.incidentType,
        suspectEntity: report.suspectEntity,
        scamEvidence: report.scamEvidence,
        status: report.status
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error al actualizar estado del reporte.',
      error: error.message
    });
  }
}

/**
 * Genera documentación automática con IA (SafeDoc AI + OpenRouter + MySQL)
 */
async function generateAiDocumentation(req, res) {
  try {
    const { reportType = 'EJECUTIVO_CIBERSEGURIDAD', customNotes = '' } = req.body || {};

    const doc = await generateDocumentationReport({
      reportType,
      customNotes,
      authorName: req.user?.fullName || 'Usuario SafeLink AI',
      authorRole: req.user?.role || 'ROLE_USER'
    });

    await AuditLog.create({
      userId: req.user ? req.user.id : null,
      action: 'AI_DOCUMENTATION_REPORT_GENERATED',
      resourceType: 'AI_REPORT_DOC',
      resourceId: doc.docCode,
      details: {
        reportType: doc.reportType,
        provider: doc.provider
      }
    });

    res.status(201).json({
      success: true,
      message: 'Documentación automática generada exitosamente con IA.',
      data: doc
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error al generar la documentación automática con IA.',
      error: error.message
    });
  }
}

module.exports = {
  createReportSchema,
  updateStatusSchema,
  generateDocSchema,
  getReports,
  createReport,
  updateReportStatus,
  generateAiDocumentation
};
