const express = require('express');
const router = express.Router();
const { verifyToken } = require('../middlewares/authJwt');
const { roleGuard } = require('../middlewares/roleGuard');
const governanceController = require('../controllers/governance.controller');

// Políticas de gobernanza (MySQL)
router.get('/policies', governanceController.getPolicies);
router.post('/policies', verifyToken, roleGuard(['ROLE_ADMIN']), governanceController.createPolicy);

// Base de conocimiento RAG (MySQL)
router.get('/rag-documents', governanceController.getRagDocuments);

// Listado de usuarios para panel de administración (Exclusivo ADMIN)
router.get('/users', verifyToken, roleGuard(['ROLE_ADMIN']), governanceController.getAdminUsers);

// Bitácora de auditoría (Exclusivo AUDITOR y ADMIN)
router.get('/audit-logs', verifyToken, roleGuard(['ROLE_AUDITOR', 'ROLE_ADMIN']), governanceController.getAuditLogs);

// Gestión de solicitudes de baja Ley 8968 (Exclusivo ADMIN y AUDITOR)
router.get('/data-deletion-requests', verifyToken, roleGuard(['ROLE_ADMIN', 'ROLE_AUDITOR']), governanceController.getDataDeletionRequests);

module.exports = router;
