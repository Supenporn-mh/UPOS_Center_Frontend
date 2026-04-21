<template>
  <div class="w-full">
    <div class="overflow-x-auto bg-white rounded-2xl shadow-sm border border-gray-100">
      <table class="w-full text-sm text-left">
        <thead class="text-[11px] text-gray-400 bg-white border-b border-gray-100 uppercase font-bold tracking-widest">
          <tr>
            <th
              v-for="col in columns"
              :key="col.key"
              class="px-6 py-5 whitespace-nowrap"
              :class="[
                col.align === 'center' ? 'text-center' : col.align === 'right' ? 'text-right' : 'text-left',
                col.sortable ? 'cursor-pointer select-none hover:text-gray-600 transition-colors' : ''
              ]"
              @click="col.sortable && $emit('sort', col.key)"
            >
              <span class="inline-flex items-center gap-1.5">
                {{ col.label }}
                <span v-if="col.sortable" class="inline-flex flex-col leading-none">
                  <ph-caret-up :size="10" weight="bold" :class="sortKey === col.key && sortOrder === 'asc' ? 'text-primary-main' : 'text-gray-300'" />
                  <ph-caret-down :size="10" weight="bold" class="-mt-0.5" :class="sortKey === col.key && sortOrder === 'desc' ? 'text-primary-main' : 'text-gray-300'" />
                </span>
              </span>
            </th>
          </tr>
        </thead>
        <tbody class="text-gray-700 font-medium">
          <tr v-if="loading" class="border-b last:border-b-0">
            <td :colspan="columns.length" class="px-4 py-8 text-center text-gray-400">
              <ph-spinner :size="24" class="animate-spin mx-auto mb-2 text-primary-main" />
              กำลังโหลดข้อมูล...
            </td>
          </tr>
          <tr v-else-if="!data || data.length === 0" class="border-b last:border-b-0">
            <td :colspan="columns.length" class="px-4 py-8 text-center text-gray-500">
              ไม่พบข้อมูลโปรโมชัน
            </td>
          </tr>
          <tr 
            v-else 
            v-for="(row, rIndex) in data" 
            :key="row.id || rIndex" 
            class="border-b border-gray-50 hover:bg-blue-50/40 transition-colors last:border-b-0"
          >
            <td 
              v-for="col in columns" 
              :key="col.key" 
              class="px-6 py-4"
              :class="col.align === 'center' ? 'text-center' : col.align === 'right' ? 'text-right' : 'text-left'"
            >
              <slot :name="`cell-${col.key}`" :row="row" :index="rIndex">
                <span>{{ row[col.key] !== undefined && row[col.key] !== null ? row[col.key] : '-' }}</span>
              </slot>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<script setup lang="ts">
interface TableColumn {
  key: string
  label: string
  align?: 'left' | 'center' | 'right'
  sortable?: boolean
}

defineProps<{
  columns: TableColumn[]
  data?: Record<string, any>[]
  loading?: boolean
  sortKey?: string
  sortOrder?: 'asc' | 'desc' | ''
}>()

defineEmits<{
  sort: [key: string]
}>()
</script>
