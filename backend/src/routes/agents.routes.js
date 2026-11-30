const express = require('express');
const router = express.Router();
const { handleChat } = require('../services/agents/safeAssistant');
const { getSimulationScenario } = require('../services/agents/safeCoach');
const { getThreatOverview } = require('../services/agents/threatIntel');

// POST /api/agents/chat (SafeAssistant Chat)
router.post('/chat', async (req, res) => {
  const { message, conversationHistory } = req.body;
  const result = await handleChat({ message, conversationHistory });
  res.json({
    success: true,
    data: result
  });
});

// GET /api/agents/coach/simulation (SafeCoach)
router.get('/coach/simulation', async (req, res) => {
  const { category, difficulty } = req.query;
  const result = await getSimulationScenario({ category, difficulty });
  res.json({
    success: true,
    data: result
  });
});

// GET /api/agents/threat-intel/overview (ThreatIntel CR)
router.get('/threat-intel/overview', async (req, res) => {
  const result = await getThreatOverview();
  res.json({
    success: true,
    data: result
  });
});

// GET /api/agents/status
router.get('/status', (req, res) => {
  const agents = [
    { code: 'mailGuard', name: 'MailGuard AI', status: 'ACTIVO', role: 'Detección SPF/DKIM y urgencia en correos' },
    { code: 'linkGuard', name: 'LinkGuard AI', status: 'ACTIVO', role: 'Homógrafos y reputación VirusTotal' },
    { code: 'scamGuard', name: 'ScamGuard AI', status: 'ACTIVO', role: 'Patrones WhatsApp / Llamada carcelaria' },
    { code: 'visionGuard', name: 'VisionGuard OCR', status: 'ACTIVO', role: 'Forense de comprobantes SINPE Móvil' },
    { code: 'offerGuard', name: 'OfferGuard AI', status: 'ACTIVO', role: 'Detección de ofertas y esquemas falsos' },
    { code: 'safeAssistant', name: 'SafeAssistant Chat', status: 'ACTIVO', role: 'Orientación ciudadana preventiva 24/7' },
    { code: 'safeCoach', name: 'SafeCoach Educativo', status: 'ACTIVO', role: 'Simulador interactivo de ataques' },
    { code: 'threatIntel', name: 'ThreatIntel CR', status: 'ACTIVO', role: 'Agregador de IoCs de Costa Rica' }
  ];
  res.json({
    success: true,
    data: agents
  });
});

module.exports = router;
