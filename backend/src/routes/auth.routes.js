const express = require('express');
const router = express.Router();
const { validateBody } = require('../middlewares/validator');
const { authLimiter } = require('../middlewares/rateLimiter');
const { verifyToken } = require('../middlewares/authJwt');
const authController = require('../controllers/auth.controller');

// Rutas de autenticación y registro
router.post('/register', authLimiter, validateBody(authController.registerSchema), authController.register);
router.post('/login', authLimiter, validateBody(authController.loginSchema), authController.login);
router.post('/logout', verifyToken, authController.logout);

// Perfil de usuario
router.get('/profile', verifyToken, authController.getProfile);
router.put('/profile', verifyToken, validateBody(authController.updateProfileSchema), authController.updateProfile);

// Recuperación de contraseñas
router.post('/recover-password', authLimiter, validateBody(authController.recoverPasswordSchema), authController.recoverPassword);
router.post('/reset-password', authLimiter, validateBody(authController.resetPasswordSchema), authController.resetPassword);

// Cumplimiento Ley 8968 - Protección de la Persona frente al Tratamiento de sus Datos
router.post('/request-data-deletion', verifyToken, authController.requestDataDeletion);

module.exports = router;
