import { computed, type ComputedRef } from 'vue'
import { useAuthStore } from '@/stores/authStore'

/**
 * Returns true when current user is a platform role (SUP or SYS) — they can
 * cross UPOS boundaries. ADM/ADB/etc are scoped to their own UPOS by the
 * backend, so UI filters that let them pick UPOS are meaningless for them
 * and should be hidden.
 */
export function usePlatformRole(): ComputedRef<boolean> {
  const authStore = useAuthStore()
  return computed(() => authStore.currentRole === 'SUP' || authStore.currentRole === 'SYS')
}
