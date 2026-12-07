const mysql = require('mysql2/promise');
const { getDatabaseConfig } = require('./databaseConfig');

// Este pool comparte exactamente las mismas credenciales y base que Sequelize.
let pool = null;

function createPool() {
  try {
    pool = mysql.createPool({
      ...getDatabaseConfig(),
      waitForConnections: true,
      connectionLimit: 10,
      queueLimit: 0,
      enableKeepAlive: true,
      keepAliveInitialDelay: 0
    });
  } catch (error) {
    console.warn('[DB] No se pudo crear el pool MySQL:', error.code || error.name || 'ERROR');
  }
}

createPool();

// Verificador de salud de la conexión
async function checkDbConnection() {
  if (!pool) return false;
  try {
    const connection = await pool.getConnection();
    connection.release();
    return true;
  } catch (error) {
    console.warn('[DB] MySQL no disponible:', error.code || error.name || 'ERROR');
    return false;
  }
}

module.exports = {
  pool,
  checkDbConnection
};
