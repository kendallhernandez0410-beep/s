// Agente 3: ScamGuard AI
// Detección de patrones de estafas en WhatsApp, SMS y redes sociales en Costa Rica

const { redactPII } = require('../../utils/piiRedactor');

async function analyzeScamText({ messageText, channel = 'WHATSAPP' }) {
  const cleanText = redactPII(messageText || '');
  const findings = [];
  let riskScore = 0;

  // Patrones frecuentes de estafas en Costa Rica (Llamada carcelaria, falso premio, Hacienda, etc.)
  const scamPatterns = [
    {
      regex: /(llamada.*tripartita|abogado.*contador|firma digital|declaraci[oó]n de impuestos)/i,
      score: 35,
      desc: 'Patrón coincidente con estafa de llamada carcelaria / falso contador exigiendo trámites con firma digital.'
    },
    {
      regex: /(ha ganado.*premio|sorteo kolbi|veh[ií]culo nuevo|felicitaciones.*ganador)/i,
      score: 40,
      desc: 'Promesa de premios no solicitados con requisito de pago previo de "gastos administrativos" o recargas.'
    },
    {
      regex: /(c[oó]digo que le envi[eé]|reenv[ií]eme el sms|pantallazo de su whatsapp)/i,
      score: 50,
      desc: 'Tentativa flagrante de robo de cuenta de WhatsApp o apoderamiento de sesión digital.'
    },
    {
      regex: /(sinpe m[oó]vil|le pagu[eé] de m[aá]s|me equivoqu[eé] en el n[uú]mero)/i,
      score: 30,
      desc: 'Modus operandi de falsa devolución de SINPE Móvil sin acreditación previa en cuenta destino.'
    },
    {
      regex: /(familiar en apuros|estoy en aduanas|maletas retenidas)/i,
      score: 45,
      desc: 'Campaña clásica de la maleta retenida o familiar ficticio en tránsito aduanero.'
    }
  ];

  scamPatterns.forEach(pattern => {
    if (pattern.regex.test(cleanText)) {
      riskScore += pattern.score;
      findings.push(pattern.desc);
    }
  });

  riskScore = Math.min(100, riskScore);
  const verdict = riskScore > 60 ? 'ALTO_RIESGO' : (riskScore > 20 ? 'POSIBLE_RIESGO' : 'SEGURO');

  return {
    agent: 'scamGuard',
    displayName: 'ScamGuard AI',
    status: 'SUCCESS',
    riskScore,
    verdict,
    findings,
    recommendation: riskScore > 20
      ? 'Orientación preventiva: desconfíe de la autenticidad del mensaje. No entregue códigos, no realice transferencias y verifique llamando al número guardado previamente de su contacto.'
      : 'El mensaje analizado no muestra los vectores comunes de manipulación social identificados en el país.',
    channel
  };
}

module.exports = { analyzeScamText };
