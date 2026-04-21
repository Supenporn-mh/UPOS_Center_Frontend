// Partially wired — zones + tables hit real backend (tables-service via gateway);
// tiers + categories still use mockData. Tracked in apocaly/frontend/api-mapping.md.
import { http } from '@/shared/utils/http'
import { useAuthStore } from '@/stores/authStore'

import { mockZones, mockCategories, mockTiers, getAllTables } from './mockData'
import type { Zone, Table } from '../types'

let nextId = 1000
const genId = () => `mock-${nextId++}`
// Read via Pinia store so the value stays in sync with auth state changes
// (login / logout / token refresh). Calling `useAuthStore()` inside a function
// body runs lazily after Pinia is installed.
const getUposCode = () => {
  const authStore = useAuthStore()
  return authStore.upos?.code ?? authStore.user?.uposCode ?? ''
}

function delay(ms = 100) {
  return new Promise(r => setTimeout(r, ms))
}

function res(data: any) {
  return { data }
}

const tableService = {
  async get(url: string) {
    await delay()

    if (url === '/zones') {
      const { data } = await http.get('/order/zones');
      return data
    }
    if (url === '/tiers') {
      return res(mockTiers)
    }
    if (url === '/categories') {
      return res(mockCategories)
    }
    if (url === '/tables') {
      return res(getAllTables())
    }
    const qrMatch = url.match(/^\/tables\/(.+)\/qr-image$/)
    if (qrMatch) {
      return res(null)
    }

    console.warn('[MockAPI] Unhandled GET:', url)
    return res(null)
  },

  async post(url: string, body?: any) {
    await delay()

    if (url === '/zones') {
      const zone = { name: body.name, upos: getUposCode() }
      const { data } = await http.post('/order/zones', zone)
      return res(data)
    }
    if (url === '/categories') {
      const cat = { id: genId(), name: body.name, menus: [] }
      mockCategories.push(cat)
      return res(cat)
    }
    if (url === '/tiers') {
      const tier = { id: genId(), name: body.name, price: body.price, duration: body.duration }
      mockTiers.push(tier)
      return res(tier)
    }
    if (url === '/tables') {
      const table = {
        name: body.number,
        seats: body.seats || 4,
        zone: body.zoneId,
      }
      const { data } = await http.post('/order/tables', table)
      return res(data)
    }
    if (url === '/sessions/open') {
      const { data } = await http.put(`/order/tables/reserve/${body.tableId}`, {
        customers: body.customerCount
      })
      return res(data)
    }

    console.warn('[MockAPI] Unhandled POST:', url, body)
    return res(null)
  },

  async patch(url: string, body?: any) {
    await delay()

    const zoneMatch = url.match(/^\/zones\/(.+)$/)
    if (zoneMatch) {
      // Update zone name
      if (body.name !== undefined) {
        const zone = { name: body.name, upos: getUposCode() }
        const { data } = await http.put(`/order/zones/${zoneMatch[1]}`, zone)
        return res(data)
      }

      // Update zone status — backend enum = ZoneStatus ('ACTIVE' | 'INACTIVE')
      if (body.isActive !== undefined) {
        const status = { status: body.isActive ? 'ACTIVE' : 'INACTIVE' }
        const { data } = await http.put(`/order/zones/status/${zoneMatch[1]}`, status)
        return res(data)
      }
    }

    const tableMatch = url.match(/^\/tables\/(.+)$/)
    if (tableMatch) {
      const table = {
        name: body.number,
        seats: body.seats,
      }
      const { data } = await http.put(`/order/tables/${tableMatch[1]}`, table)
      return res(data)

    }

    console.warn('[MockAPI] Unhandled PATCH:', url, body)
    return res(null)
  },

  async delete(url: string) {
    await delay()

    const zoneMatch = url.match(/^\/zones\/([^?]+)/)
    if (zoneMatch) {
      const { data } = await http.delete(`/order/zones/${zoneMatch[1]}`)
      return res(data)
    }

    const tableMatch = url.match(/^\/tables\/(.+)$/)
    if (tableMatch) {
      const { data } = await http.delete(`/order/tables/${tableMatch[1]}`)
      return res(data)
    }

    console.warn('[MockAPI] Unhandled DELETE:', url)
    return res(null)
  },
}

export default tableService
