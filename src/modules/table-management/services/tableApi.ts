// Typed API module for the zone/table endpoints not covered by the legacy
// dispatcher in tableService.ts. Gateway prefix: `/order/*` — see
// apocaly/contracts/tables-api.md §1-2.
//
// The existing FloorPlan.vue consumer calls go through tableService's
// URL-string dispatcher for backward compatibility; new callers should use
// the typed functions here.

import { http } from '@/shared/utils/http'

// ─── Domain types ────────────────────────────────────────────────────────────

export type ZoneStatus = 'ACTIVE' | 'INACTIVE'
export type TableStatus = 'AVAILABLE' | 'OCCUPIED' | 'RESERVED' | 'CLEANING' | 'FREE' | 'CHECKING_BILL'

export interface QrPayload {
  id: string
  name: string
  qrCodeUrl: string
}

export interface Option {
  id: string
  label: string
}

// ─── Zone endpoints (previously unwired — 2) ─────────────────────────────────

/**
 * GET /order/zones/qrCode/:zoneId — fetch QR codes for every table in a zone.
 * Backend returns `{ data: QrPayload[] }`.
 */
export async function getZoneQrCodes(zoneId: string): Promise<QrPayload[]> {
  const res = await http.get<{ data: QrPayload[] }>(`/order/zones/qrCode/${zoneId}`)
  return res.data.data
}

/**
 * GET /order/zones/options — dropdown source for zone pickers.
 */
export async function getZoneOptions(): Promise<Option[]> {
  const res = await http.get<{ data: Option[] }>('/order/zones/options')
  return res.data.data
}

// ─── Table endpoints (previously unwired — 3) ────────────────────────────────

/**
 * GET /order/tables/qrCode/:tableId — single table QR payload.
 */
export async function getTableQrCode(tableId: string): Promise<QrPayload> {
  const res = await http.get<{ data: QrPayload }>(`/order/tables/qrCode/${tableId}`)
  return res.data.data
}

/**
 * GET /order/tables/options — dropdown source for table pickers.
 */
export async function getTableOptions(): Promise<Option[]> {
  const res = await http.get<{ data: Option[] }>('/order/tables/options')
  return res.data.data
}

/**
 * PUT /order/tables/update-table/:tableId — change table status only.
 *
 * Backend may return `400 VALIDATION_ERROR` when the table still has active
 * orders (e.g. trying to set AVAILABLE while orders remain) — surface the
 * `ApiError.code` to the user via `useApiError()`.
 */
export async function updateTableStatus(tableId: string, status: TableStatus): Promise<void> {
  await http.put(`/order/tables/update-table/${tableId}`, { status })
}
