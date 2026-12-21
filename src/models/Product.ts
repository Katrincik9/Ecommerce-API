import { AppError } from '../errors/AppError.js';

export interface Product {
  readonly id: number;
  title: string;
  price: number;
  description: string;
  category: string;
  image: string;
  rating: {
    rate: number;
    count: number;
  };
}

export function compareProductIds(left: Product, right: Product): number {
  return left.id - right.id;
}

export function productFromPersistence(value: unknown): Product {
  if (
    typeof value !== 'object' || value === null || Array.isArray(value) ||
    !('id' in value) || !('title' in value) || !('price' in value) ||
    !('description' in value) || !('category' in value) ||
    !('image' in value) || !('rating' in value)
  ) {
    throw new AppError('PERSISTENCE_ERROR', 'Invalid persisted product fields.');
  }

  const { id, title, price, description, category, image, rating } = value;

  if (
    typeof id !== 'number' || !Number.isSafeInteger(id) || id < 1 ||
    typeof title !== 'string' ||
    typeof price !== 'number' || !Number.isFinite(price) || price < 0 ||
    typeof description !== 'string' ||
    typeof category !== 'string' ||
    typeof image !== 'string' ||
    typeof rating !== 'object' || rating === null || Array.isArray(rating) ||
    !('rate' in rating) || !('count' in rating)
  ) {
    throw new AppError('PERSISTENCE_ERROR', 'Invalid persisted product fields.');
  }

  const { rate, count } = rating;

  if (
    typeof rate !== 'number' || !Number.isFinite(rate) || rate < 0 ||
    typeof count !== 'number' || !Number.isSafeInteger(count) || count < 0
  ) {
    throw new AppError('PERSISTENCE_ERROR', 'Invalid persisted product fields.');
  }

  return {
    id,
    title,
    price,
    description,
    category,
    image,
    rating: { rate, count },
  };
}

export function productToPersistence(product: Product): Product {
  return productFromPersistence(product);
}
