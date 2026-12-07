const express = require('express');
const router = express.Router();
const multer = require('multer');
const { verifyToken, optionalToken } = require('../middlewares/authJwt');
const { validateBody } = require('../middlewares/validator');
const { analysisLimiter } = require('../middlewares/rateLimiter');
const analysisController = require('../controllers/analysis.controller');

// Multer en memoria para análisis forense seguro sin persistir archivos en disco
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 } // máx 5MB
});

// Métricas de dashboard
router.get('/dashboard-metrics', optionalToken, analysisController.getDashboardMetrics);

// Escaneo general y detección de estafas
router.post('/scan', analysisLimiter, optionalToken, validateBody(analysisController.scanSchema), analysisController.scan);

// Escaneo forense de comprobante SINPE
router.post('/scan-receipt', analysisLimiter, optionalToken, upload.single('receipt'), analysisController.scanReceipt);

// Historial de solicitudes
router.get('/history', optionalToken, analysisController.getHistory);
router.delete('/history/:id', verifyToken, analysisController.deleteHistoryItem);

module.exports = router;
