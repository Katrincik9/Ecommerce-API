import { randomUUID } from 'node:crypto';
import { open, readFile, rename, unlink } from 'node:fs/promises';
import { join } from 'node:path';
import { StorageError } from '../errors/StorageError.js';
import type { StorageAdapter, StorageResource } from './StorageAdapter.js';

const filenames: Record<StorageResource, string> = {
  products: 'products.json',
  users: 'users.json',
  carts: 'carts.json',
  productListSettings: 'catalogue-settings.json',
};

export class FilesystemStorage implements StorageAdapter {
  private readonly queues = new Map<StorageResource, Promise<void>>();

  constructor(private readonly dataDir: string) { }

  async read(resource: StorageResource): Promise<unknown> {
    try {
      const text = await readFile(join(this.dataDir, filenames[resource]), 'utf8');
      const data: unknown = JSON.parse(text);
      return data;
    } catch (cause) {
      throw new StorageError('Failed to read storage document.', { cause });
    }
  }

  update(
    resource: StorageResource,
    transform: (current: unknown) => unknown | Promise<unknown>
  ): Promise<unknown> {
    const previous = this.queues.get(resource) ?? Promise.resolve();

    const operation = previous.then(async () => {
      const current = await this.read(resource);
      const replacement = await transform(current);

      try {
        const json = JSON.stringify(replacement, null, 2);

        if (json === undefined) {
          throw new TypeError('Storage replacement must serialize to a JSON document.');
        }

        await this.saveReplacement(resource, json);
      } catch (cause) {
        throw new StorageError('Failed to persist storage update.', { cause });
      }
      return replacement;
    });

    this.queues.set(resource, operation.then(() => undefined, () => undefined));
    return operation;
  }

  private async saveReplacement(resource: StorageResource, json: string): Promise<void> {
    const destination = join(this.dataDir, filenames[resource]);
    const temporary = `${destination}.${randomUUID()}.tmp`;
    const handle = await open(temporary, 'wx');

    try {
      {
        await using file = handle;
        await file.writeFile(json, 'utf8');
      }
      await rename(temporary, destination);
    } catch (error) {
      try {
        await unlink(temporary);
      } catch (cleanupError) {
        throw new AggregateError(
          [error, cleanupError],
          'Storage update and temporary-file cleanup failed.'
        );
      }
      throw error;
    }
  }
}
