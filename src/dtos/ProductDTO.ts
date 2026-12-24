import { ApiError } from '../errors/ApiError.js';
import type { Product } from '../models/Product.js';

export interface ProductQueryDTO {
  offset: number;
}

export interface ProductResponseDTO {
  id: number;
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

export function validateProductQuery(value: unknown): ProductQueryDTO {
  const offset =
    typeof value === 'object' && value !== null && 'offset' in value
      ? value.offset
      : undefined;

  if (offset === undefined) {
    return { offset: 0 };
  }

  if (
    typeof offset !== 'string' ||
    !/^\d+$/.test(offset) ||
    !Number.isSafeInteger(Number(offset))
  ) {
    throw new ApiError('VALIDATION_ERROR', 'Offset must be a non-negative safe integer.');
  }

  return { offset: Number(offset) };
}

export function toProductResponse(product: Product): ProductResponseDTO {
  return {
    id: product.id,
    title: product.title,
    price: product.price,
    description: product.description,
    category: product.category,
    image: product.image,
    rating: {
      rate: product.rating.rate,
      count: product.rating.count,
    },
  };
}
