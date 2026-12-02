const { AuditLog, User, Role, GovernancePolicy, RagDocument } = require('../models');

/**
 * Listar políticas de gobernanza desde MySQL (Sequelize)
 */
async function getPolicies(req, res) {
  try {
    const dbPolicies = await GovernancePolicy.findAll({
      order: [['created_at', 'DESC']]
    });

    const formatted = dbPolicies.map(p => ({
      id: p.id,
      version: p.version,
      title: p.title,
      content: p.content,
      status: p.isPublished ? 'PUBLICADA' : 'BORRADOR',
      publishedAt: p.publishedAt || p.get('created_at'),
      guidelines: p.ethicalGuidelines || {}
    }));

    res.json({
      success: true,
      data: formatted
    });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Error al consultar políticas de gobernanza.', error: err.message });
  }
}

/**
 * Crear o publicar nueva política en MySQL (Solo ROLE_ADMIN)
 */
async function createPolicy(req, res) {
  try {
    const { version, title, content, guidelines } = req.body;
    const newPolicy = await GovernancePolicy.create({
      version,
      title,
      content: content || 'Política de ética preventiva y privacidad de SafeLink AI.',
      ethicalGuidelines: guidelines || {},
      isPublished: false,
      createdBy: req.user ? req.user.id : null
    });

    await AuditLog.create({
      userId: req.user ? req.user.id : null,
      action: 'GOVERNANCE_POLICY_CREATED',
      resourceType: 'POLICY',
      resourceId: String(newPolicy.id),
      details: { version, title }
    });

    res.status(201).json({
      success: true,
      message: 'Nueva política de gobernanza registrada en MySQL.',
      data: newPolicy
    });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Error al crear la política.', error: err.message });
  }
}

/**
 * Listar documentos RAG de conocimiento costarricense desde MySQL
 */
async function getRagDocuments(req, res) {
  try {
    const docs = await RagDocument.findAll({
      where: { isActive: true },
      order: [['created_at', 'DESC']]
    });

    res.json({
      success: true,
      total: docs.length,
      data: docs.map(d => ({
        id: d.id,
        title: d.title,
        category: d.category,
        content: d.content,
        metadata: d.metadata,
        createdAt: d.get('created_at') || d.createdAt
      }))
    });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Error al consultar documentos RAG.', error: err.message });
  }
}

/**
 * Listado de usuarios y roles para panel administrativo (Solo ROLE_ADMIN)
 */
async function getAdminUsers(req, res) {
  try {
    const users = await User.findAll({
      attributes: ['id', 'fullName', 'email', 'phoneNumber', 'isActive', 'created_at'],
      include: [{ model: Role, as: 'role', attributes: ['name', 'description'] }],
      order: [['id', 'ASC']]
    });

    res.json({
      success: true,
      total: users.length,
      data: users.map(u => ({
        id: u.id,
        fullName: u.fullName,
        email: u.email,
        phoneNumber: u.phoneNumber,
        isActive: u.isActive,
        role: u.role ? u.role.name : 'ROLE_USER',
        createdAt: u.get('created_at') || u.createdAt
      }))
    });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Error al consultar usuarios.', error: err.message });
  }
}

/**
 * Bitácora de auditoría (Acceso restringido a ROLE_AUDITOR y ROLE_ADMIN)
 */
async function getAuditLogs(req, res) {
  try {
    const logs = await AuditLog.findAll({
      order: [['created_at', 'DESC']],
      limit: 50,
      include: [{ model: User, as: 'user', attributes: ['id', 'fullName', 'email'] }]
    });

    res.json({
      success: true,
      total: logs.length,
      data: logs.map(l => ({
        id: l.id,
        action: l.action,
        resourceType: l.resourceType,
        resourceId: l.resourceId,
        details: l.details,
        user: l.user ? { id: l.user.id, fullName: l.user.fullName, email: l.user.email } : null,
        createdAt: l.get('created_at') || l.createdAt
      }))
    });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Error al consultar bitácora de auditoría.', error: err.message });
  }
}

/**
 * Gestión de solicitudes de eliminación de datos Ley 8968 (Solo ROLE_ADMIN y ROLE_AUDITOR)
 */
async function getDataDeletionRequests(req, res) {
  try {
    const requests = await AuditLog.findAll({
      where: { action: 'DATA_DELETION_REQUESTED' },
      order: [['created_at', 'DESC']],
      include: [{ model: User, as: 'user', attributes: ['id', 'fullName', 'email', 'isActive'] }]
    });

    res.json({
      success: true,
      total: requests.length,
      data: requests.map(r => ({
        id: r.id,
        action: r.action,
        details: r.details,
        user: r.user ? {
          id: r.user.id,
          fullName: r.user.fullName,
          email: r.user.email,
          isActive: r.user.isActive
        } : null,
        createdAt: r.get('created_at') || r.createdAt
      }))
    });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Error al consultar solicitudes de baja.', error: err.message });
  }
}

module.exports = {
  getPolicies,
  createPolicy,
  getRagDocuments,
  getAdminUsers,
  getAuditLogs,
  getDataDeletionRequests
};
