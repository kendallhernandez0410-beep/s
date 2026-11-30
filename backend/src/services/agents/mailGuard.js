// Agente 1: MailGuard AI
// Inspección de cabeceras, remitentes falsificados y lenguaje de urgencia en correos corporativos y bancarios

const { redactPII } = require('../../utils/piiRedactor');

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

  // 3. Veredicto normalizado
  riskScore = Math.min(100, riskScore);
  const verdict = riskScore > 65 ? 'ALTO_RIESGO' : (riskScore > 25 ? 'POSIBLE_RIESGO' : 'SEGURO');

  return {
    agent: 'mailGuard',
    displayName: 'MailGuard AI',
    status: 'SUCCESS',
    riskScore,
    verdict,
    findings,
    recommendation: riskScore > 25
      ? 'Orientación preventiva: no responda a este correo ni acceda a los enlaces suministrados. Llame directamente a los números de servicio al cliente que aparecen al reverso de su tarjeta bancaria.'
      : 'No se detectaron patrones típicos de suplantación en este mensaje. Mantenga las buenas prácticas de navegación.',
    crContextApplied: true
  };
}

module.exports = { analyzeMail };
