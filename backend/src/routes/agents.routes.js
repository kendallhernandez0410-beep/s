const express = require('express');
const router = express.Router();
const agentsController = require('../controllers/agents.controller');

// Agente 6: SafeAssistant Chat
router.post('/chat', agentsController.chatWithAssistant);

// Agente 7: SafeCoach Educativo
router.get('/coach/simulation', agentsController.getCoachSimulation);

// Agente 8: ThreatIntel CR (MySQL IoCs + Community Alerts)
router.get('/threat-intel/overview', agentsController.getThreatIntelOverview);

// Estado general de los 8 Agentes IA en MySQL
router.get('/status', agentsController.getAgentsStatus);

module.exports = router;
