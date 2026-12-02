const express = require('express');
const router = express.Router();
const { handleChat } = require('../services/agents/safeAssistant');
const { getSimulationScenario } = require('../services/agents/safeCoach');
const { getThreatOverview } = require('../services/agents/threatIntel');
const { getTextModel, getVisionModel } = require('../services/openRouterService');

// POST /api/agents/chat (Agente 6: SafeAssistant Chat vía OpenRouter)
router.post('/chat', async (req, res) => {
  try {
    const { message, conversationHistory } = req.body;
    const result = await handleChat({ message, conversationHistory });
    res.json({ success: true, data: result });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error en SafeAssistant.', error: error.message });
  }
});

// GET /api/agents/coach/simulation (Agente 7: SafeCoach Educativo vía OpenRouter)
router.get('/coach/simulation', async (req, res) => {
  try {
    const { category, difficulty } = req.query;
    const result = await getSimulationScenario({ category, difficulty });
    res.json({ success: true, data: result });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error en SafeCoach.', error: error.message });
  }
});

// GET /api/agents/threat-intel/overview (Agente 8: ThreatIntel CR vía OpenRouter + MySQL)
router.get('/threat-intel/overview', async (req, res) => {
  try {
    const result = await getThreatOverview();
    res.json({ success: true, data: result });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error en ThreatIntel CR.', error: error.message });
  }
});

// GET /api/agents/status (Estado y modelo OpenRouter asignado a los 8 agentes)
router.get('/status', (req, res) => {
  const textModel = getTextModel();
  const visionModel = getVisionModel();
  const agents = [
    { code: 'mailGuard', name: 'MailGuard AI', status: 'ACTIVO', model: textModel, role: 'Análisis forense de encabezados, remitentes falsos y SPF/DKIM' },
    { code: 'linkGuard', name: 'LinkGuard AI', status: 'ACTIVO', model: textModel, role: 'Phishing, homógrafos (typosquatting) y bloqueo preventivo de URLs' },
    { code: 'scamGuard', name: 'ScamGuard AI', status: 'ACTIVO', model: textModel, role: 'Patrones de urgencia, extorsión carcelaria y estafas WhatsApp/SMS CR' },
    { code: 'visionGuard', name: 'VisionGuard OCR & Vision', status: 'ACTIVO', model: visionModel, role: 'Forense multimodal de comprobantes SINPE Móvil (Base64/URL)' },
    { code: 'offerGuard', name: 'OfferGuard AI', status: 'ACTIVO', model: textModel, role: 'Detección de ofertas laborales fraudulentas y esquemas piramidales' },
    { code: 'safeAssistant', name: 'SafeAssistant Chat', status: 'ACTIVO', model: textModel, role: 'Chatbot ciudadano 24/7 de orientación preventiva' },
    { code: 'safeCoach', name: 'SafeCoach Educativo', status: 'ACTIVO', model: textModel, role: 'Micro-cápsulas educativas y quizzes interactivos de ciberseguridad' },
    { code: 'threatIntel', name: 'ThreatIntel CR', status: 'ACTIVO', model: textModel, role: 'Monitoreo y agregación de IoCs específicos de Costa Rica' }
  ];
  res.json({
    success: true,
    openRouterConfigured: Boolean((process.env.OPENROUTER_API_KEY || '').trim()),
    data: agents
  });
});

module.exports = router;
