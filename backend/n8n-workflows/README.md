# SafeLink AI - Flujos de Automatización con n8n

Este directorio contiene los 3 workflows exportados en formato JSON estándar para n8n, diseñados para replicar y automatizar procesos críticos del sistema SafeLink AI.

---

## 1. `WF-01-alertas.json` (Procesamiento y Notificación de Alertas Críticas)
- **Propósito:** Replicar el flujo de ingestión de amenazas en tiempo real.
- **Disparador:** Webhook HTTP POST (`/webhook/safelink-alerts`).
- **Lógica:**
  - Evalúa la severidad de la amenaza (estafas de suplantación bancaria BAC/BNCR/BCR, falsos comprobantes SINPE Móvil o multas del Ministerio de Hacienda).
  - Formatea la alerta comunitaria con lenguaje preventivo y sin tecnicismos que induzcan al pánico.
  - Sincroniza la alerta mediante HTTP Request con el backend de SafeLink AI (`POST /api/webhooks/n8n-alert-trigger`).

---

## 2. `WF-02-reporte-semanal.json` (Consolidación y Resumen Semanal)
- **Propósito:** Automatizar la generación y distribución del reporte semanal de incidentes para analistas de seguridad y la comunidad.
- **Disparador:** Cron semanal programado (Lunes a las 07:00 AM).
- **Lógica:**
  - Consulta las métricas agregadas de los últimos 7 días desde la API de SafeLink AI (`GET /api/analysis/history`).
  - Clasifica las categorías más frecuentes de incidentes en Costa Rica.
  - Genera un resumen ejecutivo listo para envío a los canales oficiales.

---

## 3. `WF-03-bajas.json` (Gobernanza y Cumplimiento de Ley 8968)
- **Propósito:** Replicar el proceso de gobernanza de datos y depuración de indicadores de compromiso (IoCs).
- **Disparador:** Cron diario (02:00 AM).
- **Lógica:**
  - Verifica las solicitudes de derecho al olvido y eliminación de datos personales según la **Ley 8968 de Costa Rica**.
  - Depura indicadores de compromiso (IoCs) inactivos con más de 90 días para evitar falsos positivos acumulados.
  - Registra el evento en la bitácora de auditoría inmutable del sistema.

---

### ¿Cómo importar estos workflows en n8n?
1. Abra su instancia de **n8n** (por ejemplo en `http://localhost:5678`).
2. En el menú superior de Workflows, seleccione **"Import from File"** o presione `Ctrl + O`.
3. Seleccione cualquiera de los archivos `.json` de esta carpeta.
4. Active el switch **"Active"** en la esquina superior derecha del canvas.
