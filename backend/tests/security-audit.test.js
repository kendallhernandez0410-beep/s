const request = require('supertest');
const app = require('../src/server');

describe('SafeLink AI - Auditoría Completa de Seguridad, RBAC y MySQL', () => {
  test('GET /health debe responder HTTP 200 ONLINE con conexión real a MySQL', async () => {
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ONLINE');
    expect(res.body.databaseStatus).toBe('CONECTADO_MYSQL');
    expect(res.body.ormStatus).toBe('SEQUELIZE_ACTIVO');
  });

  test('CORS: Debe permitir CLIENT_URL y rechazar orígenes no autorizados', async () => {
    const allowed = await request(app)
      .get('/health')
      .set('Origin', 'http://localhost:5173');
    expect(allowed.headers['access-control-allow-origin']).toBe('http://localhost:5173');

    const blocked = await request(app)
      .get('/health')
      .set('Origin', 'https://evil-attacker.example.com');
    expect(blocked.headers['access-control-allow-origin']).toBeUndefined();
  });

  test('RBAC & Escalamiento de Privilegios: ROLE_USER no puede acceder a rutas administrativas ni de otros usuarios', async () => {
    const userLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: 'mariana@safelink.cr', password: 'SafeLink2026!' });
    expect(userLogin.status).toBe(200);
    const userToken = userLogin.body.token;

    // 401 sin token
    const noAuth = await request(app).get('/api/governance/users');
    expect(noAuth.status).toBe(401);

    // 403 para ROLE_USER en rutas de Admin / Auditor / Analista
    expect((await request(app).get('/api/governance/users').set('Authorization', `Bearer ${userToken}`)).status).toBe(403);
    expect((await request(app).get('/api/governance/audit-logs').set('Authorization', `Bearer ${userToken}`)).status).toBe(403);
    expect((await request(app).post('/api/governance/policies').set('Authorization', `Bearer ${userToken}`).send({ version: 'v9.9', title: 'Test', content: 'Contenido de prueba' })).status).toBe(403);
    expect((await request(app).patch('/api/reports/1/status').set('Authorization', `Bearer ${userToken}`).send({ status: 'CONFIRMADO' })).status).toBe(403);

    // Aislamiento de historial: ROLE_USER solo ve sus propios registros (userId === 5 o ninguno ajeno)
    const histRes = await request(app)
      .get('/api/analysis/history')
      .set('Authorization', `Bearer ${userToken}`);
    expect(histRes.status).toBe(200);
    const foreignRecords = (histRes.body.data || []).filter((r) => r.userId !== null && r.userId !== userLogin.body.user.id);
    expect(foreignRecords.length).toBe(0);
  });

  test('SQLi & Validación 400: Inyección SQL en login y formularios inválidos', async () => {
    const sqli = await request(app)
      .post('/api/auth/login')
      .send({ email: "' OR 1=1 --", password: 'x' });
    expect(sqli.status).toBe(400);

    const badReg = await request(app)
      .post('/api/auth/register')
      .send({ fullName: 'A', email: 'no-es-correo', password: '123' });
    expect(badReg.status).toBe(400);
  });

  test('Logout: Debe revocar el JTI en MySQL e impedir reutilizar el token (401)', async () => {
    const loginRes = await request(app)
      .post('/api/auth/login')
      .send({ email: 'analyst@safelink.cr', password: 'SafeLink2026!' });
    expect(loginRes.status).toBe(200);
    const token = loginRes.body.token;

    const logoutRes = await request(app)
      .post('/api/auth/logout')
      .set('Authorization', `Bearer ${token}`);
    expect(logoutRes.status).toBe(200);

    const afterLogout = await request(app)
      .get('/api/auth/profile')
      .set('Authorization', `Bearer ${token}`);
    expect(afterLogout.status).toBe(401);
  });
});
