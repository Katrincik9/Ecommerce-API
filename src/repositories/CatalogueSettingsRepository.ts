import { parseCatalogueSettings } from '../models/CatalogueSettings.js';
import type { CatalogueSettings } from '../models/CatalogueSettings.js';
import type { StorageAdapter } from '../storage/StorageAdapter.js';

export class CatalogueSettingsRepository {
  constructor(private readonly storage: StorageAdapter) { }

  async getSettings(): Promise<CatalogueSettings> {
    return parseCatalogueSettings(await this.storage.read('catalogueSettings'));
  }

  async setBatchSize(batchSize: number): Promise<CatalogueSettings> {
    const savedSettings = await this.storage.update('catalogueSettings', (current) => {
      const currentSettings = parseCatalogueSettings(current);
      return parseCatalogueSettings({ ...currentSettings, batchSize });
    });
    return parseCatalogueSettings(savedSettings);
  }
}
