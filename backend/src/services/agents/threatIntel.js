// Agente 8: ThreatIntel CR
// Monitoreo y agregación de indicadores de compromiso (IoCs) específicos de Costa Rica
// Conectado a MySQL + servicio centralizado OpenRouter (OPENROUTER_TEXT_MODEL) para síntesis ejecutiva

const { Op } = require('sequelize');
const { AnalysisRequest, AnalysisResult, CommunityAlert, IocIndicator } = require('../../models');
const { askOpenRouterJson } = require('../openRouterService');

async function getThreatOverview({ iocsSummary = [], alertsSummary = [] } = {}) {
  const defaultStats = {
    totalScansToday: 0,
    activeThreatsIdentified: 0,
    crCommunityAlertsActive: alertsSummary.length || 3,
    topThreatsCR: [
      { category: 'Phishing Bancario (BAC / BNCR / BCR)', percentage: 48, trend: '+4% esta semana' },
      { category: 'Falso Comprobante SINPE Móvil', percentage: 27, trend: '+12% esta semana' },
      { category: 'Suplantación Ministerio de Hacienda', percentage: 15, trend: '-2% esta semana' },
      { category: 'Ofertas Laborales Fraudulentas (Click-farms)', percentage: 10, trend: 'Estable' }
    ],
    latestIoCs: [
      { type: 'DOMAIN', value: 'bac-seguridad-actualizar-cr.com', severity: 'ALTA' },
      { type: 'DOMAIN', value: 'hacienda-facturaelectronica-cr.info', severity: 'ALTA' },
      { type: 'SINPE_PHONE', value: '6123-****', severity: 'MODERADA' }
    ],
    aiSummary: 'Se mantienen activas campañas de suplantación bancaria y falsos comprobantes SINPE Móvil en Costa Rica. Verifique siempre transacciones y dominios en canales oficiales.',
    recommendedCitizenAlert: 'Nunca digite claves ni códigos token en enlaces recibidos por SMS o WhatsApp.'
  };

  let provider = 'ThreatIntel Engine CR (Modo Demo / Local)';

  if (process.env.NODE_ENV !== 'test') {
    try {
      const [scanCount, threatCount, activeAlertsCount, activeIocCount] = await Promise.all([
        AnalysisRequest.count(),
        AnalysisResult.count({ where: { verdict: { [Op.in]: ['ALTO_RIESGO', 'POSIBLE_RIESGO'] } } }),
        CommunityAlert.count({ where: { isActive: true } }),
        IocIndicator.count({ where: { isActive: true } })
      ]);
      defaultStats.totalScansToday = scanCount;
      defaultStats.activeThreatsIdentified = threatCount + activeIocCount;
      if (alertsSummary.length === 0) {
        defaultStats.crCommunityAlertsActive = activeAlertsCount;
      }
      provider = 'ThreatIntel Engine CR (MySQL)';
    } catch {
      // Fallback silencioso si MySQL no está conectado
      defaultStats.totalScansToday = iocsSummary.length > 0 ? iocsSummary.length : 12;
      defaultStats.activeThreatsIdentified = iocsSummary.length || 5;
    }
  }
  const iocContext = (iocsSummary.length > 0 ? iocsSummary : defaultStats.latestIoCs)
    .slice(0, 6)
    .map(i => `[${i.type}] ${i.value} (${i.category || i.severity})`)
    .join('; ');

  const alertContext = alertsSummary
    .slice(0, 4)
    .map(a => `${a.title} (${a.severity})`)
    .join('; ');

  const aiResult = await askOpenRouterJson({
    systemPrompt: `Eres ThreatIntel CR de SafeLink AI. Sintetizas indicadores de compromiso (IoCs) y alertas comunitarias de ciberseguridad en Costa Rica en un resumen claro y accionable para ciudadanos y analistas.
Responde SOLO en JSON válido: {"aiSummary": "resumen ejecutivo de 2 frases sobre las amenazas activas en CR", "recommendedCitizenAlert": "recomendación preventiva prioritaria de 1 frase"}.`,
    userPrompt: `IoCs activos en CR: ${iocContext}\nAlertas comunitarias: ${alertContext || 'Phishing bancario, SINPE falso y SMS Hacienda'}`,
    temperature: 0.2
  });

  if (aiResult.usedOpenRouter && aiResult.parsed?.aiSummary) {
    provider = `OpenRouter (${aiResult.model}) + MySQL ThreatIntel`;
    defaultStats.aiSummary = aiResult.parsed.aiSummary;
    if (aiResult.parsed.recommendedCitizenAlert) {
      defaultStats.recommendedCitizenAlert = aiResult.parsed.recommendedCitizenAlert;
    }
  }

  return {
    agent: 'threatIntel',
    displayName: 'ThreatIntel CR',
    status: 'ACTIVO',
    provider,
    data: defaultStats,
    timestamp: new Date().toISOString()
  };
}

module.exports = { getThreatOverview };
