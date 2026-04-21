<template>
  <div class="max-w-7xl mx-auto space-y-6">
    <!-- Phase E.1 (ADR-007): read-only transaction ledger. -->
    <div>
      <h1 class="text-2xl font-black tracking-tight text-slate-900">ประวัติการทำรายการ</h1>
      <p class="mt-1 text-sm text-slate-500">อ่าน benefit_usages — ledger หลักของการใช้ benefit</p>
    </div>

    <!-- Filters -->
    <div class="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm grid grid-cols-2 md:grid-cols-5 gap-3">
      <div>
        <label class="text-xs font-black uppercase tracking-widest text-slate-500">Employee</label>
        <input v-model="filters.employeeId" placeholder="employeeNo" class="mt-1 w-full px-3 py-2 rounded-xl border border-slate-200 text-sm" />
      </div>
      <div>
        <label class="text-xs font-black uppercase tracking-widest text-slate-500">Type</label>
        <select v-model="filters.benefitType" class="mt-1 w-full px-3 py-2 rounded-xl border border-slate-200 text-sm">
          <option value="">ทั้งหมด</option>
          <option value="CREDIT">CREDIT</option>
          <option value="FOOD">FOOD</option>
          <option value="WALLET">WALLET</option>
        </select>
      </div>
      <div>
        <label class="text-xs font-black uppercase tracking-widest text-slate-500">จาก</label>
        <input v-model="filters.from" type="date" class="mt-1 w-full px-3 py-2 rounded-xl border border-slate-200 text-sm" />
      </div>
      <div>
        <label class="text-xs font-black uppercase tracking-widest text-slate-500">ถึง</label>
        <input v-model="filters.to" type="date" class="mt-1 w-full px-3 py-2 rounded-xl border border-slate-200 text-sm" />
      </div>
      <div class="flex items-end">
        <button @click="load" class="w-full px-3 py-2 rounded-xl text-xs font-black uppercase tracking-widest bg-indigo-600 text-white hover:bg-indigo-700">ค้นหา</button>
      </div>
    </div>

    <!-- Results -->
    <div class="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm">
      <div v-if="loading" class="text-sm text-slate-400 text-center py-8">กำลังโหลด...</div>
      <div v-else-if="rows.length === 0" class="text-sm text-slate-400 text-center py-8">ไม่พบรายการ</div>
      <table v-else class="w-full text-sm">
        <thead class="text-xs font-black uppercase tracking-widest text-slate-500 border-b border-slate-200">
          <tr>
            <th class="px-3 py-2 text-left">วันที่</th>
            <th class="px-3 py-2 text-left">UPOS</th>
            <th class="px-3 py-2 text-left">Employee</th>
            <th class="px-3 py-2 text-left">Type</th>
            <th class="px-3 py-2 text-right">Amount</th>
            <th class="px-3 py-2 text-left">Reference</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="row in rows" :key="row.id" class="border-b border-slate-100 hover:bg-slate-50">
            <td class="px-3 py-2 text-xs text-slate-600">{{ formatDate(row.usedAt) }}</td>
            <td class="px-3 py-2 font-mono">{{ row.uposCode }}</td>
            <td class="px-3 py-2 font-mono">{{ row.employeeId }}</td>
            <td class="px-3 py-2">
              <span :class="typeClass(row.benefitType)">{{ row.benefitType }}</span>
            </td>
            <td class="px-3 py-2 text-right">{{ row.amount ?? '-' }}</td>
            <td class="px-3 py-2 text-xs text-slate-500">{{ row.referenceId ?? '-' }}</td>
          </tr>
        </tbody>
      </table>

      <div v-if="total > limit" class="flex justify-between items-center mt-3 text-xs text-slate-500">
        <span>{{ total }} รายการ · หน้า {{ page }} / {{ Math.ceil(total / limit) }}</span>
        <div class="flex gap-2">
          <button :disabled="page === 1" @click="page--; load()" class="px-2 py-1 rounded-lg bg-slate-100 disabled:opacity-50">←</button>
          <button :disabled="page * limit >= total" @click="page++; load()" class="px-2 py-1 rounded-lg bg-slate-100 disabled:opacity-50">→</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import { benefitUsageApi, type BenefitUsageRecord } from '@/modules/benefits/services/benefitsApi'
import { useApiError } from '@/shared/composables/useApiError'

const { showError } = useApiError()

const rows = ref<BenefitUsageRecord[]>([])
const total = ref(0)
const page = ref(1)
const limit = ref(20)
const loading = ref(false)

const filters = reactive({
  employeeId: '',
  benefitType: '' as '' | 'CREDIT' | 'FOOD' | 'WALLET',
  from: '',
  to: '',
})

async function load() {
  loading.value = true
  try {
    const res = await benefitUsageApi.list({
      page: page.value,
      limit: limit.value,
      employeeId: filters.employeeId || undefined,
      benefitType: filters.benefitType || undefined,
      from: filters.from ? new Date(filters.from).toISOString() : undefined,
      to: filters.to ? new Date(`${filters.to}T23:59:59`).toISOString() : undefined,
    })
    rows.value = res.data
    total.value = res.total
  } catch (err) {
    showError(err)
  } finally {
    loading.value = false
  }
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleString('th-TH', { dateStyle: 'short', timeStyle: 'short' })
}

function typeClass(t: string): string {
  if (t === 'CREDIT') return 'inline-block px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-700 text-xs font-black'
  if (t === 'FOOD') return 'inline-block px-2 py-0.5 rounded-full bg-rose-100 text-rose-700 text-xs font-black'
  return 'inline-block px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 text-xs font-black'
}

onMounted(load)
</script>
