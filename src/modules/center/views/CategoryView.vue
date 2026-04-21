<template>
  <div class="max-w-7xl mx-auto space-y-6">
    <DataTable
      :columns="columns"
      :rows="rows"
      :total="total"
      :page="page"
      :limit="limit"
      :loading="loading"
      :search="search"
      :create-label="t('entity.category.create')"
      @update:search="onSearch"
      @update:page="onPage"
      @create="openCreate"
      @edit="openEdit"
      @remove="onRemove"
    >
      <template #filters>
        <select
          v-if="isPlatformRole"
          v-model="filterUposId"
          @change="onFilterChange"
          class="px-4 py-2.5 text-sm rounded-2xl bg-slate-50 border border-slate-200/80 focus:outline-none focus:ring-2 focus:ring-indigo-400/40 focus:bg-white transition"
        >
          <option value="">{{ t('filter.all_org') }}</option>
          <option v-for="u in uposOptions" :key="u.id" :value="u.id">{{ u.name }}</option>
        </select>
      </template>
      <template #cell-status="{ value }">
        <StatusBadge :status="String(value)" />
      </template>
    </DataTable>

    <FormDrawer v-model="drawerOpen" :title="editing ? t('entity.category.edit') : t('entity.category.create')">
      <FormField
        v-model="form.uposId"
        :label="t('field.org')"
        type="select"
        required
        :options="uposOptions.map(u => ({ value: u.id, label: u.name }))"
        :error="errors.uposId"
      />
      <FormField v-model="form.code" :label="t('field.code_category')" required placeholder="CAT001" :error="errors.code" :hint="t('hint.code_unique_org')" />
      <FormField v-model="form.name" :label="t('field.name_th')" required placeholder="อาหารจานหลัก" :error="errors.name" />
      <FormField v-model="form.nameEn" :label="t('field.name_en')" placeholder="Main dishes" />
      <FormField v-model="form.imageUrl" :label="t('field.image_url')" placeholder="https://..." />
      <FormField v-model.number="form.sortOrder" :label="t('field.sort_order')" type="number" placeholder="0" />
      <FormField
        v-model="form.status"
        :label="t('field.status')"
        type="select"
        :options="[
          { value: 'active', label: 'ใช้งาน' },
          { value: 'inactive', label: 'ปิด' },
        ]"
      />

      <template #footer>
        <div class="flex justify-end gap-2">
          <button @click="drawerOpen = false" class="px-5 py-2.5 rounded-2xl text-sm font-black uppercase tracking-widest text-slate-500 hover:bg-slate-200 transition">ยกเลิก</button>
          <button :disabled="saving" @click="onSave" class="px-5 py-2.5 rounded-2xl text-sm font-black uppercase tracking-widest bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-60 transition">
            {{ saving ? 'กำลังบันทึก...' : editing ? 'บันทึก' : 'สร้าง' }}
          </button>
        </div>
      </template>
    </FormDrawer>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import DataTable, { type DataTableColumn } from '../components/DataTable.vue'
import FormDrawer from '../components/FormDrawer.vue'
import FormField from '../components/FormField.vue'
import StatusBadge from '../components/StatusBadge.vue'
import { categoryApi, uposApi, type Category, type Upos } from '@/services/centerApi'
import { useApiError } from '@/shared/composables/useApiError'
import { ApiError } from '@/shared/utils/ApiError'
import { useConfirm } from '@/stores/confirmStore'
import { useI18n } from '@/shared/composables/useI18n'
import { usePlatformRole } from '@/shared/composables/usePlatformRole'

const { showError } = useApiError()
const confirm = useConfirm()
const { t } = useI18n()
const isPlatformRole = usePlatformRole()

const columns = computed<DataTableColumn[]>(() => [
  { key: 'code', label: t('column.code') },
  { key: 'name', label: t('column.name') },
  { key: 'nameEn', label: t('column.name_en') },
  { key: 'sortOrder', label: t('column.sort_order'), align: 'center' },
  { key: 'status', label: t('column.status'), align: 'center' },
])

const rows = ref<Category[]>([])
const total = ref(0)
const page = ref(1)
const limit = ref(20)
const search = ref('')
const filterUposId = ref('')
const loading = ref(false)
const uposOptions = ref<Upos[]>([])

const drawerOpen = ref(false)
const editing = ref<Category | null>(null)
const saving = ref(false)

interface CategoryForm {
  uposId: string
  code: string
  name: string
  nameEn?: string
  imageUrl?: string
  sortOrder: number
  status: string
}

const emptyForm = (): CategoryForm => ({
  uposId: '',
  code: '',
  name: '',
  nameEn: '',
  imageUrl: '',
  sortOrder: 0,
  status: 'active',
})

const form = reactive<CategoryForm>(emptyForm())
const errors = reactive<Record<string, string>>({})

async function loadUposOptions() {
  try {
    const res = await uposApi.list({ page: 1, limit: 100 })
    uposOptions.value = res.data
  } catch {
    // silent — form can still be filled via direct uposCode if needed
  }
}

async function load() {
  loading.value = true
  try {
    const res = await categoryApi.list({
      page: page.value,
      limit: limit.value,
      search: search.value || undefined,
      uposId: filterUposId.value || undefined,
    })
    rows.value = res.data
    total.value = res.total
  } catch (err) {
    showError(err)
  } finally {
    loading.value = false
  }
}

function onSearch(v: string) { search.value = v; page.value = 1; load() }
function onPage(v: number) { page.value = v; load() }
function onFilterChange() { page.value = 1; load() }

function openCreate() {
  editing.value = null
  Object.assign(form, emptyForm())
  // Default to the currently filtered org if one is selected
  form.uposId = filterUposId.value || uposOptions.value[0]?.id || ''
  clearErrors()
  drawerOpen.value = true
}

function openEdit(row: Category) {
  editing.value = row
  Object.assign(form, {
    uposId: row.uposId,
    code: row.code,
    name: row.name,
    nameEn: row.nameEn ?? '',
    imageUrl: row.imageUrl ?? '',
    sortOrder: row.sortOrder ?? 0,
    status: row.status,
  })
  clearErrors()
  drawerOpen.value = true
}

function clearErrors() {
  Object.keys(errors).forEach((k) => delete errors[k])
}

async function onSave() {
  saving.value = true
  clearErrors()
  try {
    if (editing.value) {
      await categoryApi.update(editing.value.id, form)
    } else {
      await categoryApi.create(form)
    }
    drawerOpen.value = false
    await load()
  } catch (err) {
    if (err instanceof ApiError && err.code === 'VALIDATION_ERROR' && err.details && typeof err.details === 'object') {
      Object.entries(err.details as Record<string, string>).forEach(([k, v]) => (errors[k] = v))
    } else {
      showError(err)
    }
  } finally {
    saving.value = false
  }
}

async function onRemove(row: Category) {
  if (!(await confirm({ title: t('entity.category.delete_title'), message: `${t('delete.confirm_message')} "${row.name}"`, detail: t('delete.detail.category_products'), variant: 'danger', confirmLabel: t('common.delete') }))) return
  try {
    await categoryApi.remove(row.id)
    await load()
  } catch (err) {
    showError(err)
  }
}

onMounted(() => {
  loadUposOptions()
  load()
})
</script>
