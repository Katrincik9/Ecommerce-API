import { AppError } from '../errors/AppError.js';

export interface User {
  readonly id: string;
  email: string;
  passwordHash: string;
  role: 'user' | 'admin';
}

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function userFromPersistence(value: unknown): User {
  if (
    typeof value !== 'object' || value === null || Array.isArray(value) ||
    !('id' in value) || !('email' in value) ||
    !('passwordHash' in value) || !('role' in value)
  ) {
    throw new AppError('PERSISTENCE_ERROR', 'Invalid persisted user fields.');
  }

  const { id, email, passwordHash, role } = value;

  if (
    typeof id !== 'string' || id.trim() === '' ||
    typeof email !== 'string' || email.trim() === '' ||
    typeof passwordHash !== 'string' || passwordHash.trim() === '' ||
    (role !== 'user' && role !== 'admin')
  ) {
    throw new AppError('PERSISTENCE_ERROR', 'Invalid persisted user fields.');
  }

  return {
    id,
    email: normalizeEmail(email),
    passwordHash,
    role,
  };
}

export function userToPersistence(user: User): User {
  return userFromPersistence(user);
}
