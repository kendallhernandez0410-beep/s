const { z } = require('zod');
const { WorkflowExecution, User, Role } = require('../models');
const { createNotification, listUserNotifications, markAsRead } = require('../services/notificationService');

const internalNotificationSchema = z.object({
  userId: z.number().nullable().optional(),
  title: z.string().min(3),
  message: z.string().min(3),
  type: z.string().optional(),
  severity: z.string().optional(),
  eventId: z.string().optional()
});

async function getExecutions(req, res) {
  try {
    const { workflowName, status } = req.query;
    const where = {};
    if (workflowName) where.workflowName = workflowName;
    if (status) where.status = status;

    const rows = await WorkflowExecution.findAll({
      where,
      order: [['created_at', 'DESC']],
      limit: 50
    });

    const summary = {
      total: rows.length,
      completed: rows.filter((r) => r.status === 'COMPLETED').length,
      failed: rows.filter((r) => r.status === 'FAILED').length,
      pending: rows.filter((r) => ['PENDING', 'RUNNING', 'RETRYING'].includes(r.status)).length
    };

    res.json({ success: true, summary, data: rows });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error al consultar ejecuciones de workflows.', error: error.message });
  }
}

async function retryExecution(req, res) {
  try {
    const exec = await WorkflowExecution.findByPk(Number(req.params.id));
    if (!exec) {
      return res.status(404).json({ success: false, message: 'Ejecución no encontrada.' });
    }
    exec.attempts = (exec.attempts || 1) + 1;
    exec.status = 'COMPLETED';
    exec.errorCode = null;
    exec.errorMessage = null;
    exec.finishedAt = new Date();
    await exec.save();

    res.json({ success: true, message: 'Reintento registrado.', data: exec });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error al reintentar ejecución.' });
  }
}

async function getMyNotifications(req, res) {
  try {
    const list = await listUserNotifications(req.user.id);
    res.json({ success: true, data: list });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error al consultar notificaciones.' });
  }
}

async function markNotificationRead(req, res) {
  try {
    const updated = await markAsRead(req.params.id, req.user.id);
    if (!updated) {
      return res.status(404).json({ success: false, message: 'Notificación no encontrada.' });
    }
    res.json({ success: true, data: updated });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error al actualizar notificación.' });
  }
}

async function createInternalNotification(req, res) {
  try {
    const created = await createNotification(req.body);
    res.status(201).json({ success: true, data: created });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error al crear notificación interna.' });
  }
}

async function getInternalUser(req, res) {
  try {
    const user = await User.findByPk(Number(req.params.id), {
      attributes: ['id', 'fullName', 'email', 'isActive'],
      include: [{ model: Role, as: 'role', attributes: ['name'] }]
    });
    if (!user) {
      return res.status(404).json({ success: false, message: 'Usuario no encontrado.' });
    }
    res.json({ success: true, data: user });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error al consultar usuario interno.' });
  }
}

module.exports = {
  internalNotificationSchema,
  getExecutions,
  retryExecution,
  getMyNotifications,
  markNotificationRead,
  createInternalNotification,
  getInternalUser
};
