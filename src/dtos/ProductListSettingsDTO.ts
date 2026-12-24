import { ApiError } from '../errors/ApiError.js';
import type { ProductListSettings } from '../models/ProductListSettings.js';

export interface ProductListSettingsRequestDTO {
  batchSize: number;
}

export interface ProductListSettingsResponseDTO {
  batchSize: number;
}

export function validateProductListSettingsRequest(value: unknown): ProductListSettingsRequestDTO {
  const batchSize =
    typeof value === 'object' && value !== null && 'batchSize' in value
      ? value.batchSize
      : undefined;

  if (
    typeof batchSize !== 'number' ||
    !Number.isInteger(batchSize) ||
    batchSize < 10 || batchSize > 20
  ) {
    throw new ApiError('VALIDATION_ERROR', 'Batch size must be an integer from 10 to 20.');
  }

  return { batchSize };
}

export function toProductListSettingsResponse(settings: ProductListSettings): ProductListSettingsResponseDTO {
  return { batchSize: settings.batchSize };
}
