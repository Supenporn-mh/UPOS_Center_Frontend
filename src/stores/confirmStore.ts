import { defineStore } from 'pinia'
import { ref } from 'vue'

/**
 * Promise-based confirm dialog — replaces browser `confirm()` with a proper
 * modal. Callers `await useConfirm()({ title, message, variant })` and receive
 * a boolean. The <ConfirmDialog /> component rendered once in App.vue watches
 * the store state and renders the modal when pending.
 *
 * Only one dialog shows at a time; the store holds a single pending request +
 * its resolver. A second request while one is pending queues behind (first
 * resolves false).
 */

export type ConfirmVariant = 'default' | 'danger' | 'warning'

export interface ConfirmOptions {
  title?: string
  message: string
  /** Extra detail line shown below message (e.g. "This cannot be undone") */
  detail?: string
  /** Button label for OK — defaults to "ยืนยัน" */
  confirmLabel?: string
  /** Button label for Cancel — defaults to "ยกเลิก" */
  cancelLabel?: string
  variant?: ConfirmVariant
}

interface PendingConfirm extends ConfirmOptions {
  id: string
  resolve: (value: boolean) => void
}

let sequence = 0

export const useConfirmStore = defineStore('confirm', () => {
  const pending = ref<PendingConfirm | null>(null)

  function ask(options: ConfirmOptions): Promise<boolean> {
    // If a prior dialog is still open, resolve it false so callers don't
    // deadlock waiting for a modal that got replaced.
    if (pending.value) {
      pending.value.resolve(false)
    }
    return new Promise<boolean>((resolve) => {
      pending.value = {
        id: `c-${++sequence}`,
        variant: 'default',
        ...options,
        resolve,
      }
    })
  }

  function answer(value: boolean) {
    if (!pending.value) return
    const p = pending.value
    pending.value = null
    p.resolve(value)
  }

  return { pending, ask, answer }
})

/**
 * Composable sugar — returns the `ask` function directly for ergonomic calls:
 *   const confirm = useConfirm()
 *   const ok = await confirm({ message: 'ยืนยันการลบ?' })
 */
export function useConfirm() {
  const store = useConfirmStore()
  return store.ask.bind(store)
}
