import { AppError } from '../errors/AppError.js';

export interface CartItem {
  productId: number;
  quantity: number;
}

export interface Cart {
  readonly userId: string;
  items: CartItem[];
}

export function cartFromPersistence(value: unknown): Cart {
  if (
    typeof value !== 'object' || value === null || Array.isArray(value) ||
    !('userId' in value) || !('items' in value)
  ) {
    throw new AppError('PERSISTENCE_ERROR', 'Invalid persisted cart fields.');
  }

  const { userId, items } = value;

  if (
    typeof userId !== 'string' || userId.trim() === '' ||
    !Array.isArray(items)
  ) {
    throw new AppError('PERSISTENCE_ERROR', 'Invalid persisted cart fields.');
  }

  const productIds = new Set<number>();
  const cartItems = items.map((item: unknown): CartItem => {
    if (
      typeof item !== 'object' || item === null || Array.isArray(item) ||
      !('productId' in item) || !('quantity' in item)
    ) {
      throw new AppError('PERSISTENCE_ERROR', 'Invalid persisted cart item fields.');
    }

    const { productId, quantity } = item;

    if (
      typeof productId !== 'number' || !Number.isSafeInteger(productId) || productId < 1 ||
      typeof quantity !== 'number' || !Number.isSafeInteger(quantity) || quantity < 1
    ) {
      throw new AppError('PERSISTENCE_ERROR', 'Invalid persisted cart item fields.');
    }
    if (productIds.has(productId)) {
      throw new AppError('PERSISTENCE_ERROR', 'Duplicate product ID in persisted cart.');
    }
    productIds.add(productId);
    return { productId, quantity };
  });

  return { userId, items: cartItems };
}

export function cartToPersistence(cart: Cart): Cart {
  return cartFromPersistence(cart);
}
