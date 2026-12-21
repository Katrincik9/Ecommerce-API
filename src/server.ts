import { createApp } from './app.js';
import { loadConfig } from './config/config.js';
import type { AppConfig } from './config/config.js';

function main(): void {
  let config: AppConfig;
  try {
    config = loadConfig();
  } catch (error: unknown) {
    console.error(
      error instanceof Error ? `Configuration error: ${error.message}` : 'Configuration error.',
    );
    process.exitCode = 1;
    return;
  }

  try {
    const app = createApp(config);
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
}

main();
