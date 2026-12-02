const { redactPII } = require('../utils/piiRedactor');
const { AnalysisRequest, AnalysisResult, CommunityAlert, AuditLog, User } = require('../models');

// Importar los agentes especializados
const { analyzeLink } = require('../services/agents/linkGuard');
const { analyzeMail } = require('../services/agents/mailGuard');
const { analyzeScamText } = require('../services/agents/scamGuard');
const { analyzeReceipt } = require('../services/agents/visionGuard');
const { analyzeJobOffer } = require('../services/agents/offerGuard');

/**
 * Obtener métricas dinámicas para el dashboard según el rol
 */
async function getDashboardMetrics(req, res) {
  try {
    const role = req.user?.role || req.query.role || 'ROLE_USER';

    let metric1 = { label: 'Análisis', value: 128 };
    let metric2 = { label: 'Alertas', value: 34 };
    let metric3 = { label: 'Sin alertas', value: 86 };

    if (role === 'ROLE_SECURITY_ANALYST') {
      const repTotal = 128;
      metric1 = { label: 'Incidentes', value: repTotal };
      metric2 = { label: 'Pendientes', value: 34 };
      metric3 = { label: 'Validados', value: 86 };
    } else if (role === 'ROLE_ADMIN') {
      const usersTotal = await User.count();
      metric1 = { label: 'Usuarios', value: usersTotal || 128 };
      metric2 = { label: 'Agentes', value: 8 };
      metric3 = { label: 'Servicios', value: 86 };
    } else if (role === 'ROLE_AUDITOR') {
      const auditTotal = await AuditLog.count();
      metric1 = { label: 'Eventos', value: auditTotal || 128 };
      metric2 = { label: 'Consentimientos', value: 34 };
      metric3 = { label: 'Solicitudes', value: 86 };
    } else {
      const analysisTotal = await AnalysisRequest.count();
      const alertsTotal = await CommunityAlert.count({ where: { isActive: true } });
      metric1 = { label: 'Análisis', value: analysisTotal || 128 };
      metric2 = { label: 'Alertas', value: alertsTotal || 34 };
      metric3 = { label: 'Sin alertas', value: 86 };
    }

    res.json({
      success: true,
      role,
      metrics: [metric1, metric2, metric3]
    });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Error al obtener métricas mediante Sequelize.' });
  }
}

/**
 * Escaneo y análisis preventivo de amenazas digitales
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

    // Evaluación de Bloqueo Activo (Shield Protector)
    const isBlocked = agentResult.riskScore >= 65 || agentResult.verdict === 'ALTO_RIESGO';
    const actionTaken = isBlocked ? 'BLOQUEADO_PREVENTIVAMENTE' : 'PERMITIDO';

    // Persistir con Sequelize en 3FN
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

    // Auditoría si la amenaza fue bloqueada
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
 * Escaneo forense de comprobante SINPE Móvil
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
      provider: agentResult.provider || 'VisionGuard OpenRouter Vision',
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
 * Obtener historial de análisis
 */
async function getHistory(req, res) {
  try {
    const requests = await AnalysisRequest.findAll({
      include: [{ model: AnalysisResult, as: 'result' }],
      order: [['createdAt', 'DESC']],
      limit: 20
    });

    const formatted = requests.map(r => ({
      id: `ANL-${r.id}`,
      targetType: r.targetType,
      redactedInput: r.redactedInput,
      riskScore: r.result?.riskScore || 0,
      verdict: r.result?.verdict || 'SEGURO',
      summary: r.result?.summary || 'Orientación preventiva registrada.',
      indicators: r.result?.indicatorsFound || [],
      createdAt: r.createdAt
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
