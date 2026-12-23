import { createHash } from 'node:crypto';

export class PasswordHashService {
  async hash(password: string): Promise<string> {
    return createHash('sha256').update(password).digest('hex');
  }

  async verify(password: string, encodedHash: string): Promise<boolean> {
    if (!/^[a-fA-F0-9]{64}$/.test(encodedHash)) {
      throw new Error('Invalid stored password hash format.');
    }

    const passwordHash = await this.hash(password);
    return passwordHash === encodedHash.toLowerCase();
  }
}