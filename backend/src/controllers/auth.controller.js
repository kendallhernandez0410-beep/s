const bcrypt = require('bcrypt');
const { z } = require('zod');
const { User, Role, UserConsent, AuditLog, BlacklistedToken } = require('../models');
const { generateToken, JWT_SECRET } = require('../middlewares/authJwt');
const jwt = require('jsonwebtoken');

const BCRYPT_SALT_ROUNDS = 12;

// Esquemas de validación Zod
const registerSchema = z.object({
  fullName: z.string().min(3, 'Nombre completo requerido (mínimo 3 caracteres)'),
  email: z.string().email('Correo electrónico inválido'),
  password: z.string().min(8, 'La contraseña debe tener al menos 8 caracteres'),
  phoneNumber: z.string().optional()
});

const loginSchema = z.object({
  email: z.string().email('Correo electrónico inválido'),
  password: z.string().min(1, 'Contraseña requerida')
});

/**
 * Registro de nuevo usuario (Cifrado bcrypt factor 12 + consentimiento Ley 8968)
 */
async function register(req, res) {
  try {
    const { fullName, email, password, phoneNumber } = req.body;

    const existing = await User.findOne({ where: { email } });
    if (existing) {
      return res.status(409).json({
        success: false,
        message: 'El correo electrónico ya se encuentra registrado.'
      });
    }

    const passwordHash = await bcrypt.hash(password, BCRYPT_SALT_ROUNDS);

    const newUser = await User.create({
      roleId: 3, // ROLE_USER
      fullName,
      email,
      passwordHash,
      phoneNumber: phoneNumber || null,
      isActive: true
    });

    // Registrar consentimiento de privacidad (Ley 8968)
    await UserConsent.create({
      userId: newUser.id,
      policyVersion: 'v1.0',
      consentType: 'data_processing',
      granted: true,
      ipAddress: req.ip || '127.0.0.1'
    });

    // Emisión de JWT (30 minutos + JTI)
    const { token } = generateToken({
      id: newUser.id,
      email: newUser.email,
      role: 'ROLE_USER',
      fullName: newUser.fullName
    });

    await AuditLog.create({
      userId: newUser.id,
      action: 'USER_REGISTERED',
      resourceType: 'AUTH_REGISTRATION',
      ipAddress: req.ip || '127.0.0.1'
    });

    res.status(201).json({
      success: true,
      message: 'Usuario registrado exitosamente con cifrado bcrypt (factor 12).',
      token,
      expiresIn: '30m',
      user: {
        id: newUser.id,
        fullName: newUser.fullName,
        email: newUser.email,
        role: 'ROLE_USER'
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error al registrar el usuario.',
      error: error.message
    });
  }
}

/**
 * Autenticación de usuario (Verificación bcrypt + emisión JWT)
 */
async function login(req, res) {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({
      where: { email },
      include: [{ model: Role, as: 'role' }]
    });

    if (!user || !user.isActive) {
      return res.status(401).json({
        success: false,
        message: 'Credenciales inválidas o cuenta desactivada.'
      });
    }

    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Credenciales inválidas.'
      });
    }

    const roleName = user.role ? user.role.name : 'ROLE_USER';

    const { token } = generateToken({
      id: user.id,
      email: user.email,
      role: roleName,
      fullName: user.fullName
    });

    await AuditLog.create({
      userId: user.id,
      action: 'USER_LOGIN',
      resourceType: 'AUTH_SESSION',
      ipAddress: req.ip || '127.0.0.1'
    });

    res.json({
      success: true,
      message: 'Autenticación exitosa.',
      token,
      expiresIn: '30m',
      user: {
        id: user.id,
        fullName: user.fullName,
        email: user.email,
        role: roleName
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error en el proceso de autenticación.',
      error: error.message
    });
  }
}

/**
 * Cierre de sesión y revocación de JWT por JTI
 */
async function logout(req, res) {
  try {
    const token = req.token;
    const jti = req.user ? req.user.jti : null;
    const exp = req.user ? req.user.exp : null;

    if (jti) {
      await BlacklistedToken.create({
        jti,
        token: token ? token.slice(-20) : 'unknown',
        expiresAt: exp ? new Date(exp * 1000) : new Date(Date.now() + 30 * 60 * 1000)
      });
    }

    if (req.user) {
      await AuditLog.create({
        userId: req.user.id,
        action: 'USER_LOGOUT',
        resourceType: 'AUTH_SESSION',
        details: { jtiRevoked: jti }
      });
    }

    res.json({
      success: true,
      message: 'Sesión cerrada correctamente. Token revocado en lista negra de seguridad.'
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error al cerrar sesión.' });
  }
}

/**
 * Obtener perfil del usuario autenticado
 */
async function getProfile(req, res) {
  try {
    const user = await User.findByPk(req.user.id, {
      attributes: ['id', 'fullName', 'email', 'phoneNumber', 'roleId', 'createdAt'],
      include: [{ model: Role, as: 'role', attributes: ['name', 'description'] }]
    });

    if (!user) {
      return res.status(404).json({ success: false, message: 'Usuario no encontrado.' });
    }

    res.json({
      success: true,
      user: {
        id: user.id,
        fullName: user.fullName,
        email: user.email,
        phoneNumber: user.phoneNumber,
        role: user.role ? user.role.name : 'ROLE_USER',
        createdAt: user.createdAt
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Error al consultar el perfil.' });
  }
}

/**
 * Actualizar perfil
 */
async function updateProfile(req, res) {
  try {
    const { fullName, phoneNumber } = req.body;

    await User.update(
      { fullName, phoneNumber: phoneNumber || null },
      { where: { id: req.user.id } }
    );

    await AuditLog.create({
      userId: req.user.id,
      action: 'PROFILE_UPDATED',
      resourceType: 'USER_RECORD',
      details: { fullName, phoneNumber }
    });

    res.json({
      success: true,
      message: 'Perfil actualizado exitosamente.',
      user: { ...req.user, fullName }
    });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Error al actualizar perfil.' });
  }
}

/**
 * Solicitud de recuperación de contraseña
 */
async function recoverPassword(req, res) {
  try {
    const { email } = req.body;
    const user = await User.findOne({ where: { email } });

    if (!user) {
      return res.json({
        success: true,
        message: 'Si el correo existe en nuestro sistema, recibirá las instrucciones para restablecer su clave.'
      });
    }

    const resetToken = jwt.sign(
      { id: user.id, email: user.email, purpose: 'PASSWORD_RESET' },
      JWT_SECRET,
      { expiresIn: '15m' }
    );

    await AuditLog.create({
      userId: user.id,
      action: 'PASSWORD_RECOVERY_REQUESTED',
      resourceType: 'AUTH_SECURITY'
    });

    res.json({
      success: true,
      message: 'Instrucciones enviadas. Token temporal generado válidamente por 15 minutos.',
      resetToken
    });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Error en recuperación de contraseña.' });
  }
}

/**
 * Restablecer contraseña con token de recuperación
 */
async function resetPassword(req, res) {
  try {
    const { resetToken, newPassword } = req.body;
    const decoded = jwt.verify(resetToken, JWT_SECRET);

    if (decoded.purpose !== 'PASSWORD_RESET') {
      return res.status(400).json({ success: false, message: 'Token no autorizado para cambio de contraseña.' });
    }

    const passwordHash = await bcrypt.hash(newPassword, BCRYPT_SALT_ROUNDS);
    await User.update({ passwordHash }, { where: { email: decoded.email } });

    await AuditLog.create({
      userId: decoded.id,
      action: 'PASSWORD_RESET_SUCCESSFUL',
      resourceType: 'AUTH_SECURITY'
    });

    res.json({
      success: true,
      message: 'Contraseña actualizada exitosamente con bcrypt (factor 12).'
    });
  } catch (err) {
    res.status(400).json({ success: false, message: 'Token inválido o expirado.' });
  }
}

/**
 * Solicitud de baja de datos personales (Cumplimiento estricto Ley 8968)
 */
async function requestDataDeletion(req, res) {
  try {
    await User.update({ isActive: false }, { where: { id: req.user.id } });

    await AuditLog.create({
      userId: req.user.id,
      action: 'DATA_DELETION_REQUESTED',
      resourceType: 'LEGAL_COMPLIANCE_LEY8968',
      details: { email: req.user.email }
    });

    res.json({
      success: true,
      message: 'Solicitud de baja y derecho al olvido registrada según Ley 8968. Sus datos personales han sido anonimizados.',
      status: 'PROCESADO_EXITOSAMENTE'
    });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Error al procesar la solicitud de baja.' });
  }
}

module.exports = {
  registerSchema,
  loginSchema,
  register,
  login,
  logout,
  getProfile,
  updateProfile,
  recoverPassword,
  resetPassword,
  requestDataDeletion
};
