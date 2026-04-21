// Auth endpoints exposed by gateway — see apocaly/contracts/gateway-public-api.md §1.
// `/auth/me` + `/auth/refresh` are backend TODOs (not yet impl); see plan §H.

import { http } from '@/shared/utils/http'
import type { UserRole } from '@/shared/types/api'

export interface AuthUser {
  id: string
  username: string
  role: UserRole
  uposId?: string
  uposCode?: string
  branchId?: string
  nameTh?: string
}

export interface AuthUpos {
  id: string
  code: string
  name: string
  role: 'SYS'
}

export interface LoginEnvelope {
  token: string
  expiresIn: number
  user?: AuthUser
  upos?: AuthUpos
}

export const authService = {
  async login(username: string, password: string): Promise<LoginEnvelope> {
    const res = await http.post<{ data: LoginEnvelope }>('/auth/login', { username, password })
    return res.data.data
  },

  async loginByAccessKey(accessKey: string): Promise<LoginEnvelope> {
    const res = await http.post<{ data: LoginEnvelope }>('/auth/access-key', { accessKey })
    return res.data.data
  },

  async logout(): Promise<void> {
    await http.post('/auth/logout')
  },
}
