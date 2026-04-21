<template>
  <div class="max-w-7xl mx-auto space-y-6">
    <!-- Phase E.1 (ADR-007): SUP-only unified create/edit modal for Credit/Food/Wallet. -->
    <div class="flex items-start justify-between gap-4">
      <div>
        <h1 class="text-2xl font-black tracking-tight text-slate-900">สิทธิ์สวัสดิการกลาง</h1>
        <p class="mt-1 text-sm text-slate-500">สร้าง master benefit → มอบให้แต่ละ UPOS ผ่านหน้า "การจัดการสาขา"</p>
      </div>
      <button
        @click="openCreate"
        class="shrink-0 inline-flex items-center gap-2 px-5 py-3 rounded-2xl text-sm font-black bg-indigo-600 text-white hover:bg-indigo-700 shadow-lg shadow-indigo-500/20 transition"
      >
        <Plus class="w-4 h-4" />
        สร้างสิทธิ์ใหม่
      </button>
    </div>

    <!-- Filter chips -->
    <div class="flex flex-wrap gap-2">
      <button
        v-for="f in FILTERS"
        :key="f.value"
        type="button"
        @click="activeFilter = f.value"
        :class="[
          'px-4 py-2 rounded-2xl text-sm font-black uppercase tracking-widest transition border',
          activeFilter === f.value
            ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm'
            : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
        ]"
      >
        {{ f.label }}
        <span v-if="f.value !== 'all'" class="ml-1.5 text-xs opacity-70">({{ countByKind[f.value] ?? 0 }})</span>
        <span v-else class="ml-1.5 text-xs opacity-70">({{ totalCount }})</span>
      </button>
    </div>

    <!-- List -->
    <div class="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm">
      <div v-if="loading" class="p-8 text-center text-slate-400 text-sm">กำลังโหลด...</div>
      <div v-else-if="filteredItems.length === 0" class="p-12 text-center">
        <div class="inline-flex w-14 h-14 rounded-2xl bg-slate-100 items-center justify-center mb-3">
          <FileQuestion class="w-6 h-6 text-slate-400" />
        </div>
        <p class="text-sm text-slate-500">ยังไม่มีสิทธิ์สวัสดิการ — กด "สร้างสิทธิ์ใหม่" เพื่อเริ่ม</p>
      </div>
      <table v-else class="w-full text-sm">
        <thead class="text-xs font-black uppercase tracking-widest text-slate-500 border-b border-slate-200">
          <tr>
            <th class="px-4 py-3 text-left">ประเภท</th>
            <th class="px-4 py-3 text-left">รหัส</th>
            <th class="px-4 py-3 text-left">ชื่อสิทธิ์</th>
            <th class="px-4 py-3 text-left">ความถี่</th>
            <th class="px-4 py-3 text-left">UPOS ที่ได้รับ</th>
            <th class="px-4 py-3 text-right">การจัดการ</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="item in filteredItems" :key="`${item.kind}-${item.id}`" class="border-b border-slate-100 hover:bg-slate-50">
            <td class="px-4 py-3">
              <span :class="['inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-black', chipClass(item.kind)]">
                <component :is="iconFor(item.kind)" class="w-3 h-3" />
                {{ kindLabel(item.kind) }}
              </span>
            </td>
            <td class="px-4 py-3 font-mono text-xs text-slate-500">{{ item.code }}</td>
            <td class="px-4 py-3 font-black text-slate-900">{{ item.name }}</td>
            <td class="px-4 py-3 text-slate-600">{{ item.kind === 'wallet' ? '—' : freqLabel(item) }}</td>
            <td class="px-4 py-3">
              <span v-if="(item.uposCodes?.length ?? 0) === 0" class="text-xs text-slate-400 italic">ยังไม่ได้มอบให้สาขาใด</span>
              <span v-else class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 text-xs font-black">
                {{ item.uposCodes?.length }} สาขา
              </span>
            </td>
            <td class="px-4 py-3 text-right">
              <div class="inline-flex gap-1">
                <button @click="openEdit(item)" class="p-1.5 rounded-lg hover:bg-slate-100" title="แก้ไข">
                  <Pencil class="w-4 h-4 text-slate-600" />
                </button>
                <button @click="onRemove(item)" class="p-1.5 rounded-lg hover:bg-red-50" title="ลบ">
                  <Trash2 class="w-4 h-4 text-red-500" />
                </button>
              </div>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <CreateBenefitModal
      v-model="modalOpen"
      :editing="editingBenefit"
      @saved="onSaved"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { Plus, Pencil, Trash2, RefreshCcw, Wallet, Soup, FileQuestion } from 'lucide-vue-next'
import CreateBenefitModal, { type EditingBenefit } from '@/modules/benefits/components/CreateBenefitModal.vue'
import { benefitCreditApi, benefitFoodApi, benefitWalletApi, type BenefitCredit, type BenefitFood, type BenefitWallet } from '@/modules/benefits/services/benefitsApi'
import { useApiError } from '@/shared/composables/useApiError'
import { useConfirm } from '@/stores/confirmStore'
import { useToastStore } from '@/stores/toastStore'

type Kind = 'credit' | 'food' | 'wallet'
type AnyBenefit = BenefitCredit | BenefitFood | BenefitWallet
interface EnrichedBenefit {
  id: string
  code: string
  name: string
  kind: Kind
  uposCodes?: string[]
  frequencyConfig?: Record<string, unknown>
  raw: AnyBenefit
}

const { showError } = useApiError()
const confirm = useConfirm()
const toast = useToastStore()

const FILTERS: { value: 'all' | Kind; label: string }[] = [
  { value: 'all', label: 'ทั้งหมด' },
  { value: 'credit', label: 'Credit (รีเซ็ตอัตโนมัติ)' },
  { value: 'wallet', label: 'Wallet (เติมเงิน)' },
  { value: 'food', label: 'Food (อาหาร)' },
]

const loading = ref(false)
const activeFilter = ref<'all' | Kind>('all')
const credits = ref<BenefitCredit[]>([])
const foods = ref<BenefitFood[]>([])
const wallets = ref<BenefitWallet[]>([])

const modalOpen = ref(false)
const editingBenefit = ref<EditingBenefit | null>(null)

const allItems = computed<EnrichedBenefit[]>(() => [
  ...credits.value.map((b) => ({ id: b.id, code: b.code, name: b.name, kind: 'credit' as Kind, uposCodes: b.uposCodes, frequencyConfig: b.frequencyConfig, raw: b })),
  ...foods.value.map((b) => ({ id: b.id, code: b.code, name: b.name, kind: 'food' as Kind, uposCodes: b.uposCodes, frequencyConfig: b.frequencyConfig, raw: b })),
  ...wallets.value.map((b) => ({ id: b.id, code: b.code, name: b.name, kind: 'wallet' as Kind, uposCodes: b.uposCodes, frequencyConfig: b.frequencyConfig, raw: b })),
])

const filteredItems = computed(() =>
  activeFilter.value === 'all' ? allItems.value : allItems.value.filter((i) => i.kind === activeFilter.value),
)

const countByKind = reactive<Record<Kind, number>>({ credit: 0, food: 0, wallet: 0 })
const totalCount = computed(() => countByKind.credit + countByKind.food + countByKind.wallet)

function iconFor(kind: Kind) {
  if (kind === 'food') return Soup
  if (kind === 'wallet') return Wallet
  return RefreshCcw
}

function kindLabel(kind: Kind): string {
  if (kind === 'credit') return 'Credit'
  if (kind === 'food') return 'Food'
  return 'Wallet'
}

function chipClass(kind: Kind): string {
  if (kind === 'credit') return 'bg-indigo-50 text-indigo-700'
  if (kind === 'food') return 'bg-rose-50 text-rose-700'
  return 'bg-emerald-50 text-emerald-700'
}

function freqLabel(item: EnrichedBenefit): string {
  const t = (item.frequencyConfig as { frequencyType?: string } | undefined)?.frequencyType
  if (t === 'DAI') return 'รายวัน'
  if (t === 'WEE') return 'รายสัปดาห์'
  if (t === 'MON') return 'รายเดือน'
  return t ?? '—'
}

async function load() {
  loading.value = true
  try {
    const [c, f, w] = await Promise.all([
      benefitCreditApi.list({ limit: 200 }),
      benefitFoodApi.list({ limit: 200 }),
      benefitWalletApi.list({ limit: 200 }),
    ])
    credits.value = c.data
    foods.value = f.data
    wallets.value = w.data
    countByKind.credit = c.total
    countByKind.food = f.total
    countByKind.wallet = w.total
  } catch (err) {
    showError(err)
  } finally {
    loading.value = false
  }
}

function openCreate() {
  editingBenefit.value = null
  modalOpen.value = true
}

function openEdit(item: EnrichedBenefit) {
  editingBenefit.value = { kind: item.kind, data: item.raw } as EditingBenefit
  modalOpen.value = true
}

async function onRemove(item: EnrichedBenefit) {
  if (!(await confirm({ title: 'ลบสิทธิ์สวัสดิการ', message: `ลบ "${item.name}" หรือไม่?`, variant: 'danger', confirmLabel: 'ลบ' }))) return
  try {
    if (item.kind === 'credit') await benefitCreditApi.remove(item.id)
    else if (item.kind === 'food') await benefitFoodApi.remove(item.id)
    else await benefitWalletApi.remove(item.id)
    toast.push('success', 'ลบสิทธิ์เรียบร้อย')
    await load()
  } catch (err) {
    showError(err)
  }
}

function onSaved() {
  toast.push('success', editingBenefit.value ? 'บันทึกสำเร็จ' : 'สร้างสิทธิ์สำเร็จ')
  load()
}

onMounted(load)
</script>
