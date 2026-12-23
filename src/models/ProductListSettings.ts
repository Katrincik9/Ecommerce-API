import { StorageError } from '../errors/StorageError.js';

export interface ProductListSettings {
  batchSize: number;
}

export function isValidBatchSize(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 10 && value <= 20;
}

export function parseProductListSettings(value: unknown): ProductListSettings {
  if (
    typeof value !== 'object' || value === null || Array.isArray(value) ||
    !('batchSize' in value)
  ) {
    throw new StorageError('Invalid catalogue batch size.');
  }

  const { batchSize } = value;

  if (!isValidBatchSize(batchSize)) {
    throw new StorageError('Invalid catalogue batch size.');
  }
  return { batchSize };
}

