import type { Request, Response } from 'express';
import { toLoginResponse, validateLoginRequest } from '../dtos/AuthDTO.js';
import type { LoginResponseDTO } from '../dtos/AuthDTO.js';
import type { AuthService } from '../services/AuthService.js';

export class AuthController {
  constructor(private readonly authService: AuthService) { }

  readonly login = async (
    request: Request<Record<string, string>, LoginResponseDTO, unknown>,
    response: Response<LoginResponseDTO>,
  ): Promise<void> => {
    const { username, password } = validateLoginRequest(request.body);
    const { token, user } = await this.authService.login(username, password);

    response.status(200).json(toLoginResponse(token, user));
  };
}
