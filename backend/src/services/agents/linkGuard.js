// Agente 2: LinkGuard AI
// Inspección de phishing, dominios homógrafos (typosquatting), VirusTotal v3 y razonamiento vía OpenRouter

const virusTotalService = require('../virusTotalService');
const { askOpenRouterJson } = require('../openRouterService');

async function analyzeLink({ url }) {
  const findings = [];
  let riskScore = 0;
  const rawUrl = (url || '').trim();

  if (!rawUrl) {
    return {
      agent: 'linkGuard',
      displayName: 'LinkGuard AI',
      status: 'FAILED',
      provider: 'Motor Heurístico CR',
      riskScore: 0,
      verdict: 'SEGURO',
      isBlocked: false,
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

  // 2. Correlación de reputación con VirusTotal v3 / IoCs locales
  const vtResult = await virusTotalService.checkUrl(rawUrl);
  if (vtResult.positives > 0) {
    riskScore += Math.min(50, vtResult.positives * 2);
    findings.push(...vtResult.details);
  }

  // 3. Detección de caracteres homógrafos y Typosquatting bancario de Costa Rica
  const bankPatterns = ['bac', 'bancobcr', 'bncr', 'popular', 'kolbi', 'liberty', 'hacienda', 'ccss', 'sinpe'];
  const urlLower = rawUrl.toLowerCase();

  bankPatterns.forEach(bank => {
    if (
      urlLower.includes(bank) &&
      !urlLower.includes('.fi.cr') &&
      !urlLower.includes('.go.cr') &&
      !urlLower.includes('baccredomatic.com')
    ) {
      riskScore += 35;
      findings.push(`Uso de palabra clave institucional ("${bank}") en un dominio que no pertenece a los registros oficiales de Costa Rica.`);
    }
  });

  // 4. Análisis semántico de phishing y homógrafos vía OpenRouter (OPENROUTER_TEXT_MODEL)
  let provider = vtResult.source;
  let aiRecommendation = null;

  const aiResult = await askOpenRouterJson({
    systemPrompt: `Eres LinkGuard AI de SafeLink Costa Rica. Evalúas URLs y dominios para detectar phishing, typosquatting, homógrafos y suplantación de entidades costarricenses (BAC Credomatic, BNCR, BCR, Banco Popular, Hacienda, CCSS, Kölbi, SINPE Móvil).
Responde SOLO en JSON válido: {"riskScore": 0-100, "findings": ["indicador técnico 1"], "recommendation": "orientación preventiva clara sin causar pánico"}.`,
    userPrompt: `URL a inspeccionar: ${rawUrl}\nSeñales previas: ${findings.join(' | ') || 'Ninguna aún'}`
  });

  if (aiResult.usedOpenRouter && aiResult.parsed) {
    provider = `OpenRouter (${aiResult.model}) + ${vtResult.source}`;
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
  const verdict = riskScore > 60 ? 'ALTO_RIESGO' : (riskScore > 20 ? 'POSIBLE_RIESGO' : 'SEGURO');
  const isBlocked = riskScore >= 65 || verdict === 'ALTO_RIESGO';

  return {
    agent: 'linkGuard',
    displayName: 'LinkGuard AI',
    status: 'SUCCESS',
    provider,
    riskScore,
    verdict,
    isBlocked,
    findings,
    recommendation: aiRecommendation || (riskScore > 20
      ? 'Orientación preventiva: evite hacer clic en este enlace y nunca digite números de cédula, pines o contraseñas en esta página.'
      : 'El dominio evaluado no presenta indicadores de riesgo conocidos en este momento.'),
    vtScans: vtResult.totalScans
  };
}

module.exports = { analyzeLink };
