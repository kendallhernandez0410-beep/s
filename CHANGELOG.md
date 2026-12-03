# Changelog — SafeLink AI (Costa Rica)

Todos los hitos principales del desarrollo de **SafeLink AI** (*"Antes de confiar, verifica"*):

## [1.4.0] — Extensión Chrome, Swagger y Documentación Automática
- **SafeLink Shield (`extension/`):** Extensión oficial de Chrome (Manifest V3) con menú contextual clic derecho, popup escáner y bloqueo activo en pantalla completa.
- **Swagger / OpenAPI 3.0.3:** Documentación interactiva oficial montada en `/api-docs` y `/api-docs.json`.
- **SafeDoc AI:** Agente de generación automática de reportes en documentación (`.md`, Word `.doc` y PDF) conectado a MySQL + OpenRouter.
- **Guías de Defensa y Arquitectura (`docs/`):** Documentación de arquitectura, Ley 8968, guión de defensa de 5 minutos y guía rápida de pruebas de API.

## [1.3.0] — OpenRouter SDK (8 Agentes IA) y Navegación por Sesión
- Integración del SDK oficial `openai` apuntando a OpenRouter (`OPENROUTER_TEXT_MODEL` y `OPENROUTER_VISION_MODEL` con soporte Base64 y URL en VisionGuard).
- Segmentación estricta de la interfaz por sesión iniciada y rol (RBAC en frontend y backend).
- Corrección integral del modo Móvil (grillas de 1 columna, drawer funcional y barra de navegación inferior estilo app).

## [1.2.0] — Persistencia Total MySQL (Sequelize ORM) y APIs Oficiales CR
- 15 modelos Sequelize en 3FN y arquitectura MVC completa con controladores separados.
- Consumo en tiempo real del **Ministerio de Hacienda (ATV)**, **Banco Central de Costa Rica (BCCR)** y **VirusTotal API v3**.
- OCR real con **Tesseract.js** para comprobantes SINPE Móvil.

## [1.1.0] — Seguridad Avanzada, Modo Claro/Oscuro y Primer Avance
- Autenticación con **bcrypt factor 12**, **JWT (30m)** y lista negra de revocación `jti`.
- Cumplimiento **Ley 8968** (sanitización PII, consentimiento informado y flujo de eliminación de datos).
- Modo Claro y Modo Oscuro dinámico + 3 workflows JSON para **n8n**.
