const {
  setOpenRouterClientFactory
} = require('../src/services/openRouterService');
const { detectAttachment } = require('../src/services/agents/attachments');
const { analyzeCall } = require('../src/services/agents/callGuard');
const { runAgentWithAttachment } = require('../src/services/agents/multimodalAgents');

const PNG = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(24)]);
const WAV = Buffer.concat([Buffer.from('RIFF'), Buffer.from([0, 0, 0, 0]), Buffer.from('WAVE'), Buffer.alloc(24)]);
const MP3 = Buffer.concat([Buffer.from('ID3'), Buffer.alloc(24)]);

// Cliente OpenRouter simulado: devuelve el JSON indicado y registra la petición
function mockClient(jsonReply) {
  const create = jest.fn(async () => ({
    model: 'mock/model',
    choices: [{ message: { content: JSON.stringify(jsonReply) } }]
  }));
  setOpenRouterClientFactory(() => ({ chat: { completions: { create } } }));
  return create;
}

describe('SafeLink AI - Entrada multimodal (texto, imagen y audio) para los agentes', () => {
  const savedEnv = { ...process.env };

  beforeEach(() => {
    process.env.OPENROUTER_API_KEY = 'sk-or-v1-test-key';
    process.env.OPENROUTER_AUDIO_MODEL = 'test/audio-model';
  });

  afterEach(() => {
    setOpenRouterClientFactory(null);
    process.env = { ...savedEnv };
  });

  test('Detección de adjuntos: reconoce PNG, WAV y MP3 por firma binaria', () => {
    expect(detectAttachment(PNG, 'captura.png')).toMatchObject({ kind: 'image', mimeType: 'image/png' });
    expect(detectAttachment(WAV, 'llamada.wav')).toMatchObject({ kind: 'audio', format: 'wav' });
    expect(detectAttachment(MP3, 'nota.mp3')).toMatchObject({ kind: 'audio', format: 'mp3' });
  });

  test('Detección de adjuntos: rechaza texto plano con estado 415', () => {
    try {
      detectAttachment(Buffer.from('este no es un archivo multimedia'));
      throw new Error('debió rechazar el archivo');
    } catch (error) {
      expect(error.status).toBe(415);
    }
  });

  test('CallGuard (texto): detecta llamada tripartita con pedido de código y no colgar', async () => {
    const result = await analyzeCall({
      transcript: 'Le hablo de la Fiscalía, esto es una llamada tripartita. No cuelgue y envíeme el código token que le llegó.'
    });

    expect(result.agent).toBe('callGuard');
    expect(result.inputSource).toBe('TRANSCRIPT');
    expect(result.riskScore).toBeGreaterThanOrEqual(60);
    expect(result.verdict).toBe('ALTO_RIESGO');
    expect(result.findings.some((f) => f.includes('tripartita'))).toBe(true);
  });

  test('CallGuard (audio): envía el audio como input_audio al modelo OPENROUTER_AUDIO_MODEL', async () => {
    const create = mockClient({
      transcript: 'Buenas, soy del OIJ, debe pagar una fianza por transferencia SINPE hoy.',
      riskScore: 70,
      findings: ['Suplantación del OIJ'],
      recommendation: 'Cuelgue y llame al número oficial.'
    });

    const attachment = detectAttachment(WAV, 'llamada.wav');
    const result = await analyzeCall({ attachment });

    expect(result.inputSource).toBe('AUDIO');
    expect(result.provider).toBe('OpenRouter (mock/model)');
    expect(result.riskScore).toBeGreaterThanOrEqual(70);
    expect(result.verdict).toBe('ALTO_RIESGO');

    const sent = create.mock.calls[0][0];
    expect(sent.model).toBe('test/audio-model');
    const mediaPart = sent.messages[1].content.find((p) => p.type === 'input_audio');
    expect(mediaPart.input_audio.format).toBe('wav');
    expect(typeof mediaPart.input_audio.data).toBe('string');
  });

  test('Agente de riesgo con imagen (MailGuard): el análisis visual sube el riesgo y se registra', async () => {
    const create = mockClient({
      description: 'Captura de correo con logotipo del BAC y remitente falso',
      riskScore: 85,
      findings: ['Logotipo BAC con remitente de dominio ajeno'],
      recommendation: 'No ingrese por el enlace.',
      iocs: ['bac-seguridad-falsa.com']
    });

    const result = await runAgentWithAttachment({
      code: 'mailGuard',
      text: '',
      attachment: detectAttachment(PNG, 'correo.png')
    });

    expect(result.agent).toBe('mailGuard');
    expect(result.riskScore).toBe(85);
    expect(result.verdict).toBe('ALTO_RIESGO');
    expect(result.attachmentAnalysis.used).toBe(true);
    expect(result.attachmentAnalysis.inputKind).toBe('image');
    expect(result.findings).toContain('Logotipo BAC con remitente de dominio ajeno');

    const mediaPart = create.mock.calls[0][0].messages[1].content.find((p) => p.type === 'image_url');
    expect(mediaPart.image_url.url.startsWith('data:image/png;base64,')).toBe(true);
  });

  test('SafeAssistant con audio: responde a partir de la descripción del adjunto', async () => {
    mockClient({
      description: 'Consulta de voz: me llamaron diciendo que mi cuenta está bloqueada',
      riskScore: 0,
      findings: [],
      recommendation: '',
      iocs: []
    });

    const result = await runAgentWithAttachment({
      code: 'safeAssistant',
      text: '',
      attachment: detectAttachment(MP3, 'consulta.mp3')
    });

    expect(result.agent).toBe('safeAssistant');
    expect(result.attachmentAnalysis.used).toBe(true);
    expect(result.reply).toBeTruthy();
  });

  test('VisionGuard solo admite imágenes SINPE: un audio se rechaza con 415', async () => {
    await expect(
      runAgentWithAttachment({ code: 'visionGuard', text: '', attachment: detectAttachment(WAV) })
    ).rejects.toMatchObject({ status: 415 });
  });

  test('Sin OpenRouter, un adjunto no analizado nunca queda como SEGURO', async () => {
    process.env.OPENROUTER_API_KEY = '';

    const mail = await runAgentWithAttachment({
      code: 'mailGuard',
      text: '',
      attachment: detectAttachment(PNG, 'correo.png')
    });
    expect(mail.attachmentAnalysis.used).toBe(false);
    expect(mail.verdict).not.toBe('SEGURO');

    const call = await analyzeCall({ attachment: detectAttachment(WAV, 'llamada.wav') });
    expect(call.riskScore).toBeGreaterThanOrEqual(45);
    expect(call.verdict).not.toBe('SEGURO');
  });

  test('Agente desconocido y petición vacía devuelven error controlado', async () => {
    await expect(runAgentWithAttachment({ code: 'noExiste', text: 'x' })).rejects.toMatchObject({ status: 404 });
    await expect(runAgentWithAttachment({ code: 'mailGuard', text: '' })).rejects.toMatchObject({ status: 400 });
  });
});
