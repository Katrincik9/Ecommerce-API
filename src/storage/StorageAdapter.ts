export type StorageResource = 'products' | 'users' | 'carts' | 'productListSettings';

export interface StorageAdapter {
  read(resource: StorageResource): Promise<unknown>;

  update(
    resource: StorageResource,
    transform: (current: unknown) => unknown | Promise<unknown>
  ): Promise<unknown>;
}
