<template>
  <div class="bg-white rounded-3xl border border-slate-200/60 shadow-sm overflow-hidden">
    <!-- Search + action bar -->
    <div class="px-6 py-4 border-b border-slate-100 flex items-center gap-3">
      <div class="relative flex-1 max-w-md">
        <Search class="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
        <input
          :value="search"
          @input="$emit('update:search', ($event.target as HTMLInputElement).value)"
          type="text"
          :placeholder="t('common.search_placeholder')"
          class="w-full pl-10 pr-4 py-2.5 text-sm rounded-2xl bg-slate-50 border border-slate-200/80 focus:outline-none focus:ring-2 focus:ring-indigo-400/40 focus:bg-white transition"
        />
      </div>
      <slot name="filters" />
      <button
        v-if="$slots.actions || createLabel"
        @click="$emit('create')"
        class="ml-auto bg-indigo-600 text-white px-5 py-2.5 rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-indigo-700 transition flex items-center gap-2 shadow-sm"
      >
        <Plus class="w-4 h-4" />
        {{ createLabel }}
      </button>
      <slot name="actions" />
    </div>

    <!-- Table -->
    <div class="overflow-x-auto">
      <table class="w-full text-sm">
        <thead class="bg-slate-50/60 text-slate-500 text-xs uppercase tracking-wider">
          <tr>
            <th
              v-for="col in columns"
              :key="col.key"
              class="px-6 py-3 text-left font-bold"
              :class="col.align === 'right' ? 'text-right' : col.align === 'center' ? 'text-center' : ''"
            >
              {{ col.label }}
            </th>
            <th v-if="rowActions" class="px-6 py-3 text-right font-bold">{{ t('common.actions') }}</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-slate-100">
          <!-- Loading state: render 5 skeleton rows matching the column grid
               so the page doesn't jump when real data arrives. -->
          <tr v-if="loading" v-for="n in 5" :key="`skel-${n}`">
            <td
              v-for="col in columns"
              :key="col.key"
              class="px-6 py-4"
              :class="col.align === 'right' ? 'text-right' : col.align === 'center' ? 'text-center' : ''"
            >
              <LoadingSkeleton :width="n % 2 === 0 ? '70%' : '90%'" />
            </td>
            <td v-if="rowActions" class="px-6 py-4 text-right">
              <LoadingSkeleton width="60px" />
            </td>
          </tr>
          <tr v-else-if="!rows.length">
            <td :colspan="columns.length + (rowActions ? 1 : 0)" class="px-6 py-10 text-center text-slate-400">
              {{ t('common.no_data') }}
            </td>
          </tr>
          <tr
            v-for="row in rows"
            v-else
            :key="row.id"
            class="hover:bg-slate-50/60 transition"
          >
            <td
              v-for="col in columns"
              :key="col.key"
              class="px-6 py-4 text-slate-700"
              :class="col.align === 'right' ? 'text-right' : col.align === 'center' ? 'text-center' : ''"
            >
              <slot :name="`cell-${col.key}`" :row="row" :value="getValue(row, col.key)">
                {{ getValue(row, col.key) }}
              </slot>
            </td>
            <td v-if="rowActions" class="px-6 py-4 text-right">
              <div class="inline-flex gap-1">
                <button
                  @click="$emit('edit', row)"
                  class="p-2 rounded-xl text-slate-400 hover:bg-indigo-50 hover:text-indigo-600 transition"
                  :title="t('common.edit')"
                >
                  <Pencil class="w-4 h-4" />
                </button>
                <button
                  @click="$emit('remove', row)"
                  class="p-2 rounded-xl text-slate-400 hover:bg-red-50 hover:text-red-600 transition"
                  :title="t('common.delete')"
                >
                  <Trash2 class="w-4 h-4" />
                </button>
              </div>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- Pagination -->
    <div v-if="total > 0" class="px-6 py-4 border-t border-slate-100 flex items-center justify-between text-sm text-slate-500">
      <span>{{ t('table.showing') }} {{ pageStart }}-{{ pageEnd }} {{ t('table.of') }} {{ total }} {{ t('table.items') }}</span>
      <div class="flex gap-1">
        <button
          :disabled="page <= 1"
          @click="$emit('update:page', page - 1)"
          class="px-3 py-1.5 rounded-xl border border-slate-200 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-slate-50 transition"
        >
          {{ t('table.prev') }}
        </button>
        <span class="px-3 py-1.5 text-slate-600">{{ page }} / {{ totalPages }}</span>
        <button
          :disabled="page >= totalPages"
          @click="$emit('update:page', page + 1)"
          class="px-3 py-1.5 rounded-xl border border-slate-200 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-slate-50 transition"
        >
          {{ t('table.next') }}
        </button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts" generic="T extends { id: string }">
import { computed } from 'vue'
import { Search, Plus, Pencil, Trash2 } from 'lucide-vue-next'
import LoadingSkeleton from '@/shared/components/LoadingSkeleton.vue'
import { useI18n } from '@/shared/composables/useI18n'

const { t } = useI18n()

/**
 * Thin reusable data table with built-in search + pagination + row edit/remove
 * actions. Each cell is customizable via a `cell-${key}` slot. Used by every
 * Center admin list view so per-entity code stays ~100 lines.
 */
export interface DataTableColumn {
  key: string
  label: string
  align?: 'left' | 'right' | 'center'
}

const props = withDefaults(
  defineProps<{
    columns: DataTableColumn[]
    rows: T[]
    total: number
    page: number
    limit: number
    loading?: boolean
    search?: string
    createLabel?: string
    rowActions?: boolean
  }>(),
  {
    loading: false,
    search: '',
    createLabel: '',
    rowActions: true,
  },
)

defineEmits<{
  (e: 'update:search', value: string): void
  (e: 'update:page', value: number): void
  (e: 'create'): void
  (e: 'edit', row: T): void
  (e: 'remove', row: T): void
}>()

const totalPages = computed(() => Math.max(1, Math.ceil(props.total / props.limit)))
const pageStart = computed(() => (props.page - 1) * props.limit + 1)
const pageEnd = computed(() => Math.min(props.page * props.limit, props.total))

function getValue(row: T, key: string): unknown {
  // Support dot-path keys like "upos.name" for nested reads
  return key.split('.').reduce<unknown>((acc: any, segment) => acc?.[segment], row)
}
</script>
