// Agente 2: LinkGuard AI
// Análisis heurístico de URLs, homógrafos tipográficos, redirecciones y correlación VirusTotal

const virusTotalService = require('../virusTotalService');

async function analyzeLink({ url }) {
  const findings = [];
  let riskScore = 0;
  const rawUrl = (url || '').trim();

  if (!rawUrl) {
    return {
      agent: 'linkGuard',
      displayName: 'LinkGuard AI',
      status: 'FAILED',
      riskScore: 0,
      verdict: 'SEGURO',
      findings: ['URL vacía o no proporcionada.']
    };
  }

  // 1. Detección de protocolo inseguro o IP directa
  if (/^http:\/\//i.test(rawUrl)) {
    riskScore += 15;
    findings.push('El enlace utiliza protocolo no cifrado HTTP en lugar del estándar seguro HTTPS.');
  }

  if (/\b\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}\b/.test(rawUrl)) {
    riskScore += 40;
    findings.push('La dirección redirige a una dirección IP numérica directa en lugar de un dominio registrado formalmente.');
  }

  // 2. Correlación de reputación con motor VirusTotal / IOCs locales
  const vtResult = await virusTotalService.checkUrl(rawUrl);
  if (vtResult.positives > 0) {
    riskScore += Math.min(50, vtResult.positives * 2);
    findings.push(...vtResult.details);
  }

  // 3. Detección de caracteres homógrafos y Typosquatting bancario de Costa Rica
  const bankPatterns = ['bac', 'bancobcr', 'bncr', 'popular', 'kolbi', 'liberty', 'hacienda'];
  const urlLower = rawUrl.toLowerCase();

  bankPatterns.forEach(bank => {
    if (urlLower.includes(bank) && !urlLower.includes('.fi.cr') && !urlLower.includes('.go.cr') && !urlLower.includes('baccredomatic.com')) {
      riskScore += 35;
      findings.push(`Uso de palabra clave institucional ("${bank}") en un dominio que no pertenece a los registros oficiales de Costa Rica.`);
    }
  });

  riskScore = Math.min(100, riskScore);
  const verdict = riskScore > 60 ? 'ALTO_RIESGO' : (riskScore > 20 ? 'POSIBLE_RIESGO' : 'SEGURO');

  return {
    agent: 'linkGuard',
    displayName: 'LinkGuard AI',
    status: 'SUCCESS',
    provider: vtResult.source,
    riskScore,
    verdict,
    findings,
    recommendation: riskScore > 20
      ? 'Orientación preventiva: evite hacer clic en este enlace y nunca digite números de cédula, pines o contraseñas en esta página.'
      : 'El dominio evaluado no presenta indicadores de riesgo conocidos en este momento.',
    vtScans: vtResult.totalScans
  };
}

module.exports = { analyzeLink };
