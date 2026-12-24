import { ApiError } from '../errors/ApiError.js';
import { StorageError } from '../errors/StorageError.js';
import { parseCartRecord } from '../models/Cart.js';
import type { Cart, CartQuantityDirection } from '../models/Cart.js';
import type { StorageAdapter } from '../storage/StorageAdapter.js';

export class CartRepository {
  constructor(private readonly storage: StorageAdapter) { }

  async findCartByUserId(userId: string): Promise<Cart | undefined> {
    const carts = this.parseCarts(await this.storage.read('carts'));
    return carts.find((cart) => cart.userId === userId);
  }

  async addItem(userId: string, productId: number): Promise<void> {
    const newCart = parseCartRecord({ userId, items: [{ productId, quantity: 1 }] });

    await this.storage.update('carts', (current) => {
      const carts = this.parseCarts(current);
      const cart = carts.find((cart) => cart.userId === userId);

      if (!cart) {
        carts.push(newCart);
        return carts;
      }

      const item = cart.items.find((item) => item.productId === productId);
      if (!item) {
        cart.items.push({ productId, quantity: 1 });
        return carts;
      }

      if (item.quantity === Number.MAX_SAFE_INTEGER) {
        throw new ApiError('VALIDATION_ERROR', 'Cart item quantity cannot be increased.');
      }

      item.quantity += 1;
      return carts;
    });
  }

  async updateItemQuantity(
    userId: string,
    productId: number,
    direction: CartQuantityDirection,
  ): Promise<void> {
    parseCartRecord({ userId, items: [{ productId, quantity: 1 }] });
    if (direction !== 'increase' && direction !== 'decrease') {
      throw new RangeError('Cart quantity direction must be increase or decrease.');
    }

    await this.storage.update('carts', (current) => {
      const carts = this.parseCarts(current);
      const cart = carts.find((cart) => cart.userId === userId);
      const item = cart?.items.find((item) => item.productId === productId);

      if (!cart || !item) {
        throw new ApiError('NOT_FOUND', 'Cart item was not found.');
      }

      if (direction === 'increase' && item.quantity === Number.MAX_SAFE_INTEGER) {
        throw new ApiError('VALIDATION_ERROR', 'Cart item quantity cannot be increased.');
      }

      if (direction === 'increase') {
        item.quantity += 1;
        return carts;
      }

      if (item.quantity === 1) {
        cart.items = cart.items.filter((item) => item.productId !== productId);
        return carts;
      }

      item.quantity -= 1;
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
      throw new StorageError('Invalid cart collection.');
    }

    const carts = value.map(cart => parseCartRecord(cart));
    const owners = new Set<string>();

    for (const cart of carts) {
      if (owners.has(cart.userId)) {
        throw new StorageError('Duplicate cart owner.');
      }
      owners.add(cart.userId);
    }
    return carts;
  }
}
