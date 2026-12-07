const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/sequelize');

// 1. Modelo Rol
const Role = sequelize.define('Role', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  name: { type: DataTypes.STRING(50), allowNull: false, unique: true },
  description: { type: DataTypes.STRING(255), allowNull: false }
}, {
  tableName: 'roles',
  timestamps: true,
  createdAt: 'created_at',
  updatedAt: false
});

// 2. Modelo Usuario
const User = sequelize.define('User', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  roleId: {
    type: DataTypes.INTEGER,
    allowNull: false,
    field: 'role_id',
    references: { model: Role, key: 'id' }
  },
  fullName: { type: DataTypes.STRING(150), allowNull: false, field: 'full_name' },
  email: { type: DataTypes.STRING(180), allowNull: false, unique: true },
  passwordHash: { type: DataTypes.STRING(255), allowNull: false, field: 'password_hash' },
  phoneNumber: { type: DataTypes.STRING(20), allowNull: true, field: 'phone_number' },
  isActive: { type: DataTypes.BOOLEAN, defaultValue: true, field: 'is_active' }
}, {
  tableName: 'users',
  timestamps: true,
  createdAt: 'created_at',
  updatedAt: 'updated_at'
});

// 3. Modelo Solicitud de Análisis
const AnalysisRequest = sequelize.define('AnalysisRequest', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  userId: { type: DataTypes.INTEGER, allowNull: true, field: 'user_id' },
  channel: { type: DataTypes.ENUM('WEB', 'EXTENSION', 'API', 'MOBILE'), defaultValue: 'WEB' },
  targetType: {
    type: DataTypes.ENUM('URL', 'EMAIL', 'TEXT_MESSAGE', 'IMAGE_RECEIPT', 'JOB_OFFER', 'CALL_REPORT'),
    allowNull: false,
    field: 'target_type'
  },
  redactedInput: { type: DataTypes.TEXT, allowNull: false, field: 'redacted_input' },
  clientIpHash: { type: DataTypes.STRING(64), allowNull: true, field: 'client_ip_hash' },
  status: { type: DataTypes.ENUM('PENDING', 'PROCESSING', 'COMPLETED', 'FAILED'), defaultValue: 'COMPLETED' }
}, {
  tableName: 'analysis_requests',
  timestamps: true,
  createdAt: 'created_at',
  updatedAt: false
});

// 4. Modelo Resultado de Análisis
const AnalysisResult = sequelize.define('AnalysisResult', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  requestId: {
    type: DataTypes.INTEGER,
    allowNull: false,
    unique: true,
    field: 'request_id',
    references: { model: AnalysisRequest, key: 'id' }
  },
  riskScore: { type: DataTypes.INTEGER, allowNull: false, field: 'risk_score' },
  verdict: { type: DataTypes.ENUM('SEGURO', 'POSIBLE_RIESGO', 'ALTO_RIESGO'), allowNull: false },
  summary: { type: DataTypes.TEXT, allowNull: false },
  recommendations: { type: DataTypes.JSON, allowNull: false },
  indicatorsFound: { type: DataTypes.JSON, allowNull: false, field: 'indicators_found' },
  crContextApplied: { type: DataTypes.BOOLEAN, defaultValue: true, field: 'cr_context_applied' }
}, {
  tableName: 'analysis_results',
  timestamps: true,
  createdAt: 'created_at',
  updatedAt: false
});

// 5. Modelo Consentimiento Usuario (Ley 8968)
const UserConsent = sequelize.define('UserConsent', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  userId: { type: DataTypes.INTEGER, allowNull: false, field: 'user_id' },
  policyVersion: { type: DataTypes.STRING(20), allowNull: false, field: 'policy_version' },
  consentType: { type: DataTypes.STRING(50), allowNull: false, field: 'consent_type' },
  granted: { type: DataTypes.BOOLEAN, defaultValue: true },
  ipAddress: { type: DataTypes.STRING(45), allowNull: true, field: 'ip_address' }
}, {
  tableName: 'user_consents',
  timestamps: true,
  createdAt: 'granted_at',
  updatedAt: false
});

// 6. Modelo Registro de Auditoría
const AuditLog = sequelize.define('AuditLog', {
  id: { type: DataTypes.BIGINT, primaryKey: true, autoIncrement: true },
  userId: { type: DataTypes.INTEGER, allowNull: true, field: 'user_id' },
  action: { type: DataTypes.STRING(100), allowNull: false },
  resourceType: { type: DataTypes.STRING(50), allowNull: false, field: 'resource_type' },
  resourceId: { type: DataTypes.STRING(100), allowNull: true, field: 'resource_id' },
  ipAddress: { type: DataTypes.STRING(45), allowNull: true, field: 'ip_address' },
  userAgent: { type: DataTypes.STRING(255), allowNull: true, field: 'user_agent' },
  details: { type: DataTypes.JSON, allowNull: true }
}, {
  tableName: 'audit_logs',
  timestamps: true,
  createdAt: 'created_at',
  updatedAt: false
});

// 7. Modelo Alertas Comunitarias
const CommunityAlert = sequelize.define('CommunityAlert', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  title: { type: DataTypes.STRING(200), allowNull: false },
  category: {
    type: DataTypes.ENUM('SINPE_MOVIL', 'PHISHING_BANCARIO', 'FALSA_OFERTA', 'ESTAFA_HACIENDA', 'LLAMADA_CARCELARIA'),
    allowNull: false
  },
  severity: { type: DataTypes.ENUM('INFORMATIVA', 'MODERADA', 'CRITICA'), defaultValue: 'MODERADA' },
  description: { type: DataTypes.TEXT, allowNull: false },
  recommendedAction: { type: DataTypes.TEXT, allowNull: false, field: 'recommended_action' },
  targetInstitutions: { type: DataTypes.STRING(255), allowNull: true, field: 'target_institutions' },
  isActive: { type: DataTypes.BOOLEAN, defaultValue: true, field: 'is_active' },
  createdBy: { type: DataTypes.INTEGER, allowNull: true, field: 'created_by' }
}, {
  tableName: 'community_alerts',
  timestamps: true,
  createdAt: 'created_at',
  updatedAt: false
});

// 8. Modelo Token Revocado / Blacklist (Logout & Seguridad JWT)
const BlacklistedToken = sequelize.define('BlacklistedToken', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  tokenJti: { type: DataTypes.STRING(255), allowNull: false, unique: true, field: 'token_jti' },
  userId: { type: DataTypes.INTEGER, allowNull: false, field: 'user_id' },
  expiresAt: { type: DataTypes.DATE, allowNull: false, field: 'expires_at' }
}, {
  tableName: 'blacklisted_tokens',
  timestamps: true,
  createdAt: 'created_at',
  updatedAt: false
});

// 9. Catálogo de Agentes de IA
const SystemAgent = sequelize.define('SystemAgent', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  codeName: { type: DataTypes.STRING(50), allowNull: false, unique: true, field: 'code_name' },
  displayName: { type: DataTypes.STRING(100), allowNull: false, field: 'display_name' },
  description: { type: DataTypes.TEXT, allowNull: false },
  status: { type: DataTypes.ENUM('ACTIVO', 'DEGRADADO', 'MANTENIMIENTO'), defaultValue: 'ACTIVO' },
  modelVersion: { type: DataTypes.STRING(50), defaultValue: 'gemini-1.5-pro', field: 'model_version' }
}, {
  tableName: 'system_agents',
  timestamps: true,
  createdAt: 'created_at',
  updatedAt: false
});

// 10. Indicadores de Compromiso (IoCs)
const IocIndicator = sequelize.define('IocIndicator', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  iocType: {
    type: DataTypes.ENUM('DOMAIN', 'URL', 'IP', 'PHONE', 'EMAIL', 'HASH', 'SINPE_PHONE'),
    allowNull: false,
    field: 'ioc_type'
  },
  value: { type: DataTypes.STRING(255), allowNull: false },
  threatCategory: { type: DataTypes.STRING(100), allowNull: false, field: 'threat_category' },
  confidenceLevel: { type: DataTypes.INTEGER, defaultValue: 80, field: 'confidence_level' },
  source: { type: DataTypes.STRING(100), defaultValue: 'VirusTotal & SafeLink Community' },
  timesReported: { type: DataTypes.INTEGER, defaultValue: 1, field: 'times_reported' },
  isActive: { type: DataTypes.BOOLEAN, defaultValue: true, field: 'is_active' }
}, {
  tableName: 'ioc_indicators',
  timestamps: true,
  createdAt: 'first_seen',
  updatedAt: 'last_seen'
});

// 11. Gobernanza y Políticas Éticas de IA
const GovernancePolicy = sequelize.define('GovernancePolicy', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  version: { type: DataTypes.STRING(20), allowNull: false, unique: true },
  title: { type: DataTypes.STRING(150), allowNull: false },
  content: { type: DataTypes.TEXT, allowNull: false },
  ethicalGuidelines: { type: DataTypes.JSON, allowNull: false, field: 'ethical_guidelines' },
  isPublished: { type: DataTypes.BOOLEAN, defaultValue: false, field: 'is_published' },
  publishedAt: { type: DataTypes.DATE, allowNull: true, field: 'published_at' },
  createdBy: { type: DataTypes.INTEGER, allowNull: true, field: 'created_by' }
}, {
  tableName: 'governance_policies',
  timestamps: true,
  createdAt: 'created_at',
  updatedAt: false
});

// 12. Base de Conocimiento RAG
const RagDocument = sequelize.define('RagDocument', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  title: { type: DataTypes.STRING(200), allowNull: false },
  category: { type: DataTypes.STRING(80), allowNull: false },
  content: { type: DataTypes.TEXT, allowNull: false },
  metadata: { type: DataTypes.JSON, allowNull: true },
  isActive: { type: DataTypes.BOOLEAN, defaultValue: true, field: 'is_active' }
}, {
  tableName: 'rag_documents',
  timestamps: true,
  createdAt: 'created_at',
  updatedAt: false
});

// 13. Reportes de Incidentes Ciudadanos
const SecurityReport = sequelize.define('SecurityReport', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  userId: { type: DataTypes.INTEGER, allowNull: true, field: 'user_id' },
  reporterContactRedacted: { type: DataTypes.STRING(150), allowNull: true, field: 'reporter_contact_redacted' },
  incidentType: { type: DataTypes.STRING(100), allowNull: false, field: 'incident_type' },
  scamEvidence: { type: DataTypes.TEXT, allowNull: false, field: 'scam_evidence' },
  suspectEntity: { type: DataTypes.STRING(150), allowNull: true, field: 'suspect_entity' },
  lossAmountCrc: { type: DataTypes.DECIMAL(12, 2), defaultValue: 0.00, field: 'loss_amount_crc' },
  status: {
    type: DataTypes.ENUM('RECIBIDO', 'EN_REVISION', 'CONFIRMADO', 'DESCARTADO'),
    defaultValue: 'RECIBIDO'
  },
  assignedAdminId: { type: DataTypes.INTEGER, allowNull: true, field: 'assigned_admin_id' }
}, {
  tableName: 'security_reports',
  timestamps: true,
  createdAt: 'created_at',
  updatedAt: 'updated_at'
});

// 14. Módulos de la Academia SafeLink
const AcademyModule = sequelize.define('AcademyModule', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  title: { type: DataTypes.STRING(150), allowNull: false },
  slug: { type: DataTypes.STRING(100), allowNull: false, unique: true },
  description: { type: DataTypes.TEXT, allowNull: false },
  icon: { type: DataTypes.STRING(50), defaultValue: 'shield' },
  orderIndex: { type: DataTypes.INTEGER, defaultValue: 1, field: 'order_index' },
  isPublished: { type: DataTypes.BOOLEAN, defaultValue: true, field: 'is_published' }
}, {
  tableName: 'academy_modules',
  timestamps: true,
  createdAt: 'created_at',
  updatedAt: false
});

// 15. Lecciones y Quizzes de la Academia
const AcademyLesson = sequelize.define('AcademyLesson', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  moduleId: { type: DataTypes.INTEGER, allowNull: false, field: 'module_id' },
  title: { type: DataTypes.STRING(150), allowNull: false },
  contentHtml: { type: DataTypes.TEXT, allowNull: false, field: 'content_html' },
  interactiveQuiz: { type: DataTypes.JSON, allowNull: false, field: 'interactive_quiz' },
  crCaseStudy: { type: DataTypes.TEXT, allowNull: true, field: 'cr_case_study' },
  durationMinutes: { type: DataTypes.INTEGER, defaultValue: 10, field: 'duration_minutes' },
  orderIndex: { type: DataTypes.INTEGER, defaultValue: 1, field: 'order_index' }
}, {
  tableName: 'academy_lessons',
  timestamps: true,
  createdAt: 'created_at',
  updatedAt: false
});

// 16. Ejecuciones Individuales de Agentes (Trazabilidad Multi-Agente)
const AgentExecution = sequelize.define('AgentExecution', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  analysisRequestId: { type: DataTypes.INTEGER, allowNull: false, field: 'analysis_request_id' },
  agentId: { type: DataTypes.INTEGER, allowNull: false, field: 'agent_id' },
  executionOrder: { type: DataTypes.INTEGER, defaultValue: 1, field: 'execution_order' },
  status: { type: DataTypes.ENUM('SUCCESS', 'FAILED', 'SKIPPED'), defaultValue: 'SUCCESS' },
  latencyMs: { type: DataTypes.INTEGER, defaultValue: 0, field: 'latency_ms' },
  confidenceScore: { type: DataTypes.DECIMAL(5, 2), defaultValue: 0.00, field: 'confidence_score' },
  outputFindings: { type: DataTypes.JSON, allowNull: false, field: 'output_findings' }
}, {
  tableName: 'agent_executions',
  timestamps: true,
  createdAt: 'created_at',
  updatedAt: false
});

// 17. Progreso del Usuario en la Academia
const UserProgress = sequelize.define('UserProgress', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  userId: { type: DataTypes.INTEGER, allowNull: false, field: 'user_id' },
  lessonId: { type: DataTypes.INTEGER, allowNull: false, field: 'lesson_id' },
  completed: { type: DataTypes.BOOLEAN, defaultValue: false },
  score: { type: DataTypes.INTEGER, defaultValue: 0 },
  completedAt: { type: DataTypes.DATE, allowNull: true, field: 'completed_at' }
}, {
  tableName: 'user_progress',
  timestamps: false
});

// 18. Ejecuciones de Workflows n8n
const WorkflowExecution = sequelize.define('WorkflowExecution', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  workflowName: { type: DataTypes.STRING(100), allowNull: false, field: 'workflow_name' },
  eventId: { type: DataTypes.STRING(120), allowNull: false, unique: true, field: 'event_id' },
  status: { type: DataTypes.ENUM('PENDING', 'RUNNING', 'COMPLETED', 'FAILED', 'RETRYING'), defaultValue: 'PENDING' },
  attempts: { type: DataTypes.INTEGER, defaultValue: 1 },
  entityType: { type: DataTypes.STRING(50), allowNull: true, field: 'entity_type' },
  entityId: { type: DataTypes.STRING(100), allowNull: true, field: 'entity_id' },
  errorCode: { type: DataTypes.STRING(80), allowNull: true, field: 'error_code' },
  errorMessage: { type: DataTypes.STRING(255), allowNull: true, field: 'error_message' },
  startedAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW, field: 'started_at' },
  finishedAt: { type: DataTypes.DATE, allowNull: true, field: 'finished_at' }
}, {
  tableName: 'workflow_executions',
  timestamps: true,
  createdAt: 'created_at',
  updatedAt: false
});

// 19. Notificaciones Internas
const Notification = sequelize.define('Notification', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  userId: { type: DataTypes.INTEGER, allowNull: true, field: 'user_id' },
  title: { type: DataTypes.STRING(200), allowNull: false },
  message: { type: DataTypes.TEXT, allowNull: false },
  type: { type: DataTypes.STRING(50), defaultValue: 'INFO' },
  severity: { type: DataTypes.STRING(30), defaultValue: 'INFORMATIVA' },
  isRead: { type: DataTypes.BOOLEAN, defaultValue: false, field: 'is_read' },
  eventId: { type: DataTypes.STRING(120), allowNull: true, field: 'event_id' }
}, {
  tableName: 'notifications',
  timestamps: true,
  createdAt: 'created_at',
  updatedAt: false
});

// 20. Solicitudes de Eliminación de Datos (Ley 8968)
const DataDeletionRequest = sequelize.define('DataDeletionRequest', {
  id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  userId: { type: DataTypes.INTEGER, allowNull: true, field: 'user_id' },
  eventId: { type: DataTypes.STRING(120), allowNull: false, unique: true, field: 'event_id' },
  status: {
    type: DataTypes.ENUM(
      'PENDIENTE', 'IDENTIDAD_POR_VERIFICAR', 'IDENTIDAD_VERIFICADA',
      'EN_REVISION', 'APROBADA', 'PROCESANDO', 'COMPLETADA',
      'RECHAZADA', 'CANCELADA', 'ERROR'
    ),
    defaultValue: 'COMPLETADA'
  },
  reason: { type: DataTypes.STRING(255), allowNull: true },
  requestedAt: { type: DataTypes.DATE, defaultValue: DataTypes.NOW, field: 'requested_at' },
  processedAt: { type: DataTypes.DATE, allowNull: true, field: 'processed_at' }
}, {
  tableName: 'data_deletion_requests',
  timestamps: false
});

// Relaciones ORM (3FN)
User.belongsTo(Role, { foreignKey: 'roleId', as: 'role', onDelete: 'RESTRICT' });
Role.hasMany(User, { foreignKey: 'roleId', as: 'users', onDelete: 'RESTRICT' });

User.hasMany(UserConsent, { foreignKey: 'userId', as: 'consents', onDelete: 'CASCADE' });
UserConsent.belongsTo(User, { foreignKey: 'userId', as: 'user', onDelete: 'CASCADE' });

AnalysisRequest.hasOne(AnalysisResult, { foreignKey: 'requestId', as: 'result' });
AnalysisResult.belongsTo(AnalysisRequest, { foreignKey: 'requestId', as: 'request' });

User.hasMany(AnalysisRequest, { foreignKey: 'userId', as: 'analyses', onDelete: 'SET NULL' });
AnalysisRequest.belongsTo(User, { foreignKey: 'userId', as: 'user', onDelete: 'SET NULL' });

User.hasMany(BlacklistedToken, { foreignKey: 'userId', as: 'blacklistedTokens', onDelete: 'CASCADE' });
BlacklistedToken.belongsTo(User, { foreignKey: 'userId', as: 'user', onDelete: 'CASCADE' });

User.hasMany(AuditLog, { foreignKey: 'userId', as: 'auditLogs', onDelete: 'SET NULL' });
AuditLog.belongsTo(User, { foreignKey: 'userId', as: 'user', onDelete: 'SET NULL' });

User.hasMany(SecurityReport, { foreignKey: 'userId', as: 'reports', onDelete: 'SET NULL' });
SecurityReport.belongsTo(User, { foreignKey: 'userId', as: 'reporter', onDelete: 'SET NULL' });
User.hasMany(SecurityReport, { foreignKey: 'assignedAdminId', as: 'assignedReports', onDelete: 'SET NULL' });
SecurityReport.belongsTo(User, { foreignKey: 'assignedAdminId', as: 'assignedAdmin', onDelete: 'SET NULL' });

User.hasMany(CommunityAlert, { foreignKey: 'createdBy', as: 'communityAlerts', onDelete: 'SET NULL' });
CommunityAlert.belongsTo(User, { foreignKey: 'createdBy', as: 'creator', onDelete: 'SET NULL' });

User.hasMany(GovernancePolicy, { foreignKey: 'createdBy', as: 'governancePolicies', onDelete: 'SET NULL' });
GovernancePolicy.belongsTo(User, { foreignKey: 'createdBy', as: 'creator', onDelete: 'SET NULL' });

AcademyModule.hasMany(AcademyLesson, { foreignKey: 'moduleId', as: 'lessons', onDelete: 'CASCADE' });
AcademyLesson.belongsTo(AcademyModule, { foreignKey: 'moduleId', as: 'module', onDelete: 'CASCADE' });

AnalysisRequest.hasMany(AgentExecution, { foreignKey: 'analysisRequestId', as: 'executions', onDelete: 'CASCADE' });
AgentExecution.belongsTo(AnalysisRequest, { foreignKey: 'analysisRequestId', as: 'request', onDelete: 'CASCADE' });
SystemAgent.hasMany(AgentExecution, { foreignKey: 'agentId', as: 'executions', onDelete: 'RESTRICT' });
AgentExecution.belongsTo(SystemAgent, { foreignKey: 'agentId', as: 'agent', onDelete: 'RESTRICT' });

User.hasMany(UserProgress, { foreignKey: 'userId', as: 'progress', onDelete: 'CASCADE' });
UserProgress.belongsTo(User, { foreignKey: 'userId', as: 'user', onDelete: 'CASCADE' });
AcademyLesson.hasMany(UserProgress, { foreignKey: 'lessonId', as: 'userProgress', onDelete: 'CASCADE' });
UserProgress.belongsTo(AcademyLesson, { foreignKey: 'lessonId', as: 'lesson', onDelete: 'CASCADE' });

module.exports = {
  sequelize,
  Role,
  User,
  AnalysisRequest,
  AnalysisResult,
  UserConsent,
  AuditLog,
  CommunityAlert,
  BlacklistedToken,
  SystemAgent,
  IocIndicator,
  GovernancePolicy,
  RagDocument,
  SecurityReport,
  AcademyModule,
  AcademyLesson,
  AgentExecution,
  UserProgress,
  WorkflowExecution,
  Notification,
  DataDeletionRequest
};
