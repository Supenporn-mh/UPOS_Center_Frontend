import type { ErrorCode } from '@/shared/types/api'

/**
 * Typed error thrown by the shared http client when the backend responds
 * with an error envelope (see apocaly/standards/error-response.md).
 *
 * UI code should catch this and use `useApiError().toUserMessage(err)` to
 * render localized text; log `traceId` to correlate with server logs.
 */
export class ApiError extends Error {
  constructor(
    public code: ErrorCode | string,
    message: string,
    public status: number,
    public traceId: string,
    public details?: unknown,
  ) {
    super(message)
    this.name = 'ApiError'
    // Preserve prototype chain for `instanceof` across transpile targets
    Object.setPrototypeOf(this, ApiError.prototype)
  }

  /**
   * Build an ApiError from an HTTP error response body. Falls back to
   * INTERNAL_ERROR when the payload does not match the expected envelope
   * (e.g. gateway returns opaque proxy error pre-envelope).
   */
  static fromEnvelope(status: number, body: unknown): ApiError {
    const envelope = (body ?? {}) as {
      error?: { code?: string; message?: string; details?: unknown; traceId?: string }
    }
    const err = envelope.error ?? {}
    return new ApiError(
      err.code ?? 'INTERNAL_ERROR',
      err.message ?? 'Unexpected error',
      status,
      err.traceId ?? '',
      err.details,
    )
  }
}
