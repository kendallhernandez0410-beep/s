const swaggerSpec = require('../src/config/swagger');

describe('SafeLink AI - Validación de Especificación OpenAPI 3.0.3 (Swagger)', () => {
  test('Debe declarar OpenAPI 3.0.3, esquema Bearer JWT y al menos 20 rutas documentadas', () => {
    expect(swaggerSpec.openapi).toBe('3.0.3');
    expect(swaggerSpec.components?.securitySchemes?.bearerAuth?.type).toBe('http');
    expect(swaggerSpec.components?.securitySchemes?.bearerAuth?.scheme).toBe('bearer');
    expect(Object.keys(swaggerSpec.paths).length).toBeGreaterThanOrEqual(20);
  });

  test('Debe documentar los endpoints clave de Auth, Agentes OpenRouter, SafeDoc AI, Hacienda/BCCR y n8n', () => {
    const paths = Object.keys(swaggerSpec.paths);
    expect(paths).toContain('/health');
    expect(paths).toContain('/api/auth/login');
    expect(paths).toContain('/api/analysis/scan');
    expect(paths).toContain('/api/analysis/scan-receipt');
    expect(paths).toContain('/api/agents/chat');
    expect(paths).toContain('/api/reports/generate-ai-doc');
    expect(paths).toContain('/api/external/hacienda/{cedula}');
    expect(paths).toContain('/api/external/bccr-exchange-rate');
    expect(paths).toContain('/api/webhooks/n8n-alert-trigger');
  });
});
