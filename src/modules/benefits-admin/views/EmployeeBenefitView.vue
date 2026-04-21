<template>
  <div class="max-w-5xl mx-auto space-y-6">
    <!-- Employee picker -->
    <div class="bg-white rounded-3xl border border-slate-200/60 shadow-sm p-6">
      <label class="block text-xs font-black uppercase tracking-widest text-slate-500 mb-1.5">{{ t('benefits.employee.id') }}</label>
      <div class="flex gap-2">
        <input
          v-model="employeeIdInput"
          @keydown.enter="loadEmployeeBenefits"
          type="text"
          :placeholder="t('benefits.employee.search_placeholder')"
          class="flex-1 px-4 py-2.5 text-sm rounded-2xl bg-slate-50 border border-slate-200/80 focus:outline-none focus:ring-2 focus:ring-indigo-400/40 focus:bg-white transition"
        />
        <button
          @click="loadEmployeeBenefits"
          :disabled="!employeeIdInput || loading"
          class="px-5 py-2.5 rounded-2xl text-sm font-black uppercase tracking-widest bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-60 transition"
        >
          {{ loading ? t('common.loading') + '...' : t('benefits.employee.searching') }}
        </button>
      </div>
      <p v-if="activeEmployeeId" class="mt-3 text-xs text-slate-500">
        {{ t('benefits.employee.showing_for') }}: <code>{{ activeEmployeeId }}</code>
      </p>
    </div>

    <!-- Eligibility display -->
    <template v-if="activeEmployeeId && !loading">
      <!-- Assigned Credits -->
      <section class="bg-white rounded-3xl border border-slate-200/60 shadow-sm overflow-hidden">
        <header class="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
          <h3 class="text-sm font-black uppercase tracking-widest text-slate-700">{{ t('benefits.section.credits') }} ({{ eligibility.credits.length }})</h3>
          <div class="flex gap-2 items-center min-w-[320px]">
            <div class="flex-1">
              <Typeahead
                v-model="selectedCreditId"
                :options="creditOptions"
                :placeholder="t('common.search') + ' ' + t('benefits.section.credits') + '...'"
                :empty-hint="t('common.no_data')"
              />
            </div>
            <button
              @click="assignCredit"
              :disabled="!selectedCreditId"
              class="px-4 py-2 text-xs font-bold rounded-xl bg-indigo-50 text-indigo-600 hover:bg-indigo-100 disabled:opacity-40 transition"
            >{{ t('benefits.assign') }}</button>
          </div>
        </header>
        <ul class="divide-y divide-slate-100">
          <li v-if="!eligibility.credits.length" class="px-6 py-4 text-sm text-slate-400 italic">{{ t('benefits.no_direct_assignment') }}</li>
          <li v-for="c in eligibility.credits" :key="c.id" class="px-6 py-3 flex items-center justify-between">
            <div>
              <p class="text-sm font-bold text-slate-700">{{ c.name }}</p>
              <p class="text-xs text-slate-400">{{ c.code }}</p>
            </div>
            <button @click="unassignCredit(c.id)" class="p-2 rounded-xl text-slate-400 hover:bg-red-50 hover:text-red-600 transition">
              <Trash2 class="w-4 h-4" />
            </button>
          </li>
        </ul>
      </section>

      <!-- Assigned Foods -->
      <section class="bg-white rounded-3xl border border-slate-200/60 shadow-sm overflow-hidden">
        <header class="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
          <h3 class="text-sm font-black uppercase tracking-widest text-slate-700">{{ t('benefits.section.foods') }} ({{ eligibility.foods.length }})</h3>
          <div class="flex gap-2 items-center min-w-[320px]">
            <div class="flex-1">
              <Typeahead
                v-model="selectedFoodId"
                :options="foodOptions"
                :placeholder="t('common.search') + ' ' + t('benefits.section.foods') + '...'"
                :empty-hint="t('common.no_data')"
              />
            </div>
            <button
              @click="assignFood"
              :disabled="!selectedFoodId"
              class="px-4 py-2 text-xs font-bold rounded-xl bg-indigo-50 text-indigo-600 hover:bg-indigo-100 disabled:opacity-40 transition"
            >{{ t('benefits.assign') }}</button>
          </div>
        </header>
        <ul class="divide-y divide-slate-100">
          <li v-if="!eligibility.foods.length" class="px-6 py-4 text-sm text-slate-400 italic">{{ t('benefits.no_direct_assignment') }}</li>
          <li v-for="f in eligibility.foods" :key="f.id" class="px-6 py-3 flex items-center justify-between">
            <div>
              <p class="text-sm font-bold text-slate-700">{{ f.name }}</p>
              <p class="text-xs text-slate-400">{{ f.code }}</p>
            </div>
            <button @click="unassignFood(f.id)" class="p-2 rounded-xl text-slate-400 hover:bg-red-50 hover:text-red-600 transition">
              <Trash2 class="w-4 h-4" />
            </button>
          </li>
        </ul>
      </section>

      <!-- Assigned Wallets -->
      <section class="bg-white rounded-3xl border border-slate-200/60 shadow-sm overflow-hidden">
        <header class="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
          <h3 class="text-sm font-black uppercase tracking-widest text-slate-700">{{ t('benefits.section.wallets') }} ({{ eligibility.wallets.length }})</h3>
          <div class="flex gap-2 items-center min-w-[320px]">
            <div class="flex-1">
              <Typeahead
                v-model="selectedWalletId"
                :options="walletOptions"
                :placeholder="t('common.search') + ' ' + t('benefits.section.wallets') + '...'"
                :empty-hint="t('common.no_data')"
              />
            </div>
            <button
              @click="assignWallet"
              :disabled="!selectedWalletId"
              class="px-4 py-2 text-xs font-bold rounded-xl bg-indigo-50 text-indigo-600 hover:bg-indigo-100 disabled:opacity-40 transition"
            >{{ t('benefits.assign') }}</button>
          </div>
        </header>
        <ul class="divide-y divide-slate-100">
          <li v-if="!eligibility.wallets.length" class="px-6 py-4 text-sm text-slate-400 italic">{{ t('benefits.no_direct_wallet') }}</li>
          <li v-for="w in eligibility.wallets" :key="w.id" class="px-6 py-3 flex items-center justify-between">
            <div>
              <p class="text-sm font-bold text-slate-700">{{ w.name }}</p>
              <p class="text-xs text-slate-400">{{ w.code }}</p>
            </div>
            <button @click="unassignWallet(w.id)" class="p-2 rounded-xl text-slate-400 hover:bg-red-50 hover:text-red-600 transition">
              <Trash2 class="w-4 h-4" />
            </button>
          </li>
        </ul>
      </section>

      <p class="text-xs text-slate-400 italic text-center pt-2">
        {{ t('benefits.group_note') }}
      </p>
    </template>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { Trash2 } from 'lucide-vue-next'
import {
  employeeBenefitApi,
  benefitCreditApi,
  benefitFoodApi,
  benefitWalletApi,
  type BenefitCredit,
  type BenefitFood,
  type BenefitWallet,
  type EmployeeBenefits,
} from '@/modules/benefits/services/benefitsApi'
import { useApiError } from '@/shared/composables/useApiError'
import { useConfirm } from '@/stores/confirmStore'
import { useI18n } from '@/shared/composables/useI18n'
import Typeahead, { type TypeaheadOption } from '@/shared/components/Typeahead.vue'

const { showError } = useApiError()
const confirm = useConfirm()
const { t } = useI18n()

const employeeIdInput = ref('')
const activeEmployeeId = ref('')
const loading = ref(false)

const eligibility = ref<EmployeeBenefits>({ credits: [], foods: [], wallets: [] })

// Pools of all configs — used to populate the "assign" dropdowns, minus
// whatever is already assigned to the current employee.
const allCredits = ref<BenefitCredit[]>([])
const allFoods = ref<BenefitFood[]>([])
const allWallets = ref<BenefitWallet[]>([])

const selectedCreditId = ref('')
const selectedFoodId = ref('')
const selectedWalletId = ref('')

const availableCredits = computed(() => {
  const assigned = new Set(eligibility.value.credits.map((c) => c.id))
  return allCredits.value.filter((c) => !assigned.has(c.id))
})
const availableFoods = computed(() => {
  const assigned = new Set(eligibility.value.foods.map((f) => f.id))
  return allFoods.value.filter((f) => !assigned.has(f.id))
})
const availableWallets = computed(() => {
  const assigned = new Set(eligibility.value.wallets.map((w) => w.id))
  return allWallets.value.filter((w) => !assigned.has(w.id))
})

// Map each "available" list into Typeahead's `TypeaheadOption` shape.
// `code` goes in hint so the primary label reads as the human name.
const creditOptions = computed<TypeaheadOption[]>(() =>
  availableCredits.value.map((c) => ({ value: c.id, label: c.name, hint: c.code })),
)
const foodOptions = computed<TypeaheadOption[]>(() =>
  availableFoods.value.map((f) => ({ value: f.id, label: f.name, hint: f.code })),
)
const walletOptions = computed<TypeaheadOption[]>(() =>
  availableWallets.value.map((w) => ({ value: w.id, label: w.name, hint: w.code })),
)

async function loadEmployeeBenefits() {
  if (!employeeIdInput.value) return
  loading.value = true
  try {
    const [benefits, creditsRes, foodsRes, walletsRes] = await Promise.all([
      employeeBenefitApi.getAll(employeeIdInput.value),
      benefitCreditApi.list({ page: 1, limit: 200 }),
      benefitFoodApi.list({ page: 1, limit: 200 }),
      benefitWalletApi.list({ page: 1, limit: 200 }),
    ])
    eligibility.value = benefits
    allCredits.value = creditsRes.data
    allFoods.value = foodsRes.data
    allWallets.value = walletsRes.data
    activeEmployeeId.value = employeeIdInput.value
  } catch (err) {
    showError(err)
  } finally {
    loading.value = false
  }
}

async function assignCredit() {
  if (!selectedCreditId.value || !activeEmployeeId.value) return
  try {
    await employeeBenefitApi.assignCredit(activeEmployeeId.value, selectedCreditId.value)
    selectedCreditId.value = ''
    await loadEmployeeBenefits()
  } catch (err) { showError(err) }
}

async function unassignCredit(creditId: string) {
  if (!(await confirm({ message: t('benefits.confirm_remove_credit'), variant: 'warning', confirmLabel: t('benefits.action_remove') }))) return
  try {
    await employeeBenefitApi.unassignCredit(activeEmployeeId.value, creditId)
    await loadEmployeeBenefits()
  } catch (err) { showError(err) }
}

async function assignFood() {
  if (!selectedFoodId.value || !activeEmployeeId.value) return
  try {
    await employeeBenefitApi.assignFood(activeEmployeeId.value, selectedFoodId.value)
    selectedFoodId.value = ''
    await loadEmployeeBenefits()
  } catch (err) { showError(err) }
}

async function unassignFood(foodId: string) {
  if (!(await confirm({ message: t('benefits.confirm_remove_food'), variant: 'warning', confirmLabel: t('benefits.action_remove') }))) return
  try {
    await employeeBenefitApi.unassignFood(activeEmployeeId.value, foodId)
    await loadEmployeeBenefits()
  } catch (err) { showError(err) }
}

async function assignWallet() {
  if (!selectedWalletId.value || !activeEmployeeId.value) return
  try {
    await employeeBenefitApi.assignWallet(activeEmployeeId.value, selectedWalletId.value)
    selectedWalletId.value = ''
    await loadEmployeeBenefits()
  } catch (err) { showError(err) }
}

async function unassignWallet(walletId: string) {
  if (!(await confirm({ message: t('benefits.confirm_remove_wallet'), variant: 'warning', confirmLabel: t('benefits.action_remove') }))) return
  try {
    await employeeBenefitApi.unassignWallet(activeEmployeeId.value, walletId)
    await loadEmployeeBenefits()
  } catch (err) { showError(err) }
}
</script>
