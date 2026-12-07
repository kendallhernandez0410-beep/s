// Capa multimodal común: cada agente acepta texto y, además, un adjunto de imagen o audio.
// - Texto: se ejecuta la lógica original del agente.
// - Adjunto: se analiza con OpenRouter (visión o audio) con una tarea específica por agente.
// - visionGuard conserva su flujo forense SINPE (OCR + visión) y solo admite imágenes.

const { redactPII } = require('../../utils/piiRedactor');
const { askOpenRouterMultimodalJson } = require('../openRouterService');
const { analyzeMail } = require('./mailGuard');
const { analyzeLink } = require('./linkGuard');
const { analyzeScamText } = require('./scamGuard');
const { analyzeReceipt } = require('./visionGuard');
const { analyzeJobOffer } = require('./offerGuard');
const { handleChat } = require('./safeAssistant');
const { getSimulationScenario } = require('./safeCoach');
const { analyzeCall } = require('./callGuard');

const AGENT_META = {
  mailGuard: { displayName: 'MailGuard AI', task: 'Analiza la captura o grabación de un correo electrónico: remitente, dominio exacto, urgencia, enlaces visibles y logotipos o firmas que parezcan falsos.' },
  linkGuard: { displayName: 'LinkGuard AI', task: 'Analiza la captura de un enlace, código QR o página web: dominio exacto (typosquatting), formularios que pidan credenciales, tokens u OTP.' },
  scamGuard: { displayName: 'ScamGuard AI', task: 'Analiza la captura de un chat (WhatsApp, SMS o redes) o la nota de voz: urgencia, extorsión, premios falsos, robo de cuenta o pedidos de códigos.' },
  offerGuard: { displayName: 'OfferGuard AI', task: 'Analiza la oferta de empleo (captura o audio): sueldos atípicos, pagos previos, esquemas de "likes" o pirámides.' },
  safeAssistant: { displayName: 'SafeAssistant Chat', task: 'Un ciudadano adjunta esta captura o audio como consulta. Describe qué muestra y da una descripción neutral para orientarle de forma preventiva.' },
  safeCoach: { displayName: 'SafeCoach Educativo', task: 'Este es un caso real de estafa aportado como muestra. Explica las tácticas del atacante para una micro-cápsula educativa sin culpar a la víctima.' },
  threatIntel: { displayName: 'ThreatIntel CR', task: 'Extrae indicadores de compromiso (dominios, URLs, números de teléfono, cuentas SINPE, correos) de este reporte para alertar a la comunidad.' }
};

// visionGuard es el detector forense de comprobantes SINPE: solo imágenes
const AGENT_CODES = ['mailGuard', 'linkGuard', 'scamGuard', 'callGuard', 'visionGuard', 'offerGuard', 'safeAssistant', 'safeCoach', 'threatIntel'];

function httpError(message, status) {
  const error = new Error(message);
  error.status = status;
  return error;
}

function verdictFor(riskScore) {
  return riskScore > 65 ? 'ALTO_RIESGO' : (riskScore > 40 ? 'POSIBLE_RIESGO' : 'SEGURO');
}

function clampScore(value) {
  const n = Number(value);
  return Number.isNaN(n) ? null : Math.min(100, Math.max(0, n));
}

/**
 * Análisis de un adjunto (imagen o audio) para agentes que no tienen flujo propio.
 */
async function analyzeAttachment({ agentCode, attachment, text }) {
  const meta = AGENT_META[agentCode];
  const ai = await askOpenRouterMultimodalJson({
    systemPrompt: `Eres ${meta.displayName} de SafeLink AI (Costa Rica). ${meta.task}
Responde SOLO en JSON válido: {"description": "descripción o transcripción breve y sanitizada", "riskScore": 0-100, "findings": ["hallazgo 1"], "recommendation": "orientación preventiva clara", "iocs": ["indicador extraído 1"]}.`,
    userPrompt: `Contexto escrito del usuario: ${redactPII(text || 'ninguno')}`,
    attachment
  });

  if (!ai.usedOpenRouter || !ai.parsed) {
    return { used: false, model: ai.model || null, reason: ai.reason || 'Respuesta no válida del modelo.' };
  }

  const p = ai.parsed;
  return {
    used: true,
    model: ai.model,
    inputKind: attachment.kind,
    description: typeof p.description === 'string' ? redactPII(p.description.trim()).slice(0, 1000) : '',
    riskScore: clampScore(p.riskScore) ?? 0,
    findings: Array.isArray(p.findings) ? p.findings.filter((f) => typeof f === 'string' && f.trim()).map((f) => f.trim()) : [],
    recommendation: typeof p.recommendation === 'string' ? p.recommendation.trim() : '',
    iocs: Array.isArray(p.iocs) ? p.iocs.filter((i) => typeof i === 'string' && i.trim()).slice(0, 50) : []
  };
}

function skippedAttachment(reason) {
  return { used: false, reason };
}

/**
 * Combina el resultado de texto con el del adjunto: sube el riesgo al máximo y une los hallazgos.
 */
function mergeRisk(base, attachmentResult) {
  if (!attachmentResult.used) {
    // Un adjunto sin analizar nunca debe quedar como SEGURO en silencio (misma política que VisionGuard)
    const riskScore = Math.max(base.riskScore || 0, 45);
    const findings = [...(base.findings || [])];
    findings.push('El adjunto no pudo analizarse con IA; verifique manualmente antes de actuar.');
    return {
      ...base,
      riskScore,
      verdict: verdictFor(riskScore),
      findings,
      attachmentAnalysis: attachmentResult
    };
  }
  const riskScore = Math.max(base.riskScore || 0, attachmentResult.riskScore);
  const findings = [...(base.findings || [])];
  attachmentResult.findings.forEach((f) => { if (!findings.includes(f)) findings.push(f); });
  return {
    ...base,
    riskScore,
    verdict: verdictFor(riskScore),
    findings,
    attachmentAnalysis: attachmentResult
  };
}

/**
 * Ejecuta un agente con texto y/o adjunto.
 * @param {object} input
 * @param {string} input.code          código del agente (ver AGENT_CODES)
 * @param {string} [input.text]        texto del usuario (URL, correo, mensaje, oferta, pregunta...)
 * @param {object} [input.attachment]  adjunto detectado con detectAttachment()
 * @param {Buffer} [input.fileBuffer]  buffer original (solo para visionGuard)
 * @param {string} [input.fileName]
 */
async function runAgentWithAttachment({ code, text = '', attachment = null, fileBuffer = null, fileName = '' }) {
  if (!AGENT_CODES.includes(code)) {
    throw httpError(`Agente desconocido: ${code}`, 404);
  }

  const hasText = Boolean(String(text || '').trim());
  if (!hasText && !attachment) {
    throw httpError('Envíe texto o un adjunto (imagen o audio) para analizar.', 400);
  }

  if (code === 'visionGuard') {
    if (!attachment || attachment.kind !== 'image') {
      throw httpError('VisionGuard analiza comprobantes SINPE en imagen (PNG, JPG, WEBP o GIF).', 415);
    }
    return analyzeReceipt({
      fileBuffer,
      fileName: fileName || attachment.fileName,
      mimeType: attachment.mimeType,
      simulatedText: text
    });
  }

  if (code === 'callGuard') {
    return analyzeCall({ transcript: text, attachment });
  }

  if (code === 'safeAssistant') {
    const attachmentResult = attachment
      ? await analyzeAttachment({ agentCode: code, attachment, text })
      : skippedAttachment('Sin adjunto.');
    const message = hasText ? text : (attachmentResult.description || 'Consulta sobre el adjunto.');
    const chat = await handleChat({ message });
    return { ...chat, attachmentAnalysis: attachmentResult };
  }

  if (code === 'safeCoach') {
    const attachmentResult = attachment
      ? await analyzeAttachment({ agentCode: code, attachment, text })
      : skippedAttachment('Sin adjunto.');
    if (!attachment) {
      return getSimulationScenario({});
    }
    return {
      agent: 'safeCoach',
      displayName: AGENT_META.safeCoach.displayName,
      status: attachmentResult.used ? 'SUCCESS' : 'FAILED',
      caseSummary: attachmentResult.description || '',
      tactics: attachmentResult.findings,
      lesson: attachmentResult.recommendation || 'Compare este caso con las señales de alerta de SafeCoach.',
      attachmentAnalysis: attachmentResult
    };
  }

  if (code === 'threatIntel') {
    const attachmentResult = attachment
      ? await analyzeAttachment({ agentCode: code, attachment, text })
      : skippedAttachment('Sin adjunto.');
    return {
      agent: 'threatIntel',
      displayName: AGENT_META.threatIntel.displayName,
      status: attachmentResult.used ? 'SUCCESS' : 'FAILED',
      extractedIndicators: attachmentResult.iocs || [],
      summary: attachmentResult.description || '',
      recommendation: attachmentResult.recommendation || '',
      attachmentAnalysis: attachmentResult
    };
  }

  // Agentes de riesgo: base de texto (si hay) + adjunto
  const base = await runTextBase(code, text);
  const attachmentResult = attachment
    ? await analyzeAttachment({ agentCode: code, attachment, text })
    : skippedAttachment('Sin adjunto.');

  return mergeRisk(base, attachmentResult);
}

/**
 * Lógica de texto original de cada agente de riesgo. Sin texto devuelve una base neutral.
 */
async function runTextBase(code, text) {
  const meta = AGENT_META[code];
  const neutral = {
    agent: code,
    displayName: meta?.displayName || code,
    status: 'SUCCESS',
    provider: 'Análisis de adjunto',
    riskScore: 0,
    verdict: 'SEGURO',
    findings: [],
    recommendation: ''
  };
  if (!String(text || '').trim()) return neutral;

  switch (code) {
    case 'mailGuard':
      return analyzeMail({ from: '', subject: '', headers: '', body: text });
    case 'linkGuard':
      return analyzeLink({ url: text.trim() });
    case 'scamGuard':
      return analyzeScamText({ messageText: text, channel: 'WHATSAPP' });
    case 'offerGuard':
      return analyzeJobOffer({ offerText: text, companyName: '' });
    default:
      return neutral;
  }
}

module.exports = {
  AGENT_CODES,
  AGENT_META,
  runAgentWithAttachment,
  analyzeAttachment,
  mergeRisk
};
