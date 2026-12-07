const urlhausService = require('../src/services/urlhausService');

describe('SafeLink AI - Integración Externa URLhaus (abuse.ch) y Anti-SSRF', () => {
  const originalFetch = global.fetch;

  afterEach(() => {
    global.fetch = originalFetch;
  });

  test('Anti-SSRF: Debe bloquear localhost, IPs privadas y esquemas no HTTP(S)', async () => {
    expect(urlhausService.isSafePublicUrl('http://localhost:5000/admin')).toBe(false);
    expect(urlhausService.isSafePublicUrl('http://127.0.0.1:3306')).toBe(false);
    expect(urlhausService.isSafePublicUrl('http://192.168.1.10/login')).toBe(false);
    expect(urlhausService.isSafePublicUrl('file:///etc/passwd')).toBe(false);
    expect(urlhausService.isSafePublicUrl('https://baccredomatic.com')).toBe(true);

    const blocked = await urlhausService.checkUrl('http://127.0.0.1:8080/internal');
    expect(blocked.status).toBe('SERVICE_UNAVAILABLE');
    expect(blocked.threatDetected).toBe(false);
  });

  test('URLhaus: Debe diferenciar THREAT_DETECTED, NO_MATCH y SERVICE_UNAVAILABLE', async () => {
    global.fetch = jest.fn(async () => ({
      ok: true,
      status: 200,
      json: async () => ({ query_status: 'ok', threat: 'malware_download', url_status: 'online' })
    }));
    const hit = await urlhausService.checkUrl('http://malicious.example.com/payload.exe');
    expect(hit.status).toBe('THREAT_DETECTED');
    expect(hit.threatDetected).toBe(true);
    expect(hit.source).toBe('URLhaus (abuse.ch)');
    expect(hit.checkedAt).toBeDefined();

    global.fetch = jest.fn(async () => ({
      ok: true,
      status: 200,
      json: async () => ({ query_status: 'no_results' })
    }));
    const clean = await urlhausService.checkUrl('https://www.hacienda.go.cr');
    expect(clean.status).toBe('NO_MATCH');
    expect(clean.threatDetected).toBe(false);

    global.fetch = jest.fn(async () => {
      throw new Error('Network timeout');
    });
    const down = await urlhausService.checkUrl('https://www.hacienda.go.cr');
    expect(down.status).toBe('SERVICE_UNAVAILABLE');
    expect(down.threatDetected).toBe(false);
  });
});
