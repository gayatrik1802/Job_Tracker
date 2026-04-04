module.exports = {
  apps: [
    {
      name: 'job-tracker-api',
      script: 'server.js',
      instances: 1,
      autorestart: true,
      watch: false,
      max_memory_restart: '1G',
      env: {
        NODE_ENV: 'production',
        PORT: 3000
      },
      error_file: './logs/err.log',
      out_file: './logs/out.log',
      log_file: './logs/combined.log',
      time: true
    },
    {
      name: 'job-parser',
      script: 'parser_service.py',
      interpreter: 'python3',
      instances: 1,
      autorestart: true,
      watch: false,
      max_memory_restart: '512M',
      env: {
        FLASK_ENV: 'production'
      },
      error_file: './logs/parser-err.log',
      out_file: './logs/parser-out.log',
      log_file: './logs/parser-combined.log',
      time: true
    }
  ]
};