const express = require('express');
const router = express.Router();
const { verifyToken } = require('../middlewares/authJwt');
const { roleGuard } = require('../middlewares/roleGuard');
const governanceController = require('../controllers/governance.controller');

// Políticas de gobernanza
router.get('/policies', governanceController.getPolicies);
router.post('/policies', verifyToken, roleGuard(['ROLE_ADMIN']), governanceController.createPolicy);

// Bitácora de auditoría (Exclusivo AUDITOR y ADMIN)
router.get('/audit-logs', verifyToken, roleGuard(['ROLE_AUDITOR', 'ROLE_ADMIN']), governanceController.getAuditLogs);

// Gestión y verificación de bajas de datos Ley 8968 (Exclusivo ADMIN)
router.get('/data-deletion-requests', verifyToken, roleGuard(['ROLE_ADMIN']), governanceController.getDataDeletionRequests);

module.exports = router;
