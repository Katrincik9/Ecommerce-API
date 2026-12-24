import { StorageError } from '../errors/StorageError.js';

export interface CartItem {
  productId: number;
  quantity: number;
}

export type CartQuantityDirection = 'increase' | 'decrease';

export interface Cart {
  readonly userId: string;
  items: CartItem[];
}

export function parseCartRecord(value: unknown): Cart {
  if (
    typeof value !== 'object' || value === null || Array.isArray(value) ||
    !('userId' in value) || !('items' in value)
  ) {
    throw new StorageError('Invalid cart fields.');
  }

  const { userId, items } = value;

  if (
    typeof userId !== 'string' || userId.trim() === '' ||
    !Array.isArray(items)
  ) {
    throw new StorageError('Invalid cart fields.');
  }

  const productIds = new Set<number>();
  const cartItems = items.map((item: unknown): CartItem => {
    if (
      typeof item !== 'object' || item === null || Array.isArray(item) ||
      !('productId' in item) || !('quantity' in item)
    ) {
      throw new StorageError('Invalid cart item fields.');
    }

    const { productId, quantity } = item;

    if (
      typeof productId !== 'number' || !Number.isSafeInteger(productId) || productId < 1 ||
      typeof quantity !== 'number' || !Number.isSafeInteger(quantity) || quantity < 1
    ) {
      throw new StorageError('Invalid cart item fields.');
    }
    if (productIds.has(productId)) {
      throw new StorageError('Duplicate product ID in cart.');
    }
    productIds.add(productId);
    return { productId, quantity };
  });

  return { userId, items: cartItems };
}

