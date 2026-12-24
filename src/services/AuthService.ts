import { ApiError } from '../errors/ApiError.js';
import type { User } from '../models/User.js';
import type { UserRepository } from '../repositories/UserRepository.js';
import type { PasswordHashService } from './PasswordHashService.js';
import type { TokenService } from './TokenService.js';

export class AuthService {
  constructor(
    private readonly userRepository: UserRepository,
    private readonly passwordHashService: PasswordHashService,
    private readonly tokenService: TokenService,
  ) { }

  async login(username: string, password: string): Promise<{ token: string; user: User }> {
    const user = await this.userRepository.findUserByUsername(username);

    if (!user || !await this.passwordHashService.verify(password, user.passwordHash)) {
      throw new ApiError('UNAUTHORIZED', 'Invalid username or password');
    }

    const token = this.tokenService.sign(user.id);
    return { token, user };
  }
}
