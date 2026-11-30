// Agente 5: OfferGuard AI
// Evaluación de ofertas de empleo falsas y esquemas piramidales dirigidos a Costa Rica

const { redactPII } = require('../../utils/piiRedactor');

async function analyzeJobOffer({ offerText, companyName }) {
  const cleanText = redactPII(offerText || '');
  const findings = [];
  let riskScore = 0;

  // Modus operandi frecuentes en reclutamiento fraudulento en Costa Rica
  const offerRedFlags = [
    {
      regex: /(pago en d[oó]lares diarios|gane de \$100 a \$500 por d[ií]a|sin experiencia previa)/i,
      score: 35,
      desc: 'Salario o retribución económica inverosímil para tareas sencillas no calificadas.'
    },
    {
      regex: /(dar likes a videos|evaluar productos de amazon|calificar hoteles)/i,
      score: 45,
      desc: 'Esquema de tareas fraudulentas (Click-farm scam) que exige depósitos para "desbloquear comisiones acumuladas".'
    },
    {
      regex: /(comprar equipo de trabajo|dep[oó]sito para ex[aá]menes m[eé]dicos|pago de uniforme previo)/i,
      score: 50,
      desc: 'Violación laboral y estafa: exigencia de pagos adelantados a la persona candidata antes de iniciar labores.'
    },
    {
      regex: /(telegram|contacto exclusivamente por whatsapp|sin entrevista formal)/i,
      score: 25,
      desc: 'Canales informales de contratación que evitan correos corporativos y registros patronales en la CCSS.'
    }
  ];

  offerRedFlags.forEach(flag => {
    if (flag.regex.test(cleanText)) {
      riskScore += flag.score;
      findings.push(flag.desc);
    }
  });

  riskScore = Math.min(100, riskScore);
  const verdict = riskScore > 60 ? 'ALTO_RIESGO' : (riskScore > 25 ? 'POSIBLE_RIESGO' : 'SEGURO');

  return {
    agent: 'offerGuard',
    displayName: 'OfferGuard AI',
    status: 'SUCCESS',
    riskScore,
    verdict,
    findings,
    recommendation: riskScore > 25
      ? 'Orientación preventiva: ninguna empresa legítima en Costa Rica le solicitará dinero para exámenes o uniforme para poder contratarle. Verifique que la empresa esté registrada en la CCSS.'
      : 'La propuesta laboral no presenta indicios evidentes de fraude, sin embargo verifique siempre el contrato laboral por escrito.',
    companyEvaluated: companyName || 'No indicada'
  };
}

module.exports = { analyzeJobOffer };
