import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { authService } from '@/services/authService'
import type { AuthUser, AuthUpos } from '@/services/authService'
import type { UserRole } from '@/shared/types/api'
import { disconnectSocket } from '@/shared/utils/socket'

/**
 * Decode JWT payload without verifying signature. Verification is a
 * server-side concern — client uses this purely to read `sub/role/uposId/…`
 * claims when the persisted user blob is missing (e.g. after a refresh
 * where only `token` survived localStorage).
 *
 * Returns `null` for malformed tokens; never throws.
 */
function decodeJwtPayload(token: string): Record<string, unknown> | null {
  try {
    const parts = token.split('.')
    if (parts.length !== 3) return null
    // base64url → base64 → string → JSON
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/')
    const padded = base64 + '='.repeat((4 - (base64.length % 4)) % 4)
    const json = atob(padded)
    return JSON.parse(json)
  } catch {
    return null
  }
}

/**
 * Safely read + parse a JSON blob from localStorage. Corrupted values (manual
 * edit, crash mid-write, half-quoted string) would otherwise throw a
 * `SyntaxError` at module load — making the whole app un-recoverable because
 * the user can't even reach the login screen to clear state. Treat any parse
 * failure as "no value" and evict the bad key so the next render succeeds.
 */
function readJson<T>(key: string): T | null {
  const raw = localStorage.getItem(key)
  if (!raw) return null
  try {
    return JSON.parse(raw) as T
  } catch {
    localStorage.removeItem(key)
    return null
  }
}

export const useAuthStore = defineStore('auth', () => {
  const token = ref<string | null>(localStorage.getItem('token'))
  const user = ref<AuthUser | null>(readJson<AuthUser>('user'))
  const upos = ref<AuthUpos | null>(readJson<AuthUpos>('upos'))
  const isLoading = ref(false)

  const isAuthenticated = computed(() => !!token.value)

  const currentRole = computed<UserRole | ''>(
    () => (user.value?.role ?? (upos.value ? 'SYS' : '')) as UserRole | '',
  )

  function setAuth(data: { token: string; user?: AuthUser; upos?: AuthUpos }) {
    token.value = data.token
    user.value = data.user ?? null
    upos.value = data.upos ?? null
    localStorage.setItem('token', data.token)
    if (data.user) localStorage.setItem('user', JSON.stringify(data.user))
    else localStorage.removeItem('user')
    if (data.upos) localStorage.setItem('upos', JSON.stringify(data.upos))
    else localStorage.removeItem('upos')
  }

  function clearAuth() {
    token.value = null
    user.value = null
    upos.value = null
    localStorage.removeItem('token')
    localStorage.removeItem('user')
    localStorage.removeItem('upos')
    // Tear down the singleton socket so the next user doesn't inherit this
    // user's auth context on reconnect.
    disconnectSocket()
  }

  async function loginByCredentials(username: string, password: string) {
    isLoading.value = true
    try {
      const res = await authService.login(username, password)
      setAuth(res)
      return res
    } finally {
      isLoading.value = false
    }
  }

  async function loginByAccessKey(accessKey: string) {
    isLoading.value = true
    try {
      const res = await authService.loginByAccessKey(accessKey)
      setAuth(res)
      return res
    } finally {
      isLoading.value = false
    }
  }

  /**
   * Rehydrate user/upos from the JWT payload when the persisted blob is
   * missing. No-op when we already have a populated `user` or `upos`.
   *
   * NOTE: gateway `/auth/me` is TODO (see apocaly/contracts/gateway-public-api.md
   * §TODO endpoints) — once implemented, swap this for a real fetch.
   */
  function hydrateFromToken() {
    if (!token.value) return
    if (user.value || upos.value) return // already hydrated

    const payload = decodeJwtPayload(token.value)
    if (!payload) {
      clearAuth()
      return
    }

    const role = payload.role as UserRole | undefined
    if (role === 'SYS' && payload.uposId) {
      // Upos machine token (issued via /auth/access-key)
      upos.value = {
        id: String(payload.uposId),
        code: String(payload.uposCode ?? ''),
        name: String(payload.name ?? ''),
        role: 'SYS',
      }
      localStorage.setItem('upos', JSON.stringify(upos.value))
    } else if (payload.userId && role) {
      // Human user (issued via /auth/login)
      user.value = {
        id: String(payload.userId),
        username: String(payload.username ?? ''),
        role,
        uposId: payload.uposId ? String(payload.uposId) : undefined,
        uposCode: payload.uposCode ? String(payload.uposCode) : undefined,
        branchId: payload.branchId ? String(payload.branchId) : undefined,
      }
      localStorage.setItem('user', JSON.stringify(user.value))
    } else {
      clearAuth()
    }
  }

  async function logout() {
    try {
      await authService.logout()
    } finally {
      clearAuth()
    }
  }

  return {
    token,
    user,
    upos,
    isLoading,
    isAuthenticated,
    currentRole,
    setAuth,
    clearAuth,
    loginByCredentials,
    loginByAccessKey,
    hydrateFromToken,
    logout,
  }
})
