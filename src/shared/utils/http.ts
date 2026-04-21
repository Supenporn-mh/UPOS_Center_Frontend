import axios, { type AxiosInstance, type AxiosResponse } from 'axios'
import { ApiError } from './ApiError'
import { mockAdapter } from './mockAdapter'

/**
 * Centralized HTTP client. All API calls in the frontend MUST go through
 * this module — per rule #1 of apocaly/frontend/center-frontend.md
 * ("เรียก API ผ่าน gateway เท่านั้น").
 *
 * Base URL is the single gateway entry point (`VITE_GATEWAY_URL`).
 * Per-service URLs are explicitly not supported; gateway proxies upstream.
 *
 * When VITE_MOCK_API=true, all requests are intercepted by mockAdapter and
 * never leave the browser — suitable for demos when the backend is not ready.
 */

const isMock = import.meta.env.VITE_MOCK_API === 'true'

const baseURL = isMock
  ? 'http://mock.local'
  : (import.meta.env.VITE_GATEWAY_URL as string | undefined)

if (!baseURL) {
  // Fail fast — misconfig must not silently fall back to window.origin
  throw new Error('VITE_GATEWAY_URL is not set — see .env.example')
}

export const http: AxiosInstance = axios.create({
  baseURL,
  timeout: 15000,
  headers: { 'Content-Type': 'application/json' },
})

// Apply mock adapter — replaces the real network transport with in-memory fixtures
if (isMock) {
  http.defaults.adapter = mockAdapter
}

// ─── Request interceptor — attach JWT ────────────────────────────────────────
http.interceptors.request.use((config) => {
  const token = localStorage.getItem('token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

// ─── Response interceptor — envelope normalization + 401 redirect ────────────
http.interceptors.response.use(
  (response: AxiosResponse) => response, // keep raw — caller may want pagination fields
  (error) => {
    // Network / CORS / aborted — no envelope to parse
    if (!error.response) {
      return Promise.reject(
        new ApiError(
          'UPSTREAM_UNAVAILABLE',
          error.message ?? 'Network error',
          0,
          '',
        ),
      )
    }

    const { status, data } = error.response

    // 401 → clear session + redirect (skip if already on /login to avoid loop)
    if (status === 401) {
      localStorage.removeItem('token')
      localStorage.removeItem('user')
      localStorage.removeItem('upos')
      if (window.location.pathname !== '/login') {
        window.location.href = '/login'
      }
    }

    return Promise.reject(ApiError.fromEnvelope(status, data))
  },
)

// ─── Convenience helpers — unwrap `{ data: T }` envelope ─────────────────────
// Use these when you want the inner payload directly. For pagination or
// other envelope fields, call `http.get/post/...` raw and read `.data` yourself.

export async function get<T>(url: string, config?: Parameters<AxiosInstance['get']>[1]): Promise<T> {
  const res = await http.get<{ data: T }>(url, config)
  return res.data.data
}

export async function post<T>(
  url: string,
  body?: unknown,
  config?: Parameters<AxiosInstance['post']>[2],
): Promise<T> {
  const res = await http.post<{ data: T }>(url, body, config)
  return res.data.data
}

export async function put<T>(
  url: string,
  body?: unknown,
  config?: Parameters<AxiosInstance['put']>[2],
): Promise<T> {
  const res = await http.put<{ data: T }>(url, body, config)
  return res.data.data
}

export async function del<T>(url: string, config?: Parameters<AxiosInstance['delete']>[1]): Promise<T> {
  const res = await http.delete<{ data: T }>(url, config)
  return res.data.data
}

/**
 * Pagination-aware list reader — returns the full envelope so callers can
 * access `total`, `page`, `limit` alongside `data`.
 */
export async function list<T>(
  url: string,
  config?: Parameters<AxiosInstance['get']>[1],
): Promise<{ data: T[]; total: number; page: number; limit: number }> {
  const res = await http.get<{ data: T[]; total: number; page: number; limit: number }>(url, config)
  return res.data
}
