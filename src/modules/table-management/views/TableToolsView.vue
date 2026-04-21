<template>
  <div class="max-w-4xl mx-auto space-y-6">
    <!-- Section 1: Move orders -->
    <section class="bg-white rounded-3xl border border-slate-200/60 shadow-sm p-6 space-y-4">
      <div>
        <h3 class="text-sm font-black uppercase tracking-widest text-slate-700 flex items-center gap-2">
          <ArrowRight class="w-4 h-4 text-indigo-500" />
          ย้ายออเดอร์ระหว่างโต๊ะ
        </h3>
        <p class="text-xs text-slate-500 mt-1">
          ย้ายออเดอร์ที่ยังเปิดอยู่ทั้งหมดจากโต๊ะ A ไปโต๊ะ B. โต๊ะต้นทางจะถูกรีเซ็ตสถานะ
          เรียก <code>PUT /order/orders/table-move</code>
        </p>
      </div>

      <div class="grid grid-cols-1 md:grid-cols-[1fr_auto_1fr] gap-3 items-end">
        <div>
          <label class="block text-xs font-black uppercase tracking-widest text-slate-500 mb-1.5">จากโต๊ะ</label>
          <select
            v-model="move.fromTableId"
            class="w-full px-4 py-2.5 text-sm rounded-2xl bg-slate-50 border border-slate-200/80 focus:outline-none focus:ring-2 focus:ring-indigo-400/40 focus:bg-white transition"
          >
            <option value="">— เลือกโต๊ะต้นทาง —</option>
            <option v-for="t in tableOptions" :key="t.id" :value="t.id">{{ t.label }}</option>
          </select>
        </div>
        <ArrowRight class="w-5 h-5 text-slate-400 mb-3 hidden md:block" />
        <div>
          <label class="block text-xs font-black uppercase tracking-widest text-slate-500 mb-1.5">ไปโต๊ะ</label>
          <select
            v-model="move.toTableId"
            class="w-full px-4 py-2.5 text-sm rounded-2xl bg-slate-50 border border-slate-200/80 focus:outline-none focus:ring-2 focus:ring-indigo-400/40 focus:bg-white transition"
          >
            <option value="">— เลือกโต๊ะปลายทาง —</option>
            <option v-for="t in availableTargetForMove" :key="t.id" :value="t.id">{{ t.label }}</option>
          </select>
        </div>
      </div>

      <button
        :disabled="!move.fromTableId || !move.toTableId || moveBusy"
        @click="onMove"
        class="w-full md:w-auto px-5 py-2.5 rounded-2xl text-sm font-black uppercase tracking-widest bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-60 transition"
      >
        {{ moveBusy ? 'กำลังย้าย...' : 'ย้ายออเดอร์' }}
      </button>
    </section>

    <!-- Section 2: Combine tables -->
    <section class="bg-white rounded-3xl border border-slate-200/60 shadow-sm p-6 space-y-4">
      <div>
        <h3 class="text-sm font-black uppercase tracking-widest text-slate-700 flex items-center gap-2">
          <Merge class="w-4 h-4 text-amber-500" />
          รวมหลายโต๊ะเข้าเป็นโต๊ะเดียว
        </h3>
        <p class="text-xs text-slate-500 mt-1">
          รวมออเดอร์จากโต๊ะต้นทาง ≥ 1 โต๊ะไปโต๊ะปลายทาง. โต๊ะต้นทางทุกตัวจะถูกรีเซ็ต.
          เรียก <code>PUT /order/orders/table-combine</code>
        </p>
      </div>

      <div>
        <label class="block text-xs font-black uppercase tracking-widest text-slate-500 mb-1.5">
          โต๊ะต้นทาง (เลือกได้หลายโต๊ะ)
        </label>
        <div class="flex flex-wrap gap-2">
          <button
            v-for="t in tableOptions"
            :key="t.id"
            @click="toggleCombineSource(t.id)"
            class="px-3 py-1.5 rounded-xl text-xs font-bold border transition"
            :class="combine.fromTableIds.includes(t.id)
              ? 'bg-amber-50 border-amber-300 text-amber-700'
              : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'"
          >
            {{ t.label }}
          </button>
        </div>
        <p v-if="combine.fromTableIds.length" class="text-xs text-slate-400 mt-2">
          เลือกไว้ {{ combine.fromTableIds.length }} โต๊ะ
        </p>
      </div>

      <div>
        <label class="block text-xs font-black uppercase tracking-widest text-slate-500 mb-1.5">
          โต๊ะปลายทาง
        </label>
        <select
          v-model="combine.toTableId"
          class="w-full md:w-1/2 px-4 py-2.5 text-sm rounded-2xl bg-slate-50 border border-slate-200/80 focus:outline-none focus:ring-2 focus:ring-amber-400/40 focus:bg-white transition"
        >
          <option value="">— เลือกโต๊ะปลายทาง —</option>
          <option v-for="t in availableTargetForCombine" :key="t.id" :value="t.id">{{ t.label }}</option>
        </select>
      </div>

      <button
        :disabled="!combine.fromTableIds.length || !combine.toTableId || combineBusy"
        @click="onCombine"
        class="px-5 py-2.5 rounded-2xl text-sm font-black uppercase tracking-widest bg-amber-600 text-white hover:bg-amber-700 disabled:opacity-60 transition"
      >
        {{ combineBusy ? 'กำลังรวม...' : 'รวมโต๊ะ' }}
      </button>
    </section>

    <!-- Section 3: Combine bills -->
    <section class="bg-white rounded-3xl border border-slate-200/60 shadow-sm p-6 space-y-4">
      <div>
        <h3 class="text-sm font-black uppercase tracking-widest text-slate-700 flex items-center gap-2">
          <Receipt class="w-4 h-4 text-emerald-500" />
          รวมบิลที่ยังไม่ปิด
        </h3>
        <p class="text-xs text-slate-500 mt-1">
          รวม billIds หลายตัวเข้าเป็นบิลเดียว. ใส่ billIds คั่นด้วย newline / comma / space.
          เรียก <code>PUT /order/orders/bill-combine</code>
        </p>
      </div>

      <textarea
        v-model="bill.raw"
        rows="3"
        placeholder="bill_abc123, bill_def456, ..."
        class="w-full px-4 py-2.5 text-sm rounded-2xl bg-slate-50 border border-slate-200/80 focus:outline-none focus:ring-2 focus:ring-emerald-400/40 focus:bg-white transition font-mono"
      />
      <p class="text-xs text-slate-500">ที่จะรวม: <strong>{{ parsedBillIds.length }}</strong> bill</p>

      <button
        :disabled="parsedBillIds.length < 2 || billBusy"
        @click="onCombineBills"
        class="px-5 py-2.5 rounded-2xl text-sm font-black uppercase tracking-widest bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-60 transition"
      >
        {{ billBusy ? 'กำลังรวม...' : `รวม ${parsedBillIds.length} บิล` }}
      </button>
    </section>

    <!-- Section 4: Delete pending order item -->
    <section class="bg-white rounded-3xl border border-slate-200/60 shadow-sm p-6 space-y-4">
      <div>
        <h3 class="text-sm font-black uppercase tracking-widest text-slate-700 flex items-center gap-2">
          <X class="w-4 h-4 text-red-500" />
          ลบรายการสินค้าในออเดอร์
        </h3>
        <p class="text-xs text-slate-500 mt-1">
          ลบ 1 รายการออกจากออเดอร์ (ใช้ก่อน send-to-kitchen เท่านั้น — COOKING แล้วลบไม่ได้).
          เรียก <code>DELETE /order/orders/</code>
        </p>
      </div>

      <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
        <div>
          <label class="block text-xs font-black uppercase tracking-widest text-slate-500 mb-1.5">orderNo</label>
          <input
            v-model="deleteItem.orderNo"
            type="text"
            placeholder="UPOS0120260419123000001"
            class="w-full px-4 py-2.5 text-sm rounded-2xl bg-slate-50 border border-slate-200/80 focus:outline-none focus:ring-2 focus:ring-red-400/40 focus:bg-white transition"
          />
        </div>
        <div>
          <label class="block text-xs font-black uppercase tracking-widest text-slate-500 mb-1.5">orderItemId</label>
          <input
            v-model="deleteItem.orderItemId"
            type="text"
            placeholder="65fa1c...."
            class="w-full px-4 py-2.5 text-sm rounded-2xl bg-slate-50 border border-slate-200/80 focus:outline-none focus:ring-2 focus:ring-red-400/40 focus:bg-white transition"
          />
        </div>
      </div>

      <button
        :disabled="!deleteItem.orderNo || !deleteItem.orderItemId || deleteBusy"
        @click="onDeleteItem"
        class="px-5 py-2.5 rounded-2xl text-sm font-black uppercase tracking-widest bg-red-600 text-white hover:bg-red-700 disabled:opacity-60 transition"
      >
        {{ deleteBusy ? 'กำลังลบ...' : 'ลบรายการ' }}
      </button>
    </section>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { ArrowRight, Merge, Receipt, X } from 'lucide-vue-next'
import {
  moveTableOrders,
  combineTableOrders,
  combineBills,
  deleteOrderItem,
} from '../services/orderApi'
import { useApiError } from '@/shared/composables/useApiError'
import { useToastStore } from '@/stores/toastStore'
import { useConfirm } from '@/stores/confirmStore'
import { http } from '@/shared/utils/http'

const { showError } = useApiError()
const toast = useToastStore()
const confirm = useConfirm()

// ─── Table options (reused from the /order/zones/ flatten pattern) ──────────
interface TableOption { id: string; label: string }
const tableOptions = ref<TableOption[]>([])

async function loadTableOptions() {
  try {
    const res = await http.get<{ data: Array<{ _id: string; name: string; tables: Array<{ _id: string; name: string }> }> }>('/order/zones/')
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

// ─── Section 1: Move ────────────────────────────────────────────────────────
const move = reactive({ fromTableId: '', toTableId: '' })
const moveBusy = ref(false)

const availableTargetForMove = computed(() =>
  tableOptions.value.filter((t) => t.id !== move.fromTableId),
)

async function onMove() {
  const from = tableOptions.value.find((t) => t.id === move.fromTableId)?.label
  const to = tableOptions.value.find((t) => t.id === move.toTableId)?.label
  const ok = await confirm({
    title: 'ย้ายออเดอร์',
    message: `ย้ายออเดอร์จาก "${from}" → "${to}"?`,
    detail: 'ออเดอร์ที่ยัง active ทั้งหมดจะถูกย้าย + โต๊ะต้นทางรีเซ็ต',
    variant: 'warning',
    confirmLabel: 'ย้าย',
  })
  if (!ok) return
  moveBusy.value = true
  try {
    await moveTableOrders(move.fromTableId, move.toTableId)
    toast.success('ย้ายออเดอร์สำเร็จ', `${from} → ${to}`)
    move.fromTableId = ''
    move.toTableId = ''
  } catch (err) {
    showError(err)
  } finally {
    moveBusy.value = false
  }
}

// ─── Section 2: Combine tables ──────────────────────────────────────────────
const combine = reactive<{ fromTableIds: string[]; toTableId: string }>({
  fromTableIds: [],
  toTableId: '',
})
const combineBusy = ref(false)

const availableTargetForCombine = computed(() =>
  tableOptions.value.filter((t) => !combine.fromTableIds.includes(t.id)),
)

function toggleCombineSource(id: string) {
  const idx = combine.fromTableIds.indexOf(id)
  if (idx >= 0) combine.fromTableIds.splice(idx, 1)
  else combine.fromTableIds.push(id)
  // If user accidentally picks same id as target, clear target
  if (combine.toTableId && combine.fromTableIds.includes(combine.toTableId)) {
    combine.toTableId = ''
  }
}

async function onCombine() {
  const sources = combine.fromTableIds
    .map((id) => tableOptions.value.find((t) => t.id === id)?.label ?? id)
    .join(', ')
  const target = tableOptions.value.find((t) => t.id === combine.toTableId)?.label
  const ok = await confirm({
    title: 'รวมโต๊ะ',
    message: `รวมออเดอร์จาก ${combine.fromTableIds.length} โต๊ะ → "${target}"?`,
    detail: `ต้นทาง: ${sources}\nโต๊ะต้นทางทุกตัวจะถูกรีเซ็ต`,
    variant: 'warning',
    confirmLabel: 'รวม',
  })
  if (!ok) return
  combineBusy.value = true
  try {
    await combineTableOrders(combine.fromTableIds, combine.toTableId)
    toast.success('รวมโต๊ะสำเร็จ', `${combine.fromTableIds.length} โต๊ะ → ${target}`)
    combine.fromTableIds = []
    combine.toTableId = ''
  } catch (err) {
    showError(err)
  } finally {
    combineBusy.value = false
  }
}

// ─── Section 3: Combine bills ───────────────────────────────────────────────
const bill = reactive({ raw: '' })
const billBusy = ref(false)

const parsedBillIds = computed(() =>
  bill.raw
    .split(/[,\s\n]+/)
    .map((s) => s.trim())
    .filter(Boolean),
)

async function onCombineBills() {
  const ok = await confirm({
    title: 'รวมบิล',
    message: `รวม ${parsedBillIds.value.length} บิลเข้าเป็นบิลเดียว?`,
    variant: 'warning',
    confirmLabel: 'รวม',
  })
  if (!ok) return
  billBusy.value = true
  try {
    await combineBills(parsedBillIds.value)
    toast.success('รวมบิลสำเร็จ', `${parsedBillIds.value.length} bill combined`)
    bill.raw = ''
  } catch (err) {
    showError(err)
  } finally {
    billBusy.value = false
  }
}

// ─── Section 4: Delete order item ───────────────────────────────────────────
const deleteItem = reactive({ orderNo: '', orderItemId: '' })
const deleteBusy = ref(false)

async function onDeleteItem() {
  const ok = await confirm({
    title: 'ลบรายการสินค้า',
    message: `ลบ orderItemId ${deleteItem.orderItemId} จาก orderNo ${deleteItem.orderNo}?`,
    detail: 'ใช้ได้เฉพาะรายการที่ยังไม่ถูก send-to-kitchen เท่านั้น',
    variant: 'danger',
    confirmLabel: 'ลบ',
  })
  if (!ok) return
  deleteBusy.value = true
  try {
    await deleteOrderItem(deleteItem.orderNo, deleteItem.orderItemId)
    toast.success('ลบรายการสำเร็จ')
    deleteItem.orderNo = ''
    deleteItem.orderItemId = ''
  } catch (err) {
    showError(err)
  } finally {
    deleteBusy.value = false
  }
}

onMounted(loadTableOptions)
</script>
