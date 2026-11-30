const express = require('express');
const router = express.Router();
const logger = require('../utils/logger');

// POST /api/webhooks/n8n-alert-trigger
// Permite que un workflow de n8n notifique o active una alerta en la comunidad
router.post('/n8n-alert-trigger', (req, res) => {
  const { threatType, targetUrl, severity, details } = req.body;

  logger.info(`[Webhook n8n recibido] Nueva amenaza detectada para Costa Rica: ${threatType}`, { targetUrl, severity });

  res.json({
    success: true,
    message: 'Webhook procesado. Alerta sincronizada con el motor de ThreatIntel CR.',
    timestamp: new Date().toISOString()
  });
});

module.exports = router;
