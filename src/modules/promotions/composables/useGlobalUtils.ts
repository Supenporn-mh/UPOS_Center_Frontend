import { useToastStore, type ToastLevel } from '@/stores/toastStore'
import { useConfirm } from '@/stores/confirmStore'

/**
 * Thin delegate — provides the historical `showToast` + `confirm` API that
 * promotion views consumed before Phase G+G.2 introduced the global toast
 * and confirm-dialog stores. Post Phase G.5 cleanup the per-view
 * `<BaseToast>` and `<BaseConfirm>` instances + their `setToastRef` /
 * `confirmState` / `onConfirm` / `onCancel` plumbing are gone — this
 * composable is now a pure facade.
 *
 * New code should skip this and call `useToastStore()` / `useConfirm()`
 * directly.
 */

// Map legacy type strings (some views use 'danger' as an error alias) to
// the global toast store's ToastLevel union.
const TOAST_LEVEL_MAP: Record<string, ToastLevel> = {
  success: 'success',
  error: 'error',
  warning: 'warning',
  info: 'info',
  danger: 'error',
}

export function useGlobalUtils() {
  const toast = useToastStore()
  const askConfirm = useConfirm()

  const showToast = (msg: string, type: string = 'success') => {
    const level = TOAST_LEVEL_MAP[type] ?? 'info'
    toast.push(level, msg)
  }

  const confirm = async (options: { title?: string; message?: string; type?: string }): Promise<boolean> => {
    // Map legacy `type` → our variant enum. Default matches original
    // behavior (warning was the old default).
    const variant = options.type === 'danger'
      ? 'danger'
      : options.type === 'info'
        ? 'default'
        : 'warning'
    return askConfirm({
      title: options.title,
      message: options.message ?? 'ต้องการดำเนินการต่อหรือไม่?',
      variant,
    })
  }

  return {
    showToast,
    confirm,
  }
}
