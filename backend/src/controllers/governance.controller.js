const { AuditLog, User, UserConsent } = require('../models');

const policies = [
  {
    version: 'v1.0',
    title: 'Política Ética y Gobernanza SafeLink AI',
    status: 'PUBLICADA',
    publishedAt: '2026-11-01',
    guidelines: [
      { key: 'Transparencia', desc: 'Cada evaluación presenta indicadores claros y explicables para el ciudadano.' },
      { key: 'Sanitización PII', desc: 'Ningún dato identificable (cédula, tarjeta, teléfono) se transmite a modelos de IA sin anonimización previa.' },
      { key: 'Orientación Preventiva', desc: 'El sistema no emite veredictos categóricos sino probabilidades orientativas sin inducir pánico.' },
      { key: 'Cumplimiento Legal', desc: 'Alineado al marco de protección de datos de la Ley 8968 de Costa Rica y normativas PRODHAB.' }
    ]
  }
];

/**
 * Listar políticas de gobernanza
 */
async function getPolicies(req, res) {
  res.json({
    success: true,
    data: policies
  });
}

/**
 * Crear o publicar nueva política (Solo Administradores)
 */
async function createPolicy(req, res) {
  const { version, title, guidelines } = req.body;
  const newPolicy = {
    version,
    title,
    status: 'BORRADOR',
    guidelines: guidelines || [],
    publishedAt: new Date().toISOString()
  };
  policies.unshift(newPolicy);

  await AuditLog.create({
    userId: req.user ? req.user.id : null,
    action: 'GOVERNANCE_POLICY_CREATED',
    resourceType: 'POLICY',
    details: { version, title }
  });

  res.status(201).json({
    success: true,
    message: 'Nueva política de gobernanza registrada.',
    data: newPolicy
  });
}

/**
 * Bitácora de auditoría (Acceso restringido a ROLE_AUDITOR y ROLE_ADMIN)
 */
async function getAuditLogs(req, res) {
  try {
    const logs = await AuditLog.findAll({
      order: [['createdAt', 'DESC']],
      limit: 50,
      include: [{ model: User, as: 'user', attributes: ['id', 'fullName', 'email'] }]
    });

    res.json({
      success: true,
      total: logs.length,
      data: logs
    });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Error al consultar bitácora de auditoría.' });
  }
}

/**
 * Gestión de solicitudes de eliminación de datos Ley 8968 (Solo ROLE_ADMIN)
 */
async function getDataDeletionRequests(req, res) {
  try {
    const requests = await AuditLog.findAll({
      where: { action: 'DATA_DELETION_REQUESTED' },
      order: [['createdAt', 'DESC']],
      include: [{ model: User, as: 'user', attributes: ['id', 'fullName', 'email', 'isActive'] }]
    });

    res.json({
      success: true,
      total: requests.length,
      data: requests
    });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Error al consultar solicitudes de baja.' });
  }
}

module.exports = {
  getPolicies,
  createPolicy,
  getAuditLogs,
  getDataDeletionRequests
};
