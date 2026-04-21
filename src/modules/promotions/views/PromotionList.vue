<template>
  <div class="flex flex-col w-full h-full pb-10 relative">
    <!-- Action Bar -->
    <div class="flex flex-col sm:flex-row justify-end items-start sm:items-center mb-6 gap-4 bg-white p-5 rounded-[20px] shadow-sm border border-gray-100 shadow-primary-main/5">
      <div class="flex items-center w-full sm:w-auto">
        <div class="relative w-full sm:w-80">
          <ph-magnifying-glass class="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" :size="18" weight="bold" />
          <input 
            type="text"
            v-model="searchQuery"
            placeholder="ค้นหาโปรโมชัน..."
            class="w-full bg-gray-50 border border-transparent rounded-xl pl-11 pr-4 py-3 outline-none focus:bg-white focus:border-primary-main shadow-inner transition-all text-sm font-medium text-gray-900 placeholder-gray-400"
          />
        </div>
        <!-- bg-indigo-600 hover:bg-indigo-700 text-white px-8 py-4 rounded-xl font-medium uppercase tracking-widest text-sm shadow-2xl shadow-indigo-500/20 transition-all hover:scale-105 active:scale-95 flex items-center gap-3 -->
        <button @click="router.push('/promotions/create')" class="ml-4 bg-indigo-600 hover:bg-indigo-700 text-white px-5 py-3 rounded-xl flex items-center gap-2 font-semibold transition-all shadow-lg shadow-primary-main/20 active:scale-95 text-xs uppercase tracking-widest whitespace-nowrap">
          <ph-plus :size="16" weight="bold" />
          เพิ่มโปรโมชัน
        </button>
      </div>
    </div>
    
    <!-- Table Display -->
    <BaseTable
      :columns="tableColumns"
      :data="filteredPromotions"
      :loading="isLoading"
      :sort-key="sortKey"
      :sort-order="sortOrder"
      @sort="handleSort"
    >
      <!-- Manage Action -->
      <template #cell-actions="{ row }">
        <div class="flex items-center justify-center gap-2">
          <button @click="router.push(`/promotions/${row.id}/edit`)" class="w-8 h-8 flex items-center justify-center text-gray-400 hover:text-primary-main hover:bg-blue-50 bg-gray-50 border border-gray-100 rounded-lg transition-all shadow-sm active:scale-95" title="แก้ไข">
            <ph-pencil-simple :size="16" weight="bold" />
          </button>
          <button @click="toggleStatus(row)" class="w-8 h-8 flex items-center justify-center transition-all bg-gray-50 border border-gray-100 rounded-lg shadow-sm active:scale-95"
            :class="row.status ? 'text-gray-400 hover:text-red-500 hover:bg-red-50' : 'text-green-500 bg-green-50 border-green-100'"
            :title="row.status ? 'ปิดการใช้งาน' : 'เปิดการใช้งาน'"
          >
            <ph-prohibit v-if="row.status" :size="16" weight="bold" />
            <ph-check-circle v-else :size="16" weight="bold" />
          </button>
        </div>
      </template>

      <!-- Formatting -->
      <template #cell-seq="{ index }">
        <span class="font-semibold text-gray-900">{{ index + 1 }}</span>
      </template>
      <template #cell-promo_code="{ row }">
        <code class="bg-gray-100 text-gray-600 px-2 py-1 rounded-md text-[10px] font-bold">{{ row.promo_code || row.code || 'N/A' }}</code>
      </template>
      <template #cell-name="{ row }">
        <span class="font-semibold text-primary-dark">{{ row.name }}</span>
      </template>
      <template #cell-eligibility="{ row }">
        <span v-if="row.eligibility === 'ALL'" class="bg-blue-50 text-blue-600 px-2.5 py-1 rounded-md text-[10px] font-bold border border-blue-100 italic">ทุกคน</span>
        <span v-else-if="row.eligibility === 'MEM'" class="bg-amber-50 text-amber-600 px-2.5 py-1 rounded-md text-[10px] font-bold border border-amber-100 italic">สมาชิก</span>
        <span v-else class="bg-gray-50 text-gray-600 px-2.5 py-1 rounded-md text-[10px] font-bold border border-gray-100 italic">ทั่วไป</span>
      </template>
      <template #cell-promo_type="{ row }">
        <span class="bg-indigo-600/10 text-primary-main text-[10px] uppercase font-bold tracking-wider px-2.5 py-1 rounded-md border border-primary-main/20 shadow-sm" v-if="row.promo_type === 'DIS'">ส่วนลด</span>
        <span class="bg-teal-50 text-teal-700 text-[10px] uppercase font-bold tracking-wider px-2.5 py-1 rounded-md border border-teal-100 shadow-sm" v-else-if="row.promo_type === 'SPE'">แลกซื้อ</span>
        <span class="bg-fuchsia-50 text-fuchsia-700 text-[10px] uppercase font-bold tracking-wider px-2.5 py-1 rounded-md border border-fuchsia-100 shadow-sm" v-else-if="row.promo_type === 'FRG'">ของแถม</span>
        <span v-else class="bg-gray-50 text-gray-500 text-[10px] uppercase font-bold px-2.5 py-1 rounded-md border border-gray-200">{{row.promo_type}}</span>
      </template>
      <template #cell-quota_usage="{ row }">
        <div class="flex flex-col items-center">
          <span class="text-[11px] font-bold text-gray-700">{{ row.used_count || 0 }} / {{ row.quota || '∞' }}</span>
          <div class="w-16 h-1 bg-gray-100 rounded-full mt-1 overflow-hidden">
            <div class="h-full bg-indigo-600" :style="{ width: row.quota ? (Math.min((row.used_count || 0) / row.quota * 100, 100)) + '%' : '0%' }"></div>
          </div>
        </div>
      </template>
      <template #cell-date_range="{ row }">
         <span class="text-[11px] font-semibold text-gray-600 block leading-tight">{{ formatDate(row.start_datetime) }} <br> <span class="text-gray-400">ถึง</span> {{ formatDate(row.end_datetime, true) }}</span>
      </template>
      <template #cell-time_range="{ row }">
         <span class="text-[11px] font-bold text-gray-500 whitespace-nowrap">{{ row.startTime }} - {{ row.endTime, true }}</span>
      </template>
      <template #cell-status_badge="{ row }">
         <div class="flex items-center justify-center">
            <span v-if="row.status" class="flex items-center gap-1.5 bg-green-50 text-green-600 px-2.5 py-1 rounded-md text-[10px] font-bold border border-green-100 uppercase tracking-widest"><span class="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse"></span> เปิดใช้งาน</span>
            <span v-else class="flex items-center gap-1.5 bg-gray-50 text-gray-500 px-2.5 py-1 rounded-md text-[10px] font-bold border border-gray-100 uppercase tracking-widest"><span class="w-1.5 h-1.5 rounded-full bg-gray-400"></span> ปิดใช้งาน</span>
         </div>
      </template>

      <template #cell-is_recommended="{ row }">
        <div class="flex items-center justify-center">
          <button 
            @click="toggleRecommended(row)"
            class="relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-primary-main focus:ring-offset-2"
            :class="row.is_recommended ? 'bg-indigo-600' : 'bg-gray-200'"
          >
            <span 
              aria-hidden="true" 
              class="pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out"
              :class="row.is_recommended ? 'translate-x-4' : 'translate-x-0'"
            ></span>
          </button>
        </div>
      </template>
      
    </BaseTable>
    
    <!-- Pagination Mockup -->
    <div class="flex flex-col sm:flex-row justify-between items-center mt-6 text-[13px] font-medium text-gray-500 gap-4 bg-transparent px-2 pb-10">
      <div class="flex items-center gap-4 text-xs font-semibold">
        <div>ทั้งหมด <span class="text-gray-900 mx-1">{{ totalItems || promotionsData.length }}</span> รายการ</div>
        <div class="w-[1px] h-4 bg-gray-200"></div>
        <div class="flex items-center gap-3">
          <span class="text-gray-400">แสดงผล</span>
          <div class="relative">
            <select 
              class="appearance-none bg-[#111827] text-white font-semibold text-xs rounded-full py-2.5 pl-5 pr-10 outline-none cursor-pointer shadow-md tracking-wider border border-transparent focus:ring-2 focus:ring-primary-main/20 transition-all"
              v-model="limit"
            >
              <option :value="10">10 รายการ</option>
              <option :value="20">20 รายการ</option>
              <option :value="50">50 รายการ</option>
            </select>
            <ph-caret-down :size="12" weight="bold" class="absolute right-4 top-1/2 -translate-y-1/2 text-white/80 pointer-events-none" />
          </div>
        </div>
      </div>
      
      <div class="flex items-center gap-1">
        <button @click="goToPage(currentPage - 1)" :disabled="currentPage <= 1" class="w-8 h-8 rounded-full text-gray-300 hover:text-gray-600 transition-colors flex items-center justify-center disabled:opacity-50"><ph-caret-left weight="bold" /></button>
        <button
          v-for="page in totalPages" :key="page"
          @click="goToPage(page)"
          class="w-8 h-8 rounded-full font-bold flex items-center justify-center text-xs transition-all"
          :class="page === currentPage ? 'bg-[#111827] text-white shadow-md' : 'text-gray-600 hover:bg-gray-100'"
        >{{ page }}</button>
        <button @click="goToPage(currentPage + 1)" :disabled="currentPage >= totalPages" class="w-8 h-8 rounded-full text-gray-400 hover:text-gray-600 transition-colors flex items-center justify-center disabled:opacity-50"><ph-caret-right weight="bold" /></button>
      </div>
    </div>

    <!-- Legacy BaseConfirm + BaseToast template refs removed in Phase G.5.
         Global Toaster + ConfirmDialog (mounted in App.vue) handle these now. -->
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, watch } from 'vue'
import { useRouter } from 'vue-router'
import { getPromotions, togglePromotionStatus, togglePromotionRecommended } from '../services/promotionService'
import { useGlobalUtils } from '../composables/useGlobalUtils'
import BaseTable from '../components/ui/BaseTable.vue'
import type { Promotion } from '../types'

const { showToast, confirm } = useGlobalUtils()
const router = useRouter()
const limit = ref(10)
const searchQuery = ref('')
const isLoading = ref(false)
const sortKey = ref('')
const sortOrder = ref<'asc' | 'desc' | ''>('')

const handleSort = (key: string) => {
  if (sortKey.value === key) {
    sortOrder.value = sortOrder.value === 'asc' ? 'desc' : sortOrder.value === 'desc' ? '' : 'asc'
    if (!sortOrder.value) sortKey.value = ''
  } else {
    sortKey.value = key
    sortOrder.value = 'asc'
  }
  fetchPromotions()
}

const tableColumns = [
  { key: 'seq', label: 'ลำดับ', align: 'center' as const },
  { key: 'promo_code', label: 'รหัสโปรโมชัน', align: 'center' as const, sortable: true },
  { key: 'name', label: 'ชื่อโปรโมชัน', align: 'left' as const, sortable: true },
  { key: 'date_range', label: 'วันที่เริ่ม - วันที่สิ้นสุด', align: 'center' as const },
  { key: 'time_range', label: 'เวลาที่เริ่ม - เวลาที่สิ้นสุด', align: 'center' as const },
  { key: 'eligibility', label: 'สิทธิ', align: 'center' as const },
  { key: 'promo_type', label: 'ประเภท', align: 'center' as const },
  { key: 'quota_usage', label: 'โควต้า', align: 'center' as const },
  { key: 'status_badge', label: 'สถานะ', align: 'center' as const },
  { key: 'is_recommended', label: 'โปรโมชันแนะนำ', align: 'center' as const },
  { key: 'actions', label: 'จัดการ', align: 'center' as const },
]

const promotionsData = ref<Promotion[]>([])
const totalItems = ref(0)
const currentPage = ref(1)
const totalPages = ref(1)

const fetchPromotions = async () => {
  isLoading.value = true
  try {
    const result = await getPromotions({
      page: currentPage.value,
      pageSize: limit.value,
      search: searchQuery.value,
      sortBy: sortKey.value || undefined,
      sortOrder: sortOrder.value || undefined,
    })

    promotionsData.value = result.data || []
    totalItems.value = result.total || 0
    currentPage.value = result.page || 1
    totalPages.value = result.totalPages || 1
  } finally {
    isLoading.value = false
  }
}

const goToPage = (page: number) => {
  if (page < 1 || page > totalPages.value) return
  currentPage.value = page
  fetchPromotions()
}

watch(limit, () => {
  currentPage.value = 1
  fetchPromotions()
})

watch(searchQuery, (val) => {
  currentPage.value = 1
  if (val.length >= 3 || val.length === 0) {
    fetchPromotions()
  }
})

onMounted(() => {
  fetchPromotions()
})

const toggleStatus = async (row: Record<string, any>) => {
  if (row.status) {
    const ok = await confirm({
      title: 'ปิดการใช้งานโปรโมชัน?',
      message: `คุณต้องการปิดการใช้งาน "${row.name}" ใช่หรือไม่? ลูกค้าจะไม่สามารถใช้สิทธิ์นี้ได้ชั่วคราว`,
      type: 'warning'
    })
    if (!ok) return
  }

  try {
    await togglePromotionStatus(row.id)
    row.status = !row.status
    showToast(`${row.status ? 'เปิด' : 'ปิด'}การใช้งาน ${row.name} สำเร็จ`)
  } catch (e) {
    showToast('เกิดข้อผิดพลาด', 'error')
  }
}

const toggleRecommended = async (row: Record<string, any>) => {
  try {
    await togglePromotionRecommended(row.id)
    row.is_recommended = !row.is_recommended
    showToast(`${row.is_recommended ? 'ตั้งเป็น' : 'ยกเลิก'}โปรโมชันแนะนำ ${row.name} สำเร็จ`)
  } catch (e) {
    showToast('เกิดข้อผิดพลาด', 'error')
  }
}

const filteredPromotions = computed(() => promotionsData.value)

const formatDate = (isoStr: string, isEnd = false) => {
  if (!isoStr) return isEnd ? '31/12/26' : '01/03/26'
  const d = new Date(isoStr)
  return d.toLocaleDateString('th-TH', { day: '2-digit', month: '2-digit', year: '2-digit' })
}

const formatTime = (isoStr: string, isEnd = false) => {
  if (!isoStr) return isEnd ? '23:59' : '00:01'
  const d = new Date(isoStr)
  return d.toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' })
}
</script>
