/**
 * SafeLink AI - Services Index
 * Exposición centralizada de los 8 Agentes de Inteligencia Artificial,
 * el cliente OpenRouter, VirusTotal API v3 y las APIs externas oficiales de Costa Rica.
 */

// 1. MailGuard - Análisis forense de correos
const { analyzeMail } = require('./agents/mailGuard');

// 2. LinkGuard - Detección de phishing y enlaces maliciosos
const { analyzeLink } = require('./agents/linkGuard');

// 3. ScamGuard - Detección de estafas en texto y mensajería
const { analyzeScamText } = require('./agents/scamGuard');

// 4. VisionGuard - OCR Tesseract.js y verificación forense de comprobantes SINPE
const { analyzeReceipt, extractTextWithTesseract } = require('./agents/visionGuard');

// 5. OfferGuard - Detección de ofertas laborales engañosas
const { analyzeJobOffer } = require('./agents/offerGuard');

// 6. SafeAssistant - Asistente preventivo conversacional (OpenRouter + CR fallback)
const { handleChat } = require('./agents/safeAssistant');

// 7. SafeCoach - Simulador de ingeniería social y evaluación educativa
const { getSimulationScenario } = require('./agents/safeCoach');

// 8. ThreatIntel - Inteligencia de amenazas y monitoreo IoC Costa Rica
const { getThreatOverview } = require('./agents/threatIntel');

// Servicios Externos (OpenRouter LLM, VirusTotal v3, Hacienda & BCCR)
const { askOpenRouter, askOpenRouterJson } = require('./openRouterService');
const virusTotalService = require('./virusTotalService');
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
    askOpenRouterJson
  },
  external: {
    virusTotalService,
    consultarHaciendaCedula,
    obtenerTipoCambioBCCR
  }
};
