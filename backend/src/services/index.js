/**
 * SafeLink AI - Services Index
 * Exposición centralizada de los 8 Agentes de Inteligencia Artificial
 * y servicios de integración con APIs externas oficiales.
 */

// 1. MailGuard - Análisis forense de correos
const { analyzeMail } = require('./agents/mailGuard');

// 2. LinkGuard - Detección de phishing y enlaces maliciosos
const { analyzeLink } = require('./agents/linkGuard');

// 3. ScamGuard - Detección de estafas en texto y mensajería
const { analyzeScamText } = require('./agents/scamGuard');

// 4. VisionGuard - OCR y verificación forense de comprobantes SINPE
const { analyzeReceipt } = require('./agents/visionGuard');

// 5. OfferGuard - Detección de ofertas laborales engañosas
const { analyzeJobOffer } = require('./agents/offerGuard');

// 6. SafeAssistant - Asistente preventivo conversacional
const { handleChat } = require('./agents/safeAssistant');

// 7. SafeCoach - Micro-cápsulas de aprendizaje y evaluación lúdica
const { generateMicroQuiz, evaluateQuizAnswer } = require('./agents/safeCoach');

// 8. ThreatIntel - Inteligencia de amenazas y monitoreo IoC Costa Rica
const { getThreatOverview } = require('./agents/threatIntel');

// Servicios Externos Oficiales (Hacienda & BCCR)
const { consultarHaciendaCedula, obtenerTipoCambioBCCR } = require('./externalService');

module.exports = {
  // 8 Agentes Funcionales
  agents: {
    mailGuard: { analyzeMail },
    linkGuard: { analyzeLink },
    scamGuard: { analyzeScamText },
    visionGuard: { analyzeReceipt },
    offerGuard: { analyzeJobOffer },
    safeAssistant: { handleChat },
    safeCoach: { generateMicroQuiz, evaluateQuizAnswer },
    threatIntel: { getThreatOverview }
  },
  // Servicios de APIs Externas
  external: {
    consultarHaciendaCedula,
    obtenerTipoCambioBCCR
  }
};
