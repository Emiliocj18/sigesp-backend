// Configuracion PM2 (referencia; aun no en uso).
// Una sola instancia hasta que la denylist de tokens sea compartida.
const path = require('path');

module.exports = {
  apps: [
    {
      name: 'sigesp-api',
      cwd: __dirname,
      script: path.join('dist', 'main.js'),
      instances: 1,
      exec_mode: 'fork',
      autorestart: true,
      max_memory_restart: '512M',
      time: true,
      // PORT y TRUST_PROXY se leen del .env; NODE_ENV se fuerza aqui.
      env: {
        NODE_ENV: 'production',
      },
      out_file: path.join('logs', 'out.log'),
      error_file: path.join('logs', 'err.log'),
      merge_logs: true,
    },
  ],
};
