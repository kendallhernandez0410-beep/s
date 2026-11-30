const mysql = require('mysql2/promise');
require('dotenv').config();

// Configuración de pool con reconexión y fallback de memoria si la BD no está disponible
let pool = null;

function createPool() {
  try {
    pool = mysql.createPool({
      host: process.env.DB_HOST || '127.0.0.1',
      port: Number(process.env.DB_PORT) || 3306,
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      database: process.env.DB_NAME || 'safelink_db',
      waitForConnections: true,
      connectionLimit: 10,
      queueLimit: 0,
      enableKeepAlive: true,
      keepAliveInitialDelay: 0
    });
  } catch (error) {
    console.warn('[DB] Warning creating MySQL pool:', error.message);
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
    return false;
  }
}

module.exports = {
  pool,
  checkDbConnection
};
