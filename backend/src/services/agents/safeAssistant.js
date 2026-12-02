// Agente 6: SafeAssistant Chat
// Chatbot ciudadano 24/7 de orientación preventiva en lenguaje amigable para Costa Rica
// Conectado al servicio centralizado OpenRouter (OPENROUTER_TEXT_MODEL) con historial de conversación

const { redactPII } = require('../../utils/piiRedactor');
const { askOpenRouterJson } = require('../openRouterService');

async function handleChat({ message, conversationHistory = [] }) {
  const cleanMessage = redactPII(message || '');
  const lower = cleanMessage.toLowerCase();

  // Consulta conversacional real vía OpenRouter (OPENROUTER_TEXT_MODEL)
  const aiResponse = await askOpenRouterJson({
    systemPrompt: `Eres SafeAssistant, el chatbot ciudadano 24/7 de SafeLink AI en Costa Rica ("Antes de confiar, verifica").
Reglas estrictas:
- Responde en español costarricense claro, cercano, objetivo y preventivo (sin causar pánico ni dar garantías jurídicas absolutas).
- Conoces a profundidad las estafas de Costa Rica: comprobantes falsos de SINPE Móvil, llamadas carcelarias ("contador / firma digital"), suplantación del BAC Credomatic, BNCR, BCR, Banco Popular, falsos SMS del Ministerio de Hacienda (ATV) y línea confidencial del OIJ (800-8000-645).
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
      tone: 'Preventivo, claro y cercano',
      timestamp: new Date().toISOString()
    };
  }

  // Respaldo heurístico local CR
  let response = '';
  const guidanceTips = [];

  if (lower.includes('sinpe') || lower.includes('transferencia')) {
    response = 'Comprendo su inquietud con respecto a SINPE Móvil. En Costa Rica, el principal indicio de riesgo son los comprobantes digitales alterados o llamadas diciendo "le pagué de más por error". Mi orientación preventiva es que ingrese a su propia aplicación bancaria para constatar que el dinero se encuentre disponible antes de entregar cualquier bien.';
    guidanceTips.push('Verifique el saldo en su app oficial, no se guíe por capturas de WhatsApp.');
    guidanceTips.push('Si le piden devolver dinero, pida al emisor que gestione la reversión formal en su propio banco.');
  } else if (lower.includes('hacienda') || lower.includes('impuesto') || lower.includes('multa')) {
    response = 'El Ministerio de Hacienda de Costa Rica ha reiterado en múltiples ocasiones que no envía enlaces por SMS solicitando la renovación de firma digital o el pago de sanciones con tarjetas bancarias. Nunca digite sus credenciales en páginas abiertas desde un mensaje de texto.';
    guidanceTips.push('Acceda siempre a www.hacienda.go.cr directamente desde el navegador.');
    guidanceTips.push('Hacienda no bloquea cuentas corrientes ni exige claves para desestimar cobros.');
  } else if (lower.includes('oij') || lower.includes('carcel') || lower.includes('llamada')) {
    response = 'Las llamadas de intimidación o supuestos agentes judiciales exigiendo pagos inmediatos son el modus operandi de llamadas carcelarias. Las autoridades oficiales nunca le pedirán transferencias a cuentas de terceros ni códigos token.';
    guidanceTips.push('Cuelgue de inmediato y comuníquese a la línea confidencial del OIJ al 800-8000-645.');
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
    tone: 'Preventivo, claro y cercano',
    timestamp: new Date().toISOString()
  };
}

module.exports = { handleChat };
