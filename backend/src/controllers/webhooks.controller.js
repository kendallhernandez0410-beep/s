const logger = require('../utils/logger');
const { CommunityAlert, AuditLog } = require('../models');

const VALID_CATEGORIES = ['SINPE_MOVIL', 'PHISHING_BANCARIO', 'FALSA_OFERTA', 'ESTAFA_HACIENDA', 'LLAMADA_CARCELARIA'];
const VALID_SEVERITIES = ['INFORMATIVA', 'MODERADA', 'CRITICA'];

/**
 * Recibe una alerta disparada por el workflow de n8n y la persiste en MySQL
 */
async function handleN8nAlertTrigger(req, res) {
  try {
    const { threatType, targetUrl, severity, details, category } = req.body;

    const normalizedCategory = VALID_CATEGORIES.includes(category) ? category : 'PHISHING_BANCARIO';
    const normalizedSeverity = VALID_SEVERITIES.includes(severity) ? severity : 'MODERADA';

    const alert = await CommunityAlert.create({
      title: threatType || 'Alerta preventiva detectada por n8n',
      category: normalizedCategory,
      severity: normalizedSeverity,
      description: details || `Vector sospechoso reportado vía automatización n8n (${targetUrl || 'sin URL'}).`,
      recommendedAction: 'Verifique en los canales oficiales antes de compartir información personal o códigos de seguridad.',
      targetInstitutions: 'Comunidad SafeLink CR',
      isActive: true
    });

    await AuditLog.create({
      userId: null,
      action: 'N8N_WEBHOOK_ALERT_PERSISTED',
      resourceType: 'COMMUNITY_ALERT',
      resourceId: String(alert.id),
      details: { threatType, targetUrl, severity: normalizedSeverity }
    });

    logger.info(`[Webhook n8n persistido] Alerta #${alert.id}: ${alert.title}`, { targetUrl, severity: normalizedSeverity });

    res.status(201).json({
      success: true,
      message: 'Webhook procesado y alerta guardada en MySQL para ThreatIntel CR.',
      alertId: alert.id,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error al procesar webhook de n8n.',
      error: error.message
    });
  }
}

module.exports = {
  handleN8nAlertTrigger
};
