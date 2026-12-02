const {
  getBaseUrl,
  getTextModel,
  getVisionModel,
  setOpenRouterClientFactory,
  askOpenRouterJson,
  askOpenRouterVisionJson
} = require('../src/services/openRouterService');

const { analyzeMail } = require('../src/services/agents/mailGuard');
const { analyzeLink } = require('../src/services/agents/linkGuard');
const { analyzeScamText } = require('../src/services/agents/scamGuard');
const { analyzeReceipt } = require('../src/services/agents/visionGuard');
const { analyzeJobOffer } = require('../src/services/agents/offerGuard');
const { handleChat } = require('../src/services/agents/safeAssistant');
const { getSimulationScenario } = require('../src/services/agents/safeCoach');
const { getThreatOverview } = require('../src/services/agents/threatIntel');

describe('SafeLink AI - Integración de los 8 Agentes con OpenRouter (SDK openai)', () => {
  const savedEnv = { ...process.env };

  beforeEach(() => {
    process.env.OPENROUTER_API_KEY = 'sk-or-v1-test-key';
    process.env.OPENROUTER_BASE_URL = 'https://openrouter.ai/api/v1';
    process.env.OPENROUTER_TEXT_MODEL = 'google/gemma-4-31b-it:free';
    process.env.OPENROUTER_VISION_MODEL = 'nvidia/nemotron-3.5-super-vl:free';
  });

  afterEach(() => {
    setOpenRouterClientFactory(null);
    process.env = { ...savedEnv };
  });

  test('Configuración: Debe apuntar a OPENROUTER_BASE_URL, texto y visión correctamente', () => {
    expect(getBaseUrl()).toBe('https://openrouter.ai/api/v1');
    expect(getTextModel()).toBe('google/gemma-4-31b-it:free');
    expect(getVisionModel()).toBe('nvidia/nemotron-3.5-super-vl:free');
  });

  test('OpenRouter Texto: Debe sanitizar PII (Ley 8968) y usar OPENROUTER_TEXT_MODEL', async () => {
    let capturedParams = null;
    setOpenRouterClientFactory(() => ({
      chat: {
        completions: {
          create: async (params) => {
            capturedParams = params;
            return {
              model: params.model,
              choices: [{ message: { content: '{"riskScore":85,"findings":["Phishing CR"],"recommendation":"No abra el enlace."}' } }]
            };
          }
        }
      }
    }));

    const res = await askOpenRouterJson({
      systemPrompt: 'Eres ScamGuard',
      userPrompt: 'Cédula 1-1188-0245 y teléfono 8888-9999 en mensaje sospechoso'
    });

    expect(res.usedOpenRouter).toBe(true);
    expect(capturedParams.model).toBe('google/gemma-4-31b-it:free');
    expect(capturedParams.messages[1].content).not.toContain('1-1188-0245');
    expect(capturedParams.messages[1].content).not.toContain('8888-9999');
  });

  test('VisionGuard: Debe usar OBLIGATORIAMENTE OPENROUTER_VISION_MODEL con Base64 y URL', async () => {
    const modelsCalled = [];
    const imageUrlsCalled = [];

    setOpenRouterClientFactory(() => ({
      chat: {
        completions: {
          create: async (params) => {
            modelsCalled.push(params.model);
            const imgPart = params.messages[1].content.find(c => c.type === 'image_url');
            imageUrlsCalled.push(imgPart?.image_url?.url);
            return {
              model: params.model,
              choices: [{
                message: {
                  content: JSON.stringify({
                    riskScore: 82,
                    findings: ['Tipografía alterada en comprobante SINPE Móvil'],
                    recommendation: 'Verifique el saldo directamente en su app bancaria.'
                  })
                }
              }]
            };
          }
        }
      }
    }));

    // 1. Prueba con imagen en Base64
    const fakePng = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    const resBase64 = await analyzeReceipt({
      fileBuffer: fakePng,
      fileName: 'sinpe-comprobante.png',
      mimeType: 'image/png'
    });

    expect(resBase64.provider).toContain('nvidia/nemotron-3.5-super-vl:free');
    expect(resBase64.forensicChecks.visionAnalyzed).toBe(true);
    expect(resBase64.forensicChecks.inputSource).toBe('IMAGE_BASE64');
    expect(imageUrlsCalled[0]).toMatch(/^data:image\/png;base64,/);

    // 2. Prueba con imagen por URL
    const resUrl = await analyzeReceipt({
      imageUrl: 'https://ejemplo.cr/comprobante-sinpe.jpg',
      fileName: 'comprobante-sinpe.jpg'
    });

    expect(resUrl.forensicChecks.visionAnalyzed).toBe(true);
    expect(resUrl.forensicChecks.inputSource).toBe('IMAGE_URL');
    expect(imageUrlsCalled[1]).toBe('https://ejemplo.cr/comprobante-sinpe.jpg');
    expect(modelsCalled).toEqual(['nvidia/nemotron-3.5-super-vl:free', 'nvidia/nemotron-3.5-super-vl:free']);
  });

  test('Todos los 8 agentes deben integrarse con OpenRouter y devolver respuestas estructuradas', async () => {
    setOpenRouterClientFactory(() => ({
      chat: {
        completions: {
          create: async (params) => {
            const sys = params.messages[0].content || '';
            let payload = { riskScore: 75, findings: ['Hallazgo OpenRouter CR'], recommendation: 'Verifique en canales oficiales.' };

            if (sys.includes('SafeAssistant')) {
              payload = { reply: 'Orientación ciudadana vía OpenRouter CR.', guidanceTips: ['Consejo 1'] };
            } else if (sys.includes('SafeCoach')) {
              payload = {
                title: 'Simulación OpenRouter SINPE',
                microCapsule: 'Cápsula preventiva CR.',
                context: 'Contexto de prueba.',
                options: [
                  { id: 'A', text: 'Entregar ya', isSecure: false, feedback: 'Riesgoso' },
                  { id: 'B', text: 'Verificar en app', isSecure: true, feedback: 'Seguro' }
                ],
                tacticAnalysis: 'Urgencia artificial'
              };
            } else if (sys.includes('ThreatIntel')) {
              payload = {
                aiSummary: 'Resumen ejecutivo de amenazas en Costa Rica.',
                recommendedCitizenAlert: 'No comparta códigos OTP.'
              };
            }

            return {
              model: params.model,
              choices: [{ message: { content: JSON.stringify(payload) } }]
            };
          }
        }
      }
    }));

    const [r1, r2, r3, r4, r5, r6, r7, r8] = await Promise.all([
      analyzeMail({ from: 'alerta@bac-falso.com', subject: 'Urgente', body: 'Actualice su token' }),
      analyzeLink({ url: 'http://hacienda-factura-cr.info' }),
      analyzeScamText({ messageText: 'Llamada tripartita firma digital' }),
      analyzeReceipt({ imageUrl: 'https://ejemplo.cr/sinpe.png' }),
      analyzeJobOffer({ offerText: 'Gane $200 diarios dando likes', companyName: 'X' }),
      handleChat({ message: 'Me llegó un SINPE sospechoso' }),
      getSimulationScenario({ category: 'SINPE_MOVIL' }),
      getThreatOverview()
    ]);

    expect(r1.provider).toContain('OpenRouter');
    expect(r2.provider).toContain('OpenRouter');
    expect(r3.provider).toContain('OpenRouter');
    expect(r4.provider).toContain('OpenRouter Vision');
    expect(r5.provider).toContain('OpenRouter');
    expect(r6.provider).toContain('OpenRouter');
    expect(r7.provider).toContain('OpenRouter');
    expect(r8.provider).toContain('OpenRouter');
  });
});
