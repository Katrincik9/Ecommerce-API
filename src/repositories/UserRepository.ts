import { StorageError } from '../errors/StorageError.js';
import { normalizeUsername, parseUserRecord } from '../models/User.js';
import type { User } from '../models/User.js';
import type { StorageAdapter } from '../storage/StorageAdapter.js';

export class UserRepository {
  constructor(private readonly storage: StorageAdapter) { }

  async findUserById(id: string): Promise<User | undefined> {
    const users = await this.getUsers();
    return users.find((user) => user.id === id);
  }

  async findUserByUsername(username: string): Promise<User | undefined> {
    const users = await this.getUsers();
    return users.find((user) => user.username === normalizeUsername(username));
  }

  private async getUsers(): Promise<User[]> {
    return this.parseUsers(await this.storage.read('users'));
  }

  private parseUsers(value: unknown): User[] {
    if (!Array.isArray(value)) {
      throw new StorageError('Invalid user collection.');
    }

    const users = value.map(user => parseUserRecord(user));
    const ids = new Set<string>();
    const usernames = new Set<string>();

    for (const user of users) {
      if (ids.has(user.id) || usernames.has(user.username)) {
        throw new StorageError('Duplicate user ID or username.');
      }
      ids.add(user.id);
      usernames.add(user.username);
    }
    return users;
  }
}
