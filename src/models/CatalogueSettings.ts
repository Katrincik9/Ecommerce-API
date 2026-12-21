import { AppError } from '../errors/AppError.js';

export interface CatalogueSettings {
  batchSize: number;
}

export function isValidBatchSize(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 10 && value <= 20;
}

export function catalogueSettingsFromPersistence(value: unknown): CatalogueSettings {
  if (
    typeof value !== 'object' || value === null || Array.isArray(value) ||
    !('batchSize' in value)
  ) {
    throw new AppError('PERSISTENCE_ERROR', 'Invalid persisted catalogue batch size.');
  }

  const { batchSize } = value;

  if (!isValidBatchSize(batchSize)) {
    throw new AppError('PERSISTENCE_ERROR', 'Invalid persisted catalogue batch size.');
  }
  return { batchSize };
}

export function catalogueSettingsToPersistence(settings: CatalogueSettings): CatalogueSettings {
  return catalogueSettingsFromPersistence(settings);
}
