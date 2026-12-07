/**
 * SafeLink AI - Services Index
 * Exposición centralizada de los 8 Agentes de Inteligencia Artificial conectados a OpenRouter,
 * VirusTotal API v3, Tesseract OCR y APIs externas oficiales de Costa Rica (Hacienda y BCCR).
 */

const { analyzeMail } = require('./agents/mailGuard');
const { analyzeLink } = require('./agents/linkGuard');
const { analyzeScamText } = require('./agents/scamGuard');
const { analyzeReceipt, extractTextWithTesseract } = require('./agents/visionGuard');
const { analyzeJobOffer } = require('./agents/offerGuard');
const { analyzeCall } = require('./agents/callGuard');
const { runAgentWithAttachment } = require('./agents/multimodalAgents');
const { handleChat } = require('./agents/safeAssistant');
const { getSimulationScenario } = require('./agents/safeCoach');
const { getThreatOverview } = require('./agents/threatIntel');
const { generateDocumentationReport } = require('./agents/docGenAgent');

const {
  askOpenRouter,
  askOpenRouterJson,
  askOpenRouterVisionJson,
  askOpenRouterMultimodalJson,
  getTextModel,
  getVisionModel,
  getAudioModel
} = require('./openRouterService');
const virusTotalService = require('./virusTotalService');
const { consultarHaciendaCedula, obtenerTipoCambioBCCR } = require('./externalService');

module.exports = {
  agents: {
    mailGuard: { analyzeMail },
    linkGuard: { analyzeLink },
    scamGuard: { analyzeScamText },
    visionGuard: { analyzeReceipt, extractTextWithTesseract },
    offerGuard: { analyzeJobOffer },
    callGuard: { analyzeCall },
    safeAssistant: { handleChat },
    safeCoach: { getSimulationScenario },
    threatIntel: { getThreatOverview },
    safeDocAI: { generateDocumentationReport }
  },
  // Entrada multimodal (texto + imagen/audio) para cualquier agente
  runAgentWithAttachment,
  ai: {
    askOpenRouter,
    askOpenRouterJson,
    askOpenRouterVisionJson,
    askOpenRouterMultimodalJson,
    getTextModel,
    getVisionModel,
    getAudioModel
  },
  external: {
    virusTotalService,
    consultarHaciendaCedula,
    obtenerTipoCambioBCCR
  }
};
