import { parseProductListSettings } from '../models/ProductListSettings.js';
import type { ProductListSettings } from '../models/ProductListSettings.js';
import type { StorageAdapter } from '../storage/StorageAdapter.js';

export class ProductListSettingsRepository {
  constructor(private readonly storage: StorageAdapter) { }

  async getSettings(): Promise<ProductListSettings> {
    return parseProductListSettings(await this.storage.read('productListSettings'));
  }

  async setBatchSize(batchSize: number): Promise<ProductListSettings> {
    const savedSettings = await this.storage.update('productListSettings', (current) => {
      const currentSettings = parseProductListSettings(current);
      return parseProductListSettings({ ...currentSettings, batchSize });
    });
    return parseProductListSettings(savedSettings);
  }
}
