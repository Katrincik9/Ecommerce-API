export class StorageError extends Error {
  readonly code = 'PERSISTENCE_ERROR';

  constructor(message: string, options?: ErrorOptions) {
    super(message, options);
    this.name = 'StorageError';
  }
}
