const crypto = require('crypto');
const { WorkflowExecution } = require('../models');
const { createNotification } = require('./notificationService');

const WORKFLOW_URLS = {
  ONBOARDING: () => (process.env.N8N_WEBHOOK_ONBOARDING || 'http://localhost:5678/webhook/safelink-onboarding').trim(),
  SECURITY_ALERT: () => (process.env.N8N_WEBHOOK_SECURITY_ALERT || 'http://localhost:5678/webhook/safelink-security-alerts').trim(),
  DATA_DELETION: () => (process.env.N8N_WEBHOOK_DATA_DELETION || 'http://localhost:5678/webhook/safelink-data-deletion').trim()
};

function isN8nEnabled() {
  return (process.env.N8N_ENABLED || 'true').toLowerCase() !== 'false';
}

async function dispatchWorkflow({ workflowKey, payload, entityType = null, entityId = null, fallbackNotification = null }) {
  const eventId = payload.eventId || `${workflowKey.toLowerCase()}_${crypto.randomUUID()}`;
  const workflowName = `SafeLink – ${workflowKey}`;

  let execution = null;
  try {
    const existing = await WorkflowExecution.findOne({ where: { eventId } });
    if (existing) {
      return { deduplicated: true, execution: existing };
    }
    execution = await WorkflowExecution.create({
      workflowName,
      eventId,
      status: 'RUNNING',
      attempts: 1,
      entityType,
      entityId: entityId !== null && entityId !== undefined ? String(entityId) : null,
      startedAt: new Date()
    });
  } catch {
    // Si MySQL no está disponible, continuar sin bloquear flujo principal
  }

  if (fallbackNotification) {
    await createNotification({ ...fallbackNotification, eventId });
  }

  if (!isN8nEnabled() || process.env.NODE_ENV === 'test') {
    if (execution) {
      execution.status = 'COMPLETED';
      execution.finishedAt = new Date();
      await execution.save().catch(() => {});
    }
    return { dispatched: false, reason: 'N8N_DISABLED_OR_TEST', eventId, execution };
  }

  const targetUrl = WORKFLOW_URLS[workflowKey]?.();
  if (!targetUrl) {
    if (execution) {
      execution.status = 'FAILED';
      execution.errorCode = 'MISSING_WEBHOOK_URL';
      execution.errorMessage = 'URL de webhook n8n no configurada.';
      execution.finishedAt = new Date();
      await execution.save().catch(() => {});
    }
    return { dispatched: false, reason: 'MISSING_WEBHOOK_URL', eventId };
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 3500);

  try {
    const res = await fetch(targetUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-n8n-secret': (process.env.N8N_WEBHOOK_SECRET || '').trim()
      },
      body: JSON.stringify({ ...payload, eventId }),
      signal: controller.signal
    });

    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }

    if (execution) {
      execution.status = 'COMPLETED';
      execution.finishedAt = new Date();
      await execution.save().catch(() => {});
    }
    return { dispatched: true, eventId, execution };
  } catch (err) {
    if (execution) {
      execution.status = 'FAILED';
      execution.errorCode = 'N8N_UNREACHABLE';
      execution.errorMessage = String(err.message || 'Error de conexión con n8n').slice(0, 240);
      execution.finishedAt = new Date();
      await execution.save().catch(() => {});
    }
    return { dispatched: false, reason: err.message, eventId };
  } finally {
    clearTimeout(timeoutId);
  }
}

module.exports = {
  dispatchWorkflow,
  WORKFLOW_URLS
};
