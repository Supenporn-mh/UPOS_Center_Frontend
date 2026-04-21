<template>
  <div class="max-w-7xl mx-auto space-y-6">
    <!-- Phase E.1 (ADR-007): SUP assigns benefits to each UPOS via per-row "แก้ไขสิทธิสวัสดิการ". -->
    <div>
      <h1 class="text-2xl font-black tracking-tight text-slate-900">การจัดการสาขา</h1>
      <p class="mt-1 text-sm text-slate-500">กำหนดสิทธิ์สวัสดิการให้แต่ละ UPOS (สาขา)</p>
    </div>

    <div class="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm">
      <div v-if="loading" class="p-8 text-center text-slate-400 text-sm">กำลังโหลด...</div>
      <div v-else-if="rows.length === 0" class="p-8 text-center text-slate-400 text-sm">ไม่พบ UPOS</div>
      <table v-else class="w-full text-sm">
        <thead class="text-xs font-black uppercase tracking-widest text-slate-500 border-b border-slate-200">
          <tr>
            <th class="px-4 py-3 text-left">ชื่อสาขา</th>
            <th class="px-4 py-3 text-left">สถานะ</th>
            <th class="px-4 py-3 text-left">สิทธิสวัสดิการ</th>
            <th class="px-4 py-3 text-right">การจัดการ</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="upos in rows" :key="upos.id" class="border-b border-slate-100 hover:bg-slate-50">
            <td class="px-4 py-3">
              <div class="font-black text-slate-900">{{ upos.name }}</div>
              <div class="text-xs text-slate-500 font-mono">{{ upos.code }}</div>
            </td>
            <td class="px-4 py-3">
              <span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-xs font-black">
                <span class="w-1.5 h-1.5 rounded-full bg-emerald-500"></span> เปิดใช้งาน
              </span>
            </td>
            <td class="px-4 py-3">
              <div class="flex flex-wrap gap-1.5">
                <span v-for="b in benefitsByUpos[upos.code] ?? []" :key="b.id" class="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-indigo-50 text-indigo-700 text-xs font-black">
                  <component :is="iconFor(b.kind)" class="w-3 h-3" />
                  {{ b.name }}
                </span>
                <span v-if="!benefitsByUpos[upos.code] || benefitsByUpos[upos.code].length === 0" class="text-xs text-slate-400">ยังไม่ได้กำหนด</span>
              </div>
            </td>
            <td class="px-4 py-3 text-right relative">
              <button @click="toggleMenu(upos.id)" class="p-1.5 rounded-lg hover:bg-slate-100">
                <MoreHorizontal class="w-4 h-4 text-slate-600" />
              </button>
              <div v-if="openMenuId === upos.id" class="absolute right-4 top-full mt-1 w-56 rounded-2xl border border-slate-200 bg-white shadow-lg z-10 py-2">
                <button @click="openEditPermissions(upos); openMenuId = null" class="w-full flex items-center gap-2 px-4 py-2 text-sm hover:bg-slate-50 text-slate-700">
                  <Shield class="w-4 h-4 text-indigo-500" />
                  แก้ไขสิทธิสวัสดิการ
                </button>
              </div>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- Edit permissions modal (Phase E.1 — card-grid design per user mockup) -->
    <Teleport to="body">
      <Transition
        enter-active-class="transition duration-200 ease-out"
        enter-from-class="opacity-0"
        enter-to-class="opacity-100"
        leave-active-class="transition duration-150 ease-in"
        leave-from-class="opacity-100"
        leave-to-class="opacity-0"
      >
        <div v-if="modalOpen" class="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div class="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" @click="modalOpen = false"></div>
          <div class="relative w-full max-w-3xl rounded-3xl bg-white shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
            <!-- Header -->
            <header class="flex items-center justify-between px-8 py-6 border-b border-slate-100 shrink-0">
              <h2 class="text-xl font-black text-slate-900">แก้ไขโครงสร้างสิทธิ์ UPOS</h2>
              <button @click="modalOpen = false" class="w-10 h-10 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center transition">
                <X class="w-5 h-5 text-slate-600" />
              </button>
            </header>

            <!-- Body -->
            <div class="px-8 py-6 space-y-8 overflow-y-auto">
              <!-- UPOS info (readonly) -->
              <section>
                <div class="text-xs font-black uppercase tracking-widest text-slate-400 mb-1">ข้อมูลพิกัดหลัก</div>
                <div class="text-sm font-black text-slate-700 mb-3">ชื่อสาขาที่ปรากฏ</div>
                <div class="inline-flex px-5 py-3 rounded-2xl bg-slate-50 border border-slate-200 text-sm font-black text-slate-800">
                  {{ selected?.name }}
                </div>
              </section>

              <!-- Benefits grid -->
              <section>
                <div class="text-sm font-black text-slate-700 mb-3">มอบสิทธิสวัสดิการให้สาขานี้</div>
                <div v-if="detailLoading" class="text-sm text-slate-400 py-8 text-center">กำลังโหลด...</div>
                <div v-else-if="allItems.length === 0" class="text-sm text-slate-400 py-8 text-center rounded-2xl bg-slate-50 border border-dashed border-slate-200">
                  ยังไม่มีสิทธิ์ใน "สิทธิ์สวัสดิการกลาง" — สร้างก่อนจึงจะกำหนดให้ UPOS ได้
                </div>
                <div v-else class="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <button
                    v-for="item in allItems"
                    :key="`${item.kind}-${item.id}`"
                    type="button"
                    @click="toggle(item.id)"
                    :class="[
                      'flex items-center gap-3 rounded-2xl border-2 px-4 py-3.5 transition text-left',
                      pickedIds.includes(item.id)
                        ? 'border-indigo-500 bg-indigo-50/30 shadow-sm'
                        : 'border-slate-200 bg-white hover:border-slate-300'
                    ]"
                  >
                    <div class="w-11 h-11 rounded-2xl bg-slate-100 flex items-center justify-center shrink-0">
                      <component :is="iconFor(item.kind)" class="w-5 h-5 text-slate-500" />
                    </div>
                    <div class="flex-1 min-w-0">
                      <div class="font-black text-sm text-slate-900 truncate">{{ item.name }}</div>
                      <div class="text-xs text-slate-500 font-mono mt-0.5">ID: {{ item.code }} · {{ freqLabel(item) }}</div>
                    </div>
                    <div
                      :class="[
                        'w-6 h-6 rounded-full flex items-center justify-center shrink-0 transition',
                        pickedIds.includes(item.id)
                          ? 'bg-indigo-600'
                          : 'border-2 border-slate-300 bg-white'
                      ]"
                    >
                      <Check v-if="pickedIds.includes(item.id)" class="w-4 h-4 text-white stroke-[3]" />
                    </div>
                  </button>
                </div>
              </section>
            </div>

            <!-- Footer -->
            <footer class="flex items-center justify-end gap-3 px-8 py-5 border-t border-slate-100 bg-slate-50/50 shrink-0">
              <button @click="modalOpen = false" class="px-5 py-2.5 text-sm font-black uppercase tracking-widest text-slate-500 hover:text-slate-700 transition">
                ยกเลิก
              </button>
              <button
                :disabled="saving"
                @click="onSave"
                class="px-8 py-3 rounded-2xl text-sm font-black bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-60 shadow-lg shadow-indigo-500/20 transition"
              >
                {{ saving ? 'กำลังบันทึก...' : 'บันทึกข้อมูลสาขา' }}
              </button>
            </footer>
          </div>
        </div>
      </Transition>
    </Teleport>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { MoreHorizontal, Shield, Coins, Gift, Wallet, X, Check } from 'lucide-vue-next'
import { list } from '@/shared/utils/http'
import { benefitCreditApi, benefitFoodApi, benefitWalletApi, type BenefitCredit, type BenefitFood, type BenefitWallet } from '@/modules/benefits/services/benefitsApi'
import { useApiError } from '@/shared/composables/useApiError'
import { useToastStore } from '@/stores/toastStore'

interface Upos { id: string; code: string; name: string }
type Kind = 'credit' | 'food' | 'wallet'
type AnyBenefit = BenefitCredit | BenefitFood | BenefitWallet
interface EnrichedBenefit { id: string; code: string; name: string; kind: Kind; uposCodes?: string[]; frequencyConfig?: Record<string, unknown> }

const { showError } = useApiError()
const toast = useToastStore()

const rows = ref<Upos[]>([])
const loading = ref(false)
const openMenuId = ref<string | null>(null)

const modalOpen = ref(false)
const selected = ref<Upos | null>(null)
const detailLoading = ref(false)
const saving = ref(false)

const allCredits = ref<BenefitCredit[]>([])
const allFoods = ref<BenefitFood[]>([])
const allWallets = ref<BenefitWallet[]>([])
const pickedIds = ref<string[]>([])

const allItems = computed<EnrichedBenefit[]>(() => [
  ...allCredits.value.map((b) => ({ ...b, kind: 'credit' as Kind })),
  ...allFoods.value.map((b) => ({ ...b, kind: 'food' as Kind })),
  ...allWallets.value.map((b) => ({ ...b, kind: 'wallet' as Kind })),
])

const benefitsByUpos = reactive<Record<string, Array<{ id: string; name: string; kind: Kind }>>>({})

function iconFor(kind: Kind) {
  if (kind === 'food') return Gift
  if (kind === 'wallet') return Wallet
  return Coins
}

function freqLabel(item: EnrichedBenefit): string {
  // Backend enum: DAI / WEE / MON — display as full-word uppercase
  const t = (item.frequencyConfig as { frequencyType?: string } | undefined)?.frequencyType
  if (t === 'DAI') return 'DAILY'
  if (t === 'WEE') return 'WEEKLY'
  if (t === 'MON') return 'MONTHLY'
  return t ?? '—'
}

function toggleMenu(id: string) {
  openMenuId.value = openMenuId.value === id ? null : id
}

function toggle(id: string) {
  const idx = pickedIds.value.indexOf(id)
  if (idx >= 0) pickedIds.value.splice(idx, 1)
  else pickedIds.value.push(id)
}

async function loadAll() {
  loading.value = true
  try {
    const [upos, credits, foods, wallets] = await Promise.all([
      list<Upos>('/center/upos/list', { params: { limit: 100 } }),
      benefitCreditApi.list({ limit: 200 }),
      benefitFoodApi.list({ limit: 200 }),
      benefitWalletApi.list({ limit: 200 }),
    ])
    rows.value = upos.data
    allCredits.value = credits.data
    allFoods.value = foods.data
    allWallets.value = wallets.data
    rebuildBenefitsByUpos()
  } catch (err) {
    showError(err)
  } finally {
    loading.value = false
  }
}

function rebuildBenefitsByUpos() {
  for (const k of Object.keys(benefitsByUpos)) delete benefitsByUpos[k]
  const addEntry = (b: AnyBenefit, kind: Kind) => {
    for (const code of b.uposCodes ?? []) {
      if (!benefitsByUpos[code]) benefitsByUpos[code] = []
      benefitsByUpos[code].push({ id: b.id, name: b.name, kind })
    }
  }
  allCredits.value.forEach((b) => addEntry(b, 'credit'))
  allFoods.value.forEach((b) => addEntry(b, 'food'))
  allWallets.value.forEach((b) => addEntry(b, 'wallet'))
}

function openEditPermissions(upos: Upos) {
  selected.value = upos
  modalOpen.value = true
  // Pre-check benefits whose uposCodes already contain this upos.code
  pickedIds.value = allItems.value
    .filter((b) => b.uposCodes?.includes(upos.code))
    .map((b) => b.id)
}

async function onSave() {
  if (!selected.value) return
  const uposCode = selected.value.code
  saving.value = true
  try {
    const writes: Promise<unknown>[] = []
    const touch = (b: AnyBenefit, kind: Kind) => {
      const wasPicked = b.uposCodes?.includes(uposCode) ?? false
      const nowPicked = pickedIds.value.includes(b.id)
      if (wasPicked === nowPicked) return
      const newCodes = nowPicked
        ? [...(b.uposCodes ?? []), uposCode]
        : (b.uposCodes ?? []).filter((c) => c !== uposCode)
      const body = { ...b, uposCodes: newCodes }
      if (kind === 'credit') writes.push(benefitCreditApi.update(b.id, body as Partial<BenefitCredit>))
      else if (kind === 'food') writes.push(benefitFoodApi.update(b.id, body as Partial<BenefitFood>))
      else writes.push(benefitWalletApi.update(b.id, body as Partial<BenefitWallet>))
    }
    allCredits.value.forEach((b) => touch(b, 'credit'))
    allFoods.value.forEach((b) => touch(b, 'food'))
    allWallets.value.forEach((b) => touch(b, 'wallet'))

    if (writes.length === 0) {
      toast.push('info', 'ไม่มีการเปลี่ยนแปลง')
      modalOpen.value = false
      return
    }
    await Promise.all(writes)
    toast.push('success', `อัปเดต ${writes.length} สิทธิ์สำเร็จ`)
    modalOpen.value = false
    await loadAll()
  } catch (err) {
    showError(err)
  } finally {
    saving.value = false
  }
}

onMounted(loadAll)
</script>
