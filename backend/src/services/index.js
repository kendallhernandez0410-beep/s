/**
 * SafeLink AI - Services Index
 * Exposición centralizada de los 8 Agentes de Inteligencia Artificial conectados a OpenRouter
 * y servicios de integración con APIs externas oficiales de Costa Rica.
 */

const { analyzeMail } = require('./agents/mailGuard');
const { analyzeLink } = require('./agents/linkGuard');
const { analyzeScamText } = require('./agents/scamGuard');
const { analyzeReceipt, extractTextWithTesseract } = require('./agents/visionGuard');
const { analyzeJobOffer } = require('./agents/offerGuard');
const { handleChat } = require('./agents/safeAssistant');
const { getSimulationScenario } = require('./agents/safeCoach');
const { getThreatOverview } = require('./agents/threatIntel');

const {
  askOpenRouter,
  askOpenRouterJson,
  askOpenRouterVisionJson,
  getTextModel,
  getVisionModel
} = require('./openRouterService');
const { consultarHaciendaCedula, obtenerTipoCambioBCCR } = require('./externalService');

module.exports = {
  agents: {
    mailGuard: { analyzeMail },
    linkGuard: { analyzeLink },
    scamGuard: { analyzeScamText },
    visionGuard: { analyzeReceipt, extractTextWithTesseract },
    offerGuard: { analyzeJobOffer },
    safeAssistant: { handleChat },
    safeCoach: { getSimulationScenario },
    threatIntel: { getThreatOverview }
  },
  ai: {
    askOpenRouter,
    askOpenRouterJson,
    askOpenRouterVisionJson,
    getTextModel,
    getVisionModel
  },
  external: {
    consultarHaciendaCedula,
    obtenerTipoCambioBCCR
  }
};
