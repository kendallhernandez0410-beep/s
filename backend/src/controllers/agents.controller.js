const { handleChat } = require('../services/agents/safeAssistant');
const { getSimulationScenario } = require('../services/agents/safeCoach');
const { getThreatOverview } = require('../services/agents/threatIntel');
const { getTextModel, getVisionModel } = require('../services/openRouterService');
const { SystemAgent, IocIndicator, CommunityAlert, AnalysisRequest } = require('../models');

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
 * Inteligencia de amenazas CR con datos en vivo desde MySQL + síntesis ejecutiva OpenRouter
 */
async function getThreatIntelOverview(req, res) {
  try {
    const [iocs, alerts, totalScans] = await Promise.all([
      IocIndicator.findAll({ where: { isActive: true }, order: [['timesReported', 'DESC']], limit: 20 }),
      CommunityAlert.findAll({ where: { isActive: true }, order: [['created_at', 'DESC']], limit: 15 }),
      AnalysisRequest.count()
    ]);

    const mappedIoCs = iocs.map(i => ({
      id: i.id,
      type: i.iocType,
      value: i.value,
      category: i.threatCategory,
      confidence: i.confidenceLevel,
      timesReported: i.timesReported,
      severity: i.confidenceLevel >= 90 ? 'ALTA' : 'MODERADA'
    }));

    const mappedAlerts = alerts.map(a => ({
      id: a.id,
      title: a.title,
      category: a.category,
      severity: a.severity,
      description: a.description,
      recommendedAction: a.recommendedAction,
      targetInstitutions: a.targetInstitutions,
      createdAt: a.get('created_at') || a.createdAt
    }));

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
 * Estado del catálogo de 8 Agentes IA desde MySQL con el modelo OpenRouter asignado
 */
async function getAgentsStatus(req, res) {
  try {
    const textModel = getTextModel();
    const visionModel = getVisionModel();
    const dbAgents = await SystemAgent.findAll({ order: [['id', 'ASC']] });

    const data = dbAgents.map(a => ({
      id: a.id,
      code: a.codeName,
      name: a.displayName,
      status: a.status,
      role: a.description,
      model: a.codeName === 'visionGuard' ? visionModel : textModel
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
  chatWithAssistant,
  getCoachSimulation,
  getThreatIntelOverview,
  getAgentsStatus
};
