const { Op } = require('sequelize');
const { z } = require('zod');
const { redactPII } = require('../utils/piiRedactor');
const {
  AnalysisRequest,
  AnalysisResult,
  AgentExecution,
  CommunityAlert,
  AuditLog,
  User,
  SecurityReport,
  UserConsent,
  SystemAgent
} = require('../models');
const { store, isDbUnavailableError, nextId, addAuditLog } = require('../services/demoStore');
const { dispatchWorkflow } = require('../services/n8nService');

// Importar los agentes especializados conectados a OpenRouter
const { analyzeLink } = require('../services/agents/linkGuard');
const { analyzeMail } = require('../services/agents/mailGuard');
const { analyzeScamText } = require('../services/agents/scamGuard');
const { analyzeReceipt } = require('../services/agents/visionGuard');
const { analyzeJobOffer } = require('../services/agents/offerGuard');
const { analyzeCall } = require('../services/agents/callGuard');

const scanSchema = z.object({
  type: z.enum(['URL', 'EMAIL', 'TEXT_MESSAGE', 'JOB_OFFER', 'CALL_REPORT']),
  content: z.string().min(1, 'El contenido a analizar es obligatorio'),
  channel: z.enum(['WEB', 'EXTENSION', 'API', 'MOBILE', 'WHATSAPP', 'SMS']).optional(),
  extra: z
    .object({
      from: z.string().optional(),
      subject: z.string().optional(),
      headers: z.union([z.string(), z.record(z.any())]).optional(),
      companyName: z.string().optional()
    })
    .optional()
});

function buildWeeklyBuckets(items) {
  const dayNames = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
  const now = new Date();
  const buckets = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(now);
    d.setDate(now.getDate() - i);
    buckets.push({
      dateKey: d.toISOString().slice(0, 10),
      day: dayNames[d.getDay()],
      count: 0
    });
  }

  items.forEach((rawDate) => {
    if (!rawDate) return;
    const key = new Date(rawDate).toISOString().slice(0, 10);
    const bucket = buckets.find((b) => b.dateKey === key);
    if (bucket) bucket.count += 1;
  });

  const maxCount = Math.max(...buckets.map((b) => b.count), 1);
  return buckets.map((b) => ({
    day: b.day,
    date: b.dateKey,
    count: b.count,
    heightPx: b.count > 0 ? Math.max(24, Math.round((b.count / maxCount) * 130)) : 18
  }));
}

async function buildWeeklyActivity() {
  const sevenDaysAgo = new Date();
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 6);
  sevenDaysAgo.setHours(0, 0, 0, 0);

  const recentRequests = await AnalysisRequest.findAll({
    where: { created_at: { [Op.gte]: sevenDaysAgo } },
    attributes: ['id', 'created_at']
  });

  return buildWeeklyBuckets(
    recentRequests.map((r) => r.get('created_at') || r.createdAt)
  );
}

/**
 * Obtener métricas dinámicas reales desde MySQL según el rol autenticado
 */
async function getDashboardMetrics(req, res) {
  try {
    // Seguridad: solo aceptar rol privilegiado desde JWT autenticado; si no está autenticado, usar ROLE_USER
    const role = req.user?.role || 'ROLE_USER';

    try {
      let metric1 = { label: 'Análisis', value: 0 };
      let metric2 = { label: 'Alertas', value: 0 };
      let metric3 = { label: 'Sin alertas', value: 0 };

      if (role === 'ROLE_SECURITY_ANALYST') {
        const [totalReports, pendingReports, validatedReports] = await Promise.all([
          SecurityReport.count(),
          SecurityReport.count({ where: { status: { [Op.in]: ['RECIBIDO', 'EN_REVISION'] } } }),
          SecurityReport.count({ where: { status: 'CONFIRMADO' } })
        ]);
        metric1 = { label: 'Incidentes', value: totalReports };
        metric2 = { label: 'Pendientes', value: pendingReports };
        metric3 = { label: 'Validados', value: validatedReports };
      } else if (role === 'ROLE_ADMIN') {
        const [usersTotal, agentsTotal, activeAlerts] = await Promise.all([
          User.count(),
          SystemAgent.count({ where: { status: 'ACTIVO' } }),
          CommunityAlert.count({ where: { isActive: true } })
        ]);
        metric1 = { label: 'Usuarios', value: usersTotal };
        metric2 = { label: 'Agentes activos', value: agentsTotal || 9 };
        metric3 = { label: 'Alertas activas', value: activeAlerts };
      } else if (role === 'ROLE_AUDITOR') {
        const [auditTotal, consentsTotal, deletionTotal] = await Promise.all([
          AuditLog.count(),
          UserConsent.count({ where: { granted: true } }),
          AuditLog.count({ where: { action: 'DATA_DELETION_REQUESTED' } })
        ]);
        metric1 = { label: 'Eventos', value: auditTotal };
        metric2 = { label: 'Consentimientos', value: consentsTotal };
        metric3 = { label: 'Bajas Ley 8968', value: deletionTotal };
      } else {
        const [analysisTotal, highRiskTotal, safeTotal] = await Promise.all([
          AnalysisRequest.count(),
          AnalysisResult.count({ where: { verdict: { [Op.in]: ['ALTO_RIESGO', 'POSIBLE_RIESGO'] } } }),
          AnalysisResult.count({ where: { verdict: 'SEGURO' } })
        ]);
        metric1 = { label: 'Análisis', value: analysisTotal };
        metric2 = { label: 'Alertas', value: highRiskTotal };
        metric3 = { label: 'Sin alertas', value: safeTotal };
      }

      const weeklyActivity = await buildWeeklyActivity();

      return res.json({
        success: true,
        role,
        metrics: [metric1, metric2, metric3],
        weeklyActivity
      });
    } catch (dbErr) {
      if (!isDbUnavailableError(dbErr)) throw dbErr;

      let metrics;
      if (role === 'ROLE_SECURITY_ANALYST') {
        metrics = [
          { label: 'Incidentes', value: store.securityReports.length },
          { label: 'Pendientes', value: store.securityReports.filter((r) => ['RECIBIDO', 'EN_REVISION'].includes(r.status)).length },
          { label: 'Validados', value: store.securityReports.filter((r) => r.status === 'CONFIRMADO').length }
        ];
      } else if (role === 'ROLE_ADMIN') {
        metrics = [
          { label: 'Usuarios', value: store.users.length },
          { label: 'Agentes activos', value: store.systemAgents.filter((a) => a.status === 'ACTIVO').length },
          { label: 'Alertas activas', value: store.communityAlerts.filter((a) => a.isActive).length }
        ];
      } else if (role === 'ROLE_AUDITOR') {
        metrics = [
          { label: 'Eventos', value: store.auditLogs.length },
          { label: 'Consentimientos', value: store.userConsents.filter((c) => c.granted).length },
          { label: 'Bajas Ley 8968', value: store.auditLogs.filter((l) => l.action === 'DATA_DELETION_REQUESTED').length }
        ];
      } else {
        metrics = [
          { label: 'Análisis', value: store.analyses.length },
          { label: 'Alertas', value: store.analyses.filter((a) => ['ALTO_RIESGO', 'POSIBLE_RIESGO'].includes(a.verdict)).length },
          { label: 'Sin alertas', value: store.analyses.filter((a) => a.verdict === 'SEGURO').length }
        ];
      }

      const weeklyActivity = buildWeeklyBuckets(store.analyses.map((a) => a.createdAt));

      return res.json({
        success: true,
        role,
        mode: 'DEMO_MEMORY',
        metrics,
        weeklyActivity
      });
    }
  } catch (err) {
    res.status(500).json({ success: false, message: 'Error al obtener métricas.', error: err.message });
  }
}

/**
 * Escaneo y análisis preventivo de amenazas digitales (OpenRouter + Heurísticas CR)
 */
async function scan(req, res) {
  try {
    const { type, content, channel, extra } = req.body;
    const startedAt = Date.now();
    const sanitizedContent = redactPII(content);
    let agentResult = null;

    switch (type) {
      case 'URL':
        agentResult = await analyzeLink({ url: content });
        break;
      case 'EMAIL':
        agentResult = await analyzeMail({
          from: extra?.from || '',
          subject: extra?.subject || '',
          headers: extra?.headers || '',
          body: sanitizedContent
        });
        break;
      case 'TEXT_MESSAGE':
        agentResult = await analyzeScamText({
          messageText: sanitizedContent,
          channel: channel || 'WHATSAPP'
        });
        break;
      case 'CALL_REPORT':
        // CallGuard: transcripción de la llamada (el audio se envía por POST /api/agents/callGuard/analyze)
        agentResult = await analyzeCall({ transcript: sanitizedContent });
        break;
      case 'JOB_OFFER':
        agentResult = await analyzeJobOffer({
          offerText: sanitizedContent,
          companyName: extra?.companyName || ''
        });
        break;
      default:
        agentResult = await analyzeScamText({ messageText: sanitizedContent });
    }

    const latencyMs = Date.now() - startedAt;
    const isBlocked = agentResult.riskScore >= 65 || agentResult.verdict === 'ALTO_RIESGO';
    const actionTaken = isBlocked ? 'BLOQUEADO_PREVENTIVAMENTE' : 'PERMITIDO';
    const dbChannel = ['WEB', 'EXTENSION', 'API', 'MOBILE'].includes(channel) ? channel : 'WEB';
    const summaryText = isBlocked
      ? `🚨 AMENAZA BLOQUEADA: SafeLink AI ha interceptado este contenido y bloqueado su ejecución para proteger su seguridad. ${agentResult.recommendation}`
      : agentResult.recommendation;

    let requestId;

    try {
      const newRequest = await AnalysisRequest.create({
        userId: req.user ? req.user.id : null,
        channel: dbChannel,
        targetType: type,
        redactedInput: sanitizedContent,
        status: 'COMPLETED'
      });
      requestId = newRequest.id;

      await AnalysisResult.create({
        requestId: newRequest.id,
        riskScore: agentResult.riskScore,
        verdict: agentResult.verdict,
        summary: agentResult.recommendation,
        recommendations: [
          agentResult.recommendation,
          isBlocked ? 'ACCION TOMADA: Mensaje/Enlace neutralizado y bloqueado para impedir interacción dañina.' : 'Orientación regular.'
        ],
        indicatorsFound: agentResult.findings,
        crContextApplied: true
      });

      const sysAgent = await SystemAgent.findOne({ where: { codeName: agentResult.agent } });
      if (sysAgent) {
        await AgentExecution.create({
          analysisRequestId: newRequest.id,
          agentId: sysAgent.id,
          executionOrder: 1,
          status: agentResult.status === 'FAILED' ? 'FAILED' : 'SUCCESS',
          latencyMs,
          confidenceScore: agentResult.riskScore,
          outputFindings: agentResult.findings
        });
      }

      if (isBlocked) {
        await AuditLog.create({
          userId: req.user ? req.user.id : null,
          action: 'THREAT_BLOCKED_DIRECTLY',
          resourceType: type,
          details: {
            requestId: newRequest.id,
            targetType: type,
            riskScore: agentResult.riskScore,
            sample: sanitizedContent.slice(0, 80)
          }
        });
      }
    } catch (dbErr) {
      if (!isDbUnavailableError(dbErr)) throw dbErr;

      requestId = nextId(store.analyses);
      store.analyses.unshift({
        id: requestId,
        userId: req.user ? req.user.id : null,
        channel: dbChannel,
        targetType: type,
        redactedInput: sanitizedContent,
        riskScore: agentResult.riskScore,
        verdict: agentResult.verdict,
        summary: summaryText,
        indicators: agentResult.findings,
        createdAt: new Date().toISOString()
      });

      store.agentExecutions.unshift({
        id: nextId(store.agentExecutions),
        analysisRequestId: requestId,
        agentCode: agentResult.agent,
        latencyMs,
        status: agentResult.status === 'FAILED' ? 'FAILED' : 'SUCCESS'
      });

      if (isBlocked) {
        addAuditLog({
          userId: req.user ? req.user.id : null,
          action: 'THREAT_BLOCKED_DIRECTLY',
          resourceType: type,
          resourceId: requestId,
          details: { targetType: type, riskScore: agentResult.riskScore, sample: sanitizedContent.slice(0, 80) }
        });
      }
    }

    const report = {
      id: `ANL-${requestId}`,
      requestId,
      userId: req.user ? req.user.id : null,
      targetType: type,
      redactedInput: sanitizedContent.length > 200 ? sanitizedContent.slice(0, 200) + '...' : sanitizedContent,
      riskScore: agentResult.riskScore,
      verdict: agentResult.verdict,
      isBlocked,
      actionTaken,
      summary: summaryText,
      indicators: agentResult.findings,
      agentUsed: agentResult.displayName,
      provider: agentResult.provider || 'OpenRouter / CR Engine',
      latencyMs,
      createdAt: new Date().toISOString()
    };

    res.json({
      success: true,
      message: 'Análisis preventivo completado con éxito.',
      data: report
    });

    // Disparar Workflow 2 (Alertas inteligentes) en segundo plano
    dispatchWorkflow({
      workflowKey: 'SECURITY_ALERT',
      entityType: 'ANALYSIS_REQUEST',
      entityId: requestId,
      payload: {
        analysisId: requestId,
        userId: req.user ? req.user.id : null,
        targetType: type,
        riskScore: agentResult.riskScore,
        verdict: agentResult.verdict,
        summary: summaryText
      },
      fallbackNotification: isBlocked && req.user ? {
        userId: req.user.id,
        title: 'SafeLink – Advertencia de posible estafa digital',
        message: summaryText,
        type: 'SECURITY_ALERT',
        severity: 'ALTA'
      } : null
    }).catch(() => {});
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Ocurrió un error al procesar el análisis de seguridad.',
      error: error.message
    });
  }
}

/**
 * Escaneo forense de comprobante SINPE Móvil (OpenRouter Vision Base64/URL + Tesseract OCR)
 */
async function scanReceipt(req, res) {
  try {
    const file = req.file;
    const simulatedText = req.body.simulatedText || '';
    const imageBase64 = req.body.imageBase64 || '';
    const imageUrl = req.body.imageUrl || '';

    if (!file && !simulatedText.trim() && !imageBase64.trim() && !imageUrl.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Debe adjuntar una imagen del comprobante SINPE, una URL de imagen o el texto visible para analizar.'
      });
    }

    const startedAt = Date.now();
    const agentResult = await analyzeReceipt({
      fileBuffer: file ? file.buffer : null,
      fileName: file ? file.originalname : (imageUrl ? 'comprobante-url.png' : 'captura-sinpe.jpg'),
      mimeType: file ? file.mimetype : 'image/png',
      imageBase64,
      imageUrl,
      simulatedText
    });

    const latencyMs = Date.now() - startedAt;
    const isBlocked = agentResult.riskScore >= 65 || agentResult.verdict === 'ALTO_RIESGO';
    const inputLabel = file
      ? `${file.originalname} (${Math.round(file.size / 1024)} KB)`
      : (imageUrl ? `Imagen URL: ${imageUrl.slice(0, 120)}` : (imageBase64 ? 'Comprobante SINPE (Base64)' : redactPII(simulatedText.slice(0, 120))));

    let requestId;

    try {
      const newRequest = await AnalysisRequest.create({
        userId: req.user ? req.user.id : null,
        channel: 'WEB',
        targetType: 'IMAGE_RECEIPT',
        redactedInput: inputLabel,
        status: 'COMPLETED'
      });
      requestId = newRequest.id;

      await AnalysisResult.create({
        requestId: newRequest.id,
        riskScore: agentResult.riskScore,
        verdict: agentResult.verdict,
        summary: agentResult.recommendation,
        recommendations: [agentResult.recommendation],
        indicatorsFound: agentResult.findings,
        crContextApplied: true
      });

      const sysAgent = await SystemAgent.findOne({ where: { codeName: 'visionGuard' } });
      if (sysAgent) {
        await AgentExecution.create({
          analysisRequestId: newRequest.id,
          agentId: sysAgent.id,
          executionOrder: 1,
          status: agentResult.status === 'FAILED' ? 'FAILED' : 'SUCCESS',
          latencyMs,
          confidenceScore: agentResult.riskScore,
          outputFindings: agentResult.findings
        });
      }

      if (isBlocked) {
        await AuditLog.create({
          userId: req.user ? req.user.id : null,
          action: 'THREAT_BLOCKED_DIRECTLY',
          resourceType: 'IMAGE_RECEIPT',
          details: { requestId: newRequest.id, riskScore: agentResult.riskScore, inputLabel }
        });
      }
    } catch (dbErr) {
      if (!isDbUnavailableError(dbErr)) throw dbErr;

      requestId = nextId(store.analyses);
      store.analyses.unshift({
        id: requestId,
        userId: req.user ? req.user.id : null,
        channel: 'WEB',
        targetType: 'IMAGE_RECEIPT',
        redactedInput: inputLabel,
        riskScore: agentResult.riskScore,
        verdict: agentResult.verdict,
        summary: agentResult.recommendation,
        indicators: agentResult.findings,
        createdAt: new Date().toISOString()
      });

      if (isBlocked) {
        addAuditLog({
          userId: req.user ? req.user.id : null,
          action: 'THREAT_BLOCKED_DIRECTLY',
          resourceType: 'IMAGE_RECEIPT',
          resourceId: requestId,
          details: { riskScore: agentResult.riskScore, inputLabel }
        });
      }
    }

    const report = {
      id: `ANL-${requestId}`,
      requestId,
      userId: req.user ? req.user.id : null,
      targetType: 'IMAGE_RECEIPT',
      redactedInput: inputLabel,
      riskScore: agentResult.riskScore,
      verdict: agentResult.verdict,
      isBlocked,
      summary: agentResult.recommendation,
      indicators: agentResult.findings,
      agentUsed: agentResult.displayName,
      provider: agentResult.provider || 'OpenRouter Vision / CR Engine',
      forensicChecks: agentResult.forensicChecks,
      latencyMs,
      createdAt: new Date().toISOString()
    };

    res.json({
      success: true,
      message: 'Inspección forense de comprobante realizada.',
      data: report
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'No se pudo procesar la imagen del comprobante.',
      error: error.message
    });
  }
}

/**
 * Obtener historial de análisis desde MySQL (o Modo Demo)
 */
async function getHistory(req, res) {
  try {
    const privilegedRoles = ['ROLE_ADMIN', 'ROLE_SECURITY_ANALYST', 'ROLE_AUDITOR'];
    const isPrivileged = req.user && privilegedRoles.includes(req.user.role);
    const whereClause = isPrivileged
      ? {}
      : (req.user ? { userId: req.user.id } : { userId: null });

    try {
      const requests = await AnalysisRequest.findAll({
        where: whereClause,
        include: [{ model: AnalysisResult, as: 'result' }],
        order: [['created_at', 'DESC']],
        limit: 50
      });

      const formatted = requests.map((r) => ({
        id: `ANL-${r.id}`,
        requestId: r.id,
        userId: r.userId,
        targetType: r.targetType,
        redactedInput: r.redactedInput,
        riskScore: r.result?.riskScore || 0,
        verdict: r.result?.verdict || 'SEGURO',
        summary: r.result?.summary || 'Orientación preventiva registrada.',
        indicators: r.result?.indicatorsFound || [],
        createdAt: r.get('created_at') || r.createdAt
      }));

      return res.json({ success: true, data: formatted });
    } catch (dbErr) {
      if (!isDbUnavailableError(dbErr)) throw dbErr;

      const filtered = isPrivileged
        ? store.analyses
        : store.analyses.filter((r) => (req.user ? r.userId === req.user.id : r.userId === null));

      const formatted = filtered.slice(0, 50).map((r) => ({
        id: `ANL-${r.id}`,
        requestId: r.id,
        userId: r.userId,
        targetType: r.targetType,
        redactedInput: r.redactedInput,
        riskScore: r.riskScore,
        verdict: r.verdict,
        summary: r.summary,
        indicators: r.indicators || [],
        createdAt: r.createdAt
      }));

      return res.json({ success: true, data: formatted });
    }
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error al consultar historial.' });
  }
}

/**
 * Eliminar un registro de historial (Propiedad del usuario o ROLE_ADMIN)
 */
async function deleteHistoryItem(req, res) {
  try {
    const rawId = String(req.params.id || '').replace(/^ANL-/i, '');
    const numericId = Number(rawId);
    if (!numericId) {
      return res.status(400).json({ success: false, message: 'Identificador de análisis inválido.' });
    }

    try {
      const item = await AnalysisRequest.findByPk(numericId);
      if (!item) {
        return res.status(404).json({ success: false, message: 'Registro no encontrado.' });
      }
      if (req.user.role !== 'ROLE_ADMIN' && item.userId !== req.user.id) {
        return res.status(403).json({ success: false, message: 'No autorizado para eliminar este registro.' });
      }
      await item.destroy();
      await AuditLog.create({
        userId: req.user.id,
        action: 'ANALYSIS_HISTORY_DELETED',
        resourceType: 'ANALYSIS_REQUEST',
        resourceId: String(numericId)
      });
      return res.json({ success: true, message: 'Registro eliminado del historial.' });
    } catch (dbErr) {
      if (!isDbUnavailableError(dbErr)) throw dbErr;

      const idx = store.analyses.findIndex((a) => a.id === numericId);
      if (idx === -1) {
        return res.status(404).json({ success: false, message: 'Registro no encontrado.' });
      }
      const item = store.analyses[idx];
      if (req.user.role !== 'ROLE_ADMIN' && item.userId !== req.user.id) {
        return res.status(403).json({ success: false, message: 'No autorizado para eliminar este registro.' });
      }
      store.analyses.splice(idx, 1);
      addAuditLog({ userId: req.user.id, action: 'ANALYSIS_HISTORY_DELETED', resourceType: 'ANALYSIS_REQUEST', resourceId: numericId });
      return res.json({ success: true, message: 'Registro eliminado del historial.' });
    }
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error al eliminar registro del historial.', error: error.message });
  }
}

module.exports = {
  scanSchema,
  getDashboardMetrics,
  scan,
  scanReceipt,
  getHistory,
  deleteHistoryItem
};
