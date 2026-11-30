const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { generateToken, verifyToken, JWT_SECRET } = require('../src/middlewares/authJwt');

describe('SafeLink AI - Pruebas de Ciberseguridad: Autenticación con JWT y Bcrypt', () => {

  const passwordPrueba = 'SafeLink_Pass_2026!';
  let generatedHash = '';

  test('Bcrypt: Debe hashear contraseñas con factor de coste 12 ($2b$12$ o $2a$12$)', async () => {
    generatedHash = await bcrypt.hash(passwordPrueba, 12);

    expect(generatedHash).toBeDefined();
    // Validar prefijo bcrypt y longitud
    expect(generatedHash).toMatch(/^\$2[ab]\$12\$/);
    expect(generatedHash.length).toBe(60);
  });

  test('Bcrypt: Debe verificar contraseñas correctas y rechazar incorrectas', async () => {
    const isMatchCorrect = await bcrypt.compare(passwordPrueba, generatedHash);
    const isMatchIncorrect = await bcrypt.compare('ClaveErronea123', generatedHash);

    expect(isMatchCorrect).toBe(true);
    expect(isMatchIncorrect).toBe(false);
  });

  test('JWT: Debe emitir token con identificador único JTI y expiración de 30 minutos', () => {
    const payload = {
      id: 99,
      email: 'test@safelink.cr',
      role: 'ROLE_USER'
    };

    const { token, jti } = generateToken(payload);

    expect(token).toBeDefined();
    expect(jti).toBeDefined();
    expect(typeof jti).toBe('string');

    // Decodificar y verificar tiempo de expiración (aprox 1800 segundos = 30m)
    const decoded = jwt.verify(token, JWT_SECRET);
    expect(decoded.id).toBe(payload.id);
    expect(decoded.email).toBe(payload.email);
    expect(decoded.role).toBe(payload.role);
    expect(decoded.jti).toBe(jti);

    const ttlSeconds = decoded.exp - decoded.iat;
    expect(ttlSeconds).toBe(1800);
  });

  test('JWT: Debe rechazar tokens firmados con una clave secreta incorrecta', () => {
    const tokenInvalido = jwt.sign({ id: 1 }, 'CLAVE_SECRETA_FALSA');

    expect(() => {
      jwt.verify(tokenInvalido, JWT_SECRET);
    }).toThrow(jwt.JsonWebTokenError);
  });
});
