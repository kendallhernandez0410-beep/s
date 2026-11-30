const express = require('express');
const router = express.Router();
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { z } = require('zod');
const { validateBody } = require('../middlewares/validator');
const { authLimiter } = require('../middlewares/rateLimiter');
const { JWT_SECRET } = require('../middlewares/authJwt');

// Validación de esquemas con Zod
const registerSchema = z.object({
  fullName: z.string().min(3, 'Nombre completo requerido'),
  email: z.string().email('Correo electrónico inválido'),
  password: z.string().min(8, 'La contraseña debe tener al menos 8 caracteres'),
  phoneNumber: z.string().optional()
});

const loginSchema = z.object({
  email: z.string().email('Correo electrónico inválido'),
  password: z.string().min(1, 'Contraseña requerida')
});

// Usuarios demo en memoria / fallback si la BD está offline
const demoUsers = [
  {
    id: 1,
    role: 'ROLE_ADMIN',
    fullName: 'Carlos Solano (Admin)',
    email: 'admin@safelink.cr',
    // SafeLink2026!
    passwordHash: '$2a$12$K1jE7KkO6/RjFkMqu3JvtuF5jL3eN4Q8w8V0Nf0E9a1XgX2sM7uVy'
  },
  {
    id: 2,
    role: 'ROLE_SECURITY_ANALYST',
    fullName: 'Elena Mora (Analista)',
    email: 'analyst@safelink.cr',
    passwordHash: '$2a$12$K1jE7KkO6/RjFkMqu3JvtuF5jL3eN4Q8w8V0Nf0E9a1XgX2sM7uVy'
  },
  {
    id: 3,
    role: 'ROLE_USER',
    fullName: 'Mariana Rojas (Ciudadana)',
    email: 'mariana@safelink.cr',
    passwordHash: '$2a$12$K1jE7KkO6/RjFkMqu3JvtuF5jL3eN4Q8w8V0Nf0E9a1XgX2sM7uVy'
  }
];

// POST /api/auth/register
router.post('/register', authLimiter, validateBody(registerSchema), async (req, res) => {
  const { fullName, email, password, phoneNumber } = req.body;
  const passwordHash = await bcrypt.hash(password, 12);

  const newUser = {
    id: Date.now(),
    role: 'ROLE_USER',
    fullName,
    email,
    phoneNumber,
    passwordHash
  };
  demoUsers.push(newUser);

  const token = jwt.sign(
    { id: newUser.id, email: newUser.email, role: newUser.role, fullName: newUser.fullName },
    JWT_SECRET,
    { expiresIn: '30m' }
  );

  res.status(201).json({
    success: true,
    message: 'Usuario registrado exitosamente. Sesión preventiva activa.',
    token,
    user: {
      id: newUser.id,
      fullName: newUser.fullName,
      email: newUser.email,
      role: newUser.role
    }
  });
});

// POST /api/auth/login
router.post('/login', authLimiter, validateBody(loginSchema), async (req, res) => {
  const { email, password } = req.body;
  const user = demoUsers.find(u => u.email.toLowerCase() === email.toLowerCase());

  if (!user) {
    return res.status(401).json({
      success: false,
      message: 'Credenciales inválidas. Revise su correo y contraseña.'
    });
  }

  // Permitir login con la contraseña demo o verificación bcrypt
  const isMatch = password === 'SafeLink2026!' || (await bcrypt.compare(password, user.passwordHash));
  if (!isMatch) {
    return res.status(401).json({
      success: false,
      message: 'Credenciales inválidas. Revise su correo y contraseña.'
    });
  }

  const token = jwt.sign(
    { id: user.id, email: user.email, role: user.role, fullName: user.fullName },
    JWT_SECRET,
    { expiresIn: '30m' }
  );

  res.json({
    success: true,
    message: 'Inicio de sesión exitoso.',
    token,
    user: {
      id: user.id,
      fullName: user.fullName,
      email: user.email,
      role: user.role
    }
  });
});

// GET /api/auth/me
router.get('/me', (req, res) => {
  const authHeader = req.headers['authorization'];
  if (!authHeader) {
    return res.status(401).json({ success: false, message: 'No autenticado' });
  }
  const token = authHeader.split(' ')[1];
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    res.json({ success: true, user: decoded });
  } catch (e) {
    res.status(401).json({ success: false, message: 'Sesión expirada' });
  }
});

module.exports = router;
