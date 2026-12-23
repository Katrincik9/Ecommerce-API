const statusByCode = {
  VALIDATION_ERROR: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  PAYLOAD_TOO_LARGE: 413,
} as const;

export type ApiErrorCode = keyof typeof statusByCode;

export class ApiError extends Error {
  readonly status: number;

  constructor(readonly code: ApiErrorCode, message: string) {
    super(message);
    this.name = 'ApiError';
    this.status = statusByCode[code];
  }
}
