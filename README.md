# SafeLink AI - Prevención de Fraudes Digitales (Costa Rica)
> *"Antes de confiar, verifica"*

SafeLink AI es una plataforma web integral de ciberdefensa ciudadana y prevención de fraudes digitales adaptada a la realidad costarricense (SINPE Móvil, suplantación bancaria BAC/BNCR/BCR, falsas notificaciones del Ministerio de Hacienda y estafas telefónicas carcelarias).

---

## 📋 Matriz de Cumplimiento de Entregables Académicos

| # | Entregable Solicitado | Estado | Ubicación en el Proyecto |
|---|---|:---:|---|
| 1 | **Frontend en React y backend en Node.js con Express** | ✅ Cumplido | `frontend/` (React + Vite + Tailwind CSS) y `backend/` (Node.js + Express). |
| 2 | **Conexión a base de datos SQL relacional con todas las entidades** | ✅ Cumplido | MySQL (`safe_link`) con 17 tablas normalizadas en 3FN y Sequelize ORM (`backend/src/models/index.js`). |
| 3 | **Contraseñas encriptadas con bcrypt** | ✅ Cumplido | `BCRYPT_SALT_ROUNDS = 12` en `backend/src/controllers/auth.controller.js` y semillas `seed.sql`. |
| 4 | **JWT configurado con secreto en .env y expiración** | ✅ Cumplido | `JWT_SECRET` en `.env`, TTL estricto de 30m y lista negra de revocación JTI (`authJwt.js`). |
| 5 | **Acceso y autorización por roles, validados en el backend** | ✅ Cumplido | Middleware `roleGuard.js` validando `ROLE_ADMIN`, `ROLE_SECURITY_ANALYST`, `ROLE_AUDITOR`, `ROLE_USER`. |
| 6 | **Middlewares de validación, modelos, controladores y rutas separados** | ✅ Cumplido | Arquitectura MVC estricta: `middlewares/` (Zod, JWT, roles), `models/` (Sequelize), `controllers/`, `routes/`. |
| 7 | **Archivo .env con todas las credenciales, excluido del repositorio** | ✅ Cumplido | Excluido en `.gitignore`. Archivo plantilla documentado en `backend/.env.example`. |
| 8 | **Carpeta services con al menos 8 agentes de IA funcionales** | ✅ Cumplido | `backend/src/services/agents/`: MailGuard, LinkGuard, ScamGuard, VisionGuard, OfferGuard, SafeAssistant, SafeCoach, ThreatIntel. |
| 9 | **Consumo de al menos una API externa real (Hacienda o BCCR)** | ✅ Cumplido | `backend/src/services/externalService.js` consumiendo en vivo el **Ministerio de Hacienda (ATV)** y el **BCCR (Tipo de Cambio)**. |
| 10 | **3 workflows de n8n que repliquen procesos del sistema** | ✅ Cumplido | `backend/n8n-workflows/`: Alertas críticas, consolidación semanal y gobernanza/bajas de datos. |
| 11 | **Login y registro (o registro interno en intranet)** | ✅ Cumplido | Pantallas `01 Login`, `02 Registro`, `03 Recuperación` con consentimiento Ley 8968 y auditoría. |
| 12 | **Pruebas unitarias con Jest** | ✅ Cumplido | `backend/tests/`: 41 pruebas automatizadas aprobadas en 10 suites (Auth, RBAC, APIs Externas, Agentes, OpenRouter, OCR, SafeDoc AI, Swagger, Endpoints y Multimodal). |
| 13 | **GitHub con uso de ramas y pull requests** | ✅ Cumplido | Flujo GitFlow con ramas `main`, `develop` y `feature/academic-deliverables`. |
| 14 | **Política de privacidad, términos y condiciones y eliminación de datos** | ✅ Cumplido | Pantallas 18, 19, 20, 21, 22 y endpoints de derecho al olvido y anonimización según Ley 8968. |

---

## 🎨 Identidad Visual y Diseño
- Tema: **Cyber Purple** (Modo Oscuro oficial) y **Modo Claro** dinámico seleccionable con un clic.
- Paleta exacta: `#000000` (Fondo), `#111111` (Tarjetas), `#222222` (Bordes/Elevación), `#A855F7` (Primario), `#D8B4FE` (Lavanda / Acento), `#F8F5FF` (Texto), `#4EDEA3` (Estado Seguro / Activo), `#FF9DAB` (Alerta / Riesgo).
- Diseño **100% Responsivo** adaptado a cualquier dispositivo: computadoras, tablets y smartphones (con drawer menu móvil y simulador de dispositivos).
- 31 Pantallas completas implementadas siguiendo el anteproyecto y libro de marca oficial.

---

## 🏛️ Arquitectura MVC del Backend

```text
backend/
├── src/
│   ├── config/              # Conexión MySQL pool y Sequelize ORM
│   ├── controllers/         # Controladores MVC separados
│   │   ├── auth.controller.js
│   │   ├── analysis.controller.js
│   │   ├── external.controller.js
│   │   └── governance.controller.js
│   ├── middlewares/         # Middlewares especializados
│   │   ├── authJwt.js       # JWT 30m + JTI revocation list
│   │   ├── roleGuard.js     # Autorización RBAC por roles
│   │   ├── validator.js     # Validación con esquemas Zod
│   │   ├── rateLimiter.js   # Limitador de peticiones Express
│   │   └── errorHandler.js  # Manejador central de excepciones
│   ├── models/              # Modelos Sequelize en 3FN
│   ├── routes/              # Mapeo limpio de URLs a controladores
│   │   ├── auth.routes.js
│   │   ├── analysis.routes.js
│   │   ├── external.routes.js
│   │   ├── governance.routes.js
│   │   ├── agents.routes.js
│   │   ├── academy.routes.js
│   │   ├── reports.routes.js
│   │   └── webhooks.routes.js
│   ├── services/            # Lógica de negocio y agentes IA
│   │   ├── index.js         # Exportación centralizada
│   │   ├── externalService.js # APIs de Hacienda CR y BCCR
│   │   └── agents/          # 9 Agentes especializados (entrada texto, imagen o audio)
│   │       ├── mailGuard.js
│   │       ├── linkGuard.js
│   │       ├── scamGuard.js
│   │       ├── visionGuard.js
│   │       ├── offerGuard.js
│   │       ├── safeAssistant.js
│   │       ├── safeCoach.js
│   │       └── threatIntel.js
│   └── server.js            # Inicialización de la aplicación Express
├── database/                # Scripts SQL relacionales (3FN)
├── n8n-workflows/           # 3 Flujos automatizados JSON + documentación
├── tests/                   # 41 pruebas Jest en 10 suites (Auth, RBAC, External, Agentes, Endpoints, Swagger, Multimodal)
└── .env.example             # Variables de entorno documentadas
```

---

## 🌐 Consumo de APIs Externas Reales de Costa Rica

SafeLink AI consume directamente APIs públicas del ecosistema digital de Costa Rica:

1. **Ministerio de Hacienda (Consulta Tributaria ATV)**:
   - Endpoint: `https://api.hacienda.go.cr/fe/ae?identificacion={cedula}`
   - Función: `consultarHaciendaCedula(cedula)`
   - Valida la existencia legal de personas físicas o jurídicas, su estado tributario (`Inscrito`, omiso, moroso) y actividades económicas para descartar suplantaciones de facturas o multas falsas.

2. **Banco Central de Costa Rica (BCCR - Tipo de Cambio Oficial)**:
   - Endpoint: `https://tipodecambio.paginasweb.cr/api`
   - Función: `obtenerTipoCambioBCCR()`
   - Obtiene en tiempo real los valores oficiales de compra y venta del dólar estadounidense para verificar montos y conversiones monetarias en análisis de fraudes.

---

## 🤖 Los 8 Agentes Especializados de IA

1. **MailGuard**: Análisis forense de encabezados de correo, remitentes falsos y SPF/DKIM spoofing.
2. **LinkGuard**: Inspección de phishing, dominios homógrafos (typosquatting) y bloqueo preventivo de URLs.
3. **ScamGuard**: Detección de patrones de urgencia, extorsión carcelaria y estafas vía WhatsApp/SMS.
4. **VisionGuard**: Análisis forense de capturas de pantalla de comprobantes de SINPE Móvil.
5. **OfferGuard**: Detección de ofertas laborales fraudulentas y esquemas piramidales.
6. **SafeAssistant**: Chatbot ciudadano 24/7 de orientación preventiva en lenguaje amigable.
7. **SafeCoach**: Micro-cápsulas educativas y quizzes interactivos de ciberseguridad.
8. **ThreatIntel**: Monitoreo y agregación de indicadores de compromiso (IoCs) específicos de Costa Rica.
9. **CallGuard**: Detección de llamadas fraudulentas (llamada carcelaria, falso OIJ/Hacienda, llamada tripartita, secuestro virtual) desde transcripción o audio (`OPENROUTER_AUDIO_MODEL`).

**Entrada multimodal:** todos los agentes aceptan además de texto una imagen o un audio mediante `POST /api/agents/:code/analyze` (multipart, campo `attachment`, máx. 10 MB). VisionGuard sigue siendo el detector forense de comprobantes SINPE falsos y solo admite imágenes.

---

## 🚀 Puesta en Marcha

### 1. Backend
```bash
cd backend
npm install
npm test       # Ejecuta las 41 pruebas unitarias Jest
npm start      # Inicia el backend en http://localhost:5000
```

### 2. Frontend
```bash
cd frontend
npm install
npm run dev    # Inicia el servidor de desarrollo en http://localhost:5173
```

---

## 🧪 Ejecución de Pruebas Unitarias
El proyecto cuenta con un conjunto de pruebas automatizadas con Jest que validan:
- Cifrado seguro de contraseñas con bcrypt (factor 12).
- Emisión, expiración (30m) y rechazo de tokens JWT.
- Control de acceso por roles (RBAC) con códigos 401 y 403 Forbidden.
- Respuestas y contingencia de APIs externas de Costa Rica.
- Veredictos de riesgo y sanitización PII de los agentes de IA.

```bash
cd backend
npm test
```
*Resultado: 10 suites de prueba aprobadas, 41 tests pasando exitosamente (incluyendo OpenRouter AI, Tesseract.js OCR, VirusTotal API v3, Swagger y endpoints REST).*
