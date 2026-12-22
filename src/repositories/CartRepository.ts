import { AppError } from '../errors/AppError.js';
import { parseCartRecord } from '../models/Cart.js';
import type { Cart, CartItem } from '../models/Cart.js';
import type { StorageAdapter } from '../storage/StorageAdapter.js';

export class CartRepository {
  constructor(private readonly storage: StorageAdapter) { }

  async findCartByUserId(userId: string): Promise<Cart | undefined> {
    const carts = this.parseCarts(await this.storage.read('carts'));
    return carts.find((cart) => cart.userId === userId);
  }

  async saveCart(userId: string, items: CartItem[]): Promise<void> {
    const newCart = parseCartRecord({ userId, items });

    await this.storage.update('carts', (current) => {
      const carts = this.parseCarts(current);
      const cartIndex = carts.findIndex((cart) => cart.userId === userId);

      if (cartIndex === -1) {
        carts.push(newCart);
      } else {
        carts[cartIndex] = newCart;
      }

      return carts;
    });
  }

  async removeCart(userId: string): Promise<void> {
    await this.storage.update('carts', (current) => {
      const carts = this.parseCarts(current);
      return carts.filter((cart) => cart.userId !== userId);
    });
  }

  private parseCarts(value: unknown): Cart[] {
    if (!Array.isArray(value)) {
      throw new AppError('PERSISTENCE_ERROR', 'Invalid persisted cart collection.');
    }

    const carts = value.map(cart => parseCartRecord(cart));
    const owners = new Set<string>();

    for (const cart of carts) {
      if (owners.has(cart.userId)) {
        throw new AppError('PERSISTENCE_ERROR', 'Duplicate persisted cart owner.');
      }
      owners.add(cart.userId);
    }
    return carts;
  }
}
