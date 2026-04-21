<template>
  <Teleport to="body">
    <Transition
      enter-active-class="transition duration-200 ease-out"
      enter-from-class="opacity-0"
      enter-to-class="opacity-100"
      leave-active-class="transition duration-150 ease-in"
      leave-from-class="opacity-100"
      leave-to-class="opacity-0"
    >
      <div v-if="modelValue" class="fixed inset-0 z-50 flex items-center justify-center p-4">
        <div class="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" @click="close"></div>
        <div class="relative w-full max-w-4xl rounded-3xl bg-white shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
          <!-- Header -->
          <header class="flex items-center justify-between px-8 py-6 border-b border-slate-100 shrink-0">
            <h2 class="text-xl font-black text-slate-900">
              {{ editing ? 'แก้ไขสิทธิ์สวัสดิการ' : 'สร้างสิทธิ์สวัสดิการใหม่' }}
            </h2>
            <button @click="close" class="w-10 h-10 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center transition">
              <X class="w-5 h-5 text-slate-600" />
            </button>
          </header>

          <!-- Body -->
          <div class="px-8 py-6 space-y-6 overflow-y-auto">
            <!-- Row: code + name -->
            <div class="grid grid-cols-1 md:grid-cols-[200px_1fr] gap-4">
              <div>
                <label class="text-xs font-black uppercase tracking-widest text-slate-400">รหัสอ้างอิง</label>
                <div class="mt-2 px-5 py-3 rounded-2xl bg-slate-50 border border-slate-200 text-sm text-slate-400 font-black">
                  {{ editing ? (editing.data.code || '—') : 'AUTOGEN' }}
                </div>
              </div>
              <div>
                <label class="text-xs font-black uppercase tracking-widest text-slate-400">ระบุชื่อสิทธิ์สวัสดิการ</label>
                <input
                  v-model="form.name"
                  type="text"
                  placeholder="เช่น ค่าอาหารรายวัน, เบี้ยเลี้ยงเดินทาง..."
                  class="mt-2 w-full px-5 py-3 rounded-2xl bg-white border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400 focus:border-transparent"
                />
                <p v-if="errors.name" class="mt-1 text-xs text-red-600">{{ errors.name }}</p>
              </div>
            </div>

            <!-- Details (optional; maps to model.details) -->
            <div>
              <label class="text-xs font-black uppercase tracking-widest text-slate-400">รายละเอียด (ไม่บังคับ)</label>
              <textarea
                v-model="form.details"
                rows="2"
                placeholder="เช่น สิทธิ์สำหรับพนักงานประจำ, ใช้ได้เฉพาะเวลาทำงาน..."
                class="mt-2 w-full px-5 py-3 rounded-2xl bg-white border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400 resize-none"
              ></textarea>
            </div>

            <!-- Kind picker -->
            <section>
              <div class="text-xs font-black uppercase tracking-widest text-slate-400 mb-3">เลือกประเภทกลไกสิทธิ์</div>
              <div class="grid grid-cols-1 md:grid-cols-3 gap-3">
                <button
                  v-for="k in KINDS"
                  :key="k.value"
                  type="button"
                  :disabled="!!editing"
                  @click="onKindChange(k.value)"
                  :class="[
                    'flex items-center gap-3 rounded-2xl border-2 px-4 py-4 transition text-left',
                    form.kind === k.value ? 'border-indigo-500 bg-indigo-50/30 shadow-sm' : 'border-slate-200 bg-white hover:border-slate-300',
                    editing ? 'opacity-60 cursor-not-allowed' : ''
                  ]"
                >
                  <div
                    :class="[
                      'w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 transition',
                      form.kind === k.value ? 'bg-indigo-600' : 'bg-slate-100'
                    ]"
                  >
                    <component :is="k.icon" :class="form.kind === k.value ? 'w-5 h-5 text-white' : 'w-5 h-5 text-slate-500'" />
                  </div>
                  <div class="flex-1 min-w-0">
                    <div class="font-black text-sm text-slate-900">{{ k.label }}</div>
                    <div class="text-xs text-slate-500 mt-0.5">{{ k.hint }}</div>
                  </div>
                  <div
                    :class="[
                      'w-6 h-6 rounded-full flex items-center justify-center shrink-0',
                      form.kind === k.value ? 'bg-indigo-600' : 'border-2 border-slate-200 bg-white'
                    ]"
                  >
                    <Check v-if="form.kind === k.value" class="w-4 h-4 text-white stroke-[3]" />
                  </div>
                </button>
              </div>
            </section>

            <!-- Conditional fields box -->
            <section class="rounded-3xl border border-slate-200 bg-slate-50/40 p-6 space-y-5">
              <!-- Frequency (Credit + Food only; Wallet doesn't need) -->
              <div v-if="form.kind !== 'wallet'">
                <label class="text-xs font-black uppercase tracking-widest text-slate-500 flex items-center gap-2">
                  กำหนดความถี่การคืนสิทธิ์ (RESET FREQUENCY)
                  <span class="text-red-500">*</span>
                </label>
                <div class="mt-2 relative">
                  <select
                    v-model="form.frequencyType"
                    class="w-full appearance-none px-5 py-3 pr-10 rounded-2xl bg-white border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
                  >
                    <option v-for="ft in frequencyTypeOptions" :key="ft.code" :value="ft.code">
                      {{ ft.labelTh }} ({{ ft.labelEn }})
                    </option>
                  </select>
                  <ChevronDown class="absolute right-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
                </div>
              </div>

              <!-- Weekly sub-config: which weeks of month (1..4) -->
              <div v-if="form.kind !== 'wallet' && form.frequencyType === 'WEE'" class="rounded-2xl bg-white border border-slate-200 p-4 space-y-2">
                <div class="text-xs font-black uppercase tracking-widest text-slate-500">เลือกสัปดาห์ที่เปิดสิทธิ์</div>
                <div @click="toggleAllWeeks" class="flex items-center gap-3 px-2 py-2 rounded-xl hover:bg-slate-50 cursor-pointer">
                  <div
                    :class="[
                      'w-6 h-6 rounded-full flex items-center justify-center shrink-0',
                      form.weeklySelection.length === maxWeeks ? 'bg-indigo-600' : 'border-2 border-slate-300 bg-white',
                    ]"
                  >
                    <Check v-if="form.weeklySelection.length === maxWeeks" class="w-4 h-4 text-white stroke-[3]" />
                  </div>
                  <span class="text-sm font-black">ทั้งหมด</span>
                </div>
                <div v-for="w in weekNumbers" :key="w" @click="toggleWeek(w)" class="flex items-center gap-3 px-2 py-2 rounded-xl hover:bg-slate-50 cursor-pointer">
                  <div
                    :class="[
                      'w-6 h-6 rounded-full flex items-center justify-center shrink-0',
                      form.weeklySelection.includes(w) ? 'bg-indigo-600' : 'border-2 border-slate-300 bg-white',
                    ]"
                  >
                    <Check v-if="form.weeklySelection.includes(w)" class="w-4 h-4 text-white stroke-[3]" />
                  </div>
                  <span class="text-sm">สัปดาห์ที่ {{ w }}</span>
                </div>
              </div>

              <!-- Monthly sub-config: mode + optional specific days -->
              <div v-if="form.kind !== 'wallet' && form.frequencyType === 'MON'" class="rounded-2xl bg-white border border-slate-200 p-4 space-y-4">
                <div>
                  <div class="text-xs font-black uppercase tracking-widest text-slate-500 mb-2">รูปแบบการรีเซ็ตรายเดือน</div>
                  <div class="grid grid-cols-2 gap-2">
                    <button
                      v-for="m in MONTHLY_MODES"
                      :key="m.value"
                      type="button"
                      @click="form.monthlyMode = m.value"
                      :class="[
                        'px-4 py-3 rounded-2xl text-sm font-black transition border',
                        form.monthlyMode === m.value
                          ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm'
                          : 'bg-white text-slate-400 border-slate-200 hover:border-slate-300',
                      ]"
                    >
                      {{ m.label }}
                    </button>
                  </div>
                </div>

                <!-- Day grid for 'specific' mode -->
                <div v-if="form.monthlyMode === 'specific'">
                  <div class="text-xs text-slate-500 mb-2">เลือกวันที่จะรีเซ็ตสิทธิ์ (คลิกเพื่อสลับ)</div>
                  <div class="grid grid-cols-7 gap-2">
                    <button
                      v-for="d in monthDayNumbers"
                      :key="d"
                      type="button"
                      @click="toggleSpecificDay(d)"
                      :class="[
                        'aspect-square rounded-2xl text-sm font-black transition border',
                        form.monthlySpecificDays.includes(d)
                          ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm'
                          : 'bg-white text-slate-400 border-slate-200 hover:border-indigo-300',
                      ]"
                    >
                      {{ d }}
                    </button>
                  </div>
                  <p v-if="form.monthlySpecificDays.length === 0" class="mt-2 text-xs text-amber-600">กรุณาเลือกอย่างน้อย 1 วัน</p>
                </div>
              </div>

              <!-- Credit-specific fields -->
              <template v-if="form.kind === 'credit'">
                <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <NumberPill
                    :label="`จำนวนครั้งสูงสุด / ${freqLabelTh}`"
                    v-model="form.credit.usageCap"
                  />
                  <NumberPill
                    :label="`วงเงินสูงสุดต่อครั้ง (${freqLabelTh})`"
                    v-model="form.credit.amountPerUseCap"
                  />
                </div>
                <NumberPill label="วงเงินรวมสูงสุดต่อรอบ" v-model="form.credit.totalAmountCap" />

                <!-- Rollover toggle row -->
                <div class="rounded-2xl border border-slate-200 bg-white p-4 flex items-center gap-4">
                  <div class="w-11 h-11 rounded-2xl bg-slate-100 flex items-center justify-center shrink-0">
                    <RefreshCcw class="w-5 h-5 text-slate-500" />
                  </div>
                  <div class="flex-1">
                    <div class="font-black text-sm text-slate-900">อนุญาตให้ทบยอด (ROLLOVER)</div>
                    <div class="text-xs text-slate-500">นำโควตาคงเหลือไปเพิ่มในรอบถัดไป</div>
                  </div>
                  <button
                    type="button"
                    @click="form.credit.rollover = !form.credit.rollover"
                    :class="[
                      'w-12 h-7 rounded-full p-0.5 transition',
                      form.credit.rollover ? 'bg-indigo-600' : 'bg-slate-300'
                    ]"
                  >
                    <div
                      :class="[
                        'w-6 h-6 rounded-full bg-white transition shadow-sm',
                        form.credit.rollover ? 'translate-x-5' : 'translate-x-0'
                      ]"
                    ></div>
                  </button>
                </div>
              </template>

              <!-- Food-specific fields (time window) -->
              <template v-if="form.kind === 'food'">
                <div class="text-xs font-black uppercase tracking-widest text-slate-500">ช่วงเวลาที่ใช้ได้ (ไม่บังคับ)</div>
                <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label class="text-xs text-slate-500">เวลาเริ่ม</label>
                    <input
                      v-model="form.food.start"
                      type="time"
                      class="mt-1 w-full px-5 py-3 rounded-2xl bg-white border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
                    />
                  </div>
                  <div>
                    <label class="text-xs text-slate-500">เวลาสิ้นสุด</label>
                    <input
                      v-model="form.food.end"
                      type="time"
                      class="mt-1 w-full px-5 py-3 rounded-2xl bg-white border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
                    />
                  </div>
                </div>
              </template>

              <!-- Wallet-specific fields (no frequency) -->
              <template v-if="form.kind === 'wallet'">
                <NumberPill label="วงเงินสูงสุดต่อครั้ง (PER USE)" v-model="form.wallet.maxAmountPerUse" />
                <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <NumberPill label="จำนวนครั้งสูงสุดต่อรอบ" v-model="form.wallet.maxUsagePerCycle" />
                  <NumberPill label="วงเงินรวมสูงสุดต่อรอบ" v-model="form.wallet.maxAmountPerCycle" />
                </div>
                <p class="text-xs text-slate-500 rounded-2xl bg-amber-50 border border-amber-200/60 p-3">
                  <strong>หมายเหตุ:</strong> Wallet ใช้รอบการรันรายเดือนโดยอัตโนมัติ (default MONTHLY) เพื่อคำนวณลิมิตต่อรอบ แต่ยอดคงเหลือจะถูกสะสมไม่รีเซ็ต
                </p>
              </template>
            </section>
          </div>

          <!-- Footer -->
          <footer class="flex items-center justify-end gap-3 px-8 py-5 border-t border-slate-100 bg-slate-50/50 shrink-0">
            <button @click="close" class="px-5 py-2.5 text-sm font-black uppercase tracking-widest text-slate-500 hover:text-slate-700 transition">
              ยกเลิก
            </button>
            <button
              :disabled="saving"
              @click="save"
              class="px-8 py-3 rounded-2xl text-sm font-black bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-60 shadow-lg shadow-indigo-500/20 transition"
            >
              {{ saving ? 'กำลังบันทึก...' : 'บันทึกข้อมูลสิทธิ์' }}
            </button>
          </footer>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch, h, defineComponent } from 'vue'
import { X, Check, ChevronDown, RefreshCcw, Wallet, Coffee, Soup } from 'lucide-vue-next'
import { benefitCreditApi, benefitFoodApi, benefitWalletApi, type BenefitCredit, type BenefitFood, type BenefitWallet } from '@/modules/benefits/services/benefitsApi'
import { configApi, type FrequencyConfigResponse } from '@/modules/benefits/services/configApi'
import { useApiError } from '@/shared/composables/useApiError'
import { ApiError } from '@/shared/utils/ApiError'

type Kind = 'credit' | 'food' | 'wallet'
export type EditingBenefit =
  | { kind: 'credit'; data: BenefitCredit }
  | { kind: 'food'; data: BenefitFood }
  | { kind: 'wallet'; data: BenefitWallet }

const props = defineProps<{
  modelValue: boolean
  editing?: EditingBenefit | null
}>()
const emit = defineEmits<{
  (e: 'update:modelValue', v: boolean): void
  (e: 'saved'): void
}>()

const { showError } = useApiError()

const KINDS = [
  { value: 'credit' as const, label: 'รีเซ็ตอัตโนมัติ', hint: 'คืนโควตาใหม่ตามรอบ', icon: RefreshCcw },
  { value: 'wallet' as const, label: 'ระบบเติมเงิน', hint: 'สะสมยอด ไม่มีการลบ', icon: Wallet },
  { value: 'food' as const, label: 'สิทธิ์อาหาร', hint: 'ค่าอาหารตามรอบ + เวลา', icon: Soup },
]

type MonthlyMode = 'all' | 'first' | 'last' | 'specific'

interface FormState {
  kind: Kind
  name: string
  details: string   // maps to model `details?: string` (shared across Credit/Food/Wallet)
  frequencyType: 'DAI' | 'WEE' | 'MON'
  // Weekly sub-config: which weeks of month (1..4). Empty = none / all 4 = "ทั้งหมด"
  weeklySelection: number[]
  // Monthly sub-config
  monthlyMode: MonthlyMode
  monthlySpecificDays: number[]   // 1..31, used when monthlyMode === 'specific'
  credit: {
    usageCap: number | null
    amountPerUseCap: number | null
    totalAmountCap: number | null
    rollover: boolean
  }
  food: {
    start: string
    end: string
  }
  wallet: {
    maxAmountPerUse: number | null
    maxUsagePerCycle: number | null
    maxAmountPerCycle: number | null
  }
}

const emptyForm = (): FormState => ({
  kind: 'credit',
  name: '',
  details: '',
  frequencyType: 'DAI',
  weeklySelection: [1, 2, 3, 4],
  monthlyMode: 'all',
  monthlySpecificDays: [],
  credit: { usageCap: null, amountPerUseCap: null, totalAmountCap: null, rollover: false },
  food: { start: '', end: '' },
  wallet: { maxAmountPerUse: null, maxUsagePerCycle: null, maxAmountPerCycle: null },
})

// Fallback for when config API is unreachable; labels mirror backend metadata.
// FE ↔ BE mapping: FE internal mode ('all' etc.) ↔ backend code ('MONT' etc.).
const MODE_TO_BACKEND_CODE: Record<MonthlyMode, string> = {
  all: 'MONT',
  first: 'MNST',
  last: 'MNEN',
  specific: 'MNSI',
}
const MONTHLY_MODES_FALLBACK: { value: MonthlyMode; label: string }[] = [
  { value: 'all', label: 'ทั้งเดือน' },
  { value: 'first', label: 'วันแรก' },
  { value: 'last', label: 'วันสุดท้าย' },
  { value: 'specific', label: 'ระบุวันที่' },
]

// Config fetched from backend — single source of truth for enum labels.
// Populated on mount; null until loaded (template uses fallback meanwhile).
const config = ref<FrequencyConfigResponse | null>(null)

// Derived option lists. If config loaded, use backend labels; else fallback.
const frequencyTypeOptions = computed(() =>
  config.value?.frequencyTypes ?? [
    { code: 'DAI', labelTh: 'รายวัน', labelEn: 'Daily' },
    { code: 'WEE', labelTh: 'รายสัปดาห์', labelEn: 'Weekly' },
    { code: 'MON', labelTh: 'รายเดือน', labelEn: 'Monthly' },
  ],
)

const MONTHLY_MODES = computed<{ value: MonthlyMode; label: string }[]>(() => {
  const apiModes = config.value?.monthlyModes
  if (!apiModes) return MONTHLY_MODES_FALLBACK
  const byCode: Record<string, string> = Object.fromEntries(apiModes.map((m) => [m.code, m.labelTh]))
  return (Object.keys(MODE_TO_BACKEND_CODE) as MonthlyMode[]).map((feMode) => ({
    value: feMode,
    label: byCode[MODE_TO_BACKEND_CODE[feMode]] ?? MONTHLY_MODES_FALLBACK.find((m) => m.value === feMode)?.label ?? feMode,
  }))
})

const maxWeeks = computed(() => config.value?.maxWeeks ?? 4)
const maxMonthDays = computed(() => config.value?.maxMonthDays ?? 31)
const weekNumbers = computed(() => Array.from({ length: maxWeeks.value }, (_, i) => i + 1))
const monthDayNumbers = computed(() => Array.from({ length: maxMonthDays.value }, (_, i) => i + 1))

function toggleWeek(n: number) {
  const i = form.weeklySelection.indexOf(n)
  if (i >= 0) form.weeklySelection.splice(i, 1)
  else form.weeklySelection.push(n)
}

function toggleAllWeeks() {
  const n = maxWeeks.value
  form.weeklySelection = form.weeklySelection.length === n ? [] : Array.from({ length: n }, (_, i) => i + 1)
}

function toggleSpecificDay(d: number) {
  const i = form.monthlySpecificDays.indexOf(d)
  if (i >= 0) form.monthlySpecificDays.splice(i, 1)
  else form.monthlySpecificDays.push(d)
}

const form = reactive<FormState>(emptyForm())
const errors = reactive<Record<string, string>>({})
const saving = ref(false)

const freqLabelTh = computed(() =>
  form.frequencyType === 'DAI' ? 'วัน' : form.frequencyType === 'WEE' ? 'สัปดาห์' : 'เดือน',
)

// Local "NumberPill" — number input + ไม่จำกัด pill toggle
const NumberPill = defineComponent({
  name: 'NumberPill',
  props: {
    label: { type: String, required: true },
    modelValue: { type: Number as () => number | null, default: null },
  },
  emits: ['update:modelValue'],
  setup(p, { emit: e }) {
    const onInput = (ev: Event) => {
      const v = (ev.target as HTMLInputElement).value
      e('update:modelValue', v === '' ? null : Number(v))
    }
    const setUnlimited = () => e('update:modelValue', null)
    return () =>
      h('div', { class: '' }, [
        h('label', { class: 'text-xs font-black uppercase tracking-widest text-slate-500' }, p.label),
        h('div', { class: 'mt-2 flex gap-2' }, [
          h('input', {
            type: 'number',
            value: p.modelValue ?? '',
            onInput,
            placeholder: 'ไม่จำกัด',
            class: 'flex-1 px-5 py-3 rounded-2xl bg-white border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400',
          }),
          h(
            'button',
            {
              type: 'button',
              onClick: setUnlimited,
              class: [
                'px-4 py-3 rounded-2xl text-xs font-black uppercase tracking-widest transition shrink-0',
                p.modelValue === null
                  ? 'bg-indigo-100 text-indigo-700 border border-indigo-200'
                  : 'bg-slate-100 text-slate-500 border border-slate-200 hover:bg-slate-200',
              ],
            },
            'ไม่จำกัด',
          ),
        ]),
      ])
  },
})

function onKindChange(k: Kind) {
  if (props.editing) return
  form.kind = k
}

function close() {
  emit('update:modelValue', false)
}

// Encoding:
// - Weekly all 4 weeks → { frequencyList: ['ALL'], frequencySpecificDay: undefined }
// - Weekly partial → { frequencyList: ['WEEK'], frequencySpecificDay: "1,3" }
// - Monthly 'all'/'first'/'last'/'specific' → { frequencyList: ['MONT'|'MNST'|'MNEN'|'MNSI'] }
// - Monthly 'specific' → also carries frequencySpecificDay: "1,15,28"
function buildFrequencyConfig(): { frequencyType: string; frequencyList: string[]; frequencySpecificDay?: string } {
  if (form.frequencyType === 'DAI') {
    return { frequencyType: 'DAI', frequencyList: ['ALL'] }
  }
  if (form.frequencyType === 'WEE') {
    const picked = [...form.weeklySelection].sort((a, b) => a - b)
    if (picked.length === maxWeeks.value || picked.length === 0) {
      return { frequencyType: 'WEE', frequencyList: ['ALL'] }
    }
    return { frequencyType: 'WEE', frequencyList: ['WEEK'], frequencySpecificDay: picked.join(',') }
  }
  // Monthly
  const modeToCode: Record<MonthlyMode, string> = {
    all: 'MONT', first: 'MNST', last: 'MNEN', specific: 'MNSI',
  }
  const code = modeToCode[form.monthlyMode]
  const out: { frequencyType: string; frequencyList: string[]; frequencySpecificDay?: string } = {
    frequencyType: 'MON',
    frequencyList: [code],
  }
  if (form.monthlyMode === 'specific' && form.monthlySpecificDays.length > 0) {
    out.frequencySpecificDay = [...form.monthlySpecificDays].sort((a, b) => a - b).join(',')
  }
  return out
}

function parseFrequencyConfig(fc: { frequencyType?: string; frequencyList?: string[]; frequencySpecificDay?: string } | undefined) {
  if (!fc) return
  const ft = fc.frequencyType
  if (ft === 'DAI' || ft === 'WEE' || ft === 'MON') form.frequencyType = ft
  const list = fc.frequencyList ?? []
  const specific = fc.frequencySpecificDay ?? ''
  if (ft === 'WEE') {
    if (list.includes('ALL') || specific === '') {
      form.weeklySelection = Array.from({ length: maxWeeks.value }, (_, i) => i + 1)
    } else {
      form.weeklySelection = specific.split(',').map((s) => Number(s.trim())).filter((n) => !Number.isNaN(n) && n >= 1 && n <= maxWeeks.value)
    }
  } else if (ft === 'MON') {
    if (list.includes('MNST')) form.monthlyMode = 'first'
    else if (list.includes('MNEN')) form.monthlyMode = 'last'
    else if (list.includes('MNSI')) {
      form.monthlyMode = 'specific'
      form.monthlySpecificDays = specific.split(',').map((s) => Number(s.trim())).filter((n) => !Number.isNaN(n) && n >= 1 && n <= maxMonthDays.value)
    } else form.monthlyMode = 'all'
  }
}

function resetFormFromEditing(eb: EditingBenefit | null) {
  Object.assign(form, emptyForm())
  Object.keys(errors).forEach((k) => delete errors[k])
  if (!eb) return
  const d = eb.data
  form.kind = eb.kind
  form.name = d.name ?? ''
  form.details = (d as { details?: string }).details ?? ''
  parseFrequencyConfig(d.frequencyConfig as { frequencyType?: string; frequencyList?: string[]; frequencySpecificDay?: string } | undefined)
  const ft = form.frequencyType
  if (eb.kind === 'credit') {
    const bp = (d as BenefitCredit).benefitProgram as Record<string, number | null> | undefined
    if (bp) {
      if (ft === 'DAI') {
        form.credit.usageCap = bp.usagePerDay ?? null
        form.credit.amountPerUseCap = bp.maxAmountPerDay ?? null
      } else if (ft === 'WEE') {
        form.credit.usageCap = bp.usagePerWeek ?? null
        form.credit.amountPerUseCap = bp.maxAmountPerWeek ?? null
      } else {
        form.credit.usageCap = bp.usagePerMonth ?? null
        form.credit.amountPerUseCap = bp.maxAmountPerMonth ?? null
      }
      form.credit.totalAmountCap = bp.maxAmount ?? null
    }
    form.credit.rollover = (d as BenefitCredit).rollover ?? false
  } else if (eb.kind === 'food') {
    const pc = (d as BenefitFood).periodConfig as { start?: string; end?: string } | undefined
    form.food.start = pc?.start ?? ''
    form.food.end = pc?.end ?? ''
  } else if (eb.kind === 'wallet') {
    const w = d as BenefitWallet
    form.wallet.maxAmountPerUse = w.maxAmountPerUse ?? null
    form.wallet.maxUsagePerCycle = w.maxUsagePerCycle ?? null
    form.wallet.maxAmountPerCycle = w.maxAmountPerCycle ?? null
  }
}

watch(
  () => [props.modelValue, props.editing] as const,
  ([open, eb]) => {
    if (open) resetFormFromEditing(eb ?? null)
  },
  { immediate: true },
)

function validate(): boolean {
  Object.keys(errors).forEach((k) => delete errors[k])
  if (!form.name.trim()) errors.name = 'กรุณาระบุชื่อสิทธิ์'
  if (form.kind !== 'wallet' && form.frequencyType === 'MON' && form.monthlyMode === 'specific' && form.monthlySpecificDays.length === 0) {
    errors.monthlySpecificDays = 'กรุณาเลือกอย่างน้อย 1 วัน'
  }
  return Object.keys(errors).length === 0
}

function buildCode(): string {
  return `${form.kind.toUpperCase()}_${Date.now()}`
}

async function save() {
  if (!validate()) return
  saving.value = true
  try {
    if (form.kind === 'credit') await saveCredit()
    else if (form.kind === 'food') await saveFood()
    else await saveWallet()
    emit('saved')
    close()
  } catch (err) {
    if (err instanceof ApiError && err.code === 'VALIDATION_ERROR' && Array.isArray(err.details)) {
      ;(err.details as Array<{ key: string; message: string }>).forEach(({ key, message }) => (errors[key] = message))
    } else {
      showError(err)
    }
  } finally {
    saving.value = false
  }
}

async function saveCredit() {
  const bp: Record<string, number | null> = {
    usagePerDay: null, maxAmountPerDay: null,
    usagePerWeek: null, maxAmountPerWeek: null,
    usagePerMonth: null, maxAmountPerMonth: null,
    maxAmount: form.credit.totalAmountCap,
  }
  if (form.frequencyType === 'DAI') {
    bp.usagePerDay = form.credit.usageCap
    bp.maxAmountPerDay = form.credit.amountPerUseCap
  } else if (form.frequencyType === 'WEE') {
    bp.usagePerWeek = form.credit.usageCap
    bp.maxAmountPerWeek = form.credit.amountPerUseCap
  } else {
    bp.usagePerMonth = form.credit.usageCap
    bp.maxAmountPerMonth = form.credit.amountPerUseCap
  }
  const existing = props.editing?.kind === 'credit' ? props.editing.data : null
  const trimmedDetails = form.details.trim()
  const body: Partial<BenefitCredit> = {
    uposCodes: existing?.uposCodes ?? [],
    code: existing?.code ?? buildCode(),
    name: form.name.trim(),
    details: trimmedDetails || undefined,
    frequencyConfig: buildFrequencyConfig() as unknown as BenefitCredit['frequencyConfig'],
    benefitProgram: bp as unknown as BenefitCredit['benefitProgram'],
    rollover: form.credit.rollover,
    groupIds: (existing as unknown as { groupIds?: string[] })?.groupIds ?? [],
  }
  if (existing) await benefitCreditApi.update(existing.id, body)
  else await benefitCreditApi.create(body)
}

async function saveFood() {
  const existing = props.editing?.kind === 'food' ? props.editing.data : null
  const periodConfig = form.food.start && form.food.end ? { start: form.food.start, end: form.food.end } : undefined
  const trimmedDetails = form.details.trim()
  const body: Partial<BenefitFood> = {
    uposCodes: existing?.uposCodes ?? [],
    code: existing?.code ?? buildCode(),
    name: form.name.trim(),
    details: trimmedDetails || undefined,
    frequencyConfig: buildFrequencyConfig() as unknown as BenefitFood['frequencyConfig'],
    periodConfig: periodConfig as unknown as BenefitFood['periodConfig'],
    groupIds: (existing as unknown as { groupIds?: string[] })?.groupIds ?? [],
  }
  if (existing) await benefitFoodApi.update(existing.id, body)
  else await benefitFoodApi.create(body)
}

async function saveWallet() {
  const existing = props.editing?.kind === 'wallet' ? props.editing.data : null
  const trimmedDetails = form.details.trim()
  // Wallet has no UI-selectable frequency; default MONTHLY to satisfy backend cycle logic
  const body: Partial<BenefitWallet> = {
    uposCodes: existing?.uposCodes ?? [],
    code: existing?.code ?? buildCode(),
    name: form.name.trim(),
    details: trimmedDetails || undefined,
    frequencyConfig: { frequencyType: 'MON', frequencyList: ['ALL'] } as unknown as BenefitWallet['frequencyConfig'],
    maxAmountPerUse: form.wallet.maxAmountPerUse,
    maxUsagePerCycle: form.wallet.maxUsagePerCycle,
    maxAmountPerCycle: form.wallet.maxAmountPerCycle,
    groupIds: (existing as unknown as { groupIds?: string[] })?.groupIds ?? [],
  }
  if (existing) await benefitWalletApi.update(existing.id, body)
  else await benefitWalletApi.create(body)
}

// Fetch backend-driven config once on mount (cached module-level; no-op on re-mount)
onMounted(async () => {
  try {
    config.value = await configApi.getFrequencyConfig()
  } catch {
    // Swallow — template falls back to hardcoded defaults. Error already logged
    // by http interceptor; no user-facing action needed for display metadata.
  }
})

// expose coffee icon as backup to Soup if not available (lucide's Soup exists; fallback noop)
void Coffee
</script>
