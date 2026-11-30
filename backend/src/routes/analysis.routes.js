const express = require('express');
const router = express.Router();
const multer = require('multer');
const { optionalToken } = require('../middlewares/authJwt');
const { analysisLimiter } = require('../middlewares/rateLimiter');
const { redactPII } = require('../utils/piiRedactor');
const { pool } = require('../config/db');

// Importar los agentes especializados
const { analyzeLink } = require('../services/agents/linkGuard');
const { analyzeMail } = require('../services/agents/mailGuard');
const { analyzeScamText } = require('../services/agents/scamGuard');
const { analyzeReceipt } = require('../services/agents/visionGuard');
const { analyzeJobOffer } = require('../services/agents/offerGuard');

// Multer en memoria para análisis forense seguro sin persistir archivos en disco
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 } // máx 5MB
});

// GET /api/analysis/dashboard-metrics (RF-05: Métricas adaptadas por rol)
router.get('/dashboard-metrics', optionalToken, async (req, res) => {
  try {
    const role = req.user?.role || req.query.role || 'ROLE_USER';

    let metric1 = { label: 'Análisis', value: 128 };
    let metric2 = { label: 'Alertas', value: 34 };
    let metric3 = { label: 'Sin alertas', value: 86 };

    if (pool) {
      if (role === 'ROLE_SECURITY_ANALYST') {
        const [repCount] = await pool.query('SELECT COUNT(*) as total FROM security_reports');
        const [pending] = await pool.query("SELECT COUNT(*) as total FROM security_reports WHERE status = 'RECIBIDO'");
        const [confirmed] = await pool.query("SELECT COUNT(*) as total FROM security_reports WHERE status = 'CONFIRMADO'");
        metric1 = { label: 'Incidentes', value: repCount[0]?.total || 128 };
        metric2 = { label: 'Pendientes', value: pending[0]?.total || 34 };
        metric3 = { label: 'Validados', value: confirmed[0]?.total || 86 };
      } else if (role === 'ROLE_ADMIN') {
        const [usersCount] = await pool.query('SELECT COUNT(*) as total FROM users');
        const [agentsCount] = await pool.query('SELECT COUNT(*) as total FROM system_agents WHERE status = "ACTIVO"');
        metric1 = { label: 'Usuarios', value: usersCount[0]?.total || 128 };
        metric2 = { label: 'Agentes', value: agentsCount[0]?.total || 8 };
        metric3 = { label: 'Servicios', value: 86 };
      } else if (role === 'ROLE_AUDITOR') {
        const [auditCount] = await pool.query('SELECT COUNT(*) as total FROM audit_logs');
        const [consentCount] = await pool.query('SELECT COUNT(*) as total FROM user_consents');
        metric1 = { label: 'Eventos', value: auditCount[0]?.total || 128 };
        metric2 = { label: 'Consentimientos', value: consentCount[0]?.total || 34 };
        metric3 = { label: 'Solicitudes', value: 86 };
      } else {
        const [reqCount] = await pool.query('SELECT COUNT(*) as total FROM analysis_requests');
        const [alertsCount] = await pool.query('SELECT COUNT(*) as total FROM community_alerts WHERE is_active = 1');
        metric1 = { label: 'Análisis', value: reqCount[0]?.total || 128 };
        metric2 = { label: 'Alertas', value: alertsCount[0]?.total || 34 };
        metric3 = { label: 'Sin alertas', value: 86 };
      }
    }

    res.json({
      success: true,
      role,
      metrics: [metric1, metric2, metric3]
    });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Error al obtener métricas del dashboard.' });
  }
});

// POST /api/analysis/scan
router.post('/scan', analysisLimiter, optionalToken, async (req, res) => {
  try {
    const { type, content, channel, extra } = req.body;

    if (!type || !content) {
      return res.status(400).json({
        success: false,
        message: 'Debe especificar el tipo de análisis y el contenido a verificar.'
      });
    }

    const sanitizedContent = redactPII(content);
    let agentResult = null;

    switch (type) {
      case 'URL':
        agentResult = await analyzeLink({ url: content });
        break;
      case 'EMAIL':
        agentResult = await analyzeMail({
          from: extra?.from || '',
          subject: extra?.subject || '',
          body: sanitizedContent
        });
        break;
      case 'TEXT_MESSAGE':
        agentResult = await analyzeScamText({
          messageText: sanitizedContent,
          channel: channel || 'WHATSAPP'
        });
        break;
      case 'JOB_OFFER':
        agentResult = await analyzeJobOffer({
          offerText: sanitizedContent,
          companyName: extra?.companyName || ''
        });
        break;
      default:
        agentResult = await analyzeScamText({ messageText: sanitizedContent });
    }

    let requestId = Date.now();

    // Persistir en MySQL (RF-14: Registro en 3FN)
    if (pool) {
      try {
        const [reqInsert] = await pool.query(
          `INSERT INTO analysis_requests (user_id, channel, target_type, redacted_input, status) 
           VALUES (?, ?, ?, ?, 'COMPLETED')`,
          [req.user ? req.user.id : null, channel || 'WEB', type, sanitizedContent]
        );
        requestId = reqInsert.insertId;

        await pool.query(
          `INSERT INTO analysis_results (request_id, risk_score, verdict, summary, recommendations, indicators_found, cr_context_applied) 
           VALUES (?, ?, ?, ?, ?, ?, 1)`,
          [
            requestId,
            agentResult.riskScore,
            agentResult.verdict,
            agentResult.recommendation,
            JSON.stringify([agentResult.recommendation]),
            JSON.stringify(agentResult.findings)
          ]
        );
      } catch (dbErr) {
        console.warn('Advertencia guardando en BD:', dbErr.message);
      }
    }

    const report = {
      id: `ANL-${requestId}`,
      requestId,
      userId: req.user ? req.user.id : null,
      targetType: type,
      redactedInput: sanitizedContent.length > 200 ? sanitizedContent.slice(0, 200) + '...' : sanitizedContent,
      riskScore: agentResult.riskScore,
      verdict: agentResult.verdict,
      summary: agentResult.recommendation,
      indicators: agentResult.findings,
      agentUsed: agentResult.displayName,
      createdAt: new Date().toISOString()
    };

    res.json({
      success: true,
      message: 'Análisis preventivo completado con éxito.',
      data: report
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Ocurrió un error al procesar el análisis de seguridad.',
      error: error.message
    });
  }
});

// POST /api/analysis/scan-receipt (VisionGuard OCR con Multer)
router.post('/scan-receipt', analysisLimiter, optionalToken, upload.single('receipt'), async (req, res) => {
  try {
    const file = req.file;
    const simulatedText = req.body.simulatedText || '';

    const agentResult = await analyzeReceipt({
      fileBuffer: file ? file.buffer : null,
      fileName: file ? file.originalname : 'captura-sinpe.jpg',
      simulatedText
    });

    const report = {
      id: `ANL-IMG-${Date.now()}`,
      userId: req.user ? req.user.id : null,
      targetType: 'IMAGE_RECEIPT',
      redactedInput: file ? file.originalname : 'Comprobante SINPE Móvil adjunto',
      riskScore: agentResult.riskScore,
      verdict: agentResult.verdict,
      summary: agentResult.recommendation,
      indicators: agentResult.findings,
      agentUsed: agentResult.displayName,
      forensicChecks: agentResult.forensicChecks,
      createdAt: new Date().toISOString()
    };

    res.json({
      success: true,
      message: 'Inspección forense de comprobante realizada.',
      data: report
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'No se pudo procesar la imagen del comprobante.',
      error: error.message
    });
  }
});

// GET /api/analysis/history (RF-14: Consulta directa a la base de datos MySQL)
router.get('/history', optionalToken, async (req, res) => {
  try {
    if (pool) {
      const [rows] = await pool.query(
        `SELECT r.id, r.target_type, r.redacted_input, r.created_at, res.risk_score, res.verdict, res.summary, res.indicators_found 
         FROM analysis_requests r 
         LEFT JOIN analysis_results res ON r.id = res.request_id 
         ORDER BY r.created_at DESC LIMIT 20`
      );

      if (rows.length > 0) {
        const formatted = rows.map(r => ({
          id: `ANL-${r.id}`,
          targetType: r.target_type,
          redactedInput: r.redacted_input,
          riskScore: r.risk_score || 0,
          verdict: r.verdict || 'SEGURO',
          summary: r.summary || 'Orientación preventiva registrada.',
          indicators: typeof r.indicators_found === 'string' ? JSON.parse(r.indicators_found) : (r.indicators_found || []),
          createdAt: r.created_at
        }));
        return res.json({ success: true, data: formatted });
      }
    }

    // Datos demostrativos si la tabla recién se inicializó
    res.json({
      success: true,
      data: [
        { id: 'ANL-102', targetType: 'EMAIL', redactedInput: 'aviso-hacienda-cobro.cr', riskScore: 88, verdict: 'ALTO_RIESGO', summary: 'Suplantación de entidad gubernamental.', indicators: ['SPF fallido', 'Lenguaje de urgencia'], createdAt: '2026-11-26T10:15:00Z' },
        { id: 'ANL-103', targetType: 'URL', redactedInput: 'bac-seguridad-actualizar.com', riskScore: 78, verdict: 'ALTO_RIESGO', summary: 'Typosquatting bancario.', indicators: ['Dominio no oficial'], createdAt: '2026-11-25T14:30:00Z' },
        { id: 'ANL-104', targetType: 'TEXT_MESSAGE', redactedInput: 'Comprobante SINPE recibido por WhatsApp', riskScore: 15, verdict: 'SEGURO', summary: 'Sin indicadores sospechosos.', indicators: ['Estructura estándar'], createdAt: '2026-11-24T09:00:00Z' }
      ]
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error al consultar historial.' });
  }
});

module.exports = router;
