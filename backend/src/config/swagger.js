/**
 * SafeLink AI - Especificación OpenAPI 3.0.3 (Swagger)
 * Documentación interactiva oficial de todos los endpoints REST del backend
 */

const swaggerSpec = {
  openapi: '3.0.3',
  info: {
    title: 'SafeLink AI · API de Prevención de Fraudes Digitales (Costa Rica)',
    version: '1.0.0',
    description:
      'API REST oficial de SafeLink AI ("Antes de confiar, verifica"). Incluye autenticación JWT (30m + JTI revocation) con bcrypt factor 12, autorización RBAC por roles, 9 agentes especializados conectados a OpenRouter (entrada de texto, imagen o audio), SafeDoc AI (documentación automática), OCR con Tesseract.js, APIs reales de Costa Rica (Ministerio de Hacienda y BCCR), cumplimiento Ley 8968 y webhooks de n8n.',
    contact: {
      name: 'Equipo SafeLink AI · Costa Rica',
      email: 'contacto@safelink.cr'
    }
  },
  servers: [
    {
      url: 'http://localhost:5000',
      description: 'Servidor Local de Desarrollo'
    }
  ],
  components: {
    securitySchemes: {
      bearerAuth: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
        description: 'Pegue el token JWT obtenido en POST /api/auth/login (expira en 30 minutos).'
      }
    }
  },
  tags: [
    { name: 'Salud', description: 'Estado del servidor, MySQL y Sequelize ORM' },
    { name: 'Autenticación y Ley 8968', description: 'Registro, Login JWT, Logout con lista negra JTI, Perfil y Derecho al Olvido' },
    { name: 'Análisis y Bloqueo Activo', description: 'Escáner multivector (MailGuard, LinkGuard, ScamGuard, VisionGuard, OfferGuard) y Extensión Chrome' },
    { name: 'Agentes IA (OpenRouter)', description: 'SafeAssistant Chat, SafeCoach Educativo, ThreatIntel CR y estado de agentes' },
    { name: 'Reportes y SafeDoc AI', description: 'Reportes ciudadanos en MySQL y generación automática de documentación con IA' },
    { name: 'APIs Externas Costa Rica', description: 'Consumo real del Ministerio de Hacienda (ATV) y BCCR (Tipo de Cambio)' },
    { name: 'Academia Digital', description: 'Módulos educativos y casos reales de Costa Rica' },
    { name: 'Gobernanza y Auditoría RBAC', description: 'Políticas éticas, documentos RAG, usuarios y bitácoras protegidas por rol' },
    { name: 'Automatización n8n', description: 'Webhooks para integración de workflows de n8n' }
  ],
  paths: {
    '/health': {
      get: {
        tags: ['Salud'],
        summary: 'Verificar salud del backend, MySQL y Sequelize ORM',
        responses: { 200: { description: 'Backend en línea con estado de base de datos' } }
      }
    },
    '/api/auth/register': {
      post: {
        tags: ['Autenticación y Ley 8968'],
        summary: 'Registrar nuevo usuario (bcrypt factor 12 + consentimiento Ley 8968)',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['fullName', 'email', 'password'],
                properties: {
                  fullName: { type: 'string', example: 'Kendall Hernández' },
                  email: { type: 'string', example: 'kendall@safelink.cr' },
                  password: { type: 'string', example: 'SafeLink2026!' },
                  phoneNumber: { type: 'string', example: '+506 8888-1234' }
                }
              }
            }
          }
        },
        responses: { 201: { description: 'Usuario registrado y JWT emitido' }, 409: { description: 'Correo ya registrado' } }
      }
    },
    '/api/auth/login': {
      post: {
        tags: ['Autenticación y Ley 8968'],
        summary: 'Iniciar sesión y obtener JWT (expira en 30m)',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['email', 'password'],
                properties: {
                  email: { type: 'string', example: 'admin@safelink.cr' },
                  password: { type: 'string', example: 'SafeLink2026!' }
                }
              }
            }
          }
        },
        responses: { 200: { description: 'Autenticación exitosa con token JWT' }, 401: { description: 'Credenciales inválidas' } }
      }
    },
    '/api/auth/logout': {
      post: {
        tags: ['Autenticación y Ley 8968'],
        summary: 'Cerrar sesión y revocar JTI en lista negra de MySQL',
        security: [{ bearerAuth: [] }],
        responses: { 200: { description: 'Token revocado exitosamente' } }
      }
    },
    '/api/auth/profile': {
      get: {
        tags: ['Autenticación y Ley 8968'],
        summary: 'Obtener perfil del usuario autenticado',
        security: [{ bearerAuth: [] }],
        responses: { 200: { description: 'Datos del perfil' } }
      },
      put: {
        tags: ['Autenticación y Ley 8968'],
        summary: 'Actualizar nombre y teléfono del perfil',
        security: [{ bearerAuth: [] }],
        requestBody: {
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: { fullName: { type: 'string' }, phoneNumber: { type: 'string' } }
              }
            }
          }
        },
        responses: { 200: { description: 'Perfil actualizado' } }
      }
    },
    '/api/auth/recover-password': {
      post: {
        tags: ['Autenticación y Ley 8968'],
        summary: 'Solicitar token de recuperación de contraseña (15m)',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: { type: 'object', required: ['email'], properties: { email: { type: 'string' } } }
            }
          }
        },
        responses: { 200: { description: 'Instrucciones generadas' } }
      }
    },
    '/api/auth/reset-password': {
      post: {
        tags: ['Autenticación y Ley 8968'],
        summary: 'Restablecer contraseña mediante resetToken JWT',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['resetToken', 'newPassword'],
                properties: { resetToken: { type: 'string' }, newPassword: { type: 'string' } }
              }
            }
          }
        },
        responses: { 200: { description: 'Contraseña actualizada' }, 400: { description: 'Token inválido' } }
      }
    },
    '/api/auth/request-data-deletion': {
      post: {
        tags: ['Autenticación y Ley 8968'],
        summary: 'Solicitar baja y eliminación de datos personales (Derecho al Olvido Ley 8968)',
        security: [{ bearerAuth: [] }],
        responses: { 200: { description: 'Solicitud procesada y auditada' } }
      }
    },
    '/api/analysis/scan': {
      post: {
        tags: ['Análisis y Bloqueo Activo'],
        summary: 'Escanear URL, Correo, Mensaje WhatsApp/SMS u Oferta Laboral con bloqueo activo',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['type', 'content'],
                properties: {
                  type: { type: 'string', enum: ['URL', 'EMAIL', 'TEXT_MESSAGE', 'JOB_OFFER'], example: 'URL' },
                  content: { type: 'string', example: 'http://bac-seguridad-actualizar-cr.com/login' },
                  channel: { type: 'string', enum: ['WEB', 'EXTENSION', 'API', 'MOBILE'], example: 'WEB' }
                }
              }
            }
          }
        },
        responses: { 200: { description: 'Veredicto preventivo, puntaje de riesgo y bandera isBlocked' } }
      }
    },
    '/api/analysis/scan-receipt': {
      post: {
        tags: ['Análisis y Bloqueo Activo'],
        summary: 'Inspección forense de comprobante SINPE Móvil (OpenRouter Vision Base64/URL + Tesseract OCR)',
        requestBody: {
          content: {
            'multipart/form-data': {
              schema: {
                type: 'object',
                properties: {
                  receipt: { type: 'string', format: 'binary' },
                  imageUrl: { type: 'string', example: 'https://ejemplo.cr/comprobante-sinpe.png' },
                  simulatedText: { type: 'string', example: 'SINPE Móvil Banco Nacional ¢65,000' }
                }
              }
            }
          }
        },
        responses: { 200: { description: 'Resultado forense VisionGuard' } }
      }
    },
    '/api/analysis/history': {
      get: {
        tags: ['Análisis y Bloqueo Activo'],
        summary: 'Consultar historial reciente de análisis desde MySQL',
        responses: { 200: { description: 'Lista de análisis persistidos' } }
      }
    },
    '/api/analysis/history/{id}': {
      delete: {
        tags: ['Análisis y Bloqueo Activo'],
        summary: 'Eliminar un análisis del historial (propietario o ROLE_ADMIN)',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: { 200: { description: 'Análisis eliminado' }, 403: { description: 'No autorizado' } }
      }
    },
    '/api/analysis/dashboard-metrics': {
      get: {
        tags: ['Análisis y Bloqueo Activo'],
        summary: 'Métricas por rol y actividad semanal real de los últimos 7 días en MySQL',
        parameters: [
          {
            name: 'role',
            in: 'query',
            schema: { type: 'string', enum: ['ROLE_USER', 'ROLE_SECURITY_ANALYST', 'ROLE_ADMIN', 'ROLE_AUDITOR'] }
          }
        ],
        responses: { 200: { description: 'Métricas KPI y arreglo weeklyActivity' } }
      }
    },
    '/api/agents/status': {
      get: {
        tags: ['Agentes IA (OpenRouter)'],
        summary: 'Estado y modelo OpenRouter asignado a los 8 Agentes IA',
        responses: { 200: { description: 'Catálogo de 8 agentes activos' } }
      }
    },
    '/api/agents/chat': {
      post: {
        tags: ['Agentes IA (OpenRouter)'],
        summary: 'Agente 6 (SafeAssistant): Chat ciudadano preventivo 24/7 vía OpenRouter',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['message'],
                properties: {
                  message: { type: 'string', example: 'Me enviaron un comprobante de SINPE por WhatsApp, ¿cómo verifico?' }
                }
              }
            }
          }
        },
        responses: { 200: { description: 'Respuesta orientativa y consejos prácticos' } }
      }
    },
    '/api/agents/coach/simulation': {
      get: {
        tags: ['Agentes IA (OpenRouter)'],
        summary: 'Agente 7 (SafeCoach): Micro-cápsula y quiz interactivo de ciberseguridad CR',
        parameters: [
          { name: 'category', in: 'query', schema: { type: 'string', example: 'SINPE_MOVIL' } }
        ],
        responses: { 200: { description: 'Escenario y opciones con retroalimentación' } }
      }
    },
    '/api/agents/threat-intel/overview': {
      get: {
        tags: ['Agentes IA (OpenRouter)'],
        summary: 'Agente 8 (ThreatIntel CR): IoCs, alertas comunitarias MySQL y síntesis IA',
        responses: { 200: { description: 'Resumen ejecutivo e indicadores activos' } }
      }
    },
    '/api/reports': {
      get: {
        tags: ['Reportes y SafeDoc AI'],
        summary: 'Listar reportes ciudadanos persistidos en MySQL',
        responses: { 200: { description: 'Lista de reportes' } }
      },
      post: {
        tags: ['Reportes y SafeDoc AI'],
        summary: 'Crear nuevo reporte ciudadano (sanitización PII Ley 8968)',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['incidentType', 'scamEvidence'],
                properties: {
                  incidentType: { type: 'string', example: 'Falso Comprobante SINPE' },
                  suspectEntity: { type: 'string', example: 'Perfil Marketplace' },
                  scamEvidence: { type: 'string', example: 'Captura alterada de depósito por 50,000 colones.' },
                  lossAmountCrc: { type: 'number', example: 50000 }
                }
              }
            }
          }
        },
        responses: { 201: { description: 'Reporte guardado en MySQL' } }
      }
    },
    '/api/reports/generate-ai-doc': {
      post: {
        tags: ['Reportes y SafeDoc AI'],
        summary: 'SafeDoc AI: Generar documentación automática en Markdown desde MySQL + OpenRouter',
        security: [{ bearerAuth: [] }],
        requestBody: {
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  reportType: {
                    type: 'string',
                    enum: ['EJECUTIVO_CIBERSEGURIDAD', 'INCIDENTES_Y_REPORTES', 'AUDITORIA_LEY_8968'],
                    example: 'EJECUTIVO_CIBERSEGURIDAD'
                  },
                  customNotes: { type: 'string', example: 'Enfocarse en estafas de SINPE Móvil y Hacienda CR' }
                }
              }
            }
          }
        },
        responses: { 201: { description: 'Documento Markdown generado con código único y métricas reales' } }
      }
    },
    '/api/external/hacienda/{cedula}': {
      get: {
        tags: ['APIs Externas Costa Rica'],
        summary: 'Consulta en tiempo real al Ministerio de Hacienda (ATV Costa Rica)',
        parameters: [
          { name: 'cedula', in: 'path', required: true, schema: { type: 'string', example: '3101012019' } }
        ],
        responses: { 200: { description: 'Razón social, estado tributario y actividades económicas' } }
      }
    },
    '/api/external/bccr-exchange-rate': {
      get: {
        tags: ['APIs Externas Costa Rica'],
        summary: 'Tipo de cambio oficial diario del Banco Central de Costa Rica (BCCR)',
        responses: { 200: { description: 'Compra, venta y fecha oficial del dólar' } }
      }
    },
    '/api/academy/modules': {
      get: {
        tags: ['Academia Digital'],
        summary: 'Listar módulos y lecciones educativas de Costa Rica desde MySQL',
        responses: { 200: { description: 'Módulos publicados' } }
      }
    },
    '/api/academy/lessons/{id}': {
      get: {
        tags: ['Academia Digital'],
        summary: 'Obtener detalle completo y quiz de una lección',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
        responses: { 200: { description: 'Detalle de lección' } }
      }
    },
    '/api/academy/lessons/{id}/complete': {
      post: {
        tags: ['Academia Digital'],
        summary: 'Registrar completitud y puntaje de quiz en la Academia',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
        responses: { 200: { description: 'Progreso guardado' } }
      }
    },
    '/api/governance/policies': {
      get: {
        tags: ['Gobernanza y Auditoría RBAC'],
        summary: 'Consultar políticas éticas de IA publicadas en MySQL',
        responses: { 200: { description: 'Políticas de gobernanza' } }
      },
      post: {
        tags: ['Gobernanza y Auditoría RBAC'],
        summary: 'Crear nueva política ética (Exclusivo ROLE_ADMIN)',
        security: [{ bearerAuth: [] }],
        responses: { 201: { description: 'Política registrada' } }
      }
    },
    '/api/governance/policies/{id}/publish': {
      patch: {
        tags: ['Gobernanza y Auditoría RBAC'],
        summary: 'Publicar política ética (Exclusivo ROLE_ADMIN)',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
        responses: { 200: { description: 'Política publicada' } }
      }
    },
    '/api/governance/rag-documents': {
      get: {
        tags: ['Gobernanza y Auditoría RBAC'],
        summary: 'Base de conocimiento RAG contextualizada a Costa Rica',
        responses: { 200: { description: 'Documentos RAG activos' } }
      },
      post: {
        tags: ['Gobernanza y Auditoría RBAC'],
        summary: 'Agregar documento a la base RAG (ROLE_ADMIN y ROLE_SECURITY_ANALYST)',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['title', 'category', 'content'],
                properties: {
                  title: { type: 'string', example: 'Teléfonos oficiales OIJ' },
                  category: { type: 'string', example: 'TELEFONOS_OFICIALES' },
                  content: { type: 'string', example: 'Línea confidencial del OIJ: 800-8000-645.' },
                  metadata: { type: 'object' }
                }
              }
            }
          }
        },
        responses: { 201: { description: 'Documento RAG creado y auditado' }, 403: { description: 'Acceso restringido por rol' } }
      }
    },
    '/api/governance/users': {
      get: {
        tags: ['Gobernanza y Auditoría RBAC'],
        summary: 'Directorio de usuarios (Exclusivo ROLE_ADMIN)',
        security: [{ bearerAuth: [] }],
        responses: { 200: { description: 'Listado de usuarios' }, 403: { description: 'Acceso restringido por rol' } }
      }
    },
    '/api/governance/audit-logs': {
      get: {
        tags: ['Gobernanza y Auditoría RBAC'],
        summary: 'Bitácora inmutable de auditoría (Exclusivo ROLE_AUDITOR y ROLE_ADMIN)',
        security: [{ bearerAuth: [] }],
        responses: { 200: { description: 'Eventos de auditoría' }, 403: { description: 'Acceso restringido por rol' } }
      }
    },
    '/api/agents/{code}/analyze': {
      post: {
        tags: ['Agentes IA (OpenRouter)'],
        summary: 'Análisis multimodal de cualquier agente: texto y/o adjunto de imagen o audio',
        description: 'Códigos: mailGuard, linkGuard, scamGuard, callGuard, visionGuard, offerGuard, safeAssistant, safeCoach, threatIntel. Los formatos se detectan por firma binaria (PNG, JPG, WEBP, GIF, WAV, MP3, OGG, FLAC, M4A; máx. 10 MB). visionGuard solo admite imágenes de comprobantes SINPE. Sin OPENROUTER_API_KEY, un adjunto no analizado nunca devuelve SEGURO.',
        security: [{ bearerAuth: [] }, {}],
        parameters: [{ name: 'code', in: 'path', required: true, schema: { type: 'string', enum: ['mailGuard', 'linkGuard', 'scamGuard', 'callGuard', 'visionGuard', 'offerGuard', 'safeAssistant', 'safeCoach', 'threatIntel'] } }],
        requestBody: {
          required: true,
          content: {
            'multipart/form-data': {
              schema: {
                type: 'object',
                properties: {
                  text: { type: 'string', description: 'Texto a analizar (URL, correo, mensaje, oferta o pregunta).' },
                  attachment: { type: 'string', format: 'binary', description: 'Imagen o audio (opcional si se envía texto).' }
                }
              }
            }
          }
        },
        responses: {
          200: { description: 'Resultado del agente con attachmentAnalysis cuando aplica' },
          400: { description: 'Falta texto o adjunto' },
          404: { description: 'Agente desconocido' },
          413: { description: 'Adjunto mayor a 10 MB' },
          415: { description: 'Formato no soportado para ese agente' }
        }
      }
    },
    '/api/agents/threat-intel/alerts': {
      post: {
        tags: ['Agentes IA (OpenRouter)'],
        summary: 'Publicar alerta comunitaria ThreatIntel CR (ROLE_ADMIN y ROLE_SECURITY_ANALYST)',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['title', 'category', 'severity', 'description', 'recommendedAction'],
                properties: {
                  title: { type: 'string', example: 'Llamadas falsas del OIJ' },
                  category: { type: 'string', enum: ['SINPE_MOVIL', 'PHISHING_BANCARIO', 'FALSA_OFERTA', 'ESTAFA_HACIENDA', 'LLAMADA_CARCELARIA'] },
                  severity: { type: 'string', enum: ['INFORMATIVA', 'MODERADA', 'CRITICA'] },
                  description: { type: 'string' },
                  recommendedAction: { type: 'string' },
                  targetInstitutions: { type: 'string' }
                }
              }
            }
          }
        },
        responses: { 201: { description: 'Alerta publicada' }, 403: { description: 'Acceso restringido por rol' } }
      }
    },
    '/api/reports/{id}/status': {
      patch: {
        tags: ['Reportes y SafeDoc AI'],
        summary: 'Cambiar estado de un reporte ciudadano (ROLE_ADMIN y ROLE_SECURITY_ANALYST)',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['status'],
                properties: { status: { type: 'string', enum: ['RECIBIDO', 'EN_REVISION', 'CONFIRMADO', 'DESCARTADO'] } }
              }
            }
          }
        },
        responses: { 200: { description: 'Estado actualizado y auditado' }, 403: { description: 'Acceso restringido por rol' } }
      }
    },
    '/api/academy/progress': {
      get: {
        tags: ['Academia Digital'],
        summary: 'Progreso del usuario autenticado en la Academia',
        security: [{ bearerAuth: [] }],
        responses: { 200: { description: 'Lecciones completadas y puntajes' }, 401: { description: 'Token requerido' } }
      }
    },
    '/api/governance/users/{id}': {
      patch: {
        tags: ['Gobernanza y Auditoría RBAC'],
        summary: 'Activar/desactivar usuario o cambiar su rol (Exclusivo ROLE_ADMIN)',
        security: [{ bearerAuth: [] }],
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  isActive: { type: 'boolean' },
                  role: { type: 'string', enum: ['ROLE_ADMIN', 'ROLE_SECURITY_ANALYST', 'ROLE_USER', 'ROLE_AUDITOR'] }
                }
              }
            }
          }
        },
        responses: { 200: { description: 'Usuario actualizado y auditado' }, 403: { description: 'Acceso restringido por rol' } }
      }
    },
    '/api/governance/data-deletion-requests': {
      get: {
        tags: ['Gobernanza y Auditoría RBAC'],
        summary: 'Solicitudes de eliminación de datos (ROLE_ADMIN y ROLE_AUDITOR)',
        security: [{ bearerAuth: [] }],
        responses: { 200: { description: 'Solicitudes pendientes y procesadas' }, 403: { description: 'Acceso restringido por rol' } }
      }
    },
    '/api/webhooks/n8n-alert-trigger': {
      post: {
        tags: ['Automatización n8n'],
        summary: 'Webhook receptor de alertas críticas desde n8n (persiste en MySQL)',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  threatType: { type: 'string', example: 'Campaña SMS Falso Hacienda CR' },
                  category: { type: 'string', example: 'ESTAFA_HACIENDA' },
                  severity: { type: 'string', enum: ['INFORMATIVA', 'MODERADA', 'CRITICA'], example: 'CRITICA' },
                  targetUrl: { type: 'string', example: 'http://hacienda-multas-cr.xyz' },
                  details: { type: 'string', example: 'Detectada por workflow WF-01-alertas en n8n.' }
                }
              }
            }
          }
        },
        responses: { 201: { description: 'Alerta comunitaria persistida y auditada' } }
      }
    }
  }
};

module.exports = swaggerSpec;
