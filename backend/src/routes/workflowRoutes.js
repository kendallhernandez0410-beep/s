const express = require('express');
const router = express.Router();
const { verifyToken } = require('../middlewares/authJwt');
const { roleGuard } = require('../middlewares/roleGuard');
const { validateBody } = require('../middlewares/validator');
const { workflowAuthMiddleware } = require('../middlewares/workflowAuthMiddleware');
const workflowController = require('../controllers/workflowController');

// Panel administrativo de Automatizaciones (Admin / Auditor)
router.get('/executions', verifyToken, roleGuard(['ROLE_ADMIN', 'ROLE_AUDITOR']), workflowController.getExecutions);
router.post('/executions/:id/retry', verifyToken, roleGuard(['ROLE_ADMIN']), workflowController.retryExecution);

// Centro de Notificaciones de Usuario
router.get('/notifications', verifyToken, workflowController.getMyNotifications);
router.patch('/notifications/:id/read', verifyToken, workflowController.markNotificationRead);

// Endpoints internos protegidos para n8n
router.post('/internal/notifications', workflowAuthMiddleware, validateBody(workflowController.internalNotificationSchema), workflowController.createInternalNotification);
router.get('/internal/users/:id', workflowAuthMiddleware, workflowController.getInternalUser);

module.exports = router;
