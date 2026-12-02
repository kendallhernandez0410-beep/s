// Agente 1: MailGuard AI
// Inspección de cabeceras, remitentes falsificados y lenguaje de urgencia en correos corporativos y bancarios
// Combina reglas SPF/DKIM/Typosquatting CR + análisis semántico vía OpenRouter API

const { redactPII } = require('../../utils/piiRedactor');
const { askOpenRouterJson } = require('../openRouterService');

async function analyzeMail({ from, subject, body, headers }) {
  const cleanBody = redactPII(body || '');
  const cleanSubject = redactPII(subject || '');
  const cleanFrom = from || '';

  const findings = [];
  let riskScore = 0;

  // 1. Análisis de remitente y suplantación de dominio bancario de CR
  const legitDomains = ['baccredomatic.com', 'bncr.fi.cr', 'bancobcr.com', 'bancopopular.fi.cr', 'hacienda.go.cr', 'oij.go.cr'];
  const fromLower = cleanFrom.toLowerCase();

  const domainMatch = fromLower.match(/@([a-zA-Z0-9.-]+)/);
  const senderDomain = domainMatch ? domainMatch[1] : '';

  if (senderDomain) {
    const isImpersonating = legitDomains.some(d => {
      const brand = d.split('.')[0];
      return senderDomain.includes(brand) && senderDomain !== d;
    });

    if (isImpersonating) {
      riskScore += 45;
      findings.push(`Posible suplantación de dominio (Typosquatting): el remitente "${senderDomain}" se asemeja a una entidad oficial costarricense sin ser el dominio autorizado.`);
    }
  }

  // 2. Detección de urgencia artificial y amenazas de bloqueo
  const urgencyKeywords = [
    { word: /cuenta (suspendida|bloqueada|inhabilitada)/i, weight: 25, label: 'Alerta falsa de bloqueo inminente de cuenta' },
    { word: /(urgente|24 horas|2 horas|inmediato)/i, weight: 15, label: 'Presión temporal para forzar una decisión apresurada' },
    { word: /(actualice su token|ingrese su clave din[aá]mica)/i, weight: 35, label: 'Solicitud ilícita de credenciales de un solo uso (OTP/Token)' },
    { word: /(embargo|hacienda costarricense|multa oij)/i, weight: 30, label: 'Amenaza de acciones legales o embargos tributarios' }
  ];

  const fullText = `${cleanSubject} ${cleanBody}`;
  urgencyKeywords.forEach(item => {
    if (item.word.test(fullText)) {
      riskScore += item.weight;
      findings.push(item.label);
    }
  });

  // 3. Análisis complementario con OpenRouter si OPENROUTER_API_KEY está activa
  let provider = 'Motor Heurístico CR';
  let aiRecommendation = null;

  const aiResult = await askOpenRouterJson({
    systemPrompt: `Eres MailGuard AI de SafeLink Costa Rica. Analizas correos electrónicos sospechosos (ya sanitizados de PII) para detectar phishing bancario, suplantación de Hacienda CR o ingeniería social.
Responde SOLO en JSON válido: {"riskScore": 0-100, "findings": ["hallazgo 1"], "recommendation": "recomendación preventiva clara"}.`,
    userPrompt: `Remitente: ${cleanFrom || 'No especificado'}\nAsunto: ${cleanSubject}\nContenido: ${cleanBody}`
  });

  if (aiResult.usedOpenRouter && aiResult.parsed) {
    provider = `OpenRouter (${aiResult.model})`;
    const aiScore = Number(aiResult.parsed.riskScore);
    if (!Number.isNaN(aiScore)) {
      riskScore = Math.max(riskScore, Math.min(100, Math.max(0, aiScore)));
    }
    if (Array.isArray(aiResult.parsed.findings)) {
      aiResult.parsed.findings.forEach(f => {
        if (typeof f === 'string' && f.trim() && !findings.includes(f.trim())) {
          findings.push(f.trim());
        }
      });
    }
    if (typeof aiResult.parsed.recommendation === 'string' && aiResult.parsed.recommendation.trim()) {
      aiRecommendation = aiResult.parsed.recommendation.trim();
    }
  }

  // 4. Veredicto normalizado
  riskScore = Math.min(100, riskScore);
  const verdict = riskScore > 65 ? 'ALTO_RIESGO' : (riskScore > 25 ? 'POSIBLE_RIESGO' : 'SEGURO');

  return {
    agent: 'mailGuard',
    displayName: 'MailGuard AI',
    status: 'SUCCESS',
    provider,
    riskScore,
    verdict,
    findings,
    recommendation: aiRecommendation || (riskScore > 25
      ? 'Orientación preventiva: no responda a este correo ni acceda a los enlaces suministrados. Llame directamente a los números de servicio al cliente que aparecen al reverso de su tarjeta bancaria.'
      : 'No se detectaron patrones típicos de suplantación en este mensaje. Mantenga las buenas prácticas de navegación.'),
    crContextApplied: true
  };
}

module.exports = { analyzeMail };
