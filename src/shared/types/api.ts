// API envelope + error types — mirrors apocaly/standards/error-response.md
// Backend contracts (center / gateway / tables / promotion / benefits) all emit
// the envelope shapes below since the 5-service closeout (2026-04-19).

/**
 * Error codes enumerated in apocaly/standards/error-response.md.
 * Mirrors ErrorCode enum in each backend service's src/enumerate/ErrorCode.ts.
 */
export enum ErrorCode {
  VALIDATION_ERROR = 'VALIDATION_ERROR',
  UNAUTHORIZED = 'UNAUTHORIZED',
  FORBIDDEN = 'FORBIDDEN',
  RESOURCE_NOT_FOUND = 'RESOURCE_NOT_FOUND',
  CONFLICT = 'CONFLICT',
  TOO_MANY_REQUESTS = 'TOO_MANY_REQUESTS',
  INTERNAL_ERROR = 'INTERNAL_ERROR',
  UPSTREAM_UNAVAILABLE = 'UPSTREAM_UNAVAILABLE',
}

/** Single-resource success envelope: `{ data: T }` */
export interface SuccessEnvelope<T> {
  data: T
}

/** Paginated list envelope: `{ data: T[], total, page, limit }` */
export interface PaginatedEnvelope<T> {
  data: T[]
  total: number
  page: number
  limit: number
}

/** Error envelope: `{ error: { code, message, details?, traceId } }` */
export interface ErrorEnvelope {
  error: {
    code: ErrorCode | string
    message: string
    details?: unknown
    traceId: string
  }
}

/**
 * Backend user roles — matches apocaly/standards/user-role.md +
 * each service's UserRole enum (SUP/SYS/ADM/ADB/KTC/CSH/MEM).
 */
export type UserRole = 'SUP' | 'SYS' | 'ADM' | 'ADB' | 'KTC' | 'CSH' | 'MEM'
