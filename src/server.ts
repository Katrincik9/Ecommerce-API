import { createApp } from './app.js';
import { loadConfig } from './config/config.js';
import { createDependencies } from './createDependencies.js';
import { createRoutes } from './routes/routes.js';

try {
  const config = loadConfig();
  const { authController, authenticate } = createDependencies(config);
  const routes = createRoutes(authController, authenticate);
  const app = createApp(routes);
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
