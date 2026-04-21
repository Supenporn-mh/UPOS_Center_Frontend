// Typed API module for Order + Kitchen endpoints (tables-service).
// Gateway proxy prefix: `/order/*` — see apocaly/contracts/tables-api.md §3-4.
//
// These endpoints have no FE consumer yet (FloorPlan.vue uses only zone+table
// + reserve). Phase C adds the typed surface; dine-in flow features will wire.

import { http } from '@/shared/utils/http'

// ─── Domain types ────────────────────────────────────────────────────────────

/** Item sub-document inside an Order. Matches tables-service schema. */
export interface OrderItem {
  id: string
  productId: string
  productName: string
  qty: number
  price: number
  status: 'PENDING' | 'COOKING' | 'SERVED' | 'CANCELLED'
  note?: string
}

export interface Order {
  id: string
  tableId: string
  orderNo: string
  items: OrderItem[]
  orderedBy: string
  deviceId?: string
  createdAt: string
}

export interface OrderHistoryResponse {
  data: Order[]
  total: number
}

/**
 * OrderSource — mirror of backend `upos-tables-services/src/enumerate/OrderSource.ts`.
 * `CUSTOMER` = customer-driven order (lands in PENDING awaiting staff confirm);
 * `CASHIER`  = staff-driven order (auto-promotes to COOKING).
 */
export type OrderSource = 'CUSTOMER' | 'CASHIER'

export interface CreateOrderBody {
  tableId: string
  items: Omit<OrderItem, 'id' | 'status'>[]
  /** Must be one of the OrderSource enum values — backend rejects free strings. */
  orderedBy: OrderSource
  deviceId?: string
}

export interface CheckoutBody {
  deviceId: string
  serviceCharge?: number
  discount?: number
  tax?: number
  type?: string
}

// ─── Order endpoints (9) ─────────────────────────────────────────────────────

/**
 * GET /order/orders/history/:tableId — list closed orders for a table.
 * Backend returns nested envelope `{ data: { data: Order[], total } }`; we
 * unwrap the outer layer and surface the inner pagination shape.
 */
export async function getOrderHistory(tableId: string): Promise<OrderHistoryResponse> {
  const res = await http.get<{ data: OrderHistoryResponse }>(`/order/orders/history/${tableId}`)
  return res.data.data
}

/**
 * POST /order/orders/ — attach items to a table.
 * Emits `orders:update` Socket.IO event post-commit.
 *
 * Post-closeout 2026-04-19 the backend also returns `orderId` + `itemIds[]`
 * so the caller can immediately chain `sendItemsToKitchen(tableId, itemIds)`
 * without a second round-trip to look them up.
 */
export async function createOrder(body: CreateOrderBody): Promise<{
  orderNo: string
  orderId: string
  itemIds: string[]
}> {
  const res = await http.post<{
    data: { message: string; orderNo: string; orderId: string; itemIds: string[] }
  }>('/order/orders/', body)
  const { orderNo, orderId, itemIds } = res.data.data
  return { orderNo, orderId, itemIds: itemIds ?? [] }
}

/**
 * DELETE /order/orders/ — remove a single item (only before send-kitchen).
 *
 * Body-on-DELETE is unusual but matches the backend contract. Backend
 * `OrderController.removeItem` identifies the order by `orderNo` (the
 * business-level running-number string, e.g. `UPOS0120260419HHmmss0001`)
 * not by ObjectId, plus the item's subdoc id as `orderItemId`.
 */
export async function deleteOrderItem(orderNo: string, orderItemId: string): Promise<void> {
  await http.delete('/order/orders/', { data: { orderNo, orderItemId } })
}

/**
 * PUT /order/orders/items/send-kitchen — PENDING → COOKING for listed items.
 *
 * Backend body = `{ orderItems: string[] }` (source of truth = OrderController
 * source; contract doc lists it as `{ tableId, itemIds }` — doc is stale and
 * tracked as a separate vault fix). `tableId` arg kept on the FE signature
 * for call-site clarity + future use, but it's not sent over the wire.
 */
export async function sendItemsToKitchen(_tableId: string, itemIds: string[]): Promise<void> {
  await http.put('/order/orders/items/send-kitchen', { orderItems: itemIds })
}

/**
 * PUT /order/orders/items/served — COOKING → SERVED.
 *
 * Backend accepts a batch `{ orderItems: string[] }` (plural). `orderId`
 * kept on the FE signature for call-site clarity but not sent over the wire.
 */
export async function markItemServed(_orderId: string, itemId: string): Promise<void> {
  await http.put('/order/orders/items/served', { orderItems: [itemId] })
}

/**
 * PUT /order/orders/table-move — move all active orders to another table.
 * Appends a TableHistory audit record.
 */
export async function moveTableOrders(fromTableId: string, toTableId: string): Promise<void> {
  await http.put('/order/orders/table-move', { fromTableId, toTableId })
}

/**
 * PUT /order/orders/table-combine — merge orders from N source tables to one.
 */
export async function combineTableOrders(fromTableIds: string[], toTableId: string): Promise<void> {
  await http.put('/order/orders/table-combine', { fromTableIds, toTableId })
}

/**
 * POST /order/orders/bill/:tableId — checkout.
 *
 * Runs in a DB transaction: Bill.create + Order.updateMany({deletedAt}) +
 * Table reset (status=CLEANING, customers=0). Also calls external UPOS POS
 * for receipt printing; backend returns the vendor payload verbatim.
 */
export async function checkout(tableId: string, body: CheckoutBody): Promise<unknown> {
  const res = await http.post<{ data: unknown }>(`/order/orders/bill/${tableId}`, body)
  return res.data.data
}

/**
 * PUT /order/orders/bill-combine — merge multiple pending bills into one.
 */
export async function combineBills(billIds: string[]): Promise<void> {
  await http.put('/order/orders/bill-combine', { billIds })
}

// ─── Kitchen endpoints (1) ───────────────────────────────────────────────────

/**
 * PUT /order/kitchen/print — mark an OrderItem as kitchen-printed.
 *
 * NOTE: `UposUtils.sendKitchen()` is currently a STUB in the backend (vendor
 * printer API integration deferred). The Socket.IO `kitchen:{uposCode}` event
 * is the working realtime path — subscribe via the socket client for
 * kitchen-display UIs.
 */
export async function markKitchenPrinted(orderItemId: string): Promise<void> {
  await http.put('/order/kitchen/print', { orderItemId })
}
