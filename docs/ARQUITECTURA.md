# Arquitectura del Sistema — SafeLink AI (Costa Rica)

## Visión General
SafeLink AI sigue una arquitectura cliente-servidor desacoplada con patrón **MVC estricto** en el backend, persistencia relacional en **Tercera Forma Normal (3FN)** mediante **Sequelize ORM + MySQL**, orquestación multi-agente de IA mediante **OpenRouter (SDK oficial `openai`)**, y protección directa en el navegador mediante la extensión **SafeLink Shield (Manifest V3)**.

## Capas del Sistema

1. **Capa de Presentación (`frontend/` y `extension/`):**
   - Aplicación web en **React + Vite + Tailwind CSS** con modo Claro/Oscuro dinámico, diseño 100% responsivo (PC, Tablet y Móvil) y navegación restringida estrictamente a la sesión y rol autenticado.
   - Extensión de Chrome **SafeLink Shield** que intercepta URLs y mensajes sospechosos en cualquier página web y despliega un escudo bloqueador activo.

2. **Capa de API y Seguridad (`backend/src/routes/` y `backend/src/middlewares/`):**
   - `authJwt.js`: firma y verificación de tokens JWT (TTL 30 minutos) con revocación por identificador único `jti` en `blacklisted_tokens`.
   - `roleGuard.js`: autorización RBAC para `ROLE_ADMIN`, `ROLE_SECURITY_ANALYST`, `ROLE_AUDITOR` y `ROLE_USER`.
   - `validator.js`: validación estricta de payloads con esquemas **Zod**.
   - `rateLimiter.js` y `helmet`: mitigación de fuerza bruta y cabeceras HTTP seguras.
   - Documentación interactiva **Swagger / OpenAPI 3.0.3** en `/api-docs`.

3. **Capa de Negocio e Inteligencia Artificial (`backend/src/controllers/` y `backend/src/services/`):**
   - Servicio centralizado `openRouterService.js` usando `OPENROUTER_BASE_URL`, `OPENROUTER_TEXT_MODEL` y `OPENROUTER_VISION_MODEL` (Base64 y URL).
   - **8 Agentes Especializados:** MailGuard, LinkGuard, ScamGuard, VisionGuard (OCR + Visión), OfferGuard, SafeAssistant, SafeCoach y ThreatIntel CR.
   - **SafeDoc AI:** generador automático de reportes en documentación (`.md`, `.doc`, PDF) con datos en vivo de MySQL.
   - **APIs Externas Oficiales:** Ministerio de Hacienda (ATV), Banco Central de Costa Rica (BCCR) y VirusTotal API v3.

4. **Capa de Datos y Automatización (`backend/src/models/`, `database/` y `n8n-workflows/`):**
   - 17 tablas MySQL en 3FN (`safe_link`).
   - 3 workflows JSON para **n8n**: alertas comunitarias en tiempo real, resumen semanal y depuración/bajas Ley 8968.
