<template>
  <div class="max-w-7xl mx-auto space-y-6">
    <!-- Phase E.1 (ADR-007): ADM view — employee list scoped to own UPOS + direct benefit assign. -->
    <div class="flex items-start justify-between gap-4">
      <div>
        <h1 class="text-2xl font-black tracking-tight text-slate-900">รายชื่อพนักงาน</h1>
        <p class="mt-1 text-sm text-slate-500">คลิกแถวเพื่อดูรายละเอียด + จัดการสิทธิ์โดยตรง</p>
      </div>
      <button
        :disabled="syncing"
        @click="onSync"
        class="shrink-0 inline-flex items-center gap-2 px-5 py-3 rounded-2xl text-sm font-black bg-white border border-slate-200 hover:bg-slate-50 disabled:opacity-60 transition shadow-sm"
      >
        <RefreshCw :class="['w-4 h-4 text-indigo-600', syncing ? 'animate-spin' : '']" />
        {{ syncing ? 'กำลังซิงก์...' : 'ซิงก์ข้อมูล' }}
      </button>
    </div>

    <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <!-- Left: Employee list -->
      <section class="lg:col-span-1 rounded-3xl border border-slate-200 bg-white p-4 shadow-sm">
        <div class="mb-3">
          <input
            v-model="search"
            @keyup.enter="load"
            placeholder="ค้นหา employeeNo / username / cardNo..."
            class="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
          />
        </div>
        <div v-if="loading" class="text-xs text-slate-400 text-center py-8">กำลังโหลด...</div>
        <ul v-else-if="employees.length > 0" class="space-y-1">
          <li
            v-for="emp in employees"
            :key="emp.id"
            @click="selectEmployee(emp)"
            :class="['px-3 py-2 rounded-xl cursor-pointer text-sm', selected?.id === emp.id ? 'bg-indigo-50 border border-indigo-200' : 'hover:bg-slate-50']"
          >
            <div class="font-black">{{ emp.employeeNo }}</div>
            <div class="text-xs text-slate-500">{{ emp.username }} · {{ emp.branchCode }}</div>
          </li>
        </ul>
        <p v-else class="text-xs text-slate-400 text-center py-8">ไม่พบพนักงาน</p>
        <div v-if="total > limit" class="flex justify-between items-center mt-3 text-xs text-slate-500">
          <span>หน้า {{ page }} / {{ Math.ceil(total / limit) }}</span>
          <div class="flex gap-2">
            <button :disabled="page === 1" @click="page--; load()" class="px-2 py-1 rounded-lg bg-slate-100 disabled:opacity-50">←</button>
            <button :disabled="page * limit >= total" @click="page++; load()" class="px-2 py-1 rounded-lg bg-slate-100 disabled:opacity-50">→</button>
          </div>
        </div>
      </section>

      <!-- Right: Detail panel -->
      <section class="lg:col-span-2 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
        <div v-if="!selected" class="text-sm text-slate-400 text-center py-12">เลือกพนักงานจากซ้ายเพื่อดูรายละเอียด</div>
        <div v-else-if="detailLoading" class="text-sm text-slate-400 text-center py-12">กำลังโหลด...</div>
        <div v-else-if="detail" class="space-y-6">
          <header>
            <h2 class="text-xl font-black">{{ detail.employee.employeeNo }} — {{ detail.employee.username }}</h2>
            <div class="text-xs text-slate-500 mt-1">
              UPOS {{ detail.employee.uposCode }} · สาขา {{ detail.employee.branchCode }} · {{ detail.employee.role }}
            </div>
          </header>

          <section>
            <h3 class="text-xs font-black uppercase tracking-widest text-slate-500 mb-2">สิทธิ์ที่ได้รับ (direct)</h3>
            <div class="grid grid-cols-3 gap-3 text-sm">
              <div class="rounded-xl bg-indigo-50 p-3">
                <div class="text-xs text-slate-500">Credit</div>
                <div class="text-lg font-black text-indigo-600">{{ detail.employee.credit?.length ?? 0 }}</div>
              </div>
              <div class="rounded-xl bg-rose-50 p-3">
                <div class="text-xs text-slate-500">Food</div>
                <div class="text-lg font-black text-rose-600">{{ detail.employee.food?.length ?? 0 }}</div>
              </div>
              <div class="rounded-xl bg-emerald-50 p-3">
                <div class="text-xs text-slate-500">Wallet</div>
                <div class="text-lg font-black text-emerald-600">{{ detail.employee.wallet?.length ?? 0 }}</div>
              </div>
            </div>
            <p class="mt-3 text-xs text-slate-500">
              การ assign/unassign สิทธิ์โดยตรง → ใช้หน้า <router-link to="/admin/employee-benefit" class="text-indigo-600 font-black">Employee Benefit</router-link> ใน BENEFITS ADMIN
            </p>
          </section>

          <section>
            <h3 class="text-xs font-black uppercase tracking-widest text-slate-500 mb-2">กลุ่ม ({{ detail.groups.length }})</h3>
            <ul v-if="detail.groups.length > 0" class="space-y-1">
              <li v-for="g in detail.groups" :key="g.id" class="text-sm rounded-xl bg-slate-50 px-3 py-2">
                <span v-if="g.group" class="flex items-center gap-2">
                  <span class="font-black text-slate-900">{{ g.group.name }}</span>
                  <span class="text-xs text-slate-500 font-mono">({{ g.group.code }})</span>
                </span>
                <span v-else class="text-xs text-slate-400 italic">Group not found (orphaned ref: {{ g.groupId }})</span>
              </li>
            </ul>
            <p v-else class="text-xs text-slate-400">ไม่ได้อยู่กลุ่มใด — จัดการผ่านหน้า <router-link to="/benefits/employee-groups" class="text-indigo-600 font-black">กลุ่มพนักงาน</router-link></p>
          </section>
        </div>
      </section>
    </div>
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { RefreshCw } from 'lucide-vue-next'
import { employeeApi, syncApi, type Employee, type EmployeeDetailResponse } from '@/modules/benefits/services/benefitsApi'
import { useApiError } from '@/shared/composables/useApiError'
import { useToastStore } from '@/stores/toastStore'

const { showError } = useApiError()
const toast = useToastStore()

const employees = ref<Employee[]>([])
const total = ref(0)
const page = ref(1)
const limit = ref(20)
const search = ref('')
const loading = ref(false)

const selected = ref<Employee | null>(null)
const detail = ref<EmployeeDetailResponse | null>(null)
const detailLoading = ref(false)
const syncing = ref(false)

async function onSync() {
  syncing.value = true
  try {
    const res = await syncApi.trigger()
    const c = res.counts
    toast.push('success', `ซิงก์สำเร็จ — UPOS ${c.upos}, สาขา ${c.branches}, พนักงาน ${c.members}`)
    page.value = 1
    await load()
  } catch (err) {
    showError(err)
  } finally {
    syncing.value = false
  }
}

async function load() {
  loading.value = true
  try {
    const res = await employeeApi.list({ page: page.value, limit: limit.value, search: search.value || undefined })
    employees.value = res.data
    total.value = res.total
  } catch (err) {
    showError(err)
  } finally {
    loading.value = false
  }
}

async function selectEmployee(emp: Employee) {
  selected.value = emp
  detailLoading.value = true
  try {
    detail.value = await employeeApi.getByNo(emp.employeeNo)
  } catch (err) {
    showError(err)
  } finally {
    detailLoading.value = false
  }
}

onMounted(load)
</script>
