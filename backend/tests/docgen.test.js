const { setOpenRouterClientFactory } = require('../src/services/openRouterService');
const { generateDocumentationReport, REPORT_TYPES } = require('../src/services/agents/docGenAgent');

describe('SafeDoc AI - Generador Automático de Reportes y Documentación', () => {
  const sampleMetrics = {
    totalAnalyses: 18,
    highRiskCount: 7,
    mediumRiskCount: 4,
    safeCount: 7,
    totalReports: 3,
    confirmedReports: 1,
    pendingReports: 2,
    activeAlertsCount: 3,
    blockedThreatsCount: 6,
    consentsCount: 5,
    deletionRequestsCount: 0,
    topIocs: [
      { type: 'DOMAIN', value: 'bac-seguridad-actualizar-cr.com', category: 'Phishing BAC', confidence: 98, timesReported: 14 }
    ],
    recentReports: [
      { id: 1, type: 'Falso Comprobante SINPE', entity: 'Marketplace', status: 'CONFIRMADO', lossCrc: 65000 }
    ]
  };

  afterEach(() => {
    setOpenRouterClientFactory(null);
  });

  test('Debe generar documentación Markdown estructurada con datos reales en modo respaldo local', async () => {
    const doc = await generateDocumentationReport({
      reportType: 'EJECUTIVO_CIBERSEGURIDAD',
      customNotes: 'Enfoque en pymes de Costa Rica',
      authorName: 'Carlos Solano (Admin)',
      authorRole: 'ROLE_ADMIN',
      metricsOverride: sampleMetrics
    });

    expect(doc.agent).toBe('safeDocAI');
    expect(doc.docCode).toMatch(/^INF-EJEC-\d{8}-\d{4}$/);
    expect(doc.markdown).toContain('Informe Ejecutivo de Ciberseguridad');
    expect(doc.markdown).toContain('bac-seguridad-actualizar-cr.com');
    expect(doc.markdown).toContain('Ley 8968');
  });

  test('Debe redactar documentación automática vía OpenRouter sanitizando PII en notas personalizadas', async () => {
    let capturedPrompt = '';
    setOpenRouterClientFactory(() => ({
      chat: {
        completions: {
          create: async (params) => {
            capturedPrompt = params.messages[1].content;
            return {
              model: 'google/gemma-4-31b-it:free',
              choices: [{
                message: {
                  content: '# Informe de Auditoría Ley 8968\n\n## 1. Resumen Ejecutivo\nDocumento generado por OpenRouter con métricas reales.'
                }
              }]
            };
          }
        }
      }
    }));

    process.env.OPENROUTER_API_KEY = 'sk-or-v1-test';
    const doc = await generateDocumentationReport({
      reportType: 'AUDITORIA_LEY_8968',
      customNotes: 'Revisar caso del usuario cédula 1-1188-0245 teléfono 8888-9999',
      authorName: 'Auditor SafeLink',
      authorRole: 'ROLE_AUDITOR',
      metricsOverride: sampleMetrics
    });

    expect(doc.provider).toContain('OpenRouter');
    expect(doc.docCode).toMatch(/^AUD-8968-/);
    expect(doc.markdown).toContain('Informe de Auditoría Ley 8968');
    // Verificar protección Ley 8968 antes de enviar a OpenRouter
    expect(capturedPrompt).not.toContain('1-1188-0245');
    expect(capturedPrompt).not.toContain('8888-9999');
  });

  test('Debe soportar los 3 tipos oficiales de documentación automática', () => {
    expect(Object.keys(REPORT_TYPES)).toEqual([
      'EJECUTIVO_CIBERSEGURIDAD',
      'INCIDENTES_Y_REPORTES',
      'AUDITORIA_LEY_8968'
    ]);
  });
});
