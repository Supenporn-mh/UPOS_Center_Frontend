<template>
  <div class="max-w-7xl mx-auto space-y-6">
    <!-- Phase E.6: ADM toggles SUP-assigned benefits on/off for their UPOS +
         sets date window. Cannot edit benefit config (SUP-only). -->
    <div>
      <h1 class="text-2xl font-black tracking-tight text-slate-900">เลือกใช้สวัสดิการ</h1>
      <div class="mt-3 flex items-center gap-3">
        <div v-if="data" class="inline-flex items-center gap-2 px-4 py-2 rounded-2xl bg-indigo-50 border border-indigo-200 text-sm">
          <Building2 class="w-4 h-4 text-indigo-600" />
          <span class="font-black text-indigo-900">[{{ data.uposCode }}]</span>
          <span class="text-indigo-700">{{ data.uposName }}</span>
        </div>
        <span class="text-sm text-slate-500">สิทธิ์ปัจจุบันและการควบคุมสถานะระดับสาขา</span>
      </div>
    </div>

    <!-- Dashboard card -->
    <div class="rounded-3xl bg-slate-900 text-white px-8 py-6 shadow-xl">
      <div class="flex items-start justify-between gap-4">
        <div>
          <div class="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-sky-500/10 border border-sky-400/30 text-xs font-black uppercase tracking-widest text-sky-300">
            <ShieldCheck class="w-3 h-3" />
            SECURITY VERIFIED
          </div>
          <h2 class="mt-3 text-xl font-black">ศูนย์ประสานงานสวัสดิการสาขา</h2>
          <p class="mt-1 text-sm text-slate-300">ตรวจสอบและควบคุมสถานะการเปิดรับสวัสดิการแบบระดับสาขาได้อย่างอิสระ</p>
        </div>
        <div class="flex gap-3 shrink-0">
          <div class="rounded-2xl bg-slate-800/70 px-5 py-3 text-center min-w-[90px]">
            <div class="text-xs text-slate-400 font-black uppercase tracking-widest">ทั้งหมด</div>
            <div class="text-2xl font-black text-white mt-1">{{ data?.summary.total ?? 0 }}</div>
          </div>
          <div class="rounded-2xl bg-slate-800/70 px-5 py-3 text-center min-w-[90px]">
            <div class="text-xs text-slate-400 font-black uppercase tracking-widest">พร้อมใช้</div>
            <div class="text-2xl font-black text-emerald-400 mt-1">{{ data?.summary.active ?? 0 }}</div>
          </div>
        </div>
      </div>
    </div>

    <!-- Benefit cards grid -->
    <div v-if="loading" class="text-center py-12 text-slate-400 text-sm">กำลังโหลด...</div>
    <div v-else-if="!data || data.items.length === 0" class="rounded-3xl border border-dashed border-slate-200 bg-slate-50 p-12 text-center">
      <div class="inline-flex w-14 h-14 rounded-2xl bg-white items-center justify-center mb-3 shadow-sm">
        <Inbox class="w-6 h-6 text-slate-400" />
      </div>
      <p class="text-sm text-slate-500">ยังไม่มีสิทธิ์สวัสดิการที่มอบให้ UPOS นี้</p>
      <p class="mt-1 text-xs text-slate-400">รอ SUP มอบสิทธิ์ใน "การจัดการสาขา" ก่อน</p>
    </div>
    <div v-else class="grid grid-cols-1 md:grid-cols-2 gap-4">
      <div
        v-for="item in data.items"
        :key="`${item.kind}-${item.id}`"
        :class="[
          'rounded-3xl border p-6 transition shadow-sm',
          item.enabled ? 'border-slate-200 bg-white' : 'border-slate-200 bg-slate-50/60',
        ]"
      >
        <!-- Header: icon + name + ID + amount + toggle -->
        <div class="flex items-start gap-4">
          <div
            :class="[
              'w-12 h-12 rounded-2xl flex items-center justify-center shrink-0',
              item.enabled ? 'bg-slate-900 text-white' : 'bg-slate-200 text-slate-400',
            ]"
          >
            <component :is="iconFor(item.kind)" class="w-6 h-6" />
          </div>
          <div class="flex-1 min-w-0">
            <div class="font-black text-slate-900 text-base">{{ item.name }}</div>
            <div class="mt-1 flex items-center gap-2">
              <span class="text-xs text-slate-500 font-mono">ID: {{ item.code }}</span>
              <span v-if="item.maxAmount != null" class="inline-flex items-center px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 text-xs font-black">
                ฿{{ item.maxAmount.toLocaleString() }}
              </span>
            </div>
          </div>
          <button
            type="button"
            @click="onToggle(item)"
            :disabled="savingId === `${item.kind}-${item.id}`"
            :class="[
              'w-14 h-8 rounded-full p-1 transition shrink-0',
              item.enabled ? 'bg-emerald-500' : 'bg-slate-300',
              savingId === `${item.kind}-${item.id}` ? 'opacity-60 cursor-not-allowed' : '',
            ]"
          >
            <div
              :class="[
                'w-6 h-6 rounded-full bg-white shadow transition',
                item.enabled ? 'translate-x-6' : 'translate-x-0',
              ]"
            ></div>
          </button>
        </div>

        <!-- Date inputs -->
        <div class="mt-5 grid grid-cols-2 gap-3">
          <div>
            <label class="text-xs font-black uppercase tracking-widest text-slate-500">มีผลเริ่มต้น</label>
            <input
              type="date"
              :value="toDateInput(item.startDate)"
              @change="onDateChange(item, 'startDate', ($event.target as HTMLInputElement).value)"
              :disabled="!item.enabled"
              class="mt-1.5 w-full px-4 py-2.5 rounded-2xl bg-white border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400 disabled:bg-slate-100 disabled:text-slate-400"
            />
          </div>
          <div>
            <label class="text-xs font-black uppercase tracking-widest text-slate-500">สิ้นสุดสิทธิ์</label>
            <input
              type="date"
              :value="toDateInput(item.endDate)"
              @change="onDateChange(item, 'endDate', ($event.target as HTMLInputElement).value)"
              :disabled="!item.enabled"
              class="mt-1.5 w-full px-4 py-2.5 rounded-2xl bg-white border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400 disabled:bg-slate-100 disabled:text-slate-400"
            />
          </div>
        </div>

        <!-- Status pill -->
        <div
          :class="[
            'mt-4 px-4 py-2.5 rounded-2xl text-xs font-black flex items-center gap-2',
            item.enabled
              ? 'bg-emerald-50 border border-emerald-200 text-emerald-700'
              : 'bg-slate-100 border border-slate-200 text-slate-500',
          ]"
        >
          <CheckCircle2 v-if="item.enabled" class="w-4 h-4" />
          <AlertCircle v-else class="w-4 h-4" />
          {{ item.enabled ? 'เปิดรับสวัสดิการในระบบแล้ว' : 'ระงับการรับสวัสดิการชั่วคราว' }}
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { Building2, ShieldCheck, Inbox, Coffee, Wallet, Car, CheckCircle2, AlertCircle } from 'lucide-vue-next'
import {
  uposBenefitApi,
  type UposBenefitItem,
  type UposBenefitListResponse,
  type BenefitKind,
} from '@/modules/benefits/services/benefitsApi'
import { useApiError } from '@/shared/composables/useApiError'
import { useToastStore } from '@/stores/toastStore'

const { showError } = useApiError()
const toast = useToastStore()

const data = ref<UposBenefitListResponse | null>(null)
const loading = ref(false)
const savingId = ref<string | null>(null)

function iconFor(kind: BenefitKind) {
  if (kind === 'food') return Coffee
  if (kind === 'wallet') return Wallet
  return Car
}

function toDateInput(iso: string | null): string {
  // <input type="date"> expects YYYY-MM-DD
  if (!iso) return ''
  return iso.slice(0, 10)
}

function fromDateInput(v: string): string | null {
  // Empty = cleared; else treat as UTC midnight (backend stores Date)
  if (!v) return null
  return new Date(`${v}T00:00:00.000Z`).toISOString()
}

async function load() {
  loading.value = true
  try {
    data.value = await uposBenefitApi.list()
  } catch (err) {
    showError(err)
  } finally {
    loading.value = false
  }
}

async function onToggle(item: UposBenefitItem) {
  const key = `${item.kind}-${item.id}`
  savingId.value = key
  const next = !item.enabled
  try {
    await uposBenefitApi.upsert(item.kind, item.id, { enabled: next })
    // Update locally to avoid full refetch jitter
    item.enabled = next
    if (data.value) {
      data.value.summary.active = data.value.items.filter((i) => i.enabled).length
    }
    toast.push('success', next ? 'เปิดรับสวัสดิการแล้ว' : 'ระงับการรับสวัสดิการแล้ว')
  } catch (err) {
    showError(err)
  } finally {
    savingId.value = null
  }
}

async function onDateChange(item: UposBenefitItem, field: 'startDate' | 'endDate', value: string) {
  const iso = fromDateInput(value)
  const key = `${item.kind}-${item.id}`
  savingId.value = key
  try {
    await uposBenefitApi.upsert(item.kind, item.id, { [field]: iso } as Record<string, string | null>)
    item[field] = iso
    toast.push('success', 'บันทึกวันที่สำเร็จ')
  } catch (err) {
    showError(err)
  } finally {
    savingId.value = null
  }
}

onMounted(load)
</script>
