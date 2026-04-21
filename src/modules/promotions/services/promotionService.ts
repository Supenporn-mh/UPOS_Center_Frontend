import { http } from '@/shared/utils/http'
import type { Promotion, HistoryRecord } from '../types'
import { historyData } from './mockData'

// All promotion endpoints are served by the promotion-service via the gateway
// under the `/promotion/*` prefix — see apocaly/contracts/promotion-api.md.

export async function getPromotions({ page = 1, pageSize = 10, search = '', sortBy, sortOrder }: {
  page?: number;
  pageSize?: number;
  search?: string;
  sortBy?: string;
  sortOrder?: string
} = {}) {
  const { data } = await http.get('/promotion/promotions', {
    params: { page, pageSize, search, sortBy, sortOrder }
  })

  return data
}

export async function getPromotionById(id: string) {
  const { data: response } = await http.get(`/promotion/promotions/${id}`)
  return response.data
}

export async function createPromotion(formData: FormData) {
  const { data: response } = await http.post('/promotion/promotions', formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  })
  return response
}

export async function updatePromotion(id: number, formData: FormData) {
  const { data: response } = await http.put(`/promotion/promotions/${id}`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  })
  return response
}

export async function togglePromotionStatus(id: string) {
  const { data: response } = await http.put(`/promotion/promotions/${id}/status`)
  return response
}

export async function togglePromotionRecommended(id: string) {
  const { data: response } = await http.put(`/promotion/promotions/${id}/recommended`)
  return response
}

/**
 * DELETE /promotion/promotions/:id — soft-delete. Backend responds with
 * 409 CONFLICT (via ApiError) when the promotion is still active AND has
 * remaining quota; UI should surface the error via `useApiError()`.
 */
export async function deletePromotion(id: string) {
  const { data: response } = await http.delete(`/promotion/promotions/${id}`)
  return response
}

export async function getEligibilityOptions() {
  const { data: response } = await http.get('/promotion/promotions/options/usage-rights')
  return response.data
}

export async function getPromoTypeOptions() {
  const { data: response } = await http.get('/promotion/promotions/options/promotion-types')
  return response.data
}

export async function getConditionTypeOptions() {
  const { data: response } = await http.get('/promotion/promotions/options/condition-types')
  return response.data
}

export async function getDiscountTypeOptions() {
  const { data: response } = await http.get('/promotion/promotions/options/discount-types')
  return response.data
}

export async function getPurchaseConditionOptions() {
  const { data: response } = await http.get('/promotion/promotions/options/purchase-condition-types')
  return response.data
}

export async function getRedeemProductTypeOptions() {
  const { data: response } = await http.get('/promotion/promotions/options/redeem-product-types')
  return response.data
}

export async function getProductList() {
  const { data: response } = await http.get('/promotion/promotions/options/products')
  return response.data
}

export async function getCategoryList() {
  const { data: response } = await http.get('/promotion/promotions/options/categories')
  return response.data
}

export async function getHistory(): Promise<HistoryRecord[]> {
  return [...historyData]
}
