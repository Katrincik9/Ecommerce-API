import { createApp } from './app.js';
import { loadConfig } from './config/config.js';

try {
  const config = loadConfig();
  const app = createApp();
  const server = app.listen(config.port, () => {
    console.info(`API listening on port ${config.port}`);
  });
  server.on('error', () => {
    console.error('Server listener failed. Check address and port availability.');
    process.exitCode = 1;
  });
} catch {
  console.error('Server startup failed.');
  process.exitCode = 1;
}
