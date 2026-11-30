const express = require('express');
const router = express.Router();
const { verifyToken } = require('../middlewares/authJwt');
const { roleGuard } = require('../middlewares/roleGuard');

// Base de reportes ciudadanos
const citizenReports = [
  {
    id: 1,
    incidentType: 'Falso Comprobante SINPE',
    suspectEntity: 'Comprador Marketplace (+506 6123-****)',
    scamEvidence: 'Enviaron captura de pantalla con tipografía recortada diciendo que ya habían transferido ¢60,000 colones.',
    status: 'CONFIRMADO',
    lossAmountCrc: 0,
    createdAt: '2026-11-20T10:15:00Z'
  },
  {
    id: 2,
    incidentType: 'SMS Hacienda Bloqueo de Cuentas',
    suspectEntity: 'SMS de número corto no oficial',
    scamEvidence: 'Mensaje diciendo que por resolución fiscal se requiere entrar a hacienda-cr-multas.online para no embargar cuenta.',
    status: 'EN_REVISION',
    lossAmountCrc: 0,
    createdAt: '2026-11-25T14:30:00Z'
  }
];

// GET /api/reports (Público / Comunitario)
router.get('/', (req, res) => {
  res.json({
    success: true,
    data: citizenReports
  });
});

// POST /api/reports (Envío de nuevo reporte ciudadano)
router.post('/', (req, res) => {
  const { incidentType, suspectEntity, scamEvidence, lossAmountCrc, reporterContact } = req.body;
  const newReport = {
    id: citizenReports.length + 1,
    incidentType: incidentType || 'Amenaza digital no especificada',
    suspectEntity: suspectEntity || 'Desconocido',
    scamEvidence: scamEvidence || '',
    lossAmountCrc: Number(lossAmountCrc) || 0,
    status: 'RECIBIDO',
    createdAt: new Date().toISOString()
  };
  citizenReports.unshift(newReport);

  res.status(201).json({
    success: true,
    message: 'Reporte preventivo recibido. Nuestro equipo de analistas y agentes evaluará los indicadores.',
    data: newReport
  });
});

// PATCH /api/reports/:id/status (Solo Analistas y Admin)
router.patch('/:id/status', verifyToken, roleGuard(['ROLE_ADMIN', 'ROLE_SECURITY_ANALYST']), (req, res) => {
  const { id } = req.params;
  const { status } = req.body;
  const report = citizenReports.find(r => r.id === Number(id));

  if (!report) {
    return res.status(404).json({ success: false, message: 'Reporte no encontrado' });
  }

  report.status = status;
  res.json({
    success: true,
    message: 'Estado del reporte actualizado.',
    data: report
  });
});

module.exports = router;
