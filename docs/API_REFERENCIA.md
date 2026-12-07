# Referencia de la API REST — SafeLink AI

Generada a partir de la pila real de rutas Express (`backend/src/server.js` y `backend/src/routes/*.routes.js`). Documentación interactiva completa: **http://localhost:5000/api-docs** (OpenAPI 3.0.3).

Base URL: `http://localhost:5000`. Autenticación: cabecera `Authorization: Bearer <JWT>` (expira en 30 minutos).

| Método | Ruta | Autenticación | Roles permitidos |
|---|---|---|---|
| POST | `/api/auth/register` | Público | — |
| POST | `/api/auth/login` | Público | — |
| POST | `/api/auth/logout` | JWT (obligatorio) | — |
| GET | `/api/auth/profile` | JWT (obligatorio) | — |
| PUT | `/api/auth/profile` | JWT (obligatorio) | — |
| POST | `/api/auth/recover-password` | Público | — |
| POST | `/api/auth/reset-password` | Público | — |
| POST | `/api/auth/request-data-deletion` | JWT (obligatorio) | — |
| GET | `/api/analysis/dashboard-metrics` | JWT opcional | — |
| POST | `/api/analysis/scan` | JWT opcional | — |
| POST | `/api/analysis/scan-receipt` | JWT opcional | — |
| GET | `/api/analysis/history` | JWT opcional | — |
| DELETE | `/api/analysis/history/:id` | JWT (obligatorio) | — |
| POST | `/api/agents/:code/analyze` | JWT opcional | — |
| POST | `/api/agents/chat` | Público | — |
| GET | `/api/agents/coach/simulation` | Público | — |
| GET | `/api/agents/threat-intel/overview` | Público | — |
| POST | `/api/agents/threat-intel/alerts` | JWT (obligatorio) | ROLE_ADMIN, ROLE_SECURITY_ANALYST |
| GET | `/api/agents/status` | Público | — |
| GET | `/api/reports/` | Público | — |
| POST | `/api/reports/` | JWT opcional | — |
| POST | `/api/reports/generate-ai-doc` | JWT opcional | — |
| PATCH | `/api/reports/:id/status` | JWT (obligatorio) | ROLE_ADMIN, ROLE_SECURITY_ANALYST |
| GET | `/api/academy/modules` | Público | — |
| GET | `/api/academy/lessons/:id` | Público | — |
| GET | `/api/academy/progress` | JWT (obligatorio) | — |
| POST | `/api/academy/lessons/:id/complete` | JWT (obligatorio) | — |
| GET | `/api/governance/policies` | Público | ROLE_ADMIN (POST) |
| POST | `/api/governance/policies` | JWT (obligatorio) | ROLE_ADMIN (POST) |
| PATCH | `/api/governance/policies/:id/publish` | JWT (obligatorio) | ROLE_ADMIN |
| GET | `/api/governance/rag-documents` | Público | ROLE_ADMIN, ROLE_SECURITY_ANALYST (POST) |
| POST | `/api/governance/rag-documents` | JWT (obligatorio) | ROLE_ADMIN, ROLE_SECURITY_ANALYST (POST) |
| GET | `/api/governance/users` | JWT (obligatorio) | ROLE_ADMIN |
| PATCH | `/api/governance/users/:id` | JWT (obligatorio) | ROLE_ADMIN |
| GET | `/api/governance/audit-logs` | JWT (obligatorio) | ROLE_AUDITOR, ROLE_ADMIN |
| GET | `/api/governance/data-deletion-requests` | JWT (obligatorio) | ROLE_ADMIN, ROLE_AUDITOR |
| POST | `/api/webhooks/n8n-alert-trigger` | Público | — |
| GET | `/api/external/hacienda/:cedula` | Público | — |
| GET | `/api/external/bccr-exchange-rate` | Público | — |

## Notas
- **Público** significa sin token; algunos endpoints públicos aceptan token opcional para asociar el registro al usuario.
- La restricción por rol se aplica con `roleGuard` en el backend (403 si el rol no coincide).
- Las rutas `/api/analysis/scan-receipt` y `/api/agents/:code/analyze` aceptan multipart (campo `receipt` o `attachment`, máx. 10 MB).
- Advertencia de seguridad conocida: `POST /api/auth/recover-password` devuelve `resetToken` en la respuesta; ver el informe de auditoría antes de exponer el servicio fuera de desarrollo.
