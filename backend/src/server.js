const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const swaggerUi = require('swagger-ui-express');
require('dotenv').config();

const swaggerSpec = require('./config/swagger');

const { generalLimiter } = require('./middlewares/rateLimiter');
const errorHandler = require('./middlewares/errorHandler');
const logger = require('./utils/logger');
const { checkDbConnection } = require('./config/db');
const { testSequelizeConnection } = require('./config/sequelize');

// Rutas
const authRoutes = require('./routes/auth.routes');
const analysisRoutes = require('./routes/analysis.routes');
const agentsRoutes = require('./routes/agents.routes');
const reportsRoutes = require('./routes/reports.routes');
const academyRoutes = require('./routes/academy.routes');
const governanceRoutes = require('./routes/governance.routes');
const webhooksRoutes = require('./routes/webhooks.routes');
const externalRoutes = require('./routes/external.routes');

const app = express();
const PORT = process.env.PORT || 5000;

// Middlewares globales de seguridad
app.use(helmet({ contentSecurityPolicy: false }));
app.use(cors({
  origin: '*', // Permitir conexión desde frontend Vite
  methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(generalLimiter);

// Endpoint de verificación de salud
app.get('/health', async (req, res) => {
  const dbConnected = await checkDbConnection();
  const ormConnected = await testSequelizeConnection();
  res.json({
    status: 'ONLINE',
    app: 'SafeLink AI Backend',
    motto: 'Antes de confiar, verifica',
    country: 'Costa Rica',
    timestamp: new Date().toISOString(),
    databaseStatus: dbConnected ? 'CONECTADO_MYSQL' : 'MODO_DEMO_EN_MEMORIA',
    ormStatus: ormConnected ? 'SEQUELIZE_ACTIVO' : 'SEQUELIZE_OFFLINE'
  });
});

// Documentación interactiva OpenAPI / Swagger
app.get('/api-docs.json', (req, res) => {
  res.json(swaggerSpec);
});
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec, {
  customSiteTitle: 'SafeLink AI · Documentación API (Swagger)',
  customCss: `
    .swagger-ui .topbar { background-color: #111111; border-bottom: 2px solid #A855F7; }
    .swagger-ui .topbar .download-url-wrapper { display: none; }
    .swagger-ui .info .title { color: #9333EA; }
  `
}));

// Registro de endpoints de API
app.use('/api/auth', authRoutes);
app.use('/api/analysis', analysisRoutes);
app.use('/api/agents', agentsRoutes);
app.use('/api/reports', reportsRoutes);
app.use('/api/academy', academyRoutes);
app.use('/api/governance', governanceRoutes);
app.use('/api/webhooks', webhooksRoutes);
app.use('/api/external', externalRoutes);

// Manejador centralizado de errores
app.use(errorHandler);

if (process.env.NODE_ENV !== 'test') {
  app.listen(PORT, () => {
    logger.info(`SafeLink AI Backend ejecutándose en el puerto ${PORT}`);
    logger.info(`Identidad: Prevención de fraudes digitales para Costa Rica`);
  });
}

module.exports = app;
