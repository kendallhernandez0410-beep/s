const { z } = require('zod');
const { AuditLog, User, Role, GovernancePolicy, RagDocument } = require('../models');
const { store, isDbUnavailableError, nextId, addAuditLog } = require('../services/demoStore');

const createPolicySchema = z.object({
  version: z.string().min(2, 'Versión requerida (ej: v1.1)'),
  title: z.string().min(4, 'Título de la política requerido'),
  content: z.string().min(10, 'Contenido de la política requerido'),
  guidelines: z.record(z.any()).optional()
});

const createRagSchema = z.object({
  title: z.string().min(4, 'Título del documento RAG requerido'),
  category: z.string().min(2, 'Categoría requerida'),
  content: z.string().min(10, 'Contenido requerido'),
  metadata: z.record(z.any()).optional()
});

const updateUserStatusSchema = z.object({
  isActive: z.boolean().optional(),
  role: z.enum(['ROLE_ADMIN', 'ROLE_SECURITY_ANALYST', 'ROLE_USER', 'ROLE_AUDITOR']).optional()
});

/**
 * Listar políticas de gobernanza desde MySQL (o Modo Demo)
 */
async function getPolicies(req, res) {
  try {
    try {
      const dbPolicies = await GovernancePolicy.findAll({
        order: [['created_at', 'DESC']]
      });

      const formatted = dbPolicies.map((p) => ({
        id: p.id,
        version: p.version,
        title: p.title,
        content: p.content,
        status: p.isPublished ? 'PUBLICADA' : 'BORRADOR',
        publishedAt: p.publishedAt || p.get('created_at'),
        guidelines: p.ethicalGuidelines || {}
      }));

      return res.json({ success: true, data: formatted });
    } catch (dbErr) {
      if (!isDbUnavailableError(dbErr)) throw dbErr;

      const formatted = store.governancePolicies.map((p) => ({
        id: p.id,
        version: p.version,
        title: p.title,
        content: p.content,
        status: p.isPublished ? 'PUBLICADA' : 'BORRADOR',
        publishedAt: p.publishedAt || p.createdAt,
        guidelines: p.ethicalGuidelines || {}
      }));
      return res.json({ success: true, data: formatted });
    }
  } catch (err) {
    res.status(500).json({ success: false, message: 'Error al consultar políticas de gobernanza.', error: err.message });
  }
}

/**
 * Crear nueva política (Solo ROLE_ADMIN)
 */
async function createPolicy(req, res) {
  try {
    const { version, title, content, guidelines } = req.body;

    try {
      const existing = await GovernancePolicy.findOne({ where: { version: version.trim() } });
      if (existing) {
        return res.status(409).json({ success: false, message: `La versión ${version} ya existe.` });
      }

      const newPolicy = await GovernancePolicy.create({
        version: version.trim(),
        title: title.trim(),
        content: content.trim(),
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

      return res.status(201).json({
        success: true,
        message: 'Nueva política de gobernanza registrada en MySQL.',
        data: {
          id: newPolicy.id,
          version: newPolicy.version,
          title: newPolicy.title,
          content: newPolicy.content,
          status: 'BORRADOR'
        }
      });
    } catch (dbErr) {
      if (!isDbUnavailableError(dbErr)) throw dbErr;

      if (store.governancePolicies.some((p) => p.version === version.trim())) {
        return res.status(409).json({ success: false, message: `La versión ${version} ya existe.` });
      }

      const newPolicy = {
        id: nextId(store.governancePolicies),
        version: version.trim(),
        title: title.trim(),
        content: content.trim(),
        ethicalGuidelines: guidelines || {},
        isPublished: false,
        publishedAt: null,
        createdAt: new Date().toISOString()
      };
      store.governancePolicies.unshift(newPolicy);
      addAuditLog({
        userId: req.user ? req.user.id : null,
        action: 'GOVERNANCE_POLICY_CREATED',
        resourceType: 'POLICY',
        resourceId: newPolicy.id,
        details: { version, title }
      });

      return res.status(201).json({
        success: true,
        message: 'Nueva política de gobernanza registrada (Modo Demo).',
        data: { ...newPolicy, status: 'BORRADOR' }
      });
    }
  } catch (err) {
    res.status(500).json({ success: false, message: 'Error al crear la política.', error: err.message });
  }
}

/**
 * Publicar política de gobernanza (Solo ROLE_ADMIN)
 */
async function publishPolicy(req, res) {
  try {
    const id = Number(req.params.id);

    try {
      const policy = await GovernancePolicy.findByPk(id);
      if (!policy) {
        return res.status(404).json({ success: false, message: 'Política no encontrada.' });
      }
      policy.isPublished = true;
      policy.publishedAt = new Date();
      await policy.save();

      await AuditLog.create({
        userId: req.user ? req.user.id : null,
        action: 'GOVERNANCE_POLICY_PUBLISHED',
        resourceType: 'POLICY',
        resourceId: String(policy.id),
        details: { version: policy.version }
      });

      return res.json({ success: true, message: 'Política publicada oficialmente.', data: policy });
    } catch (dbErr) {
      if (!isDbUnavailableError(dbErr)) throw dbErr;

      const policy = store.governancePolicies.find((p) => p.id === id);
      if (!policy) {
        return res.status(404).json({ success: false, message: 'Política no encontrada.' });
      }
      policy.isPublished = true;
      policy.publishedAt = new Date().toISOString();
      addAuditLog({
        userId: req.user ? req.user.id : null,
        action: 'GOVERNANCE_POLICY_PUBLISHED',
        resourceType: 'POLICY',
        resourceId: policy.id,
        details: { version: policy.version }
      });

      return res.json({ success: true, message: 'Política publicada (Modo Demo).', data: { ...policy, status: 'PUBLICADA' } });
    }
  } catch (err) {
    res.status(500).json({ success: false, message: 'Error al publicar la política.' });
  }
}

/**
 * Listar documentos RAG de conocimiento costarricense
 */
async function getRagDocuments(req, res) {
  try {
    try {
      const docs = await RagDocument.findAll({
        where: { isActive: true },
        order: [['created_at', 'DESC']]
      });

      return res.json({
        success: true,
        total: docs.length,
        data: docs.map((d) => ({
          id: d.id,
          title: d.title,
          category: d.category,
          content: d.content,
          metadata: d.metadata,
          createdAt: d.get('created_at') || d.createdAt
        }))
      });
    } catch (dbErr) {
      if (!isDbUnavailableError(dbErr)) throw dbErr;

      const activeDocs = store.ragDocuments.filter((d) => d.isActive);
      return res.json({ success: true, total: activeDocs.length, data: activeDocs });
    }
  } catch (err) {
    res.status(500).json({ success: false, message: 'Error al consultar documentos RAG.', error: err.message });
  }
}

/**
 * Agregar documento RAG de conocimiento (Solo ROLE_ADMIN y ROLE_SECURITY_ANALYST)
 */
async function createRagDocument(req, res) {
  try {
    const { title, category, content, metadata } = req.body;

    try {
      const doc = await RagDocument.create({
        title: title.trim(),
        category: category.trim().toUpperCase(),
        content: content.trim(),
        metadata: metadata || { region: 'CR' },
        isActive: true
      });

      await AuditLog.create({
        userId: req.user ? req.user.id : null,
        action: 'RAG_DOCUMENT_CREATED',
        resourceType: 'RAG_DOCUMENT',
        resourceId: String(doc.id),
        details: { title, category }
      });

      return res.status(201).json({ success: true, message: 'Documento RAG guardado en MySQL.', data: doc });
    } catch (dbErr) {
      if (!isDbUnavailableError(dbErr)) throw dbErr;

      const doc = {
        id: nextId(store.ragDocuments),
        title: title.trim(),
        category: category.trim().toUpperCase(),
        content: content.trim(),
        metadata: metadata || { region: 'CR' },
        isActive: true,
        createdAt: new Date().toISOString()
      };
      store.ragDocuments.unshift(doc);
      addAuditLog({
        userId: req.user ? req.user.id : null,
        action: 'RAG_DOCUMENT_CREATED',
        resourceType: 'RAG_DOCUMENT',
        resourceId: doc.id,
        details: { title, category }
      });

      return res.status(201).json({ success: true, message: 'Documento RAG guardado (Modo Demo).', data: doc });
    }
  } catch (err) {
    res.status(500).json({ success: false, message: 'Error al guardar documento RAG.', error: err.message });
  }
}

/**
 * Listado de usuarios y roles para panel administrativo (Solo ROLE_ADMIN)
 */
async function getAdminUsers(req, res) {
  try {
    try {
      const users = await User.findAll({
        attributes: ['id', 'fullName', 'email', 'phoneNumber', 'isActive', 'created_at'],
        include: [{ model: Role, as: 'role', attributes: ['name', 'description'] }],
        order: [['id', 'ASC']]
      });

      return res.json({
        success: true,
        total: users.length,
        data: users.map((u) => ({
          id: u.id,
          fullName: u.fullName,
          email: u.email,
          phoneNumber: u.phoneNumber,
          isActive: u.isActive,
          role: u.role ? u.role.name : 'ROLE_USER',
          createdAt: u.get('created_at') || u.createdAt
        }))
      });
    } catch (dbErr) {
      if (!isDbUnavailableError(dbErr)) throw dbErr;

      return res.json({
        success: true,
        total: store.users.length,
        data: store.users.map((u) => ({
          id: u.id,
          fullName: u.fullName,
          email: u.email,
          phoneNumber: u.phoneNumber,
          isActive: u.isActive,
          role: u.role,
          createdAt: u.createdAt
        }))
      });
    }
  } catch (err) {
    res.status(500).json({ success: false, message: 'Error al consultar usuarios.', error: err.message });
  }
}

/**
 * Actualizar estado o rol de usuario (Solo ROLE_ADMIN)
 */
async function updateUserAdmin(req, res) {
  try {
    const id = Number(req.params.id);
    const { isActive, role } = req.body;

    try {
      const user = await User.findByPk(id, { include: [{ model: Role, as: 'role' }] });
      if (!user) {
        return res.status(404).json({ success: false, message: 'Usuario no encontrado.' });
      }

      if (typeof isActive === 'boolean') user.isActive = isActive;
      if (role) {
        const targetRole = await Role.findOne({ where: { name: role } });
        if (targetRole) user.roleId = targetRole.id;
      }
      await user.save();

      await AuditLog.create({
        userId: req.user ? req.user.id : null,
        action: 'ADMIN_USER_UPDATED',
        resourceType: 'USER',
        resourceId: String(id),
        details: { isActive, role }
      });

      return res.json({ success: true, message: 'Usuario actualizado en MySQL.' });
    } catch (dbErr) {
      if (!isDbUnavailableError(dbErr)) throw dbErr;

      const user = store.users.find((u) => u.id === id);
      if (!user) {
        return res.status(404).json({ success: false, message: 'Usuario no encontrado.' });
      }
      if (typeof isActive === 'boolean') user.isActive = isActive;
      if (role) {
        user.role = role;
        const foundRole = store.roles.find((r) => r.name === role);
        if (foundRole) user.roleId = foundRole.id;
      }
      addAuditLog({
        userId: req.user ? req.user.id : null,
        action: 'ADMIN_USER_UPDATED',
        resourceType: 'USER',
        resourceId: id,
        details: { isActive, role }
      });

      return res.json({ success: true, message: 'Usuario actualizado (Modo Demo).' });
    }
  } catch (err) {
    res.status(500).json({ success: false, message: 'Error al actualizar usuario.' });
  }
}

/**
 * Bitácora de auditoría (Acceso restringido a ROLE_AUDITOR y ROLE_ADMIN)
 */
async function getAuditLogs(req, res) {
  try {
    try {
      const logs = await AuditLog.findAll({
        order: [['created_at', 'DESC']],
        limit: 50,
        include: [{ model: User, as: 'user', attributes: ['id', 'fullName', 'email'] }]
      });

      return res.json({
        success: true,
        total: logs.length,
        data: logs.map((l) => ({
          id: l.id,
          action: l.action,
          resourceType: l.resourceType,
          resourceId: l.resourceId,
          details: l.details,
          user: l.user ? { id: l.user.id, fullName: l.user.fullName, email: l.user.email } : null,
          createdAt: l.get('created_at') || l.createdAt
        }))
      });
    } catch (dbErr) {
      if (!isDbUnavailableError(dbErr)) throw dbErr;

      return res.json({
        success: true,
        total: store.auditLogs.length,
        data: store.auditLogs.slice(0, 50).map((l) => {
          const u = l.userId ? store.users.find((usr) => usr.id === l.userId) : null;
          return {
            ...l,
            user: u ? { id: u.id, fullName: u.fullName, email: u.email } : null
          };
        })
      });
    }
  } catch (err) {
    res.status(500).json({ success: false, message: 'Error al consultar bitácora de auditoría.', error: err.message });
  }
}

/**
 * Gestión de solicitudes de eliminación de datos Ley 8968 (Solo ROLE_ADMIN y ROLE_AUDITOR)
 */
async function getDataDeletionRequests(req, res) {
  try {
    try {
      const requests = await AuditLog.findAll({
        where: { action: 'DATA_DELETION_REQUESTED' },
        order: [['created_at', 'DESC']],
        include: [{ model: User, as: 'user', attributes: ['id', 'fullName', 'email', 'isActive'] }]
      });

      return res.json({
        success: true,
        total: requests.length,
        data: requests.map((r) => ({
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
    } catch (dbErr) {
      if (!isDbUnavailableError(dbErr)) throw dbErr;

      const requests = store.auditLogs
        .filter((l) => l.action === 'DATA_DELETION_REQUESTED')
        .map((r) => {
          const u = r.userId ? store.users.find((usr) => usr.id === r.userId) : null;
          return {
            id: r.id,
            action: r.action,
            details: r.details,
            user: u ? { id: u.id, fullName: u.fullName, email: u.email, isActive: u.isActive } : null,
            createdAt: r.createdAt
          };
        });

      return res.json({ success: true, total: requests.length, data: requests });
    }
  } catch (err) {
    res.status(500).json({ success: false, message: 'Error al consultar solicitudes de baja.', error: err.message });
  }
}

module.exports = {
  createPolicySchema,
  createRagSchema,
  updateUserStatusSchema,
  getPolicies,
  createPolicy,
  publishPolicy,
  getRagDocuments,
  createRagDocument,
  getAdminUsers,
  updateUserAdmin,
  getAuditLogs,
  getDataDeletionRequests
};
