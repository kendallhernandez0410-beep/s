// Agente 1: MailGuard AI
// Análisis forense de encabezados de correo, remitentes falsos y SPF/DKIM spoofing en Costa Rica
// Conectado al servicio centralizado OpenRouter (OPENROUTER_TEXT_MODEL)

const { redactPII } = require('../../utils/piiRedactor');
const { askOpenRouterJson } = require('../openRouterService');

async function analyzeMail({ from, subject, body, headers }) {
  const cleanBody = redactPII(body || '');
  const cleanSubject = redactPII(subject || '');
  const cleanFrom = (from || '').trim();
  const cleanHeaders = typeof headers === 'string' ? redactPII(headers) : (headers ? redactPII(JSON.stringify(headers)) : '');

  if (!cleanFrom && !cleanSubject && !cleanBody.trim() && !cleanHeaders.trim()) {
    return {
      agent: 'mailGuard',
      displayName: 'MailGuard AI',
      status: 'FAILED',
      provider: 'Motor Heurístico CR',
      riskScore: 0,
      verdict: 'SEGURO',
      findings: ['No se proporcionó contenido, asunto ni remitente del correo para analizar.'],
      recommendation: 'Pegue el contenido o los encabezados del correo que desea inspeccionar.',
      crContextApplied: true
    };
  }

  const findings = [];
  let riskScore = 0;

  // 1. Análisis de remitente y suplantación de dominio bancario/estatal de CR
  const legitDomains = [
    'baccredomatic.com', 'bncr.fi.cr', 'bancobcr.com', 'bancopopular.fi.cr',
    'hacienda.go.cr', 'oij.go.cr', 'ccss.sa.cr', 'bccr.fi.cr', 'kolbi.cr'
  ];
  const fromLower = cleanFrom.toLowerCase();

  const domainMatch = fromLower.match(/@([a-zA-Z0-9.-]+)/);
  const senderDomain = domainMatch ? domainMatch[1] : '';

  if (senderDomain) {
    const isOfficialSender = legitDomains.some(
      (d) => senderDomain === d || senderDomain.endsWith(`.${d}`)
    );
    const brandTokens = [
      /(^|[.-])bac([.-]|$)/i, /baccredomatic/i, /bncr/i, /bancobcr/i,
      /bancopopular/i, /hacienda/i, /(^|[.-])oij([.-]|$)/i, /(^|[.-])ccss([.-]|$)/i, /sinpe/i, /kolbi/i
    ];
    const isImpersonating = !isOfficialSender && brandTokens.some((rx) => rx.test(senderDomain));

    if (isImpersonating) {
      riskScore += 45;
      findings.push(`Posible suplantación de dominio (Typosquatting): el remitente "${senderDomain}" se asemeja a una entidad oficial costarricense sin ser el dominio autorizado.`);
    }
  }

  // 2. Revisión forense básica de encabezados SPF / DKIM / DMARC
  if (cleanHeaders) {
    if (/spf=(fail|softfail)/i.test(cleanHeaders)) {
      riskScore += 35;
      findings.push('Fallo en validación SPF detectado en los encabezados del correo (posible spoofing de remitente).');
    }
    if (/dkim=(fail|none)/i.test(cleanHeaders)) {
      riskScore += 25;
      findings.push('Firma criptográfica DKIM ausente o inválida en los encabezados.');
    }
    if (/dmarc=(fail|reject|quarantine)/i.test(cleanHeaders)) {
      riskScore += 25;
      findings.push('Política DMARC fallida en la autenticación del dominio remitente.');
    }
  }

  // 3. Detección de urgencia artificial y amenazas de bloqueo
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

  // 4. Análisis forense semántico con OpenRouter (OPENROUTER_TEXT_MODEL)
  let provider = 'Motor Heurístico CR';
  let aiRecommendation = null;

  const aiResult = await askOpenRouterJson({
    systemPrompt: `Eres MailGuard AI de SafeLink Costa Rica. Realizas análisis forense de correos electrónicos (encabezados, SPF/DKIM spoofing, remitentes falsificados y phishing dirigido a bancos de Costa Rica como BAC, BNCR, BCR, Banco Popular o Ministerio de Hacienda).
Responde SOLO en JSON válido: {"riskScore": 0-100, "findings": ["hallazgo forense 1"], "recommendation": "orientación preventiva clara"}.`,
    userPrompt: `Remitente: ${cleanFrom || 'No especificado'}\nAsunto: ${cleanSubject}\nEncabezados: ${cleanHeaders || 'No adjuntos'}\nContenido sanitizado: ${cleanBody}`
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
