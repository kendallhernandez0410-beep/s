const { z } = require('zod');
const { handleChat } = require('../services/agents/safeAssistant');
const { getSimulationScenario } = require('../services/agents/safeCoach');
const { getThreatOverview } = require('../services/agents/threatIntel');
const { getTextModel, getVisionModel, getAudioModel } = require('../services/openRouterService');
const { detectAttachment } = require('../services/agents/attachments');
const { runAgentWithAttachment, AGENT_CODES } = require('../services/agents/multimodalAgents');
const { SystemAgent, IocIndicator, CommunityAlert, AnalysisRequest, AuditLog } = require('../models');
const { store, isDbUnavailableError, nextId, addAuditLog } = require('../services/demoStore');

const chatSchema = z.object({
  message: z.string().min(1, 'Escriba un mensaje para consultar a SafeAssistant.'),
  conversationHistory: z.array(z.any()).optional()
});

const createAlertSchema = z.object({
  title: z.string().min(5, 'Título de la alerta requerido'),
  category: z.enum(['SINPE_MOVIL', 'PHISHING_BANCARIO', 'FALSA_OFERTA', 'ESTAFA_HACIENDA', 'LLAMADA_CARCELARIA']),
  severity: z.enum(['INFORMATIVA', 'MODERADA', 'CRITICA']),
  description: z.string().min(10, 'Descripción requerida'),
  recommendedAction: z.string().min(5, 'Acción recomendada requerida'),
  targetInstitutions: z.string().optional()
});

/**
 * Análisis multimodal: POST /api/agents/:code/analyze
 * Acepta texto (campo "text") y/o un adjunto de imagen o audio (multipart "attachment").
 */
async function analyzeWithAgent(req, res) {
  try {
    const { code } = req.params;
    if (!AGENT_CODES.includes(code)) {
      return res.status(404).json({
        success: false,
        message: `Agente desconocido. Opciones: ${AGENT_CODES.join(', ')}.`
      });
    }

    const text = typeof req.body?.text === 'string' ? req.body.text : (req.body?.content || '');
    let attachment = null;
    if (req.file) {
      attachment = detectAttachment(req.file.buffer, req.file.originalname);
    }

    const result = await runAgentWithAttachment({
      code,
      text,
      attachment,
      fileBuffer: req.file ? req.file.buffer : null,
      fileName: req.file ? req.file.originalname : ''
    });

    res.json({ success: true, data: result });
  } catch (error) {
    const status = error.status && error.status < 500 ? error.status : 500;
    res.status(status).json({
      success: false,
      message: status === 500 ? 'Error al analizar con el agente.' : error.message,
      error: error.message
    });
  }
}

/**
 * Chat preventivo 24/7 con SafeAssistant (OpenRouter Texto)
 */
async function chatWithAssistant(req, res) {
  try {
    const { message, conversationHistory } = req.body;
    const result = await handleChat({ message, conversationHistory });
    res.json({ success: true, data: result });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error en SafeAssistant.', error: error.message });
  }
}

/**
 * Escenario interactivo y micro-cápsula educativa (SafeCoach + OpenRouter Texto)
 */
async function getCoachSimulation(req, res) {
  try {
    const { category, difficulty } = req.query;
    const result = await getSimulationScenario({ category, difficulty });
    res.json({ success: true, data: result });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error al generar simulación SafeCoach.', error: error.message });
  }
}

/**
 * Inteligencia de amenazas CR con datos en vivo desde MySQL (o Modo Demo) + síntesis ejecutiva OpenRouter
 */
async function getThreatIntelOverview(req, res) {
  try {
    let mappedIoCs = [];
    let mappedAlerts = [];
    let totalScans = 0;

    try {
      const [iocs, alerts, scans] = await Promise.all([
        IocIndicator.findAll({ where: { isActive: true }, order: [['timesReported', 'DESC']], limit: 20 }),
        CommunityAlert.findAll({ where: { isActive: true }, order: [['created_at', 'DESC']], limit: 15 }),
        AnalysisRequest.count()
      ]);

      totalScans = scans;
      mappedIoCs = iocs.map((i) => ({
        id: i.id,
        type: i.iocType,
        value: i.value,
        category: i.threatCategory,
        confidence: i.confidenceLevel,
        timesReported: i.timesReported,
        severity: i.confidenceLevel >= 90 ? 'ALTA' : 'MODERADA'
      }));

      mappedAlerts = alerts.map((a) => ({
        id: a.id,
        title: a.title,
        category: a.category,
        severity: a.severity,
        description: a.description,
        recommendedAction: a.recommendedAction,
        targetInstitutions: a.targetInstitutions,
        createdAt: a.get('created_at') || a.createdAt
      }));
    } catch (dbErr) {
      if (!isDbUnavailableError(dbErr)) throw dbErr;

      totalScans = store.analyses.length;
      mappedIoCs = store.iocs
        .filter((i) => i.isActive)
        .map((i) => ({
          id: i.id,
          type: i.iocType,
          value: i.value,
          category: i.threatCategory,
          confidence: i.confidenceLevel,
          timesReported: i.timesReported,
          severity: i.confidenceLevel >= 90 ? 'ALTA' : 'MODERADA'
        }));

      mappedAlerts = store.communityAlerts.filter((a) => a.isActive);
    }

    const baseOverview = await getThreatOverview({
      iocsSummary: mappedIoCs,
      alertsSummary: mappedAlerts
    });

    const merged = {
      ...baseOverview,
      data: {
        ...baseOverview.data,
        totalScansToday: totalScans || baseOverview.data.totalScansToday,
        crCommunityAlertsActive: mappedAlerts.length,
        latestIoCs: mappedIoCs.length > 0 ? mappedIoCs : baseOverview.data.latestIoCs,
        communityAlerts: mappedAlerts
      }
    };

    res.json({ success: true, data: merged });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error al consultar ThreatIntel CR.', error: error.message });
  }
}

/**
 * Publicar nueva alerta comunitaria (Solo ROLE_ADMIN y ROLE_SECURITY_ANALYST)
 */
async function createCommunityAlert(req, res) {
  try {
    const { title, category, severity, description, recommendedAction, targetInstitutions } = req.body;

    try {
      const alert = await CommunityAlert.create({
        title: title.trim(),
        category,
        severity,
        description: description.trim(),
        recommendedAction: recommendedAction.trim(),
        targetInstitutions: targetInstitutions || 'Comunidad SafeLink CR',
        isActive: true,
        createdBy: req.user ? req.user.id : null
      });

      await AuditLog.create({
        userId: req.user ? req.user.id : null,
        action: 'COMMUNITY_ALERT_PUBLISHED',
        resourceType: 'COMMUNITY_ALERT',
        resourceId: String(alert.id),
        details: { title, category, severity }
      });

      return res.status(201).json({ success: true, message: 'Alerta comunitaria publicada.', data: alert });
    } catch (dbErr) {
      if (!isDbUnavailableError(dbErr)) throw dbErr;

      const alert = {
        id: nextId(store.communityAlerts),
        title: title.trim(),
        category,
        severity,
        description: description.trim(),
        recommendedAction: recommendedAction.trim(),
        targetInstitutions: targetInstitutions || 'Comunidad SafeLink CR',
        isActive: true,
        createdAt: new Date().toISOString()
      };
      store.communityAlerts.unshift(alert);
      addAuditLog({
        userId: req.user ? req.user.id : null,
        action: 'COMMUNITY_ALERT_PUBLISHED',
        resourceType: 'COMMUNITY_ALERT',
        resourceId: alert.id,
        details: { title, category, severity }
      });
      return res.status(201).json({ success: true, message: 'Alerta comunitaria publicada (Modo Demo).', data: alert });
    }
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error al publicar alerta comunitaria.', error: error.message });
  }
}

/**
 * Estado del catálogo de 8 Agentes IA desde MySQL (o Modo Demo) con el modelo OpenRouter asignado
 */
async function getAgentsStatus(req, res) {
  try {
    const textModel = getTextModel();
    const visionModel = getVisionModel();
    let dbAgents = [];

    try {
      dbAgents = await SystemAgent.findAll({ order: [['id', 'ASC']] });
    } catch (dbErr) {
      if (!isDbUnavailableError(dbErr)) throw dbErr;
    }

    const sourceAgents = dbAgents.length > 0 ? dbAgents : store.systemAgents;

    const data = sourceAgents.map((a) => ({
      id: a.id,
      code: a.codeName,
      name: a.displayName,
      status: a.status,
      role: a.description,
      model: a.codeName === 'visionGuard'
        ? visionModel
        : (a.codeName === 'callGuard' ? getAudioModel() : textModel)
    }));

    res.json({
      success: true,
      openRouterConfigured: Boolean((process.env.OPENROUTER_API_KEY || '').trim()),
      total: data.length,
      data
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error al consultar estado de agentes.', error: error.message });
  }
}

module.exports = {
  chatSchema,
  createAlertSchema,
  analyzeWithAgent,
  chatWithAssistant,
  getCoachSimulation,
  getThreatIntelOverview,
  createCommunityAlert,
  getAgentsStatus
};
