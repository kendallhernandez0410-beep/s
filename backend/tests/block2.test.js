const virusTotalService = require('../src/services/virusTotalService');
const { analyzeReceipt } = require('../src/services/agents/visionGuard');

describe('SafeLink AI - VirusTotal API v3 y VisionGuard OCR Forense', () => {
  const originalFetch = global.fetch;
  const originalVtKey = process.env.VIRUSTOTAL_API_KEY;

  afterEach(() => {
    global.fetch = originalFetch;
    if (originalVtKey === undefined) delete process.env.VIRUSTOTAL_API_KEY;
    else process.env.VIRUSTOTAL_API_KEY = originalVtKey;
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

  test('VisionGuard OCR: Debe analizar comprobante SINPE sospechoso y reportar metadatos forenses', async () => {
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
    expect(res.forensicChecks.visionModel).toBeDefined();
  });
});
