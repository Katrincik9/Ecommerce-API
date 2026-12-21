import { describe, expect, it } from 'vitest';
import { AppError } from '../src/errors/AppError.js';
import { cartFromPersistence, cartToPersistence } from '../src/models/Cart.js';
import {
  catalogueSettingsFromPersistence,
  catalogueSettingsToPersistence,
  isValidBatchSize,
} from '../src/models/CatalogueSettings.js';
import {
  compareProductIds,
  productFromPersistence,
  productToPersistence,
} from '../src/models/Product.js';
import { normalizeEmail, userFromPersistence, userToPersistence } from '../src/models/User.js';

const product = {
  id: 1,
  title: 'Cotton T-Shirt',
  price: 24.99,
  description: 'A cotton T-shirt.',
  category: "men's clothing",
  image: 'images/cotton-t-shirt.svg',
  rating: { rate: 4.2, count: 185 },
};

const user = {
  id: 'user-1',
  email: 'user@example.test',
  passwordHash: 'opaque-test-hash-not-a-working-credential',
  role: 'user' as const,
};

const cart = { userId: user.id, items: [{ productId: product.id, quantity: 2 }] };

function expectPersistenceError(read: () => unknown): void {
  expect(read).toThrow(AppError);
  expect(read).toThrow(expect.objectContaining({ code: 'PERSISTENCE_ERROR' }));
}

describe('persisted products', () => {
  it('round-trips the existing field structure and decimal prices without retaining extra data', () => {
    const source = { ...product, rating: { ...product.rating, extra: true }, total: 99 };
    const model = productFromPersistence(source);
    const persisted = productToPersistence({ ...model, rating: { ...model.rating } });
    expect(productFromPersistence(persisted)).toEqual(product);
    expect(model).not.toBe(source);
    expect(model.rating).not.toBe(source.rating);
    expect(persisted.rating).not.toBe(model.rating);
    expect(productToPersistence(source)).toEqual(product);
  });

  it('sorts numerically rather than lexically or by insertion order', () => {
    const products = [10, 2, 1].map((id) => productFromPersistence({ ...product, id }));
    expect(products.sort(compareProductIds).map((entry) => entry.id)).toEqual([1, 2, 10]);
  });

  it.each([
    null, [], {}, 'product',
    { ...product, id: '1' },
    { ...product, id: 0 },
    { ...product, id: 1.5 },
    { ...product, id: Number.MAX_SAFE_INTEGER + 1 },
    { ...product, title: undefined },
    { ...product, description: null },
    { ...product, category: 1 },
    { ...product, image: [] },
    { ...product, price: '24.99' },
    { ...product, price: -1 },
    { ...product, price: Infinity },
    { ...product, price: NaN },
    { ...product, rating: null },
    { ...product, rating: [] },
    { ...product, rating: {} },
    { ...product, rating: { rate: -1, count: 1 } },
    { ...product, rating: { rate: Infinity, count: 1 } },
    { ...product, rating: { rate: '4.2', count: 1 } },
    { ...product, rating: { rate: 4.2, count: -1 } },
    { ...product, rating: { rate: 4.2, count: 1.5 } },
    { ...product, rating: { rate: 4.2, count: Number.MAX_SAFE_INTEGER + 1 } },
  ])('rejects invalid product fields in %j', (value) => {
    expectPersistenceError(() => productFromPersistence(value));
  });

  it('accepts zero prices and ratings', () => {
    expect(productFromPersistence({
      ...product, price: 0, rating: { rate: 0, count: 0 },
    })).toMatchObject({ price: 0, rating: { rate: 0, count: 0 } });
  });
});

describe('persisted users', () => {
  it('normalizes login email but preserves the hash byte-for-byte and excludes secrets added by callers', () => {
    const source = { ...user, email: ' User@Example.Test ', password: 'not-persisted', token: 'not-persisted' };
    const model = userFromPersistence(source);
    expect(model).toEqual(user);
    expect(userFromPersistence(userToPersistence(model))).toEqual(user);
    expect(userToPersistence(source)).toEqual(user);
    expect(normalizeEmail(source.email)).toBe(user.email);
    expect(userFromPersistence({ ...user, role: 'admin' }).role).toBe('admin');
  });

  it.each([
    null, [], {},
    { ...user, id: 1 },
    { ...user, id: ' ' },
    { ...user, email: undefined },
    { ...user, email: ' ' },
    { ...user, passwordHash: undefined },
    { ...user, passwordHash: ' ' },
    { ...user, role: undefined },
    { ...user, role: 'guest' },
  ])('rejects invalid users without echoing private record data', (value) => {
    expectPersistenceError(() => userFromPersistence(value));
    expect(() => userFromPersistence(value)).not.toThrow(user.passwordHash);
    expect(() => userFromPersistence(value)).not.toThrow(user.email);
  });
});

describe('persisted carts', () => {
  it('round-trips carts keyed by userId and copies only product IDs and quantities', () => {
    const source = {
      ...cart, id: 'obsolete-id',
      items: [{ ...cart.items[0], productId: 1, quantity: 2, price: 0, total: 0 }],
    };
    const model = cartFromPersistence(source);
    const persisted = cartToPersistence(model);
    expect(cartFromPersistence(persisted)).toEqual(cart);
    expect(cartToPersistence(source)).toEqual(cart);
    expect(model.items).not.toBe(source.items);
    expect(model.items[0]).not.toBe(source.items[0]);
    expect(persisted.items[0]).not.toBe(model.items[0]);
    expect(cartFromPersistence({ userId: user.id, items: [] })).toEqual({ userId: user.id, items: [] });
  });

  it.each([
    null, [], {},
    { ...cart, userId: 1 },
    { ...cart, userId: ' ' },
    { ...cart, items: {} },
    { ...cart, items: [null] },
    { ...cart, items: [[]] },
    { ...cart, items: [{ quantity: 1 }] },
    { ...cart, items: [{ productId: '1', quantity: 1 }] },
    { ...cart, items: [{ productId: 0, quantity: 1 }] },
    { ...cart, items: [{ productId: 1.5, quantity: 1 }] },
    { ...cart, items: [{ productId: Number.MAX_SAFE_INTEGER + 1, quantity: 1 }] },
    { ...cart, items: [{ productId: 1 }] },
    { ...cart, items: [{ productId: 1, quantity: 0 }] },
    { ...cart, items: [{ productId: 1, quantity: -1 }] },
    { ...cart, items: [{ productId: 1, quantity: 1.5 }] },
    { ...cart, items: [{ productId: 1, quantity: '2' }] },
    { ...cart, items: [{ productId: 1, quantity: Infinity }] },
    { ...cart, items: [{ productId: 1, quantity: Number.MAX_SAFE_INTEGER + 1 }] },
    { ...cart, items: [{ productId: 1, quantity: 1 }, { productId: 1, quantity: 2 }] },
  ])('rejects malformed or duplicate cart entries in %j', (value) => {
    expectPersistenceError(() => cartFromPersistence(value));
  });

  it('accepts safe-integer boundaries without requiring product repository access', () => {
    const value = { userId: user.id, items: [{ productId: Number.MAX_SAFE_INTEGER, quantity: Number.MAX_SAFE_INTEGER }] };
    expect(cartFromPersistence(value)).toEqual(value);
  });
});

describe('persisted catalogue settings', () => {
  it.each([10, 15, 20])('round-trips valid batch size %i and excludes unrelated fields', (batchSize) => {
    const source = { batchSize, extra: true };
    expect(isValidBatchSize(batchSize)).toBe(true);
    expect(catalogueSettingsFromPersistence(catalogueSettingsToPersistence(source))).toEqual({ batchSize });
    expect(catalogueSettingsToPersistence(source)).toEqual({ batchSize });
  });

  it.each([9, 21, 10.5, '10', null, undefined, NaN, Infinity, true])(
    'rejects invalid batch size %j',
    (batchSize) => {
      expect(isValidBatchSize(batchSize)).toBe(false);
      expectPersistenceError(() => catalogueSettingsFromPersistence({ batchSize }));
    },
  );

  it.each([null, [], {}, 10])('rejects invalid settings shape %j', (value) => {
    expectPersistenceError(() => catalogueSettingsFromPersistence(value));
  });
});

it('revalidates models before persistence', () => {
  expectPersistenceError(() => productToPersistence({ ...product, price: -1 }));
  expectPersistenceError(() => userToPersistence({ ...user, passwordHash: '' }));
  expectPersistenceError(() => cartToPersistence({ ...cart, items: [{ productId: 1, quantity: 0 }] }));
  expectPersistenceError(() => catalogueSettingsToPersistence({ batchSize: 21 }));
});
