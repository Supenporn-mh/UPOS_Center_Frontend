// Typed API module for the center-service — gateway proxy prefix `/center/*`.
// See apocaly/contracts/center-api.md for the full contract.
//
// The Center admin UI does not exist yet; these typed modules are the surface
// that Phase E's new admin module will consume. Keeping this as a flat
// top-level service so it can be imported from any future module.

import { http, list } from '@/shared/utils/http'
import type { PaginatedEnvelope, UserRole } from '@/shared/types/api'

// ─── Shared status enums (mirror backend) ────────────────────────────────────

export type UposStatus = 'active' | 'inactive' | 'pending' | 'suspended'
export type BranchStatus = 'active' | 'inactive'
export type UserStatus = 'active' | 'inactive' | 'suspended'
export type MemberStatus = 'active' | 'inactive'
export type CardDataStatus = 'active' | 'inactive' | 'lost' | 'replaced'
export type CategoryStatus = 'active' | 'inactive'
export type PanelStatus = 'active' | 'inactive'

export interface ListParams {
  search?: string
  uposId?: string
  branchId?: string
  status?: string
  page?: number
  limit?: number
}

export interface IdResponse {
  id: string
}

// ─── 3. Upos (Organization) (5) ──────────────────────────────────────────────

export interface Upos {
  id: string
  code: string
  name: string
  nameEn?: string
  logoUrl?: string
  timezone?: string
  contactPerson?: string
  status: UposStatus
  taxId?: string
  createdAt: string
  updatedAt: string
}

export const uposApi = {
  list(params: ListParams = {}): Promise<PaginatedEnvelope<Upos>> {
    return list<Upos>('/center/upos/list', { params })
  },
  async getByCode(uposCode: string): Promise<Upos> {
    const res = await http.get<{ data: Upos }>(`/center/upos/code/${uposCode}`)
    return res.data.data
  },
  async getById(uposId: string): Promise<Upos> {
    const res = await http.get<{ data: Upos }>(`/center/upos/${uposId}`)
    return res.data.data
  },
  async create(body: Partial<Upos>): Promise<IdResponse> {
    const res = await http.post<{ data: IdResponse }>('/center/upos', body)
    return res.data.data
  },
  async update(uposId: string, body: Partial<Upos>): Promise<IdResponse> {
    const res = await http.put<{ data: IdResponse }>(`/center/upos/${uposId}`, body)
    return res.data.data
  },
  async remove(uposId: string): Promise<void> {
    await http.delete(`/center/upos/${uposId}`)
  },
}

// ─── 4. Branch (5) ───────────────────────────────────────────────────────────

export interface Branch {
  id: string
  code: string
  name: string
  nameEn?: string
  uposCode: string
  upos?: string
  status: BranchStatus
  createdAt: string
  updatedAt: string
}

export const branchApi = {
  list(params: ListParams = {}): Promise<PaginatedEnvelope<Branch>> {
    return list<Branch>('/center/branch/list', { params })
  },
  async getById(branchId: string): Promise<Branch> {
    const res = await http.get<{ data: Branch }>(`/center/branch/${branchId}`)
    return res.data.data
  },
  async create(body: Partial<Branch>): Promise<IdResponse> {
    const res = await http.post<{ data: IdResponse }>('/center/branch', body)
    return res.data.data
  },
  async update(branchId: string, body: Partial<Branch>): Promise<IdResponse> {
    const res = await http.put<{ data: IdResponse }>(`/center/branch/${branchId}`, body)
    return res.data.data
  },
  async remove(branchId: string): Promise<void> {
    await http.delete(`/center/branch/${branchId}`)
  },
}

// ─── 5. Admin (User) (5) ─────────────────────────────────────────────────────

export interface Admin {
  id: string
  username: string
  nameTh: string
  nameEn?: string
  email?: string
  phone?: string
  role: UserRole
  uposId?: string
  branchId?: string
  memberId?: string
  status: UserStatus
  avatar?: string
  lastLoginAt?: string
  passwordChangedAt?: string
  createdAt: string
  updatedAt: string
}

export interface CreateAdminBody {
  username: string
  password: string
  nameTh: string
  role: UserRole
  uposId?: string
  branchId?: string
  memberId?: string
  email?: string
  phone?: string
  nameEn?: string
}

export const adminApi = {
  list(params: ListParams = {}): Promise<PaginatedEnvelope<Admin>> {
    return list<Admin>('/center/admin/list', { params })
  },
  async getById(adminId: string): Promise<Admin> {
    const res = await http.get<{ data: Admin }>(`/center/admin/${adminId}`)
    return res.data.data
  },
  async create(body: CreateAdminBody): Promise<IdResponse> {
    const res = await http.post<{ data: IdResponse }>('/center/admin', body)
    return res.data.data
  },
  async update(adminId: string, body: Partial<Admin>): Promise<IdResponse> {
    const res = await http.put<{ data: IdResponse }>(`/center/admin/${adminId}`, body)
    return res.data.data
  },
  async remove(adminId: string): Promise<void> {
    await http.delete(`/center/admin/${adminId}`)
  },
}

// ─── 6. Member (5) ───────────────────────────────────────────────────────────

export interface Member {
  id: string
  code: string
  firstName: string
  lastName: string
  nameTh?: string
  nameEn?: string
  phone?: string
  email?: string
  uposId: string
  branchId: string
  cardId?: string
  userId?: string
  status: MemberStatus
  avatar?: string
  createdAt: string
  updatedAt: string
}

/**
 * POST /center/member — atomic create User + Member (P1-4 + P2-5).
 * Dual-accept name: either (`firstName` + `lastName`) OR `nameTh` (server
 * whitespace-splits last token as lastName). `username` + `password` are
 * required on create (never falls back to `code`).
 */
export interface CreateMemberBody {
  username: string
  password: string
  apiKey?: string
  code: string
  firstName?: string
  lastName?: string
  nameTh?: string
  nameEn?: string
  phone?: string
  email?: string
  uposId?: string
  branchId?: string
  cardId?: string
}

export const memberApi = {
  list(params: ListParams = {}): Promise<PaginatedEnvelope<Member>> {
    return list<Member>('/center/member/list', { params })
  },
  async getById(memberId: string): Promise<Member> {
    const res = await http.get<{ data: Member }>(`/center/member/${memberId}`)
    return res.data.data
  },
  async create(body: CreateMemberBody): Promise<IdResponse> {
    const res = await http.post<{ data: IdResponse }>('/center/member', body)
    return res.data.data
  },
  async update(memberId: string, body: Partial<Member>): Promise<IdResponse> {
    const res = await http.put<{ data: IdResponse }>(`/center/member/${memberId}`, body)
    return res.data.data
  },
  async remove(memberId: string): Promise<void> {
    await http.delete(`/center/member/${memberId}`)
  },
}

// ─── 7. CardData (5) ─────────────────────────────────────────────────────────

export interface CardData {
  id: string
  uposId: string
  cardNo: string
  memberId?: string
  types: string[]
  status: CardDataStatus
  expiryDate?: string
  createdAt: string
  updatedAt: string
}

export const cardDataApi = {
  list(params: ListParams = {}): Promise<PaginatedEnvelope<CardData>> {
    return list<CardData>('/center/card/list', { params })
  },
  async getById(cardId: string): Promise<CardData> {
    const res = await http.get<{ data: CardData }>(`/center/card/${cardId}`)
    return res.data.data
  },
  async create(body: Partial<CardData>): Promise<IdResponse> {
    const res = await http.post<{ data: IdResponse }>('/center/card', body)
    return res.data.data
  },
  async update(cardId: string, body: Partial<CardData>): Promise<IdResponse> {
    const res = await http.put<{ data: IdResponse }>(`/center/card/${cardId}`, body)
    return res.data.data
  },
  async remove(cardId: string): Promise<void> {
    await http.delete(`/center/card/${cardId}`)
  },
}

// ─── 8. Category (5) ─────────────────────────────────────────────────────────

export interface Category {
  id: string
  uposId: string
  code: string
  name: string
  nameEn?: string
  imageUrl?: string
  sortOrder: number
  status: CategoryStatus
  categoryId?: string // legacy external id
  createdAt: string
  updatedAt: string
}

export const categoryApi = {
  list(params: ListParams = {}): Promise<PaginatedEnvelope<Category>> {
    return list<Category>('/center/category/list', { params })
  },
  async getById(categoryId: string): Promise<Category> {
    const res = await http.get<{ data: Category }>(`/center/category/${categoryId}`)
    return res.data.data
  },
  async create(body: Partial<Category>): Promise<IdResponse> {
    const res = await http.post<{ data: IdResponse }>('/center/category', body)
    return res.data.data
  },
  async update(categoryId: string, body: Partial<Category>): Promise<IdResponse> {
    const res = await http.put<{ data: IdResponse }>(`/center/category/${categoryId}`, body)
    return res.data.data
  },
  async remove(categoryId: string): Promise<void> {
    await http.delete(`/center/category/${categoryId}`)
  },
}

// ─── 9. Panel (5) ────────────────────────────────────────────────────────────

export interface Panel {
  id: string
  uposId: string
  branchId: string
  code?: string
  name: string
  nameEn?: string
  imageUrl?: string
  sortOrder: number
  status: PanelStatus
  panelId?: string // legacy external id
  createdAt: string
  updatedAt: string
}

export const panelApi = {
  list(params: ListParams = {}): Promise<PaginatedEnvelope<Panel>> {
    return list<Panel>('/center/panel/list', { params })
  },
  async getById(panelId: string): Promise<Panel> {
    const res = await http.get<{ data: Panel }>(`/center/panel/${panelId}`)
    return res.data.data
  },
  async create(body: Partial<Panel>): Promise<IdResponse> {
    const res = await http.post<{ data: IdResponse }>('/center/panel', body)
    return res.data.data
  },
  async update(panelId: string, body: Partial<Panel>): Promise<IdResponse> {
    const res = await http.put<{ data: IdResponse }>(`/center/panel/${panelId}`, body)
    return res.data.data
  },
  async remove(panelId: string): Promise<void> {
    await http.delete(`/center/panel/${panelId}`)
  },
}

// ─── 10. Product (5) ─────────────────────────────────────────────────────────

export interface Product {
  id: string
  uposId: string
  panelId: string
  code: string
  name: string
  nameEn?: string
  description?: string
  price?: number
  imageUrl?: string
  sortOrder: number
  status: CategoryStatus
  productId?: string // legacy external id
  createdAt: string
  updatedAt: string
}

export const productApi = {
  list(params: ListParams & { panelId?: string } = {}): Promise<PaginatedEnvelope<Product>> {
    return list<Product>('/center/product/list', { params })
  },
  async getById(productId: string): Promise<Product> {
    const res = await http.get<{ data: Product }>(`/center/product/${productId}`)
    return res.data.data
  },
  async create(body: Partial<Product>): Promise<IdResponse> {
    const res = await http.post<{ data: IdResponse }>('/center/product', body)
    return res.data.data
  },
  async update(productId: string, body: Partial<Product>): Promise<IdResponse> {
    const res = await http.put<{ data: IdResponse }>(`/center/product/${productId}`, body)
    return res.data.data
  },
  async remove(productId: string): Promise<void> {
    await http.delete(`/center/product/${productId}`)
  },
}

// ─── 11. ProductAttribute (5) ────────────────────────────────────────────────

export interface ProductAttributeValue {
  id: string
  name: string
  price?: number
}

export interface ProductAttribute {
  id: string
  productId: string
  attributeId: string
  name: string
  values: ProductAttributeValue[]
  createdAt: string
  updatedAt: string
}

export const productAttributeApi = {
  list(params: { productId: string; page?: number; limit?: number }): Promise<PaginatedEnvelope<ProductAttribute>> {
    return list<ProductAttribute>('/center/product-attribute/list', { params })
  },
  async getById(id: string): Promise<ProductAttribute> {
    const res = await http.get<{ data: ProductAttribute }>(`/center/product-attribute/${id}`)
    return res.data.data
  },
  async create(body: Partial<ProductAttribute>): Promise<IdResponse> {
    const res = await http.post<{ data: IdResponse }>('/center/product-attribute', body)
    return res.data.data
  },
  async update(id: string, body: Partial<ProductAttribute>): Promise<IdResponse> {
    const res = await http.put<{ data: IdResponse }>(`/center/product-attribute/${id}`, body)
    return res.data.data
  },
  async remove(id: string): Promise<void> {
    await http.delete(`/center/product-attribute/${id}`)
  },
}

// ─── 12. Order (proxy — ADR 005 may relocate to /order/*) (1) ────────────────

export interface CreateCenterOrderBody {
  tableId: string
  items: Array<{ productId: string; qty: number; note?: string }>
}

/**
 * POST /center/order — currently proxied through center-service. ADR 005 is
 * open (may relocate to `/order/order` on tables-service); prefer calling
 * `orderApi.createOrder` from table-management/services/orderApi.ts for new
 * code where possible.
 */
export async function createCenterOrder(body: CreateCenterOrderBody): Promise<{ orderNo: string }> {
  const res = await http.post<{ data: { message: string; orderNo: string } }>('/center/order', body)
  return { orderNo: res.data.data.orderNo }
}
