import { ApiError } from '@/shared/utils/ApiError'
import { useToastStore } from '@/stores/toastStore'

/**
 * Maps backend `ErrorCode` (see apocaly/standards/error-response.md) → Thai
 * user-facing message, and exposes helpers that route messages through the
 * global toast queue.
 *
 * UI patterns:
 *   // Get a localized string (for inline field errors, etc.)
 *   const { toUserMessage } = useApiError()
 *   console.error(toUserMessage(err))
 *
 *   // Push to toast queue directly — preferred for async action failures
 *   const { showError } = useApiError()
 *   try { await save() }
 *   catch (err) { showError(err) }
 */
const THAI_BY_CODE: Record<string, string> = {
  VALIDATION_ERROR: 'ข้อมูลที่ส่งไม่ถูกต้อง',
  UNAUTHORIZED: 'กรุณาเข้าสู่ระบบใหม่',
  FORBIDDEN: 'ไม่มีสิทธิ์ใช้งานส่วนนี้',
  RESOURCE_NOT_FOUND: 'ไม่พบข้อมูล',
  CONFLICT: 'ข้อมูลขัดแย้งกับสถานะปัจจุบัน',
  TOO_MANY_REQUESTS: 'ส่งคำขอถี่เกินไป กรุณารอสักครู่',
  INTERNAL_ERROR: 'ระบบขัดข้อง กรุณาลองใหม่',
  UPSTREAM_UNAVAILABLE: 'บริการปลายทางไม่พร้อมใช้งาน',
}

export function useApiError() {
  function toUserMessage(err: unknown): string {
    if (err instanceof ApiError) {
      // Log traceId so the user-visible error can be correlated with server logs
      // (see apocaly/standards/logging.md). traceId is empty for network-level
      // errors where no envelope was received.
      if (err.traceId) {
        // eslint-disable-next-line no-console
        console.warn(`[ApiError] ${err.code} status=${err.status} traceId=${err.traceId}`)
      }
      return THAI_BY_CODE[err.code] ?? err.message
    }
    if (err instanceof Error) return err.message
    return 'เกิดข้อผิดพลาดที่ไม่ทราบสาเหตุ'
  }

  function isApiError(err: unknown): err is ApiError {
    return err instanceof ApiError
  }

  /**
   * Push the localized error message to the global toast queue. Includes a
   * small-font `traceId=…` detail line when the envelope carried one.
   * Returns the toast id so callers can dismiss early if needed.
   */
  function showError(err: unknown): string {
    const toast = useToastStore()
    const msg = toUserMessage(err)
    const detail = err instanceof ApiError && err.traceId ? `traceId=${err.traceId}` : undefined
    return toast.error(msg, detail)
  }

  return { toUserMessage, isApiError, showError }
}
