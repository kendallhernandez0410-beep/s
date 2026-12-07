/**
 * Middleware de autenticación entre servicios (n8n -> Backend SafeLink)
 */
function workflowAuthMiddleware(req, res, next) {
  const expectedToken = (process.env.WORKFLOW_SERVICE_TOKEN || process.env.N8N_WEBHOOK_SECRET || 'safelink_internal_workflow_token').trim();
  const incomingToken = String(req.headers['x-workflow-token'] || '').trim();

  if (!incomingToken) {
    return res.status(401).json({
      success: false,
      message: 'Token de servicio de workflow requerido.'
    });
  }

  if (incomingToken !== expectedToken) {
    return res.status(403).json({
      success: false,
      message: 'Token de servicio de workflow inválido.'
    });
  }

  next();
}

module.exports = { workflowAuthMiddleware };
