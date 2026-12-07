require('dotenv').config();

function getDatabaseConfig() {
  return {
    host: process.env.DB_HOST || '127.0.0.1',
    port: Number(process.env.DB_PORT) || 3306,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'safe_link',
    connectTimeout: 3000
  };
}

module.exports = { getDatabaseConfig };
