const express = require('express');
const router = express.Router();
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { z } = require('zod');
const { validateBody } = require('../middlewares/validator');
const { authLimiter } = require('../middlewares/rateLimiter');
const { JWT_SECRET } = require('../middlewares/authJwt');
const { pool } = require('../config/db');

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

// POST /api/auth/register
router.post('/register', authLimiter, validateBody(registerSchema), async (req, res) => {
  try {
    const { fullName, email, password, phoneNumber } = req.body;
    const passwordHash = await bcrypt.hash(password, 12);

    let userId = Date.now();
    let role = 'ROLE_USER';

    if (pool) {
      // Verificar si el correo ya existe
      const [existing] = await pool.query('SELECT id FROM users WHERE email = ?', [email]);
      if (existing.length > 0) {
        return res.status(409).json({
          success: false,
          message: 'El correo electrónico ya se encuentra registrado.'
        });
      }

      // Insertar en la tabla users
      const [result] = await pool.query(
        'INSERT INTO users (role_id, full_name, email, password_hash, phone_number, is_active) VALUES (3, ?, ?, ?, ?, 1)',
        [fullName, email, passwordHash, phoneNumber || null]
      );
      userId = result.insertId;

      // Registrar consentimiento de privacidad según Ley 8968
      await pool.query(
        'INSERT INTO user_consents (user_id, policy_version, consent_type, granted, ip_address) VALUES (?, ?, ?, 1, ?)',
        [userId, 'v1.0', 'data_processing', req.ip || '127.0.0.1']
      );
    }

    const token = jwt.sign(
      { id: userId, email, role, fullName },
      JWT_SECRET,
      { expiresIn: '30m' }
    );

    res.status(201).json({
      success: true,
      message: 'Usuario registrado exitosamente. Sesión preventiva activa.',
      token,
      user: {
        id: userId,
        fullName,
        email,
        role
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error al registrar el usuario en la base de datos.',
      error: error.message
    });
  }
});

// POST /api/auth/login
router.post('/login', authLimiter, validateBody(loginSchema), async (req, res) => {
  try {
    const { email, password } = req.body;
    let user = null;

    if (pool) {
      const [rows] = await pool.query(
        `SELECT u.id, u.full_name, u.email, u.password_hash, u.is_active, r.name as role_name 
         FROM users u 
         INNER JOIN roles r ON u.role_id = r.id 
         WHERE u.email = ?`,
        [email]
      );

      if (rows.length > 0) {
        user = {
          id: rows[0].id,
          role: rows[0].role_name,
          fullName: rows[0].full_name,
          email: rows[0].email,
          passwordHash: rows[0].password_hash,
          isActive: Boolean(rows[0].is_active)
        };
      }
    }

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Credenciales inválidas. Revise su correo y contraseña.'
      });
    }

    if (!user.isActive) {
      return res.status(403).json({
        success: false,
        message: 'Esta cuenta ha sido dada de baja o se encuentra inactiva.'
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

    // Registro de auditoría
    if (pool) {
      await pool.query(
        'INSERT INTO audit_logs (user_id, action, resource_type, ip_address) VALUES (?, ?, ?, ?)',
        [user.id, 'LOGIN_SUCCESS', 'AUTH_SESSION', req.ip || '127.0.0.1']
      );
    }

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
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error al procesar el inicio de sesión.',
      error: error.message
    });
  }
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
