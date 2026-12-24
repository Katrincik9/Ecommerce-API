import type { AppConfig } from './config/config.js';
import { AuthController } from './controllers/AuthController.js';
import { createAuthenticate } from './middleware/authenticate.js';
import { UserRepository } from './repositories/UserRepository.js';
import { AuthService } from './services/AuthService.js';
import { PasswordHashService } from './services/PasswordHashService.js';
import { TokenService } from './services/TokenService.js';
import { FilesystemStorage } from './storage/FilesystemStorage.js';

export function createDependencies(config: AppConfig) {
  const storage = new FilesystemStorage(config.dataDir);
  const userRepository = new UserRepository(storage);
  const passwordHashService = new PasswordHashService();
  const tokenService = new TokenService(config);
  const authService = new AuthService(userRepository, passwordHashService, tokenService);

  return {
    authController: new AuthController(authService),
    authenticate: createAuthenticate(tokenService),
  };
}
