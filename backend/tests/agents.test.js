const { redactPII } = require('../src/utils/piiRedactor');
const { analyzeLink } = require('../src/services/agents/linkGuard');
const { analyzeMail } = require('../src/services/agents/mailGuard');
const { analyzeScamText } = require('../src/services/agents/scamGuard');

describe('SafeLink AI - Pruebas Unitarias de Sanitización y Agentes', () => {

  test('PII Redactor: Debe enmascarar cédulas de Costa Rica y números de teléfono', () => {
    const rawText = 'Mi cédula es 1-1188-0245 y mi teléfono es 8888-9999. Páguele a Carlos.';
    const sanitized = redactPII(rawText);

    expect(sanitized).not.toContain('1-1188-0245');
    expect(sanitized).not.toContain('8888-9999');
    expect(sanitized).toContain('1-****-****');
    expect(sanitized).toContain('+506 8888-****');
  });

  test('PII Redactor: Debe enmascarar códigos OTP y tarjetas bancarias', () => {
    const rawText = 'Su token: 458921 para transferir con tarjeta 4532 8901 2345 6789';
    const sanitized = redactPII(rawText);

    expect(sanitized).not.toContain('458921');
    expect(sanitized).not.toContain('4532 8901 2345 6789');
    expect(sanitized).toContain('TOKEN:[REDACTADO]');
    expect(sanitized).toContain('****-****-****-****');
  });

  test('LinkGuard AI: Debe detectar enlaces sospechosos suplantando al BAC o Hacienda', async () => {
    const result = await analyzeLink({ url: 'http://bac-seguridad-actualizar-cr.com/login' });

    expect(result.agent).toBe('linkGuard');
    expect(result.riskScore).toBeGreaterThanOrEqual(40);
    expect(result.verdict).not.toBe('SEGURO');
    expect(result.findings.length).toBeGreaterThan(0);
  });

  test('MailGuard AI: Debe alertar ante urgencia extrema y falsos embargos', async () => {
    const result = await analyzeMail({
      from: 'seguridad@bac-notificaciones-falsas.com',
      subject: 'URGENTE: Cuenta suspendida en 2 horas',
      body: 'Ingrese su clave dinámica o token para evitar el embargo de su cuenta bancaria.'
    });

    expect(result.agent).toBe('mailGuard');
    expect(result.riskScore).toBeGreaterThan(50);
    expect(result.verdict).toBe('ALTO_RIESGO');
  });

  test('ScamGuard AI: Debe identificar patrones de estafa de llamada carcelaria y WhatsApp', async () => {
    const result = await analyzeScamText({
      messageText: 'Buenas le hablo del OIJ para una llamada tripartita con el contador por la firma digital'
    });

    expect(result.agent).toBe('scamGuard');
    expect(result.riskScore).toBeGreaterThanOrEqual(30);
    expect(result.findings.some(f => f.includes('llamada carcelaria'))).toBe(true);
  });
});
