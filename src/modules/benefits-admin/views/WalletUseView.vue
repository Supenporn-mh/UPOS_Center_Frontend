<template>
  <div class="max-w-4xl mx-auto space-y-6">
    <!-- Employee + upos picker -->
    <section class="bg-white rounded-3xl border border-slate-200/60 shadow-sm p-6 space-y-4">
      <h3 class="text-sm font-black uppercase tracking-widest text-slate-700">{{ t('wallet_use.title') }}</h3>
      <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label class="block text-xs font-black uppercase tracking-widest text-slate-500 mb-1.5">uposCode</label>
          <input
            v-model="uposCode"
            type="text"
            placeholder="UPOS001"
            class="w-full px-4 py-2.5 text-sm rounded-2xl bg-slate-50 border border-slate-200/80 focus:outline-none focus:ring-2 focus:ring-indigo-400/40 focus:bg-white transition"
          />
        </div>
        <div>
          <label class="block text-xs font-black uppercase tracking-widest text-slate-500 mb-1.5">employeeId</label>
          <input
            v-model="employeeId"
            @keydown.enter="loadEligibility"
            type="text"
            placeholder="employeeId"
            class="w-full px-4 py-2.5 text-sm rounded-2xl bg-slate-50 border border-slate-200/80 focus:outline-none focus:ring-2 focus:ring-indigo-400/40 focus:bg-white transition"
          />
        </div>
      </div>
      <button
        @click="loadEligibility"
        :disabled="!uposCode || !employeeId || loading"
        class="w-full md:w-auto px-5 py-2.5 rounded-2xl text-sm font-black uppercase tracking-widest bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-60 transition"
      >
        {{ loading ? t('common.loading') + '...' : t('wallet_use.fetch_eligibility') }}
      </button>
      <p class="text-xs text-slate-400">
        {{ t('wallet_use.or_logic_note') }}
      </p>
    </section>

    <!-- Eligibility display + use batch -->
    <template v-if="eligibility">
      <!-- Credits -->
      <section v-if="eligibility.credits.length" class="bg-white rounded-3xl border border-slate-200/60 shadow-sm overflow-hidden">
        <header class="px-6 py-4 border-b border-slate-100">
          <h3 class="text-sm font-black uppercase tracking-widest text-slate-700">
            {{ t('wallet_use.section_credits') }} ({{ eligibility.credits.length }})
          </h3>
        </header>
        <ul class="divide-y divide-slate-100">
          <li v-for="c in eligibility.credits" :key="c.id" class="px-6 py-3 flex items-center gap-3">
            <label class="flex items-center gap-2 cursor-pointer flex-1">
              <input type="checkbox" :checked="selected.has(c.id)" @change="toggleSelect(c.id)" class="w-4 h-4 rounded" />
              <div>
                <p class="text-sm font-bold text-slate-700">{{ c.name }}</p>
                <p class="text-xs text-slate-400">
                  {{ c.code }} · {{ t('wallet_use.remaining') }} <strong>{{ (c as { remaining?: number }).remaining ?? '?' }}</strong>
                  · {{ t('wallet_use.cycle_end') }} {{ formatDate((c as { cycleEnd?: string }).cycleEnd) }}
                </p>
              </div>
            </label>
            <input
              v-if="selected.has(c.id)"
              v-model.number="amounts[c.id]"
              type="number"
              :placeholder="t('wallet_use.amount_placeholder')"
              class="w-32 px-3 py-2 text-sm rounded-xl bg-slate-50 border border-slate-200/80 focus:outline-none focus:ring-2 focus:ring-indigo-400/40"
            />
          </li>
        </ul>
      </section>

      <!-- Foods -->
      <section v-if="eligibility.foods.length" class="bg-white rounded-3xl border border-slate-200/60 shadow-sm overflow-hidden">
        <header class="px-6 py-4 border-b border-slate-100">
          <h3 class="text-sm font-black uppercase tracking-widest text-slate-700">
            {{ t('wallet_use.section_foods') }} ({{ eligibility.foods.length }})
          </h3>
        </header>
        <ul class="divide-y divide-slate-100">
          <li v-for="f in eligibility.foods" :key="f.id" class="px-6 py-3 flex items-center gap-3">
            <label class="flex items-center gap-2 cursor-pointer flex-1">
              <input type="checkbox" :checked="selected.has(f.id)" @change="toggleSelect(f.id)" class="w-4 h-4 rounded" />
              <div>
                <p class="text-sm font-bold text-slate-700">{{ f.name }}</p>
                <p class="text-xs text-slate-400">
                  {{ f.code }} · {{ t('wallet_use.remaining') }} <strong>{{ (f as { remaining?: number }).remaining ?? '?' }}</strong>
                  · {{ t('wallet_use.next_reset') }} {{ formatDate((f as { nextResetAt?: string }).nextResetAt) }}
                </p>
              </div>
            </label>
          </li>
        </ul>
      </section>

      <!-- Wallets -->
      <section v-if="eligibility.wallets.length" class="bg-white rounded-3xl border border-slate-200/60 shadow-sm overflow-hidden">
        <header class="px-6 py-4 border-b border-slate-100">
          <h3 class="text-sm font-black uppercase tracking-widest text-slate-700">
            {{ t('wallet_use.section_wallets') }} ({{ eligibility.wallets.length }})
          </h3>
        </header>
        <ul class="divide-y divide-slate-100">
          <li v-for="w in eligibility.wallets" :key="w.id" class="px-6 py-3 flex items-center gap-3">
            <label class="flex items-center gap-2 cursor-pointer flex-1">
              <input type="checkbox" :checked="selected.has(w.id)" @change="toggleSelect(w.id)" class="w-4 h-4 rounded" />
              <div>
                <p class="text-sm font-bold text-slate-700">{{ w.name }}</p>
                <p class="text-xs text-slate-400">
                  {{ w.code }} · {{ t('wallet_use.balance') }} <strong>฿{{ ((w as { balance?: number }).balance ?? 0).toLocaleString() }}</strong>
                </p>
              </div>
            </label>
            <input
              v-if="selected.has(w.id)"
              v-model.number="amounts[w.id]"
              type="number"
              :placeholder="t('wallet_use.amount_money_placeholder')"
              class="w-32 px-3 py-2 text-sm rounded-xl bg-slate-50 border border-slate-200/80 focus:outline-none focus:ring-2 focus:ring-indigo-400/40"
            />
          </li>
        </ul>
      </section>

      <!-- Empty state -->
      <div v-if="!eligibility.credits.length && !eligibility.foods.length && !eligibility.wallets.length" class="bg-white rounded-3xl border border-slate-200/60 shadow-sm p-8 text-center text-slate-400 italic">
        {{ t('wallet_use.no_eligibility') }}
      </div>

      <!-- Use batch action -->
      <section v-if="selected.size" class="bg-white rounded-3xl border border-indigo-200 shadow-sm p-6 flex flex-col gap-3">
        <div class="flex items-center justify-between">
          <p class="text-sm font-bold text-slate-700">{{ t('wallet_use.selected_count') }} {{ selected.size }} {{ t('wallet_use.items_unit') }}</p>
          <button @click="clearSelection" class="text-xs text-slate-500 hover:text-slate-700">{{ t('wallet_use.clear_selection') }}</button>
        </div>
        <input
          v-model="referenceId"
          type="text"
          :placeholder="t('wallet_use.reference_placeholder')"
          class="w-full px-4 py-2.5 text-sm rounded-2xl bg-slate-50 border border-slate-200/80 focus:outline-none focus:ring-2 focus:ring-indigo-400/40 focus:bg-white transition"
        />
        <button
          :disabled="busy"
          @click="onUseBatch"
          class="w-full px-5 py-3 rounded-2xl text-sm font-black uppercase tracking-widest bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-60 transition flex items-center justify-center gap-2"
        >
          <Zap class="w-4 h-4" />
          {{ busy ? t('wallet_use.processing') : t('wallet_use.use_batch') }}
        </button>
        <p class="text-xs text-amber-700 bg-amber-50 border border-amber-200/60 rounded-xl p-3">
          ⚡ {{ t('wallet_use.tx_note') }}
        </p>
      </section>

      <!-- Last result -->
      <section v-if="lastResult" class="bg-emerald-50 border border-emerald-200 rounded-3xl p-6">
        <p class="text-sm font-bold text-emerald-700 mb-2">✓ {{ t('wallet_use.success') }}</p>
        <pre class="text-xs text-emerald-900 overflow-x-auto">{{ JSON.stringify(lastResult, null, 2) }}</pre>
      </section>
    </template>
  </div>
</template>

<script setup lang="ts">
import { reactive, ref } from 'vue'
import { Zap } from 'lucide-vue-next'
import { benefitApi, type EmployeeEligibility, type UseBatchResult } from '@/modules/benefits/services/benefitsApi'
import { useApiError } from '@/shared/composables/useApiError'
import { useI18n } from '@/shared/composables/useI18n'

const { showError } = useApiError()
const { t } = useI18n()

const uposCode = ref('')
const employeeId = ref('')
const loading = ref(false)
const eligibility = ref<EmployeeEligibility | null>(null)

const selected = ref(new Set<string>())
const amounts = reactive<Record<string, number>>({})
const referenceId = ref('')
const busy = ref(false)
const lastResult = ref<UseBatchResult | null>(null)

async function loadEligibility() {
  loading.value = true
  lastResult.value = null
  try {
    eligibility.value = await benefitApi.getEmployeeEligibility(uposCode.value, employeeId.value)
    // Clear any stale selection from a prior employee
    selected.value.clear()
    Object.keys(amounts).forEach((k) => delete amounts[k])
  } catch (err) {
    showError(err)
  } finally {
    loading.value = false
  }
}

function toggleSelect(id: string) {
  if (selected.value.has(id)) {
    selected.value.delete(id)
    delete amounts[id]
  } else {
    selected.value.add(id)
  }
}

function clearSelection() {
  selected.value.clear()
  Object.keys(amounts).forEach((k) => delete amounts[k])
}

async function onUseBatch() {
  if (!selected.value.size) return
  busy.value = true
  lastResult.value = null
  try {
    const items = Array.from(selected.value).map((id) => ({
      benefitId: id,
      amount: amounts[id] != null && amounts[id] > 0 ? amounts[id] : undefined,
    }))
    lastResult.value = await benefitApi.useBatch({
      uposCode: uposCode.value,
      employeeId: employeeId.value,
      items,
      referenceId: referenceId.value || undefined,
    })
    // Refresh eligibility to reflect the just-consumed amounts
    await loadEligibility()
    clearSelection()
  } catch (err) {
    showError(err)
  } finally {
    busy.value = false
  }
}

function formatDate(value: string | undefined): string {
  if (!value) return '-'
  const d = new Date(value)
  if (isNaN(d.getTime())) return value
  return d.toLocaleDateString('th-TH', { year: 'numeric', month: 'short', day: 'numeric' })
}
</script>
