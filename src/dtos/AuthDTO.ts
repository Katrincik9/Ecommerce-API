import { ApiError } from '../errors/ApiError.js';
import type { User } from '../models/User.js';

export interface LoginRequestDTO {
  username: string;
  password: string;
}

export interface LoginResponseDTO {
  token: string;
  user: {
    id: string;
    username: string;
    fullname: string;
    role: User['role'];
  };
}

export function validateLoginRequest(value: unknown): LoginRequestDTO {
  const username =
    typeof value === 'object' && value !== null && 'username' in value
      ? value.username
      : undefined;
  const password =
    typeof value === 'object' && value !== null && 'password' in value
      ? value.password
      : undefined;

  if (
    typeof username !== 'string' || username.trim() === '' ||
    typeof password !== 'string'
  ) {
    throw new ApiError('VALIDATION_ERROR', 'Username must be nonempty and password must be a string.');
  }

  return { username: username.trim(), password };
}

export function toLoginResponse(token: string, user: User): LoginResponseDTO {
  return {
    token,
    user: {
      id: user.id,
      username: user.username,
      fullname: `${user.name.firstname} ${user.name.lastname}`,
      role: user.role,
    },
  };
}
