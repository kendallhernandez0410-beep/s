# SafeLink AI - Prevención de Fraudes Digitales (Costa Rica)
> *"Antes de confiar, verifica"*

SafeLink AI es una plataforma web integral de ciberdefensa ciudadana y prevención de fraudes digitales adaptada a la realidad de Costa Rica (SINPE Móvil, suplantación bancaria del BAC/BNCR/BCR, falsas notificaciones del Ministerio de Hacienda y estafas telefónicas carcelarias).

---

## 🎨 Identidad Visual y Diseño
- Tema: **Cyber Purple**
- Paleta exacta: `#000000` (Fondo), `#111111` (Tarjetas), `#222222` (Bordes/Elevación), `#A855F7` (Primario), `#D8B4FE` (Lavanda / Acento), `#F8F5FF` (Texto), `#4EDEA3` (Estado Seguro / Activo), `#FF9DAB` (Alerta / Riesgo).
- Tipografía: `Lato` y `Fira Code / JetBrains Mono` para datos técnicos.
- 31 Pantallas completas implementadas en escritorio y móvil siguiendo el libro de marca oficial.

---

## 🏛️ Arquitectura del Proyecto

```text
proyecto graduacion/
├── backend/
│   ├── src/
│   │   ├── config/          # Pool MySQL con reconexión
│   │   ├── controllers/     # Controladores REST
│   │   ├── middlewares/     # JWT (exp 30m), roles, rateLimiter, sanitización
│   │   ├── models/          # Modelos y consultas SQL
│   │   ├── routes/          # auth, analysis, agents, reports, academy, governance, webhooks
│   │   ├── services/        # 8 Agentes especializados y VirusTotal Service
│   │   │   └── agents/      # mailGuard, linkGuard, scamGuard, visionGuard, offerGuard, safeAssistant, safeCoach, threatIntel
│   │   ├── utils/           # logger (sin secretos), piiRedactor (Ley 8968)
│   │   └── server.js        # Punto de entrada Express
│   ├── database/
│   │   ├── schema.sql       # 17 tablas en 3FN con PK, FK e índices
│   │   └── seed.sql         # Roles, usuarios con bcrypt factor 12, políticas v1.0 y RAG
│   ├── n8n-workflows/       # WF-01-alertas.json, WF-02-reporte-semanal.json, WF-03-bajas.json
│   ├── tests/               # Pruebas unitarias de agentes y sanitización (Jest)
│   ├── .env.example
│   └── package.json
└── frontend/
    ├── src/
    │   ├── components/      # Pantallas y componentes Cyber Purple
    │   ├── context/         # AuthContext
    │   ├── App.jsx          # Navegador de las 31 pantallas (Desktop y Móvil)
    │   ├── index.css        # Variables y Tailwind CSS
    │   └── main.jsx
    ├── index.html
    ├── tailwind.config.js
    ├── vite.config.js
    └── package.json
```

---

## 🚀 Puesta en Marcha

### 1. Backend
```bash
cd backend
npm install
npm run test    # Ejecutar pruebas Jest
npm start       # Inicia en http://localhost:5000
```

### 2. Frontend
```bash
cd frontend
npm install
npm run dev     # Inicia en http://localhost:5173
```

---

## 🛡️ Credenciales de Demostración
- **Administrador:** `admin@safelink.cr` / `SafeLink2026!`
- **Analista:** `analyst@safelink.cr` / `SafeLink2026!`
- **Usuario Ciudadano:** `mariana@safelink.cr` / `SafeLink2026!`
