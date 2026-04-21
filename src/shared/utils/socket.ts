import { io, type Socket } from 'socket.io-client'

/**
 * Singleton Socket.IO client for the tables-service realtime channel.
 * Per apocaly/contracts/tables-api.md §Real-time, the socket runs on a
 * separate port (SOCKET_PORT, default tables PORT + 1 = 9204) and does NOT
 * go through the gateway — gateway cannot proxy WebSocket upgrades.
 *
 * Events (server → client):
 * - `tables:update`      — zones + tables snapshot; emitted on table CRUD
 * - `orders:update`      — order changes for a subscribed tableId
 * - `kitchen:<uposCode>` — kitchen item events for a subscribed uposCode
 *
 * Events (client → server):
 * - `orders:subscribe(tableId)`   — join room `orders:{tableId}`
 * - `kitchen:subscribe(uposCode)` — join room `kitchen:{uposCode}`
 *
 * All emits fire post-commit (after the DB write succeeds).
 */

// Typed payloads — mirror tables-service schema. The backend wraps the array in
// `{ data: [...] }` when emitting `tables:update`; keep the wrapper on the type
// so consumers read `payload.data[i]...` instead of guessing.
export interface TableSnapshotPayload {
  data: Array<{
    _id: string
    name: string
    status: string
    tables: Array<{
      _id: string
      name: string
      seats: number
      status: string
    }>
  }>
}

export interface OrderUpdatePayload {
  tableId: string
  orderId?: string
  orderNo?: string
  items?: Array<{
    id: string
    productId: string
    productName: string
    qty: number
    price: number
    status: 'PENDING' | 'COOKING' | 'SERVED' | 'CANCELLED'
    note?: string
  }>
  /** 'create' | 'update' | 'delete' — emitted by tables-service post-commit */
  action?: string
}

/**
 * Kitchen event. Backend uses a single fixed event name `kitchen:update` and
 * puts the routing key inside the payload (`kitchenCode`) so one subscription
 * covers all kitchens for the uposCode; consumers filter client-side if they
 * want to focus on a single kitchen queue.
 */
export interface KitchenEventPayload {
  kitchenCode: string
  id: string
  orderNo: string
  orderDate: string
  roomNo?: string
  customerName?: string
  orderStatus: 'PENDING' | 'COOKING' | 'SERVED' | 'CANCELLED'
  isPrint?: string
  orderNote?: string
  orderItems: Array<{
    orderItemId?: string
    name: string
    amount: number
    note?: string
    status?: 'PENDING' | 'COOKING' | 'SERVED' | 'CANCELLED'
    attributes?: Array<{
      attributeName: string
      attributeValues: Array<{ attributeName: string; quantity: number }>
    }>
  }>
}

let socket: Socket | null = null

/**
 * Lazy-initialize and return the singleton socket. Subsequent calls reuse
 * the same connection. We reconnect automatically via socket.io defaults
 * (5 retries → infinite with exponential backoff).
 */
export function getSocket(): Socket {
  if (socket && socket.connected) return socket
  if (socket) return socket // connecting; avoid double-init

  const baseURL = import.meta.env.VITE_SOCKET_URL as string | undefined
  if (!baseURL) {
    throw new Error('VITE_SOCKET_URL is not set — see .env.example')
  }

  socket = io(baseURL, {
    // Backend mounts Socket.IO at a custom path (`/ws-zone/` — see
    // upos-tables-services/src/utils/Socket.ts); default `/socket.io/` 404s.
    path: '/ws-zone/',
    // transports default to ['polling', 'websocket']; let the client upgrade
    autoConnect: true,
    reconnection: true,
    reconnectionDelay: 500,
    reconnectionDelayMax: 5000,
    reconnectionAttempts: Infinity,
    // If tables-service adopts auth-header validation later, inject JWT here:
    auth: () => ({
      token: localStorage.getItem('token') ?? '',
    }),
  })

  return socket
}

/**
 * Tear down the singleton. Call on logout to avoid leaking the auth context
 * into the next user's session.
 */
export function disconnectSocket() {
  if (socket) {
    socket.removeAllListeners()
    socket.disconnect()
    socket = null
  }
}
