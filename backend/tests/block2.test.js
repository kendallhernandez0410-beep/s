const { askOpenRouter, askOpenRouterJson } = require('../src/services/openRouterService');
const virusTotalService = require('../src/services/virusTotalService');
const { analyzeReceipt } = require('../src/services/agents/visionGuard');
const { handleChat } = require('../src/services/agents/safeAssistant');

describe('SafeLink AI - Bloque 2: OpenRouter AI, Tesseract OCR y VirusTotal API v3', () => {
  const originalFetch = global.fetch;
  const originalOpenRouterKey = process.env.OPENROUTER_API_KEY;
  const originalVtKey = process.env.VIRUSTOTAL_API_KEY;

  afterEach(() => {
    global.fetch = originalFetch;
    if (originalOpenRouterKey === undefined) delete process.env.OPENROUTER_API_KEY;
    else process.env.OPENROUTER_API_KEY = originalOpenRouterKey;

    if (originalVtKey === undefined) delete process.env.VIRUSTOTAL_API_KEY;
    else process.env.VIRUSTOTAL_API_KEY = originalVtKey;
  });

  test('OpenRouter: Debe activar fallback seguro cuando OPENROUTER_API_KEY no está configurada', async () => {
    delete process.env.OPENROUTER_API_KEY;
    const res = await askOpenRouter({ systemPrompt: 'test', userPrompt: 'hola' });

    expect(res.usedOpenRouter).toBe(false);
    expect(res.reason).toMatch(/OPENROUTER_API_KEY/i);
  });

  test('OpenRouter: Debe enviar petición autenticada, sanitizar PII y parsear JSON válido', async () => {
    process.env.OPENROUTER_API_KEY = 'sk-or-v1-test-key';
    process.env.OPENROUTER_MODEL = 'google/gemini-2.0-flash-001';

    let capturedBody = null;
    global.fetch = jest.fn(async (url, opts) => {
      capturedBody = JSON.parse(opts.body);
      return {
        ok: true,
        status: 200,
        json: async () => ({
          model: 'google/gemini-2.0-flash-001',
          choices: [
            {
              message: {
                content: '```json\n{"reply":"Verifique su saldo en el app oficial.","guidanceTips":["No entregue códigos OTP"]}\n```'
              }
            }
          ]
        })
      };
    });

    const result = await askOpenRouterJson({
      systemPrompt: 'Eres SafeAssistant',
      userPrompt: 'Mi cédula es 1-1188-0245 y recibí un SINPE falso'
    });

    expect(result.usedOpenRouter).toBe(true);
    expect(result.parsed.reply).toContain('app oficial');
    // Confirmar que PII fue sanitizado antes de salir hacia OpenRouter (Ley 8968)
    expect(capturedBody.messages[1].content).not.toContain('1-1188-0245');
    expect(capturedBody.messages[1].content).toContain('1-****-****');
  });

  test('SafeAssistant: Debe usar OpenRouter cuando hay API key configurada', async () => {
    process.env.OPENROUTER_API_KEY = 'sk-or-v1-test-key';
    global.fetch = jest.fn(async () => ({
      ok: true,
      status: 200,
      json: async () => ({
        model: 'google/gemini-2.0-flash-001',
        choices: [{ message: { content: JSON.stringify({ reply: 'Respuesta vía OpenRouter CR', guidanceTips: ['Tip 1'] }) } }]
      })
    }));

    const chat = await handleChat({ message: 'Me llegó un SMS del Banco Nacional' });
    expect(chat.provider).toContain('OpenRouter');
    expect(chat.reply).toBe('Respuesta vía OpenRouter CR');
  });

  test('VirusTotal API v3: Debe codificar URLs a Base64URL sin relleno y leer last_analysis_stats', async () => {
    const encoded = virusTotalService.encodeUrlId('https://ejemplo.cr/login');
    expect(encoded).not.toContain('=');
    expect(encoded).not.toContain('+');
    expect(encoded).not.toContain('/');

    process.env.VIRUSTOTAL_API_KEY = 'vt-test-api-key';
    global.fetch = jest.fn(async () => ({
      ok: true,
      status: 200,
      json: async () => ({
        data: {
          attributes: {
            last_analysis_stats: {
              malicious: 9,
              suspicious: 2,
              harmless: 55,
              undetected: 6
            }
          }
        }
      })
    }));

    const vt = await virusTotalService.checkUrl('http://bac-seguridad-actualizar-cr.com');
    expect(vt.source).toContain('VirusTotal API v3');
    expect(vt.positives).toBeGreaterThanOrEqual(11);
    expect(vt.totalScans).toBe(72);
    expect(vt.isClean).toBe(false);
  });

  test('VisionGuard OCR: Debe analizar comprobante SINPE y reportar metadatos forenses', async () => {
    delete process.env.OPENROUTER_API_KEY;
    const res = await analyzeReceipt({
      fileBuffer: null,
      fileName: 'sinpe-whatsapp-editado.jpg',
      simulatedText: 'SINPE Móvil Banco Nacional editado en whatsapp'
    });

    expect(res.agent).toBe('visionGuard');
    expect(res.riskScore).toBeGreaterThanOrEqual(65);
    expect(res.verdict).toBe('ALTO_RIESGO');
    expect(res.forensicChecks).toBeDefined();
    expect(res.forensicChecks.ocrEngine).toBeDefined();
  });
});
