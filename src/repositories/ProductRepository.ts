import { ApiError } from '../errors/ApiError.js';
import { StorageError } from '../errors/StorageError.js';
import { parseProductRecord } from '../models/Product.js';
import type { Product } from '../models/Product.js';
import type { StorageAdapter } from '../storage/StorageAdapter.js';

export class ProductRepository {
  constructor(private readonly storage: StorageAdapter) { }

  async findProductById(id: number): Promise<Product | undefined> {
    const products = await this.getProducts();
    return products.find(product => product.id === id);
  }

  async getPaginatedProducts(offset: number, limit: number): Promise<Product[]> {
    if (
      !Number.isSafeInteger(offset) || offset < 0 ||
      !Number.isSafeInteger(limit) || limit < 1
    ) {
      throw new ApiError('VALIDATION_ERROR', 'Invalid product batch offset or limit.');
    }

    const products = await this.getProducts();
    return products.sort((a, b) => a.id - b.id).slice(offset, offset + limit);
  }

  private async getProducts(): Promise<Product[]> {
    return this.parseProducts(await this.storage.read('products'));
  }

  private parseProducts(value: unknown): Product[] {
    if (!Array.isArray(value)) {
      throw new StorageError('Invalid product collection.');
    }

    const products = value.map(product => parseProductRecord(product));
    const ids = new Set<number>();

    for (const product of products) {
      if (ids.has(product.id)) {
        throw new StorageError('Duplicate product ID.');
      }
      ids.add(product.id);
    }
    return products;
  }
}
