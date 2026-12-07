# Guión de Defensa del Proyecto (5 Minutos) — SafeLink AI

## Minuto 1: Problema y Arquitectura
- **Contexto:** Prevención de fraudes digitales reales en Costa Rica (falsos comprobantes SINPE Móvil, phishing BAC/BNCR/BCR, falsos SMS del Ministerio de Hacienda y llamadas carcelarias).
- **Stack:** React + Vite + Tailwind (Modo Claro/Oscuro y Responsive), Node.js + Express MVC, MySQL 3FN (17 tablas) con Sequelize ORM, OpenRouter AI, n8n y Extensión Chrome.

## Minuto 2: Autenticación, Seguridad y Roles (RBAC)
1. Abrir `http://localhost:5173`: mostrar que sin sesión iniciada **solo aparece Login/Registro**.
2. Iniciar sesión como **Admin** (`admin@safelink.cr` / `SafeLink2026!`): mostrar el Dashboard con métricas y actividad semanal real desde MySQL.
3. Explicar **bcrypt factor 12**, **JWT de 30m con lista negra JTI** y mostrar que el menú se adapta exclusivamente al rol de la sesión.

## Minuto 3: Los 9 Agentes IA (OpenRouter, texto/imagen/audio) + Bloqueo Activo + Extensión Chrome
1. Ir a **Agentes IA** → probar **ScamGuard** o **LinkGuard** con `http://bac-seguridad-actualizar-cr.com/login` → mostrar la tarjeta roja de **AMENAZA NEUTRALIZADA Y BLOQUEADA**.
2. Probar **SafeAssistant** (chat 24/7 con OpenRouter) y **VisionGuard** (modelo de visión para comprobantes SINPE).
3. Mostrar la extensión **SafeLink Shield** instalada en Chrome bloqueando un mensaje de estafa directamente sobre el navegador.

## Minuto 4: APIs Reales de Costa Rica + SafeDoc AI + Swagger
1. Ir a **Hacienda & BCCR** → consultar la cédula jurídica `3101012019` en vivo contra el Ministerio de Hacienda y mostrar el tipo de cambio oficial del BCCR.
2. Ir a **Reportes** → hacer clic en **Generar Documentación Automática (SafeDoc AI)** y descargar el informe en `.md`, Word o PDF.
3. Abrir **`http://localhost:5000/api-docs`** para mostrar los endpoints documentados en Swagger (ver también `docs/API_REFERENCIA.md`).

## Minuto 5: Pruebas Unitarias, Ley 8968 y GitHub
1. Ejecutar `cd backend && npm test` → mostrar **10/10 suites y 41/41 pruebas Jest aprobadas**.
2. Mostrar **Gobernanza y bitácoras** (`audit_logs`) y el flujo de **Derecho al Olvido (Ley 8968)**.
3. Mostrar en GitHub los 3 workflows de `n8n` (`backend/n8n-workflows/`), las ramas y `.env` excluido del repositorio.
