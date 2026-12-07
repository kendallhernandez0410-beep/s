// Agente 6: SafeAssistant Chat
// Chatbot ciudadano 24/7 de orientación preventiva en lenguaje amigable para Costa Rica
// Conectado al servicio centralizado OpenRouter (OPENROUTER_TEXT_MODEL) con historial de conversación

const { redactPII } = require('../../utils/piiRedactor');
const { askOpenRouterJson } = require('../openRouterService');
const { RagDocument } = require('../../models');

async function loadRagContext() {
  try {
    if (process.env.NODE_ENV === 'test') return { contextText: '', sources: [] };
    const docs = await RagDocument.findAll({ where: { isActive: true }, limit: 4 });
    if (!docs || docs.length === 0) return { contextText: '', sources: [] };
    return {
      contextText: docs.map((d) => `- [${d.category}] ${d.title}: ${d.content}`).join('\n'),
      sources: docs.map((d) => ({ id: d.id, title: d.title, category: d.category }))
    };
  } catch {
    return { contextText: '', sources: [] };
  }
}

async function handleChat({ message, conversationHistory = [] }) {
  const cleanMessage = redactPII(message || '').trim();
  if (!cleanMessage) {
    return {
      agent: 'safeAssistant',
      displayName: 'SafeAssistant Chat',
      status: 'FAILED',
      provider: 'Motor Preventivo Local CR',
      reply: 'Por favor escriba su consulta o describa el mensaje sospechoso para poder orientarle.',
      guidanceTips: ['Puede consultar sobre SINPE Móvil, Hacienda, bancos o llamadas sospechosas.'],
      tone: 'Preventivo, claro y cercano',
      timestamp: new Date().toISOString()
    };
  }

  const lower = cleanMessage.toLowerCase();
  const { contextText: ragContext, sources: ragSources } = await loadRagContext();

  // Consulta conversacional real vía OpenRouter (OPENROUTER_TEXT_MODEL)
  const aiResponse = await askOpenRouterJson({
    systemPrompt: `Eres SafeAssistant, el chatbot ciudadano 24/7 de SafeLink AI en Costa Rica ("Antes de confiar, verifica").
Reglas estrictas:
- Responde en español costarricense claro, cercano, objetivo y preventivo (sin causar pánico ni dar garantías jurídicas absolutas).
- Conoces a profundidad las estafas de Costa Rica: comprobantes falsos de SINPE Móvil, llamadas carcelarias ("contador / firma digital"), suplantación del BAC Credomatic, BNCR, BCR, Banco Popular, falsos SMS del Ministerio de Hacienda (ATV) y línea confidencial del OIJ (800-8000-645).
${ragContext ? `\nBase de conocimiento RAG Costa Rica:\n${ragContext}` : ''}
- Devuelve exactamente JSON: {"reply": "respuesta amigable y clara", "guidanceTips": ["consejo práctico 1", "consejo práctico 2"]}.`,
    userPrompt: cleanMessage,
    history: conversationHistory,
    temperature: 0.3
  });

  if (aiResponse.usedOpenRouter && aiResponse.parsed?.reply) {
    return {
      agent: 'safeAssistant',
      displayName: 'SafeAssistant Chat',
      status: 'SUCCESS',
      provider: `OpenRouter (${aiResponse.model})`,
      reply: aiResponse.parsed.reply,
      guidanceTips: Array.isArray(aiResponse.parsed.guidanceTips)
        ? aiResponse.parsed.guidanceTips
        : ['Verifique siempre en canales oficiales.', 'Nunca comparta códigos token u OTP.'],
      sources: ragSources,
      tone: 'Preventivo, claro y cercano',
      timestamp: new Date().toISOString()
    };
  }

  // Respaldo heurístico local CR
  let response = '';
  const guidanceTips = [];

  if (lower.includes('sinpe') || lower.includes('transferencia') || lower.includes('comprobante')) {
    response = 'Comprendo su inquietud con respecto a SINPE Móvil. En Costa Rica, el principal indicio de riesgo son los comprobantes digitales alterados o llamadas diciendo "le pagué de más por error". Mi orientación preventiva es que ingrese a su propia aplicación bancaria para constatar que el dinero se encuentre disponible antes de entregar cualquier bien.';
    guidanceTips.push('Verifique el saldo en su app oficial, no se guíe por capturas de WhatsApp.');
    guidanceTips.push('Si le piden devolver dinero, pida al emisor que gestione la reversión formal en su propio banco.');
  } else if (lower.includes('hacienda') || lower.includes('impuesto') || lower.includes('multa') || lower.includes('atv')) {
    response = 'El Ministerio de Hacienda de Costa Rica ha reiterado en múltiples ocasiones que no envía enlaces por SMS solicitando la renovación de firma digital o el pago de sanciones con tarjetas bancarias. Nunca digite sus credenciales en páginas abiertas desde un mensaje de texto.';
    guidanceTips.push('Acceda siempre a www.hacienda.go.cr directamente desde el navegador.');
    guidanceTips.push('Hacienda no bloquea cuentas corrientes ni exige claves para desestimar cobros.');
  } else if (lower.includes('oij') || lower.includes('carcel') || lower.includes('llamada') || lower.includes('tripartita')) {
    response = 'Las llamadas de intimidación o supuestos agentes judiciales exigiendo pagos inmediatos son el modus operandi de llamadas carcelarias. Las autoridades oficiales nunca le pedirán transferencias a cuentas de terceros ni códigos token.';
    guidanceTips.push('Cuelgue de inmediato y comuníquese a la línea confidencial del OIJ al 800-8000-645.');
    guidanceTips.push('No realice llamadas tripartitas ni siga instrucciones sobre su firma digital por teléfono.');
  } else if (lower.includes('bac') || lower.includes('bncr') || lower.includes('bcr') || lower.includes('banco') || lower.includes('token') || lower.includes('otp')) {
    response = 'Los bancos en Costa Rica (BAC, BNCR, BCR, Banco Popular) nunca solicitan códigos token, OTP, PIN ni claves dinámicas por llamada telefónica, SMS o correo electrónico. Si recibió un enlace o llamada pidiendo verificar su cuenta, podría tratarse de phishing.';
    guidanceTips.push('Llame únicamente al número oficial impreso al reverso de su tarjeta bancaria.');
    guidanceTips.push('Puede analizar el enlace o correo sospechoso en los módulos LinkGuard o MailGuard.');
  } else if (lower.includes('trabajo') || lower.includes('empleo') || lower.includes('oferta') || lower.includes('likes')) {
    response = 'En Costa Rica circulan ofertas laborales falsas que prometen pagos altos por dar likes o piden depósitos previos para exámenes médicos, uniformes o equipo. Ninguna empresa formal cobra a la persona candidata para poder trabajar.';
    guidanceTips.push('Verifique la cédula jurídica de la empresa en el módulo Hacienda & BCCR.');
    guidanceTips.push('Analice la oferta completa usando el agente OfferGuard AI.');
  } else {
    response = 'Hola, soy SafeAssistant. Mi labor es brindarle orientación preventiva para ayudarle a tomar decisiones informadas ante posibles riesgos digitales en Costa Rica. Recuerde que esta es una herramienta de apoyo analítico y no una garantía jurídica absoluta. ¿En qué situación o mensaje sospechoso puedo orientarle hoy?';
    guidanceTips.push('Desconfíe de ofertas con sentido extremo de urgencia.');
    guidanceTips.push('Nunca comparta sus códigos de un solo uso (OTP).');
  }

  return {
    agent: 'safeAssistant',
    displayName: 'SafeAssistant Chat',
    status: 'SUCCESS',
    provider: 'Motor Preventivo Local CR',
    reply: response,
    guidanceTips,
    sources: ragSources,
    tone: 'Preventivo, claro y cercano',
    timestamp: new Date().toISOString()
  };
}

module.exports = { handleChat };
