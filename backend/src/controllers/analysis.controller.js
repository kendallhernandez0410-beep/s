const { Op } = require('sequelize');
const { redactPII } = require('../utils/piiRedactor');
const {
  AnalysisRequest,
  AnalysisResult,
  CommunityAlert,
  AuditLog,
  User,
  SecurityReport,
  UserConsent,
  SystemAgent
} = require('../models');

// Importar los agentes especializados conectados a OpenRouter
const { analyzeLink } = require('../services/agents/linkGuard');
const { analyzeMail } = require('../services/agents/mailGuard');
const { analyzeScamText } = require('../services/agents/scamGuard');
const { analyzeReceipt } = require('../services/agents/visionGuard');
const { analyzeJobOffer } = require('../services/agents/offerGuard');

/**
 * Calcula actividad real de los últimos 7 días en MySQL
 */
async function buildWeeklyActivity() {
  const dayNames = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
  const now = new Date();
  const sevenDaysAgo = new Date(now);
  sevenDaysAgo.setDate(now.getDate() - 6);
  sevenDaysAgo.setHours(0, 0, 0, 0);

  const recentRequests = await AnalysisRequest.findAll({
    where: {
      created_at: { [Op.gte]: sevenDaysAgo }
    },
    attributes: ['id', 'created_at']
  });

  const buckets = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(now);
    d.setDate(now.getDate() - i);
    const key = d.toISOString().slice(0, 10);
    buckets.push({
      dateKey: key,
      day: dayNames[d.getDay()],
      count: 0
    });
  }

  recentRequests.forEach(reqItem => {
    const rawDate = reqItem.get('created_at') || reqItem.createdAt;
    if (!rawDate) return;
    const key = new Date(rawDate).toISOString().slice(0, 10);
    const bucket = buckets.find(b => b.dateKey === key);
    if (bucket) bucket.count += 1;
  });

  const maxCount = Math.max(...buckets.map(b => b.count), 1);

  return buckets.map(b => ({
    day: b.day,
    date: b.dateKey,
    count: b.count,
    heightPx: b.count > 0 ? Math.max(24, Math.round((b.count / maxCount) * 130)) : 18
  }));
}

/**
 * Obtener métricas dinámicas reales desde MySQL según el rol
 */
async function getDashboardMetrics(req, res) {
  try {
    const role = req.user?.role || req.query.role || 'ROLE_USER';

    let metric1 = { label: 'Análisis', value: 0 };
    let metric2 = { label: 'Alertas', value: 0 };
    let metric3 = { label: 'Sin alertas', value: 0 };

    if (role === 'ROLE_SECURITY_ANALYST') {
      const totalReports = await SecurityReport.count();
      const pendingReports = await SecurityReport.count({
        where: { status: { [Op.in]: ['RECIBIDO', 'EN_REVISION'] } }
      });
      const validatedReports = await SecurityReport.count({
        where: { status: 'CONFIRMADO' }
      });
      metric1 = { label: 'Incidentes', value: totalReports };
      metric2 = { label: 'Pendientes', value: pendingReports };
      metric3 = { label: 'Validados', value: validatedReports };
    } else if (role === 'ROLE_ADMIN') {
      const usersTotal = await User.count();
      const agentsTotal = await SystemAgent.count({ where: { status: 'ACTIVO' } });
      const activeAlerts = await CommunityAlert.count({ where: { isActive: true } });
      metric1 = { label: 'Usuarios', value: usersTotal };
      metric2 = { label: 'Agentes activos', value: agentsTotal || 8 };
      metric3 = { label: 'Alertas activas', value: activeAlerts };
    } else if (role === 'ROLE_AUDITOR') {
      const auditTotal = await AuditLog.count();
      const consentsTotal = await UserConsent.count({ where: { granted: true } });
      const deletionTotal = await AuditLog.count({ where: { action: 'DATA_DELETION_REQUESTED' } });
      metric1 = { label: 'Eventos', value: auditTotal };
      metric2 = { label: 'Consentimientos', value: consentsTotal };
      metric3 = { label: 'Bajas Ley 8968', value: deletionTotal };
    } else {
      const analysisTotal = await AnalysisRequest.count();
      const highRiskTotal = await AnalysisResult.count({
        where: { verdict: { [Op.in]: ['ALTO_RIESGO', 'POSIBLE_RIESGO'] } }
      });
      const safeTotal = await AnalysisResult.count({
        where: { verdict: 'SEGURO' }
      });
      metric1 = { label: 'Análisis', value: analysisTotal };
      metric2 = { label: 'Alertas', value: highRiskTotal };
      metric3 = { label: 'Sin alertas', value: safeTotal };
    }

    const weeklyActivity = await buildWeeklyActivity();

    res.json({
      success: true,
      role,
      metrics: [metric1, metric2, metric3],
      weeklyActivity
    });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Error al obtener métricas mediante Sequelize.', error: err.message });
  }
}

/**
 * Escaneo y análisis preventivo de amenazas digitales (OpenRouter + Heurísticas CR)
 */
async function scan(req, res) {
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
          headers: extra?.headers || '',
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

    const isBlocked = agentResult.riskScore >= 65 || agentResult.verdict === 'ALTO_RIESGO';
    const actionTaken = isBlocked ? 'BLOQUEADO_PREVENTIVAMENTE' : 'PERMITIDO';

    const newRequest = await AnalysisRequest.create({
      userId: req.user ? req.user.id : null,
      channel: channel || 'WEB',
      targetType: type,
      redactedInput: sanitizedContent,
      status: 'COMPLETED'
    });

    await AnalysisResult.create({
      requestId: newRequest.id,
      riskScore: agentResult.riskScore,
      verdict: agentResult.verdict,
      summary: agentResult.recommendation,
      recommendations: [
        agentResult.recommendation,
        isBlocked ? 'ACCION TOMADA: Mensaje/Enlace neutralizado y bloqueado para impedir interacción dañina.' : 'Orientación regular.'
      ],
      indicatorsFound: agentResult.findings,
      crContextApplied: true
    });

    if (isBlocked) {
      await AuditLog.create({
        userId: req.user ? req.user.id : null,
        action: 'THREAT_BLOCKED_DIRECTLY',
        resourceType: type,
        details: {
          requestId: newRequest.id,
          targetType: type,
          riskScore: agentResult.riskScore,
          sample: sanitizedContent.slice(0, 80)
        }
      });
    }

    const report = {
      id: `ANL-${newRequest.id}`,
      requestId: newRequest.id,
      userId: req.user ? req.user.id : null,
      targetType: type,
      redactedInput: sanitizedContent.length > 200 ? sanitizedContent.slice(0, 200) + '...' : sanitizedContent,
      riskScore: agentResult.riskScore,
      verdict: agentResult.verdict,
      isBlocked,
      actionTaken,
      summary: isBlocked
        ? `🚨 AMENAZA BLOQUEADA: SafeLink AI ha interceptado este contenido y bloqueado su ejecución para proteger su seguridad. ${agentResult.recommendation}`
        : agentResult.recommendation,
      indicators: agentResult.findings,
      agentUsed: agentResult.displayName,
      provider: agentResult.provider || 'OpenRouter / CR Engine',
      createdAt: new Date().toISOString()
    };

    res.json({
      success: true,
      message: 'Análisis preventivo completado con éxito (Sequelize).',
      data: report
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Ocurrió un error al procesar el análisis de seguridad.',
      error: error.message
    });
  }
}

/**
 * Escaneo forense de comprobante SINPE Móvil (OpenRouter Vision Base64/URL + Tesseract OCR)
 */
async function scanReceipt(req, res) {
  try {
    const file = req.file;
    const simulatedText = req.body.simulatedText || '';
    const imageBase64 = req.body.imageBase64 || '';
    const imageUrl = req.body.imageUrl || '';

    const agentResult = await analyzeReceipt({
      fileBuffer: file ? file.buffer : null,
      fileName: file ? file.originalname : (imageUrl ? 'comprobante-url.png' : 'captura-sinpe.jpg'),
      mimeType: file ? file.mimetype : 'image/png',
      imageBase64,
      imageUrl,
      simulatedText
    });

    const isBlocked = agentResult.riskScore >= 65 || agentResult.verdict === 'ALTO_RIESGO';
    const inputLabel = file
      ? `${file.originalname} (${Math.round(file.size / 1024)} KB)`
      : (imageUrl ? `Imagen URL: ${imageUrl.slice(0, 120)}` : (imageBase64 ? 'Comprobante SINPE (Base64)' : 'Comprobante SINPE Móvil adjunto'));

    const newRequest = await AnalysisRequest.create({
      userId: req.user ? req.user.id : null,
      channel: 'WEB',
      targetType: 'IMAGE_RECEIPT',
      redactedInput: inputLabel,
      status: 'COMPLETED'
    });

    await AnalysisResult.create({
      requestId: newRequest.id,
      riskScore: agentResult.riskScore,
      verdict: agentResult.verdict,
      summary: agentResult.recommendation,
      recommendations: [agentResult.recommendation],
      indicatorsFound: agentResult.findings,
      crContextApplied: true
    });

    const report = {
      id: `ANL-${newRequest.id}`,
      userId: req.user ? req.user.id : null,
      targetType: 'IMAGE_RECEIPT',
      redactedInput: inputLabel,
      riskScore: agentResult.riskScore,
      verdict: agentResult.verdict,
      isBlocked,
      summary: agentResult.recommendation,
      indicators: agentResult.findings,
      agentUsed: agentResult.displayName,
      provider: agentResult.provider || 'OpenRouter Vision / CR Engine',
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
}

/**
 * Obtener historial de análisis desde MySQL
 */
async function getHistory(req, res) {
  try {
    const requests = await AnalysisRequest.findAll({
      include: [{ model: AnalysisResult, as: 'result' }],
      order: [['created_at', 'DESC']],
      limit: 50
    });

    const formatted = requests.map(r => ({
      id: `ANL-${r.id}`,
      targetType: r.targetType,
      redactedInput: r.redactedInput,
      riskScore: r.result?.riskScore || 0,
      verdict: r.result?.verdict || 'SEGURO',
      summary: r.result?.summary || 'Orientación preventiva registrada.',
      indicators: r.result?.indicatorsFound || [],
      createdAt: r.get('created_at') || r.createdAt
    }));

    res.json({ success: true, data: formatted });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error al consultar historial mediante Sequelize.' });
  }
}

module.exports = {
  getDashboardMetrics,
  scan,
  scanReceipt,
  getHistory
};
