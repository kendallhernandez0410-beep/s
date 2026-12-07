const request = require('supertest');
const app = require('../src/server');
const { dispatchWorkflow } = require('../src/services/n8nService');

describe('SafeLink AI - Automatizaciones n8n, Notificaciones y Gobernanza', () => {
  test('Workflows internos: Deben rechazar peticiones sin token (401) o con token inválido (403)', async () => {
    const noToken = await request(app)
      .post('/api/workflows/internal/notifications')
      .send({ title: 'Test', message: 'Mensaje' });
    expect(noToken.status).toBe(401);

    const badToken = await request(app)
      .post('/api/workflows/internal/notifications')
      .set('x-workflow-token', 'token-incorrecto')
      .send({ title: 'Test', message: 'Mensaje' });
    expect(badToken.status).toBe(403);
  });

  test('Workflows internos: Token de servicio válido crea notificación en MySQL', async () => {
    const token = process.env.WORKFLOW_SERVICE_TOKEN || 'safelink_internal_workflow_token_2026';
    const res = await request(app)
      .post('/api/workflows/internal/notifications')
      .set('x-workflow-token', token)
      .send({
        userId: 1,
        title: 'Prueba Workflow n8n',
        message: 'Notificación de prueba automatizada.',
        type: 'SECURITY_ALERT',
        severity: 'ALTA'
      });
    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
  });

  test('Idempotencia: dispatchWorkflow no debe duplicar ejecuciones con el mismo eventId', async () => {
    const eventId = `test_idemp_${Date.now()}`;
    const first = await dispatchWorkflow({
      workflowKey: 'ONBOARDING',
      entityType: 'USER',
      entityId: 1,
      payload: { eventId, userId: 1 }
    });
    expect(first.eventId).toBe(eventId);

    const second = await dispatchWorkflow({
      workflowKey: 'ONBOARDING',
      entityType: 'USER',
      entityId: 1,
      payload: { eventId, userId: 1 }
    });
    expect(second.deduplicated).toBe(true);
  });

  test('RBAC Automatizaciones: ROLE_USER no puede ver ejecuciones (403) y ROLE_ADMIN sí (200)', async () => {
    const userLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: 'mariana@safelink.cr', password: 'SafeLink2026!' });
    const userRes = await request(app)
      .get('/api/workflows/executions')
      .set('Authorization', `Bearer ${userLogin.body.token}`);
    expect(userRes.status).toBe(403);

    const adminLogin = await request(app)
      .post('/api/auth/login')
      .send({ email: 'admin@safelink.cr', password: 'SafeLink2026!' });
    const adminRes = await request(app)
      .get('/api/workflows/executions')
      .set('Authorization', `Bearer ${adminLogin.body.token}`);
    expect(adminRes.status).toBe(200);
    expect(adminRes.body.summary).toBeDefined();
    expect(Array.isArray(adminRes.body.data)).toBe(true);
  });
});
