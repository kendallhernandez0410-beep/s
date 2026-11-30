const express = require('express');
const router = express.Router();
const multer = require('multer');
const { optionalToken } = require('../middlewares/authJwt');
const { analysisLimiter } = require('../middlewares/rateLimiter');
const { redactPII } = require('../utils/piiRedactor');

// Importar los agentes especializados
const { analyzeLink } = require('../services/agents/linkGuard');
const { analyzeMail } = require('../services/agents/mailGuard');
const { analyzeScamText } = require('../services/agents/scamGuard');
const { analyzeReceipt } = require('../services/agents/visionGuard');
const { analyzeJobOffer } = require('../services/agents/offerGuard');

// Multer en memoria para análisis forense seguro sin persistir archivos en disco
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 } // máx 5MB
});

// Historial en memoria para fallback / demo
const analysisStore = [];

// POST /api/analysis/scan
router.post('/scan', analysisLimiter, optionalToken, async (req, res) => {
  try {
    const { type, content, channel, extra } = req.body;

    if (!type || !content) {
      return res.status(400).json({
        success: false,
        message: 'Debe especificar el tipo de análisis y el contenido a verificar.'
      });
    }

    const sanitizedContent = redactPII(content);
    let agentResult = null;

    switch (type) {
      case 'URL':
        agentResult = await analyzeLink({ url: content });
        break;
      case 'EMAIL':
        agentResult = await analyzeMail({
          from: extra?.from || '',
          subject: extra?.subject || '',
          body: sanitizedContent
        });
        break;
      case 'TEXT_MESSAGE':
        agentResult = await analyzeScamText({
          messageText: sanitizedContent,
          channel: channel || 'WHATSAPP'
        });
        break;
      case 'JOB_OFFER':
        agentResult = await analyzeJobOffer({
          offerText: sanitizedContent,
          companyName: extra?.companyName || ''
        });
        break;
      default:
        agentResult = await analyzeScamText({ messageText: sanitizedContent });
    }

    const report = {
      id: `ANL-${Date.now()}`,
      userId: req.user ? req.user.id : null,
      targetType: type,
      redactedInput: sanitizedContent.length > 200 ? sanitizedContent.slice(0, 200) + '...' : sanitizedContent,
      riskScore: agentResult.riskScore,
      verdict: agentResult.verdict,
      summary: agentResult.recommendation,
      indicators: agentResult.findings,
      agentUsed: agentResult.displayName,
      createdAt: new Date().toISOString()
    };

    analysisStore.unshift(report);

    res.json({
      success: true,
      message: 'Análisis preventivo completado con éxito.',
      data: report
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Ocurrió un error al procesar el análisis de seguridad.',
      error: error.message
    });
  }
});

// POST /api/analysis/scan-receipt (VisionGuard OCR con Multer)
router.post('/scan-receipt', analysisLimiter, optionalToken, upload.single('receipt'), async (req, res) => {
  try {
    const file = req.file;
    const simulatedText = req.body.simulatedText || '';

    const agentResult = await analyzeReceipt({
      fileBuffer: file ? file.buffer : null,
      fileName: file ? file.originalname : 'captura-sinpe.jpg',
      simulatedText
    });

    const report = {
      id: `ANL-IMG-${Date.now()}`,
      userId: req.user ? req.user.id : null,
      targetType: 'IMAGE_RECEIPT',
      redactedInput: file ? file.originalname : 'Comprobante SINPE Móvil adjunto',
      riskScore: agentResult.riskScore,
      verdict: agentResult.verdict,
      summary: agentResult.recommendation,
      indicators: agentResult.findings,
      agentUsed: agentResult.displayName,
      forensicChecks: agentResult.forensicChecks,
      createdAt: new Date().toISOString()
    };

    analysisStore.unshift(report);

    res.json({
      success: true,
      message: 'Inspección forense de comprobante realizada.',
      data: report
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'No se pudo procesar la imagen del comprobante.',
      error: error.message
    });
  }
});

// GET /api/analysis/history
router.get('/history', optionalToken, (req, res) => {
  const userResults = req.user
    ? analysisStore.filter(a => a.userId === req.user.id || !a.userId)
    : analysisStore.slice(0, 10);

  res.json({
    success: true,
    data: userResults
  });
});

module.exports = router;
