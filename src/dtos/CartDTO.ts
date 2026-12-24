import { ApiError } from '../errors/ApiError.js';
import type { CartItem, CartQuantityDirection } from '../models/Cart.js';
import type { Product } from '../models/Product.js';
import { toProductResponse } from './ProductDTO.js';
import type { ProductResponseDTO } from './ProductDTO.js';

export interface AddCartItemRequestDTO {
  productId: number;
}

export interface UpdateCartItemQuantityRequestDTO {
  direction: CartQuantityDirection;
}

export interface CartItemResponseDTO {
  productId: number;
  quantity: number;
  product: ProductResponseDTO | null;
}

export interface CartResponseDTO {
  items: CartItemResponseDTO[];
}

export function validateAddCartItemRequest(value: unknown): AddCartItemRequestDTO {
  const productId =
    typeof value === 'object' && value !== null && 'productId' in value
      ? value.productId
      : undefined;

  if (
    typeof productId !== 'number' ||
    !Number.isSafeInteger(productId) || productId < 1
  ) {
    throw new ApiError('VALIDATION_ERROR', 'Product ID must be a positive safe integer.');
  }
  return { productId };
}

export function validateCartItemParams(value: unknown): AddCartItemRequestDTO {
  const productId =
    typeof value === 'object' && value !== null && 'productId' in value
      ? value.productId
      : undefined;

  if (
    typeof productId !== 'string' ||
    productId === '' || /[^0-9]/.test(productId) ||
    !Number.isSafeInteger(Number(productId)) || Number(productId) < 1
  ) {
    throw new ApiError('VALIDATION_ERROR', 'Product ID must be a positive safe integer.');
  }
  return { productId: Number(productId) };
}

export function validateUpdateCartItemQuantityBody(value: unknown): UpdateCartItemQuantityRequestDTO {
  const direction =
    typeof value === 'object' && value !== null && 'direction' in value
      ? value.direction
      : undefined;

  if (direction !== 'increase' && direction !== 'decrease') {
    throw new ApiError('VALIDATION_ERROR', 'Direction must be increase or decrease.');
  }
  return { direction };
}

export function toCartResponse(
  items: readonly (CartItem & { product: Product | null })[],
): CartResponseDTO {
  return {
    items: items.map(item => ({
      productId: item.productId,
      quantity: item.quantity,
      product: item.product === null ? null : toProductResponse(item.product),
    })),
  };
}
