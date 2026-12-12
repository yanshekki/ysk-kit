/** PM2: API + worker. Raise ysk-api instances only when REDIS_URL is set (Socket.IO Redis adapter).
 *  NODE_ENV=production does not change the listen host. Unset API_HOST binds 0.0.0.0 so nginx,
 *  other hosts, and containers keep reaching API_PORT (default 3001). Set API_HOST=127.0.0.1 in
 *  .env for loopback-only. Do not set API_HOST here — node --env-file=.env must be able to set it.
 */
module.exports = {
  apps: [
    {
      name: 'ysk-api',
      script: 'apps/api/dist/main.js',
      interpreter: 'node',
      interpreter_args: '--env-file=.env',
      instances: 1,
      exec_mode: 'fork',
      env: { NODE_ENV: 'production', RUN_WORKERS: '0' },
    },
    {
      name: 'ysk-worker',
      script: 'apps/api/dist/worker.js',
      interpreter: 'node',
      interpreter_args: '--env-file=.env',
      instances: 1,
      exec_mode: 'fork',
      env: { NODE_ENV: 'production' },
    },
  ],
};
