<template>
  <div class="max-w-6xl mx-auto space-y-6">
    <!-- Connection + subscription status bar -->
    <section class="bg-white rounded-3xl border border-slate-200/60 shadow-sm p-4 flex items-center gap-4">
      <div class="flex items-center gap-2">
        <span
          class="w-2.5 h-2.5 rounded-full"
          :class="connected ? 'bg-emerald-500 animate-pulse' : 'bg-slate-300'"
        />
        <span class="text-sm text-slate-600">
          {{ connected ? 'เชื่อมต่อแล้ว' : 'ไม่ได้เชื่อมต่อ' }}
          <span v-if="uposCode" class="text-slate-400">· uposCode: <code>{{ uposCode }}</code></span>
        </span>
      </div>
      <div class="ml-auto flex items-center gap-2">
        <input
          v-if="!uposCode"
          v-model="uposCodeInput"
          @keydown.enter="subscribe"
          type="text"
          placeholder="uposCode"
          class="px-3 py-2 text-sm rounded-xl bg-slate-50 border border-slate-200/80 focus:outline-none focus:ring-2 focus:ring-indigo-400/40"
        />
        <button
          v-if="!uposCode"
          @click="subscribe"
          :disabled="!uposCodeInput"
          class="px-4 py-2 rounded-xl text-xs font-bold bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-60 transition"
        >
          เริ่ม subscribe
        </button>
        <button
          v-else
          @click="unsubscribe"
          class="px-4 py-2 rounded-xl text-xs font-bold bg-slate-100 text-slate-600 hover:bg-slate-200 transition"
        >
          ยกเลิก subscribe
        </button>
      </div>
    </section>

    <!-- Queue — most recent events at top -->
    <section v-if="uposCode" class="bg-white rounded-3xl border border-slate-200/60 shadow-sm overflow-hidden">
      <header class="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
        <h3 class="text-sm font-black uppercase tracking-widest text-slate-700">
          คิวครัวเรียลไทม์ ({{ queue.length }})
        </h3>
        <div class="flex items-center gap-2 text-xs text-slate-500">
          <span>กรอง:</span>
          <label class="inline-flex items-center gap-1 cursor-pointer">
            <input type="checkbox" v-model="showServed" class="w-3.5 h-3.5" />
            แสดงที่เสิร์ฟแล้ว
          </label>
        </div>
      </header>
      <ul v-if="visibleQueue.length" class="divide-y divide-slate-100 max-h-[60vh] overflow-y-auto">
        <li
          v-for="(item, idx) in visibleQueue"
          :key="`${item.orderItemId}-${idx}`"
          class="px-6 py-3 flex items-center gap-3"
          :class="statusBgClass(item.status)"
        >
          <div class="w-2 h-2 rounded-full shrink-0" :class="statusDotClass(item.status)" />
          <div class="flex-1 min-w-0">
            <p class="text-sm font-bold text-slate-800">
              {{ item.productName }}
              <span v-if="item.qty > 1" class="text-slate-500 ml-1">× {{ item.qty }}</span>
            </p>
            <p class="text-xs text-slate-500">
              <span v-if="item.tableName">โต๊ะ {{ item.tableName }}</span>
              <span v-if="item.emittedAt" class="ml-2 text-slate-400">{{ formatTime(item.emittedAt) }}</span>
              <span v-if="item.note" class="ml-2 text-amber-700 italic">“{{ item.note }}”</span>
            </p>
          </div>
          <div class="flex items-center gap-2 shrink-0">
            <span
              class="px-2.5 py-1 rounded-full text-xs font-bold uppercase tracking-wider"
              :class="statusPillClass(item.status)"
            >{{ statusLabel(item.status) }}</span>
            <button
              v-if="item.orderItemId && item.status !== 'SERVED'"
              @click="markPrinted(item)"
              class="px-3 py-1.5 rounded-lg text-xs font-bold bg-slate-100 text-slate-600 hover:bg-slate-200 transition"
              :title="`Mark printed — ${item.orderItemId}`"
            >
              <Printer class="w-3.5 h-3.5 inline" />
              พิมพ์
            </button>
          </div>
        </li>
      </ul>
      <div v-else class="px-6 py-12 text-center text-slate-400 text-sm italic">
        ยังไม่มีรายการในคิว — รอ backend emit event <code>kitchen:update</code> (uposCode: <code>{{ uposCode }}</code>)
      </div>
    </section>

    <!-- Manual fallback — still available when socket is down -->
    <details class="bg-white rounded-3xl border border-slate-200/60 shadow-sm">
      <summary class="cursor-pointer px-6 py-4 text-sm font-black uppercase tracking-widest text-slate-600 hover:bg-slate-50 transition rounded-3xl">
        จัดการรายการด้วยตัวเอง (fallback)
      </summary>
      <div class="p-6 grid grid-cols-1 md:grid-cols-2 gap-6 border-t border-slate-100">
        <!-- Mark served -->
        <div class="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
          <h4 class="text-xs font-black uppercase tracking-widest text-slate-600 flex items-center gap-2">
            <CheckCircle2 class="w-4 h-4 text-emerald-500" /> เสร็จแล้ว (COOKING → SERVED)
          </h4>
          <input v-model="served.orderId" type="text" placeholder="orderId" class="w-full px-3 py-2 text-sm rounded-xl bg-white border border-slate-200" />
          <input v-model="served.itemId" type="text" placeholder="itemId" class="w-full px-3 py-2 text-sm rounded-xl bg-white border border-slate-200" />
          <button
            :disabled="!served.orderId || !served.itemId || servingBusy"
            @click="onServed"
            class="w-full px-4 py-2.5 rounded-xl text-sm font-bold bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-60 transition"
          >
            {{ servingBusy ? 'กำลังบันทึก...' : 'Mark Served' }}
          </button>
        </div>

        <!-- Mark printed -->
        <div class="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
          <h4 class="text-xs font-black uppercase tracking-widest text-slate-600 flex items-center gap-2">
            <Printer class="w-4 h-4 text-indigo-500" /> พิมพ์แล้ว
          </h4>
          <input v-model="printed.orderItemId" type="text" placeholder="orderItemId" class="w-full px-3 py-2 text-sm rounded-xl bg-white border border-slate-200" />
          <button
            :disabled="!printed.orderItemId || printingBusy"
            @click="onPrinted"
            class="w-full px-4 py-2.5 rounded-xl text-sm font-bold bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-60 transition"
          >
            {{ printingBusy ? 'กำลังบันทึก...' : 'Mark Printed' }}
          </button>
        </div>
      </div>
    </details>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, reactive, ref } from 'vue'
import { CheckCircle2, Printer } from 'lucide-vue-next'
import { markItemServed, markKitchenPrinted } from '../services/orderApi'
import { useApiError } from '@/shared/composables/useApiError'
import { useAuthStore } from '@/stores/authStore'
import { useToastStore } from '@/stores/toastStore'
import { getSocket, type KitchenEventPayload } from '@/shared/utils/socket'

const { showError } = useApiError()
const authStore = useAuthStore()
const toast = useToastStore()

// ─── Socket state ────────────────────────────────────────────────────────────
const connected = ref(false)
const uposCode = ref('')
const uposCodeInput = ref('')

// Flattened UI row — backend emits one envelope per order containing many items;
// we spread each item into its own queue row so status pills / print actions
// operate per-item.
interface QueueRow {
  orderItemId?: string
  kitchenCode: string
  productName: string
  qty: number
  note?: string
  tableName?: string
  status: 'PENDING' | 'COOKING' | 'SERVED' | 'CANCELLED'
  emittedAt?: string
}

const queue = ref<QueueRow[]>([])
const QUEUE_MAX = 100

const showServed = ref(false)

const visibleQueue = computed(() => {
  return showServed.value ? queue.value : queue.value.filter((i) => i.status !== 'SERVED')
})

function onKitchenEvent(payload: KitchenEventPayload) {
  const rows: QueueRow[] = (payload.orderItems ?? []).map((item) => ({
    orderItemId: item.orderItemId,
    kitchenCode: payload.kitchenCode,
    productName: item.name,
    qty: item.amount,
    note: item.note,
    tableName: payload.roomNo,
    status: (item.status ?? payload.orderStatus) as QueueRow['status'],
    emittedAt: payload.orderDate,
  }))
  if (!rows.length) return

  queue.value.unshift(...rows)
  if (queue.value.length > QUEUE_MAX) queue.value.length = QUEUE_MAX

  // Audible-style toast ping for anything that lands in PENDING/COOKING state
  // — alerts kitchen staff when they aren't watching the screen.
  for (const row of rows) {
    if (row.status === 'PENDING' || row.status === 'COOKING') {
      toast.info(
        `ออเดอร์ใหม่: ${row.productName}${row.qty > 1 ? ` × ${row.qty}` : ''}`,
        row.tableName ? `โต๊ะ ${row.tableName}` : undefined,
      )
    }
  }
}

function subscribe() {
  const code = uposCodeInput.value.trim()
  if (!code) return
  const socket = getSocket()
  socket.emit('kitchen:subscribe', code)
  // Fixed event name post-closeout; routing is by room membership only.
  socket.off('kitchen:update', onKitchenEvent)
  socket.on('kitchen:update', onKitchenEvent)
  uposCode.value = code
}

function unsubscribe() {
  if (!uposCode.value) return
  const socket = getSocket()
  socket.off('kitchen:update', onKitchenEvent)
  // Server-side unsubscribe isn't formally in the contract; client-side
  // listener removal is enough to stop receiving events in this session.
  queue.value = []
  uposCode.value = ''
}

onMounted(() => {
  const socket = getSocket()
  connected.value = socket.connected
  socket.on('connect', () => (connected.value = true))
  socket.on('disconnect', () => (connected.value = false))

  // Auto-subscribe when the logged-in user is Upos-scoped
  const code = authStore.user?.uposCode ?? authStore.upos?.code ?? ''
  if (code) {
    uposCodeInput.value = code
    subscribe()
  }
})

onUnmounted(() => {
  // Leave the singleton socket open for other views (FloorPlan/OrderView)
  // that may also subscribe — just drop our listener.
  const socket = getSocket()
  socket.off('kitchen:update', onKitchenEvent)
})

// ─── Status UI helpers ───────────────────────────────────────────────────────
function statusBgClass(status: string): string {
  if (status === 'PENDING') return 'bg-amber-50/40'
  if (status === 'COOKING') return 'bg-indigo-50/40'
  if (status === 'SERVED') return 'opacity-60'
  return ''
}
function statusDotClass(status: string): string {
  if (status === 'PENDING') return 'bg-amber-500 animate-pulse'
  if (status === 'COOKING') return 'bg-indigo-500'
  if (status === 'SERVED') return 'bg-emerald-500'
  return 'bg-slate-400'
}
function statusPillClass(status: string): string {
  if (status === 'PENDING') return 'bg-amber-100 text-amber-700'
  if (status === 'COOKING') return 'bg-indigo-100 text-indigo-700'
  if (status === 'SERVED') return 'bg-emerald-100 text-emerald-700'
  if (status === 'CANCELLED') return 'bg-red-100 text-red-700'
  return 'bg-slate-100 text-slate-600'
}
function statusLabel(status: string): string {
  const map: Record<string, string> = {
    PENDING: 'รอ',
    COOKING: 'กำลังทำ',
    SERVED: 'เสิร์ฟแล้ว',
    CANCELLED: 'ยกเลิก',
  }
  return map[status] ?? status
}

function formatTime(iso: string): string {
  try {
    return new Date(iso).toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' })
  } catch { return '' }
}

// ─── Realtime-backed one-click action ───────────────────────────────────────
async function markPrinted(item: QueueRow) {
  if (!item.orderItemId) {
    toast.warning('ไม่มี orderItemId ในรายการ — ใช้ fallback ด้านล่างแทน')
    return
  }
  try {
    await markKitchenPrinted(item.orderItemId)
    toast.success('ทำเครื่องหมายพิมพ์แล้ว', item.productName)
  } catch (err) {
    showError(err)
  }
}

// ─── Manual fallback (used when socket is down or event shape unclear) ──────
const served = reactive({ orderId: '', itemId: '' })
const printed = reactive({ orderItemId: '' })
const servingBusy = ref(false)
const printingBusy = ref(false)

async function onServed() {
  servingBusy.value = true
  try {
    await markItemServed(served.orderId, served.itemId)
    toast.success('บันทึกเสิร์ฟแล้ว', `${served.orderId} / ${served.itemId}`)
    served.itemId = ''
  } catch (err) {
    showError(err)
  } finally {
    servingBusy.value = false
  }
}

async function onPrinted() {
  printingBusy.value = true
  try {
    await markKitchenPrinted(printed.orderItemId)
    toast.success('บันทึกการพิมพ์แล้ว', printed.orderItemId)
    printed.orderItemId = ''
  } catch (err) {
    showError(err)
  } finally {
    printingBusy.value = false
  }
}
</script>
