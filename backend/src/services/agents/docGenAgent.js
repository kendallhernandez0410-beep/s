// Agente Especializado: SafeDoc AI (Generador Automático de Reportes y Documentación)
// Recopila métricas reales de MySQL (Sequelize) y genera documentación técnica/ejecutiva
// estructurada en Markdown vía OpenRouter (OPENROUTER_TEXT_MODEL) con respaldo automático.

const { Op } = require('sequelize');
const {
  AnalysisRequest,
  AnalysisResult,
  SecurityReport,
  CommunityAlert,
  IocIndicator,
  AuditLog,
  UserConsent
} = require('../../models');
const { askOpenRouter } = require('../openRouterService');
const { redactPII } = require('../../utils/piiRedactor');

const REPORT_TYPES = {
  EJECUTIVO_CIBERSEGURIDAD: {
    code: 'INF-EJEC',
    title: 'Informe Ejecutivo de Ciberseguridad y Prevención de Fraudes (Costa Rica)',
    audience: 'Dirección, Analistas de Seguridad y Ciudadanía'
  },
  INCIDENTES_Y_REPORTES: {
    code: 'DOC-INC',
    title: 'Documentación Técnica de Incidentes Ciudadanos e Indicadores de Compromiso (IoCs)',
    audience: 'Equipo SOC / Analistas de Ciberseguridad'
  },
  AUDITORIA_LEY_8968: {
    code: 'AUD-8968',
    title: 'Informe de Auditoría, Gobernanza de IA y Cumplimiento Ley 8968 (PRODHAB)',
    audience: 'Auditoría Interna y Cumplimiento Legal'
  }
};

/**
 * Recopila estadísticas reales en vivo desde MySQL para fundamentar el documento
 */
async function collectLiveMetricsSnapshot() {
  const [
    totalAnalyses,
    highRiskCount,
    mediumRiskCount,
    safeCount,
    totalReports,
    confirmedReports,
    pendingReports,
    activeAlertsCount,
    activeIocs,
    recentReports,
    blockedThreatsCount,
    consentsCount,
    deletionRequestsCount
  ] = await Promise.all([
    AnalysisRequest.count(),
    AnalysisResult.count({ where: { verdict: 'ALTO_RIESGO' } }),
    AnalysisResult.count({ where: { verdict: 'POSIBLE_RIESGO' } }),
    AnalysisResult.count({ where: { verdict: 'SEGURO' } }),
    SecurityReport.count(),
    SecurityReport.count({ where: { status: 'CONFIRMADO' } }),
    SecurityReport.count({ where: { status: { [Op.in]: ['RECIBIDO', 'EN_REVISION'] } } }),
    CommunityAlert.count({ where: { isActive: true } }),
    IocIndicator.findAll({ where: { isActive: true }, order: [['timesReported', 'DESC']], limit: 8 }),
    SecurityReport.findAll({ order: [['created_at', 'DESC']], limit: 6 }),
    AuditLog.count({ where: { action: 'THREAT_BLOCKED_DIRECTLY' } }),
    UserConsent.count({ where: { granted: true } }),
    AuditLog.count({ where: { action: 'DATA_DELETION_REQUESTED' } })
  ]);

  return {
    totalAnalyses,
    highRiskCount,
    mediumRiskCount,
    safeCount,
    totalReports,
    confirmedReports,
    pendingReports,
    activeAlertsCount,
    blockedThreatsCount,
    consentsCount,
    deletionRequestsCount,
    topIocs: activeIocs.map(i => ({
      type: i.iocType,
      value: i.value,
      category: i.threatCategory,
      confidence: i.confidenceLevel,
      timesReported: i.timesReported
    })),
    recentReports: recentReports.map(r => ({
      id: r.id,
      type: r.incidentType,
      entity: r.suspectEntity || 'No especificada',
      status: r.status,
      lossCrc: Number(r.lossAmountCrc) || 0
    }))
  };
}

/**
 * Genera un documento Markdown profesional de respaldo si OpenRouter no está disponible
 */
function buildDeterministicMarkdown({ meta, docCode, generatedAt, authorName, customNotes, metrics }) {
  const iocRows = metrics.topIocs.length > 0
    ? metrics.topIocs.map(i => `| ${i.type} | \`${i.value}\` | ${i.category} | ${i.confidence}% |`).join('\n')
    : '| N/A | Sin IoCs registrados | - | - |';

  const reportRows = metrics.recentReports.length > 0
    ? metrics.recentReports.map(r => `| #${r.id} | ${r.type} | ${r.entity} | **${r.status}** | ₡${r.lossCrc.toLocaleString('es-CR')} |`).join('\n')
    : '| - | Sin reportes ciudadanos recientes | - | - | ₡0 |';

  return `# ${meta.title}

- **Código de Documento:** \`${docCode}\`
- **Plataforma:** SafeLink AI · *"Antes de confiar, verifica"* (Costa Rica)
- **Fecha de Emisión:** ${new Date(generatedAt).toLocaleString('es-CR')}
- **Elaborado por:** ${authorName}
- **Audiencia Objetivo:** ${meta.audience}
${customNotes ? `- **Enfoque Solicitado:** ${customNotes}\n` : ''}
---

## 1. Resumen Ejecutivo

Durante el período auditado en la base de datos relacional MySQL de **SafeLink AI**, el sistema procesó un total de **${metrics.totalAnalyses} análisis preventivos**, identificando **${metrics.highRiskCount} amenazas de alto riesgo**, **${metrics.mediumRiskCount} casos con señales de posible riesgo** y **${metrics.safeCount} verificaciones seguras**. El escudo activo neutralizó y auditó **${metrics.blockedThreatsCount} intentos de estafa bloqueados directamente**.

---

## 2. Matriz de Métricas Consolidadas (MySQL en Tiempo Real)

| Indicador Operativo | Valor Registrado |
|---|---:|
| Total de análisis procesados | ${metrics.totalAnalyses} |
| Alertas de Alto Riesgo detectadas | ${metrics.highRiskCount} |
| Casos de Posible Riesgo en revisión | ${metrics.mediumRiskCount} |
| Verificaciones sin alertas (Seguras) | ${metrics.safeCount} |
| Amenazas bloqueadas preventivamente | ${metrics.blockedThreatsCount} |
| Reportes ciudadanos totales | ${metrics.totalReports} |
| Reportes confirmados / pendientes | ${metrics.confirmedReports} / ${metrics.pendingReports} |
| Alertas comunitarias activas en CR | ${metrics.activeAlertsCount} |
| Consentimientos Ley 8968 registrados | ${metrics.consentsCount} |
| Solicitudes de baja (Derecho al Olvido) | ${metrics.deletionRequestsCount} |

---

## 3. Indicadores de Compromiso (IoCs) Monitoreados en Costa Rica

| Tipo | Indicador | Categoría de Amenaza | Confianza |
|---|---|---|---:|
${iocRows}

---

## 4. Registro Reciente de Incidentes Ciudadanos

| ID | Modalidad de Fraude | Entidad / Remitente | Estado | Monto Tentativo |
|---|---|---|---|---:|
${reportRows}

---

## 5. Recomendaciones Preventivas Prioritarias

1. **Verificación Autónoma en SINPE Móvil:** Confirmar siempre el saldo acreditado en la aplicación bancaria oficial antes de entregar bienes o servicios; no confiar únicamente en capturas de pantalla.
2. **Protección contra Suplantación Bancaria y Hacienda:** Recordar a los usuarios que ninguna entidad financiera costarricense (BAC, BNCR, BCR, Banco Popular) ni el Ministerio de Hacienda solicitan códigos OTP, tokens o firma digital mediante enlaces SMS o llamadas salientes.
3. **Resguardo ante Llamadas Carcelarias:** Ante intimidaciones o solicitudes de llamadas tripartitas, colgar de inmediato y reportar al OIJ (**800-8000-645**).
4. **Cumplimiento Normativo Ley 8968:** Toda evidencia incluida en este documento pasó por sanitización automática de PII (cédulas, teléfonos, tarjetas y códigos token) previo a su almacenamiento y análisis con IA.

---
*Documento generado automáticamente por **SafeDoc AI** · SafeLink AI Costa Rica. Este informe tiene carácter orientativo y preventivo.*`;
}

/**
 * Genera documentación automática en Markdown usando OpenRouter + datos reales de MySQL
 */
async function generateDocumentationReport({
  reportType = 'EJECUTIVO_CIBERSEGURIDAD',
  customNotes = '',
  authorName = 'Sistema SafeLink AI',
  authorRole = 'ROLE_USER',
  metricsOverride = null
}) {
  const meta = REPORT_TYPES[reportType] || REPORT_TYPES.EJECUTIVO_CIBERSEGURIDAD;
  const generatedAt = new Date().toISOString();
  const docCode = `${meta.code}-${generatedAt.slice(0, 10).replace(/-/g, '')}-${Math.floor(1000 + Math.random() * 9000)}`;
  const cleanNotes = redactPII(customNotes || '').trim();

  const metrics = metricsOverride || await collectLiveMetricsSnapshot();

  // Solicitar redacción técnica/ejecutiva a OpenRouter (OPENROUTER_TEXT_MODEL)
  const aiPrompt = `Genera un documento formal y completo en formato Markdown bien estructurado con tablas y viñetas claras.
Tipo de documento: ${meta.title}
Código: ${docCode}
Fecha: ${new Date(generatedAt).toLocaleString('es-CR')}
Elaborado por: ${authorName} (${authorRole})
Enfoque adicional del usuario: ${cleanNotes || 'Reporte integral estándar de Costa Rica'}

Datos REALES obtenidos de la base de datos MySQL de SafeLink AI:
${JSON.stringify(metrics, null, 2)}

Estructura obligatoria del documento Markdown:
1. Título principal (#) y ficha técnica del documento (código, fecha, plataforma, audiencia).
2. Resumen Ejecutivo basado estrictamente en los números reales suministrados.
3. Tabla Markdown de Métricas Consolidadas.
4. Análisis de Amenazas, IoCs e Incidentes en Costa Rica (SINPE Móvil, banca nacional, Ministerio de Hacienda, llamadas carcelarias).
5. Recomendaciones Preventivas y Plan de Acción Priorizado.
6. Cláusula de Cumplimiento Ético y Privacidad (Ley 8968 de Costa Rica y sanitización PII).`;

  const aiResult = await askOpenRouter({
    systemPrompt: `Eres SafeDoc AI, el agente redactor de documentación técnica y reportes ejecutivos de ciberseguridad de SafeLink AI en Costa Rica.
Redacta documentación impecable en español formal, preventivo y objetivo (sin causar pánico ni prometer garantías legales absolutas), usando exclusivamente los datos reales proporcionados y formato Markdown profesional.`,
    userPrompt: aiPrompt,
    temperature: 0.25,
    timeoutMs: 25000
  });

  const markdown = aiResult.usedOpenRouter
    ? aiResult.content
    : buildDeterministicMarkdown({ meta, docCode, generatedAt, authorName, customNotes: cleanNotes, metrics });

  const provider = aiResult.usedOpenRouter
    ? `OpenRouter (${aiResult.model})`
    : 'SafeDoc Engine Local CR (MySQL)';

  return {
    agent: 'safeDocAI',
    displayName: 'SafeDoc AI · Documentación Automática',
    docCode,
    reportType,
    title: meta.title,
    audience: meta.audience,
    provider,
    generatedAt,
    metrics,
    markdown
  };
}

module.exports = {
  REPORT_TYPES,
  collectLiveMetricsSnapshot,
  generateDocumentationReport
};
