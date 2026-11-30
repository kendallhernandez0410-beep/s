const express = require('express');
const router = express.Router();
const { verifyToken } = require('../middlewares/authJwt');
const { roleGuard } = require('../middlewares/roleGuard');

const policies = [
  {
    version: 'v1.0',
    title: 'Política Ética y Gobernanza SafeLink AI',
    status: 'PUBLICADA',
    publishedAt: '2026-11-01',
    guidelines: [
      { key: 'Transparencia', desc: 'Cada evaluación presenta indicadores claros y explicables para el ciudadano.' },
      { key: 'Sanitización PII', desc: 'Ningún dato identificable (cédula, tarjeta, teléfono) se transmite a modelos de IA sin anonimización.' },
      { key: 'Orientación Preventiva', desc: 'El sistema no emite veredictos categóricos sino probabilidades orientativas.' },
      { key: 'Cumplimiento Legal', desc: 'Alineado al marco de protección de datos de la Ley 8968 de Costa Rica.' }
    ]
  }
];

// GET /api/governance/policies (Público)
router.get('/policies', (req, res) => {
  res.json({
    success: true,
    data: policies
  });
});

// POST /api/governance/policies (Solo Admin)
router.post('/policies', verifyToken, roleGuard(['ROLE_ADMIN']), (req, res) => {
  const { version, title, guidelines } = req.body;
  const newPolicy = {
    version,
    title,
    status: 'BORRADOR',
    guidelines: guidelines || [],
    publishedAt: new Date().toISOString()
  };
  policies.unshift(newPolicy);
  res.status(201).json({
    success: true,
    message: 'Nueva política de gobernanza registrada.',
    data: newPolicy
  });
});

module.exports = router;
