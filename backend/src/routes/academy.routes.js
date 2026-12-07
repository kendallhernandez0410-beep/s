const express = require('express');
const router = express.Router();
const { verifyToken } = require('../middlewares/authJwt');
const { validateBody } = require('../middlewares/validator');
const academyController = require('../controllers/academy.controller');

// Listar módulos y lecciones de la Academia desde MySQL
router.get('/modules', academyController.getModules);

// Detalle de una lección específica
router.get('/lessons/:id', academyController.getLessonById);

// Progreso del usuario autenticado
router.get('/progress', verifyToken, academyController.getUserProgress);
router.post('/lessons/:id/complete', verifyToken, validateBody(academyController.completeLessonSchema), academyController.completeLesson);

module.exports = router;
