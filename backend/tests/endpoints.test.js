const request = require('supertest');
const app = require('../src/server');
const { analyzeLink } = require('../src/services/agents/linkGuard');
const { analyzeMail } = require('../src/services/agents/mailGuard');
const { getSimulationScenario } = require('../src/services/agents/safeCoach');
const { analyzeReceipt } = require('../src/services/agents/visionGuard');
const { setOpenRouterClientFactory } = require('../src/services/openRouterService');

describe('SafeLink AI - Correcciones de Agentes y Endpoints Backend Completos', () => {
  afterEach(() => {
    setOpenRouterClientFactory(null);
  });

  test('LinkGuard: No debe dar falsos positivos en rutas/dominios oficiales y sí bloquear spoofing en hostname', async () => {
    const safeGithub = await analyzeLink({ url: 'https://github.com/feedback' });
    expect(safeGithub.verdict).toBe('SEGURO');

    const safeBcr = await analyzeLink({ url: 'https://www.bancobcr.com/personas' });
    expect(safeBcr.verdict).toBe('SEGURO');

    const spoofWithQuery = await analyzeLink({ url: 'http://bac-login-cr.xyz/verificar?next=https://bncr.fi.cr' });
    expect(spoofWithQuery.riskScore).toBeGreaterThanOrEqual(65);
    expect(spoofWithQuery.verdict).toBe('ALTO_RIESGO');
  });

  test('MailGuard: Debe detectar suplantación de BAC y fallo DMARC en encabezados', async () => {
    const res = await analyzeMail({
      from: 'alerta@bac-notificaciones-falsas.com',
      subject: 'Aviso de cuenta',
      headers: 'Authentication-Results: spf=fail dmarc=fail',
      body: 'Revise su cuenta.'
    });
    expect(res.riskScore).toBeGreaterThanOrEqual(70);
    expect(res.verdict).toBe('ALTO_RIESGO');
  });

  test('SafeCoach: Debe retornar escenarios distintos para ESTAFA_HACIENDA y LLAMADA_CARCELARIA', async () => {
    const hacienda = await getSimulationScenario({ category: 'ESTAFA_HACIENDA' });
    expect(hacienda.scenario.title).toMatch(/Hacienda/i);

    const carcelaria = await getSimulationScenario({ category: 'LLAMADA_CARCELARIA' });
    expect(carcelaria.scenario.title).toMatch(/Contador|Firma Digital/i);
  });

  test('VisionGuard: Imagen sin OCR ni Vision AI no debe marcarse como SEGURO silenciosamente', async () => {
    const fakePng = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    const res = await analyzeReceipt({
      fileBuffer: fakePng,
      fileName: 'captura.png'
    });
    expect(res.riskScore).toBeGreaterThanOrEqual(45);
    expect(res.verdict).toBe('POSIBLE_RIESGO');
  });

  test('Endpoints HTTP: Salud, Login multi-rol, Escáner, Academia, Gobernanza RBAC y Baja Ley 8968', async () => {
    const healthRes = await request(app).get('/health');
    expect(healthRes.status).toBe(200);
    expect(healthRes.body.status).toBe('DEMO');
    expect(healthRes.body.databaseStatus).toBe('DESCONECTADO');
    expect(healthRes.body.persistenceMode).toBe('MODO_DEMO_EN_MEMORIA');

    // Login como Auditor
    const auditorLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: 'auditor@safelink.cr', password: 'SafeLink2026!' });
    expect(auditorLogin.status).toBe(200);
    expect(auditorLogin.body.user.role).toBe('ROLE_AUDITOR');
    const auditorToken = auditorLogin.body.token;

    // Auditor puede consultar audit-logs pero NO /governance/users (Admin only)
    const auditLogsRes = await request(app)
      .get('/api/governance/audit-logs')
      .set('Authorization', `Bearer ${auditorToken}`);
    expect(auditLogsRes.status).toBe(200);

    const usersForbidden = await request(app)
      .get('/api/governance/users')
      .set('Authorization', `Bearer ${auditorToken}`);
    expect(usersForbidden.status).toBe(403);

    // Login como Admin
    const adminLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: 'admin@safelink.cr', password: 'SafeLink2026!' });
    expect(adminLogin.status).toBe(200);
    const adminToken = adminLogin.body.token;

    const usersOk = await request(app)
      .get('/api/governance/users')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(usersOk.status).toBe(200);
    expect(usersOk.body.data.length).toBeGreaterThanOrEqual(4);

    // Validación Zod en /api/analysis/scan (vacío -> 400)
    const badScan = await request(app)
      .post('/api/analysis/scan')
      .send({ type: 'URL', content: '' });
    expect(badScan.status).toBe(400);

    // Escaneo MailGuard con extra.from
    const mailScan = await request(app)
      .post('/api/analysis/scan')
      .send({
        type: 'EMAIL',
        content: 'Urgente: su cuenta será bloqueada en 2 horas, ingrese su clave dinámica.',
        extra: { from: 'alerta@bac-seguridad-cr.com', subject: 'Cuenta suspendida' }
      });
    expect(mailScan.status).toBe(200);
    expect(mailScan.body.data.isBlocked).toBe(true);

    // Validación /api/analysis/scan-receipt vacío -> 400
    const badReceipt = await request(app).post('/api/analysis/scan-receipt').send({});
    expect(badReceipt.status).toBe(400);

    // Academia: módulos y completar lección
    const modulesRes = await request(app).get('/api/academy/modules');
    expect(modulesRes.status).toBe(200);
    expect(modulesRes.body.data.length).toBeGreaterThanOrEqual(2);

    const completeRes = await request(app)
      .post('/api/academy/lessons/1/complete')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ score: 100 });
    expect(completeRes.status).toBe(200);

    // Registro + Solicitud de baja Ley 8968 (debe anonimizar y revocar token)
    const regRes = await request(app)
      .post('/api/auth/register')
      .send({
        fullName: 'Usuario Temporal',
        email: 'temp.baja@safelink.cr',
        password: 'SafeLink2026!'
      });
    expect(regRes.status).toBe(201);
    const tempToken = regRes.body.token;

    const delRes = await request(app)
      .post('/api/auth/request-data-deletion')
      .set('Authorization', `Bearer ${tempToken}`);
    expect(delRes.status).toBe(200);

    // Token revocado tras baja debe devolver 401
    const profileAfterDelete = await request(app)
      .get('/api/auth/profile')
      .set('Authorization', `Bearer ${tempToken}`);
    expect(profileAfterDelete.status).toBe(401);
  });
});
