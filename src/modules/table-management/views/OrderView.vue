<template>
  <div class="max-w-7xl mx-auto space-y-6">
    <!-- Table picker -->
    <div class="bg-white rounded-3xl border border-slate-200/60 shadow-sm p-6 flex items-center gap-4">
      <div class="flex-1">
        <label class="block text-xs font-black uppercase tracking-widest text-slate-500 mb-1.5">โต๊ะ</label>
        <select
          v-model="selectedTableId"
          @change="onTableChange"
          class="w-full px-4 py-2.5 text-sm rounded-2xl bg-slate-50 border border-slate-200/80 focus:outline-none focus:ring-2 focus:ring-indigo-400/40 focus:bg-white transition"
        >
          <option value="">— เลือกโต๊ะเพื่อเริ่มรับออเดอร์ —</option>
          <option v-for="t in tableOptions" :key="t.id" :value="t.id">{{ t.label }}</option>
        </select>
      </div>
      <div v-if="selectedTableId" class="flex items-center gap-2">
        <button
          @click="showHistory = !showHistory"
          class="px-4 py-2 text-xs font-bold rounded-xl bg-slate-100 text-slate-600 hover:bg-slate-200 transition flex items-center gap-2"
        >
          <History class="w-4 h-4" />
          ประวัติ ({{ history.length }})
        </button>
      </div>
    </div>

    <template v-if="selectedTableId">
      <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <!-- Menu (product picker) — 2 cols -->
        <section class="lg:col-span-2 bg-white rounded-3xl border border-slate-200/60 shadow-sm overflow-hidden">
          <header class="px-6 py-4 border-b border-slate-100 flex items-center gap-3">
            <h3 class="text-sm font-black uppercase tracking-widest text-slate-700">เมนู</h3>
            <div class="relative flex-1 max-w-md">
              <Search class="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                v-model="productSearch"
                @keydown.enter="loadProducts"
                type="text"
                placeholder="ค้นหาสินค้า..."
                class="w-full pl-10 pr-4 py-2 text-sm rounded-xl bg-slate-50 border border-slate-200/80 focus:outline-none focus:ring-2 focus:ring-indigo-400/40 focus:bg-white transition"
              />
            </div>
          </header>
          <div v-if="loadingProducts" class="px-6 py-10 text-center text-slate-400">กำลังโหลดสินค้า...</div>
          <div v-else-if="!products.length" class="px-6 py-10 text-center text-slate-400 italic">ไม่พบสินค้า — ลองค้นหาอื่น หรือเพิ่มสินค้าที่ /admin/product</div>
          <div v-else class="grid grid-cols-2 md:grid-cols-3 gap-3 p-6">
            <button
              v-for="p in products"
              :key="p.id"
              @click="addDraftItem(p)"
              class="text-left p-4 rounded-2xl border border-slate-200 hover:border-indigo-300 hover:bg-indigo-50/40 transition group"
            >
              <p class="text-sm font-bold text-slate-700 group-hover:text-indigo-700">{{ p.name }}</p>
              <p v-if="p.nameEn" class="text-xs text-slate-400">{{ p.nameEn }}</p>
              <p class="text-xs font-bold text-indigo-600 mt-2">฿{{ (p.price ?? 0).toLocaleString() }}</p>
            </button>
          </div>
        </section>

        <!-- Draft order — 1 col -->
        <section class="bg-white rounded-3xl border border-slate-200/60 shadow-sm flex flex-col overflow-hidden h-fit sticky top-6">
          <header class="px-6 py-4 border-b border-slate-100">
            <h3 class="text-sm font-black uppercase tracking-widest text-slate-700">ออเดอร์ที่กำลังรับ</h3>
            <p v-if="lastOrderNo" class="text-xs text-emerald-600 mt-1">
              ✓ ส่งครัวล่าสุด: <code>{{ lastOrderNo }}</code>
            </p>
          </header>

          <ul v-if="draftItems.length" class="divide-y divide-slate-100 max-h-96 overflow-y-auto">
            <li v-for="(item, idx) in draftItems" :key="idx" class="px-6 py-3">
              <div class="flex items-start justify-between gap-2">
                <div class="flex-1 min-w-0">
                  <p class="text-sm font-bold text-slate-700 truncate">{{ item.productName }}</p>
                  <p class="text-xs text-slate-400">฿{{ item.price.toLocaleString() }} × {{ item.qty }}</p>
                  <input
                    v-model="item.note"
                    type="text"
                    placeholder="โน้ต (optional)"
                    class="w-full mt-1 px-2 py-1 text-xs rounded-lg bg-slate-50 border border-slate-200 focus:outline-none focus:ring-1 focus:ring-indigo-400/40"
                  />
                </div>
                <div class="flex items-center gap-1 shrink-0">
                  <button @click="changeQty(idx, -1)" class="w-7 h-7 rounded-lg bg-slate-100 text-slate-500 hover:bg-slate-200 flex items-center justify-center transition">
                    <Minus class="w-3 h-3" />
                  </button>
                  <span class="w-6 text-center text-sm font-bold">{{ item.qty }}</span>
                  <button @click="changeQty(idx, 1)" class="w-7 h-7 rounded-lg bg-slate-100 text-slate-500 hover:bg-slate-200 flex items-center justify-center transition">
                    <Plus class="w-3 h-3" />
                  </button>
                  <button @click="draftItems.splice(idx, 1)" class="w-7 h-7 rounded-lg text-slate-400 hover:bg-red-50 hover:text-red-600 flex items-center justify-center transition">
                    <X class="w-3 h-3" />
                  </button>
                </div>
              </div>
            </li>
          </ul>
          <div v-else class="px-6 py-8 text-center text-slate-400 text-sm italic">
            คลิกเมนูด้านซ้ายเพื่อเพิ่มรายการ
          </div>

          <div v-if="draftItems.length" class="px-6 py-3 bg-slate-50 border-t border-slate-100 text-right">
            <p class="text-xs text-slate-500">ยอดรวม</p>
            <p class="text-lg font-black text-slate-800">฿{{ draftTotal.toLocaleString() }}</p>
          </div>

          <footer class="px-6 py-4 border-t border-slate-100 flex flex-col gap-2">
            <button
              :disabled="!draftItems.length || sendingKitchen"
              @click="onSendKitchen"
              class="w-full px-5 py-2.5 rounded-2xl text-sm font-black uppercase tracking-widest bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-60 transition flex items-center justify-center gap-2"
            >
              <ChefHat class="w-4 h-4" />
              {{ sendingKitchen ? 'กำลังส่ง...' : 'ส่งครัว' }}
            </button>
            <button
              :disabled="checkingOut"
              @click="onCheckout"
              class="w-full px-5 py-2.5 rounded-2xl text-sm font-black uppercase tracking-widest bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-60 transition flex items-center justify-center gap-2"
            >
              <Receipt class="w-4 h-4" />
              {{ checkingOut ? 'กำลังปิดบิล...' : 'ปิดบิล' }}
            </button>
          </footer>
        </section>
      </div>

      <!-- History (closed orders for this table) -->
      <section v-if="showHistory" class="bg-white rounded-3xl border border-slate-200/60 shadow-sm overflow-hidden">
        <header class="px-6 py-4 border-b border-slate-100">
          <h3 class="text-sm font-black uppercase tracking-widest text-slate-700">ประวัติออเดอร์ (closed)</h3>
        </header>
        <div v-if="loadingHistory" class="px-6 py-8 text-center text-slate-400">กำลังโหลด...</div>
        <ul v-else-if="history.length" class="divide-y divide-slate-100 max-h-96 overflow-y-auto">
          <li v-for="o in history" :key="o.id" class="px-6 py-3">
            <div class="flex items-center justify-between">
              <p class="text-sm font-bold text-slate-700">{{ o.orderNo }}</p>
              <p class="text-xs text-slate-400">{{ formatDate(o.createdAt) }}</p>
            </div>
            <p class="text-xs text-slate-500 mt-1">{{ o.items.length }} รายการ · ฿{{ orderTotal(o).toLocaleString() }}</p>
          </li>
        </ul>
        <div v-else class="px-6 py-8 text-center text-slate-400 italic">ยังไม่มีประวัติออเดอร์สำหรับโต๊ะนี้</div>
      </section>
    </template>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { Search, Plus, Minus, X, ChefHat, Receipt, History } from 'lucide-vue-next'
import { createOrder, sendItemsToKitchen, checkout, getOrderHistory, type Order } from '../services/orderApi'
import { productApi, type Product } from '@/services/centerApi'
import { useApiError } from '@/shared/composables/useApiError'
import { useAuthStore } from '@/stores/authStore'
import { useToastStore } from '@/stores/toastStore'
import { useConfirm } from '@/stores/confirmStore'
import { getSocket, type OrderUpdatePayload } from '@/shared/utils/socket'

const { showError } = useApiError()
const authStore = useAuthStore()
const toast = useToastStore()
const confirm = useConfirm()

// ─── Table picker (using /order/tables/options would need wiring; for now
// we synthesize a simple "all tables" list via a catch-all product-style fetch.
// The backend's /order/zones/ endpoint returns zones with their tables which
// is the canonical path — see below.) ────────────────────────────────────────
interface TableOption { id: string; label: string }
const tableOptions = ref<TableOption[]>([])
const selectedTableId = ref('')

// ─── Menu (products) ─────────────────────────────────────────────────────────
const products = ref<Product[]>([])
const productSearch = ref('')
const loadingProducts = ref(false)

// ─── Draft order ─────────────────────────────────────────────────────────────
interface DraftItem {
  productId: string
  productName: string
  qty: number
  price: number
  note?: string
}
const draftItems = ref<DraftItem[]>([])
const draftTotal = computed(() =>
  draftItems.value.reduce((sum, item) => sum + item.price * item.qty, 0),
)

// ─── State flags ─────────────────────────────────────────────────────────────
const sendingKitchen = ref(false)
const checkingOut = ref(false)
const lastOrderNo = ref('')
const showHistory = ref(false)
const history = ref<Order[]>([])
const loadingHistory = ref(false)

// ─── Load zones → table options ──────────────────────────────────────────────
// Using /order/zones/ is the canonical path — the response includes each
// zone's tables so we can flatten into a picker list.
async function loadTableOptions() {
  try {
    const res = await (await import('@/shared/utils/http')).http.get<{ data: Array<{ _id: string; name: string; tables: Array<{ _id: string; name: string }> }> }>('/order/zones/')
    const zones = res.data.data ?? []
    const flat: TableOption[] = []
    for (const zone of zones) {
      for (const table of zone.tables ?? []) {
        flat.push({ id: table._id, label: `${zone.name} / ${table.name}` })
      }
    }
    tableOptions.value = flat
  } catch (err) {
    showError(err)
  }
}

async function loadProducts() {
  loadingProducts.value = true
  try {
    const res = await productApi.list({
      page: 1,
      limit: 60,
      search: productSearch.value || undefined,
    })
    products.value = res.data
  } catch (err) {
    showError(err)
  } finally {
    loadingProducts.value = false
  }
}

async function loadHistory() {
  if (!selectedTableId.value) return
  loadingHistory.value = true
  try {
    const res = await getOrderHistory(selectedTableId.value)
    history.value = res.data
  } catch (err) {
    showError(err)
  } finally {
    loadingHistory.value = false
  }
}

// ─── Socket subscription — refresh history when backend emits orders:update ─
// Subscribing on table-change keeps us scoped to the currently open table so
// we don't get cross-table noise. `loadHistory` is the simplest refresh — it
// re-fetches the full list so we don't have to reconcile local state with
// arbitrary action payloads (create/update/delete) that may or may not carry
// all item fields.
function onOrderUpdate(payload: OrderUpdatePayload) {
  if (!selectedTableId.value || payload.tableId !== selectedTableId.value) return
  // Re-fetch history so the list reflects the just-emitted change. A future
  // optimization could patch the list in-place for fewer roundtrips.
  loadHistory()
}

function subscribeTable(tableId: string) {
  if (!tableId) return
  const socket = getSocket()
  socket.emit('orders:subscribe', tableId)
  socket.on('orders:update', onOrderUpdate)
}

function unsubscribeTable() {
  const socket = getSocket()
  socket.off('orders:update', onOrderUpdate)
}

function onTableChange() {
  unsubscribeTable()
  draftItems.value = []
  lastOrderNo.value = ''
  showHistory.value = false
  history.value = []
  if (selectedTableId.value) {
    loadHistory()
    subscribeTable(selectedTableId.value)
  }
}

onUnmounted(() => {
  unsubscribeTable()
})

function addDraftItem(p: Product) {
  // Stack duplicate product picks by incrementing qty — standard POS UX
  const existing = draftItems.value.find((d) => d.productId === p.id && !d.note)
  if (existing) {
    existing.qty += 1
  } else {
    draftItems.value.push({
      productId: p.id,
      productName: p.name,
      qty: 1,
      price: p.price ?? 0,
    })
  }
}

function changeQty(idx: number, delta: number) {
  const item = draftItems.value[idx]
  const next = item.qty + delta
  if (next <= 0) {
    draftItems.value.splice(idx, 1)
  } else {
    item.qty = next
  }
}

function orderTotal(o: Order): number {
  return o.items.reduce((sum, it) => sum + it.price * it.qty, 0)
}

function formatDate(value: string): string {
  const d = new Date(value)
  if (isNaN(d.getTime())) return value
  return d.toLocaleString('th-TH', { dateStyle: 'medium', timeStyle: 'short' })
}

async function onSendKitchen() {
  if (!selectedTableId.value || !draftItems.value.length) return
  sendingKitchen.value = true
  try {
    // Two-step: createOrder returns orderNo + itemIds[], then sendItemsToKitchen
    // flips PENDING → COOKING on those specific items.
    //
    // `orderedBy` must be an `OrderSource` enum value — staff-operated POS
    // flow is CASHIER (auto-promotes the order to COOKING server-side). The
    // operator identity is still preserved in server-side log via `X-User-Id`
    // header (gateway-injected) — no need to pass the username here.
    const { orderNo, itemIds } = await createOrder({
      tableId: selectedTableId.value,
      items: draftItems.value.map((it) => ({
        productId: it.productId,
        productName: it.productName,
        qty: it.qty,
        price: it.price,
        note: it.note,
      })),
      orderedBy: 'CASHIER',
    })
    lastOrderNo.value = orderNo

    if (itemIds.length) {
      try {
        await sendItemsToKitchen(selectedTableId.value, itemIds)
      } catch (kitchenErr) {
        // Non-fatal — order was created successfully; kitchen flag failed.
        // Kitchen crew can mark via /admin/kitchen screen; surface the warning.
        showError(kitchenErr)
      }
    }

    draftItems.value = []
  } catch (err) {
    showError(err)
  } finally {
    sendingKitchen.value = false
  }
}

async function onCheckout() {
  if (!selectedTableId.value) return
  if (!(await confirm({ title: 'ปิดบิล', message: 'ยืนยันปิดบิลโต๊ะนี้?', detail: 'ระบบจะสร้างบิล + ล้างโต๊ะไปสถานะ CLEANING + เรียก POS ภายนอกเพื่อพิมพ์ใบเสร็จ', variant: 'warning', confirmLabel: 'ปิดบิล' }))) return
  checkingOut.value = true
  try {
    const body = {
      deviceId: navigator.userAgent.slice(0, 64),
      serviceCharge: 0,
      discount: 0,
      tax: 0,
      type: 'CASH',
    }
    const result = await checkout(selectedTableId.value, body)
    // eslint-disable-next-line no-console
    console.info('[checkout] vendor POS response:', result)
    toast.success('ปิดบิลสำเร็จ', `โต๊ะ ${tableOptions.value.find(t => t.id === selectedTableId.value)?.label ?? ''}`)
    draftItems.value = []
    lastOrderNo.value = ''
    await loadHistory()
  } catch (err) {
    showError(err)
  } finally {
    checkingOut.value = false
  }
}

onMounted(() => {
  loadTableOptions()
  loadProducts()
})
</script>
