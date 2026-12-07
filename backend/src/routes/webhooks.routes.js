const express = require('express');
const router = express.Router();
const { validateBody } = require('../middlewares/validator');
const webhooksController = require('../controllers/webhooks.controller');

// POST /api/webhooks/n8n-alert-trigger
router.post('/n8n-alert-trigger', validateBody(webhooksController.webhookAlertSchema), webhooksController.handleN8nAlertTrigger);

module.exports = router;
