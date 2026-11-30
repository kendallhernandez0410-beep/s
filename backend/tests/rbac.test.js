const { roleGuard } = require('../src/middlewares/roleGuard');

describe('SafeLink AI - Control de Acceso y Autorización por Roles (RBAC)', () => {

  const createMockReqRes = (userRole = null) => {
    const req = {
      user: userRole ? { id: 1, email: 'user@safelink.cr', role: userRole } : null
    };
    const res = {
      statusCode: null,
      jsonData: null,
      status(code) {
        this.statusCode = code;
        return this;
      },
      json(data) {
        this.jsonData = data;
        return this;
      }
    };
    const next = jest.fn();
    return { req, res, next };
  };

  test('roleGuard: Debe denegar acceso con 401 si no hay usuario autenticado', () => {
    const { req, res, next } = createMockReqRes(null);
    const middleware = roleGuard(['ROLE_ADMIN']);

    middleware(req, res, next);

    expect(res.statusCode).toBe(401);
    expect(res.jsonData.success).toBe(false);
    expect(next).not.toHaveBeenCalled();
  });

  test('roleGuard: Debe denegar acceso con 403 Forbidden si el rol no tiene privilegios', () => {
    const { req, res, next } = createMockReqRes('ROLE_USER');
    const middleware = roleGuard(['ROLE_ADMIN', 'ROLE_AUDITOR']);

    middleware(req, res, next);

    expect(res.statusCode).toBe(403);
    expect(res.jsonData.success).toBe(false);
    expect(res.jsonData.message).toMatch(/privilegios necesarios/i);
    expect(next).not.toHaveBeenCalled();
  });

  test('roleGuard: Debe permitir paso (next) cuando el rol coincide con los autorizados', () => {
    const { req, res, next } = createMockReqRes('ROLE_ADMIN');
    const middleware = roleGuard(['ROLE_ADMIN', 'ROLE_SECURITY_ANALYST']);

    middleware(req, res, next);

    expect(next).toHaveBeenCalledTimes(1);
    expect(res.statusCode).toBeNull();
  });

  test('roleGuard: Debe autorizar correctamente a ROLE_AUDITOR en rutas de auditoría', () => {
    const { req, res, next } = createMockReqRes('ROLE_AUDITOR');
    const middleware = roleGuard(['ROLE_AUDITOR', 'ROLE_ADMIN']);

    middleware(req, res, next);

    expect(next).toHaveBeenCalledTimes(1);
  });
});
