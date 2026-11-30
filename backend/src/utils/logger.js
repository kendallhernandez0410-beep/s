const { redactPII } = require('./piiRedactor');

const logger = {
  info: (msg, meta = {}) => {
    const sanitizedMeta = typeof meta === 'string' ? redactPII(meta) : JSON.stringify(meta);
    console.log(`[INFO] [${new Date().toISOString()}] ${redactPII(msg)} ${sanitizedMeta !== '{}' ? sanitizedMeta : ''}`);
  },
  warn: (msg, meta = {}) => {
    console.warn(`[WARN] [${new Date().toISOString()}] ${redactPII(msg)}`, meta);
  },
  error: (msg, error = {}) => {
    console.error(`[ERROR] [${new Date().toISOString()}] ${redactPII(msg)}`, error?.message || error);
  }
};

module.exports = logger;
