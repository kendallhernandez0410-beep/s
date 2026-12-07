# SafeLink AI · Automatizaciones con n8n

## Estructura
- `docker-compose.yml`: Contenedor `n8n` en puerto `5678`, zona horaria `America/Costa_Rica`, almacenamiento persistente (`n8n_data`) y comunicación con el backend vía `host.docker.internal:5000`.
- `.env.example`: Plantilla de variables de entorno sin credenciales reales.
- `workflows/01-onboarding-usuarios.json`: Workflow 1 (Onboarding, bienvenida HTML y notificación interna).
- `workflows/02-alertas-seguridad.json`: Workflow 2 (Clasificación de riesgo y alertas de amenazas digitales).
- `workflows/03-gobernanza-datos.json`: Workflow 3 (Gobernanza y eliminación de datos Ley N.° 8968).

## Puesta en marcha
1. Copia `n8n/.env.example` a `n8n/.env` y define `N8N_ENCRYPTION_KEY`, `N8N_WEBHOOK_SECRET` y `WORKFLOW_SERVICE_TOKEN`.
2. Ejecuta `docker compose up -d` dentro de `n8n/` (o `n8n start` si usas la instalación local).
3. Importa los 3 archivos JSON desde `n8n/workflows/` y activa cada workflow.
