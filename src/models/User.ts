import { StorageError } from '../errors/StorageError.js';

export interface User {
  readonly id: string;
  username: string;
  name: {
    firstname: string;
    lastname: string;
  };
  passwordHash: string;
  role: 'user' | 'admin';
}

export function normalizeUsername(username: string): string {
  return username.trim();
}

export function parseUserRecord(value: unknown): User {
  if (
    typeof value !== 'object' || value === null || Array.isArray(value) ||
    !('id' in value) || !('username' in value) || !('name' in value) ||
    !('passwordHash' in value) || !('role' in value)
  ) {
    throw new StorageError('Invalid user fields.');
  }

  const { id, username, name, passwordHash, role } = value;

  if (
    typeof id !== 'string' || id.trim() === '' ||
    typeof username !== 'string' || normalizeUsername(username) === '' ||
    typeof name !== 'object' || name === null || Array.isArray(name) ||
    !('firstname' in name) || !('lastname' in name) ||
    typeof passwordHash !== 'string' || passwordHash.trim() === '' ||
    (role !== 'user' && role !== 'admin')
  ) {
    throw new StorageError('Invalid user fields.');
  }

  const { firstname, lastname } = name;
  if (
    typeof firstname !== 'string' || firstname.trim() === '' ||
    typeof lastname !== 'string' || lastname.trim() === ''
  ) {
    throw new StorageError('Invalid user name.');
  }

  return {
    id,
    username: normalizeUsername(username),
    name: { firstname: firstname.trim(), lastname: lastname.trim() },
    passwordHash,
    role,
  };
}

