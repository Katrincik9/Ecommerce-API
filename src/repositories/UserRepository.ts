import { AppError } from '../errors/AppError.js';
import { normalizeEmail, parseUserRecord } from '../models/User.js';
import type { User } from '../models/User.js';
import type { StorageAdapter } from '../storage/StorageAdapter.js';

export class UserRepository {
  constructor(private readonly storage: StorageAdapter) { }

  async findUserById(id: string): Promise<User | undefined> {
    const users = this.parseUsers(await this.storage.read('users'));
    return users.find((user) => user.id === id);
  }

  async findUserByEmail(email: string): Promise<User | undefined> {
    const users = this.parseUsers(await this.storage.read('users'));
    return users.find((user) => user.email === normalizeEmail(email));
  }

  private parseUsers(value: unknown): User[] {
    if (!Array.isArray(value)) {
      throw new AppError('PERSISTENCE_ERROR', 'Invalid persisted user collection.');
    }

    const users = value.map(user => parseUserRecord(user));
    const ids = new Set<string>();
    const emails = new Set<string>();

    for (const user of users) {
      if (ids.has(user.id) || emails.has(user.email)) {
        throw new AppError('PERSISTENCE_ERROR', 'Duplicate persisted user ID or email.');
      }
      ids.add(user.id);
      emails.add(user.email);
    }
    return users;
  }
}
