const { Sequelize } = require('sequelize');
const { getDatabaseConfig } = require('./databaseConfig');

const dbConfig = getDatabaseConfig();

const sequelize = new Sequelize(
  dbConfig.database,
  dbConfig.user,
  dbConfig.password,
  {
    host: dbConfig.host,
    port: dbConfig.port,
    dialect: 'mysql',
    logging: false,
    dialectOptions: {
      connectTimeout: dbConfig.connectTimeout
    },
    pool: {
      max: 10,
      min: 0,
      acquire: 3000,
      idle: 10000
    },
    define: {
      timestamps: true,
      underscored: true
    }
  }
);

// Verificador de conexión Sequelize
async function testSequelizeConnection() {
  try {
    await sequelize.authenticate();
    return true;
  } catch (error) {
    console.warn('[Sequelize] MySQL no disponible:', error.original?.code || error.name || 'ERROR');
    return false;
  }
}

module.exports = {
  sequelize,
  testSequelizeConnection
};
