const { Sequelize } = require('sequelize');
require('dotenv').config();

const sequelize = new Sequelize(
  process.env.DB_NAME || 'safe_link',
  process.env.DB_USER || 'root',
  process.env.DB_PASSWORD || '1234',
  {
    host: process.env.DB_HOST || '127.0.0.1',
    port: Number(process.env.DB_PORT) || 3306,
    dialect: 'mysql',
    logging: process.env.NODE_ENV === 'development' ? false : false, // Desactivar logs verbose en consola
    pool: {
      max: 10,
      min: 0,
      acquire: 30000,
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
    console.warn('[Sequelize] Advertencia de conexión:', error.message);
    return false;
  }
}

module.exports = {
  sequelize,
  testSequelizeConnection
};
