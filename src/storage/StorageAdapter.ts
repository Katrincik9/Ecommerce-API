export type StorageResource = 'products' | 'users' | 'carts' | 'catalogueSettings';

export interface StorageAdapter {
  read(resource: StorageResource): Promise<unknown>;

  update(
    resource: StorageResource,
    transform: (current: unknown) => unknown | Promise<unknown>
  ): Promise<unknown>;
}
