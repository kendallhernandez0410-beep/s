const express = require('express');
const router = express.Router();
const academyController = require('../controllers/academy.controller');

// Listar módulos y lecciones de la Academia desde MySQL
router.get('/modules', academyController.getModules);

// Detalle de una lección específica
router.get('/lessons/:id', academyController.getLessonById);

module.exports = router;
