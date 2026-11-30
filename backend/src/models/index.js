const { DataTypes } = require('sequelize');
const { sequelize } = require('../config/sequelize');

// 1. Modelo Rol
const Role = sequelize.define('Role', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  name: {
    type: DataTypes.STRING(50),
    allowNull: false,
    unique: true
  },
  description: {
    type: DataTypes.STRING(255),
    allowNull: false
  }
}, {
  tableName: 'roles',
  timestamps: false
});

// 2. Modelo Usuario
const User = sequelize.define('User', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  roleId: {
    type: DataTypes.INTEGER,
    allowNull: false,
    field: 'role_id',
    references: {
      model: Role,
      key: 'id'
    }
  },
  fullName: {
    type: DataTypes.STRING(150),
    allowNull: false,
    field: 'full_name'
  },
  email: {
    type: DataTypes.STRING(180),
    allowNull: false,
    unique: true
  },
  passwordHash: {
    type: DataTypes.STRING(255),
    allowNull: false,
    field: 'password_hash'
  },
  phoneNumber: {
    type: DataTypes.STRING(20),
    allowNull: true,
    field: 'phone_number'
  },
  isActive: {
    type: DataTypes.BOOLEAN,
    defaultValue: true,
    field: 'is_active'
  }
}, {
  tableName: 'users',
  timestamps: true,
  createdAt: 'created_at',
  updatedAt: 'updated_at'
});

// 3. Modelo Solicitud de Análisis
const AnalysisRequest = sequelize.define('AnalysisRequest', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  userId: {
    type: DataTypes.INTEGER,
    allowNull: true,
    field: 'user_id'
  },
  channel: {
    type: DataTypes.ENUM('WEB', 'EXTENSION', 'API', 'MOBILE'),
    defaultValue: 'WEB'
  },
  targetType: {
    type: DataTypes.ENUM('URL', 'EMAIL', 'TEXT_MESSAGE', 'IMAGE_RECEIPT', 'JOB_OFFER', 'CALL_REPORT'),
    allowNull: false,
    field: 'target_type'
  },
  redactedInput: {
    type: DataTypes.TEXT,
    allowNull: false,
    field: 'redacted_input'
  },
  status: {
    type: DataTypes.ENUM('PENDING', 'PROCESSING', 'COMPLETED', 'FAILED'),
    defaultValue: 'COMPLETED'
  }
}, {
  tableName: 'analysis_requests',
  timestamps: true,
  createdAt: 'created_at',
  updatedAt: false
});

// 4. Modelo Resultado de Análisis
const AnalysisResult = sequelize.define('AnalysisResult', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  requestId: {
    type: DataTypes.INTEGER,
    allowNull: false,
    unique: true,
    field: 'request_id',
    references: {
      model: AnalysisRequest,
      key: 'id'
    }
  },
  riskScore: {
    type: DataTypes.INTEGER,
    allowNull: false,
    field: 'risk_score'
  },
  verdict: {
    type: DataTypes.ENUM('SEGURO', 'POSIBLE_RIESGO', 'ALTO_RIESGO'),
    allowNull: false
  },
  summary: {
    type: DataTypes.TEXT,
    allowNull: false
  },
  recommendations: {
    type: DataTypes.JSON,
    allowNull: false
  },
  indicatorsFound: {
    type: DataTypes.JSON,
    allowNull: false,
    field: 'indicators_found'
  },
  crContextApplied: {
    type: DataTypes.BOOLEAN,
    defaultValue: true,
    field: 'cr_context_applied'
  }
}, {
  tableName: 'analysis_results',
  timestamps: true,
  createdAt: 'created_at',
  updatedAt: false
});

// 5. Modelo Consentimiento Usuario (Ley 8968)
const UserConsent = sequelize.define('UserConsent', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  userId: {
    type: DataTypes.INTEGER,
    allowNull: false,
    field: 'user_id'
  },
  policyVersion: {
    type: DataTypes.STRING(20),
    allowNull: false,
    field: 'policy_version'
  },
  consentType: {
    type: DataTypes.STRING(50),
    allowNull: false,
    field: 'consent_type'
  },
  granted: {
    type: DataTypes.BOOLEAN,
    defaultValue: true
  },
  ipAddress: {
    type: DataTypes.STRING(45),
    allowNull: true,
    field: 'ip_address'
  }
}, {
  tableName: 'user_consents',
  timestamps: true,
  createdAt: 'granted_at',
  updatedAt: false
});

// 6. Modelo Registro de Auditoría
const AuditLog = sequelize.define('AuditLog', {
  id: {
    type: DataTypes.BIGINT,
    primaryKey: true,
    autoIncrement: true
  },
  userId: {
    type: DataTypes.INTEGER,
    allowNull: true,
    field: 'user_id'
  },
  action: {
    type: DataTypes.STRING(100),
    allowNull: false
  },
  resourceType: {
    type: DataTypes.STRING(50),
    allowNull: false,
    field: 'resource_type'
  },
  ipAddress: {
    type: DataTypes.STRING(45),
    allowNull: true,
    field: 'ip_address'
  },
  details: {
    type: DataTypes.JSON,
    allowNull: true
  }
}, {
  tableName: 'audit_logs',
  timestamps: true,
  createdAt: 'created_at',
  updatedAt: false
});

// 7. Modelo Alertas Comunitarias
const CommunityAlert = sequelize.define('CommunityAlert', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  title: {
    type: DataTypes.STRING(200),
    allowNull: false
  },
  category: {
    type: DataTypes.ENUM('SINPE_MOVIL', 'PHISHING_BANCARIO', 'FALSA_OFERTA', 'ESTAFA_HACIENDA', 'LLAMADA_CARCELARIA'),
    allowNull: false
  },
  severity: {
    type: DataTypes.ENUM('INFORMATIVA', 'MODERADA', 'CRITICA'),
    defaultValue: 'MODERADA'
  },
  description: {
    type: DataTypes.TEXT,
    allowNull: false
  },
  recommendedAction: {
    type: DataTypes.TEXT,
    allowNull: false,
    field: 'recommended_action'
  },
  isActive: {
    type: DataTypes.BOOLEAN,
    defaultValue: true,
    field: 'is_active'
  }
}, {
  tableName: 'community_alerts',
  timestamps: true,
  createdAt: 'created_at',
  updatedAt: false
});

// 8. Modelo Token Revocado / Blacklist (Logout & Seguridad JWT)
const BlacklistedToken = sequelize.define('BlacklistedToken', {
  id: {
    type: DataTypes.INTEGER,
    primaryKey: true,
    autoIncrement: true
  },
  tokenJti: {
    type: DataTypes.STRING(255),
    allowNull: false,
    unique: true,
    field: 'token_jti'
  },
  userId: {
    type: DataTypes.INTEGER,
    allowNull: false,
    field: 'user_id'
  },
  expiresAt: {
    type: DataTypes.DATE,
    allowNull: false,
    field: 'expires_at'
  }
}, {
  tableName: 'blacklisted_tokens',
  timestamps: true,
  createdAt: 'created_at',
  updatedAt: false
});

// Relaciones ORM (3FN)
User.belongsTo(Role, { foreignKey: 'roleId', as: 'role' });
Role.hasMany(User, { foreignKey: 'roleId', as: 'users' });

AnalysisRequest.hasOne(AnalysisResult, { foreignKey: 'requestId', as: 'result' });
AnalysisResult.belongsTo(AnalysisRequest, { foreignKey: 'requestId', as: 'request' });

User.hasMany(AnalysisRequest, { foreignKey: 'userId', as: 'analyses' });
AnalysisRequest.belongsTo(User, { foreignKey: 'userId', as: 'user' });

User.hasMany(BlacklistedToken, { foreignKey: 'userId', as: 'blacklistedTokens' });
BlacklistedToken.belongsTo(User, { foreignKey: 'userId', as: 'user' });

module.exports = {
  sequelize,
  Role,
  User,
  AnalysisRequest,
  AnalysisResult,
  UserConsent,
  AuditLog,
  CommunityAlert,
  BlacklistedToken
};
