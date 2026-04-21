import { defineStore } from 'pinia'
import { ref } from 'vue'

/**
 * Global toast queue — replaces `alert()` calls across the app. Views call
 * `useToastStore().success(msg)` / `.error(msg)` etc. The <Toaster /> component
 * rendered once in App.vue subscribes and paints the stack.
 *
 * Each toast auto-dismisses after `duration` ms (default 4000 for success,
 * 6000 for error); users can manually close via the ✕ button. Concurrent
 * toasts stack vertically with newest on top.
 */

export type ToastLevel = 'success' | 'error' | 'warning' | 'info'

export interface Toast {
  id: string
  level: ToastLevel
  message: string
  /** Optional extra detail (e.g. `traceId=...`) shown in a smaller font below */
  detail?: string
  duration: number
}

const LEVEL_DEFAULTS: Record<ToastLevel, number> = {
  success: 4000,
  error: 6000,
  warning: 5000,
  info: 4000,
}

let sequence = 0

export const useToastStore = defineStore('toast', () => {
  const toasts = ref<Toast[]>([])

  function push(level: ToastLevel, message: string, detail?: string, duration?: number): string {
    const id = `t-${++sequence}`
    const t: Toast = {
      id,
      level,
      message,
      detail,
      duration: duration ?? LEVEL_DEFAULTS[level],
    }
    toasts.value.unshift(t)
    // auto-dismiss unless duration is 0 (sticky)
    if (t.duration > 0) {
      setTimeout(() => dismiss(id), t.duration)
    }
    return id
  }

  function dismiss(id: string) {
    const idx = toasts.value.findIndex((t) => t.id === id)
    if (idx >= 0) toasts.value.splice(idx, 1)
  }

  function success(message: string, detail?: string, duration?: number) {
    return push('success', message, detail, duration)
  }
  function error(message: string, detail?: string, duration?: number) {
    return push('error', message, detail, duration)
  }
  function warning(message: string, detail?: string, duration?: number) {
    return push('warning', message, detail, duration)
  }
  function info(message: string, detail?: string, duration?: number) {
    return push('info', message, detail, duration)
  }

  return { toasts, push, dismiss, success, error, warning, info }
})
