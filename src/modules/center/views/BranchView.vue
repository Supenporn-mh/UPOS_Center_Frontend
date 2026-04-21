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
      :create-label="t('entity.branch.create')"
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
      <template #cell-createdAt="{ value }">
        {{ formatDate(value) }}
      </template>
    </DataTable>

    <FormDrawer v-model="drawerOpen" :title="editing ? t('entity.branch.edit') : t('entity.branch.create')">
      <FormField v-model="form.code" :label="t('field.code_branch')" required placeholder="BR001" :error="errors.code" />
      <FormField v-model="form.name" :label="t('field.name_branch_th')" required placeholder="สาขา..." :error="errors.name" />
      <FormField v-model="form.nameEn" :label="t('field.name_branch_en')" placeholder="Branch name" />
      <FormField v-model="form.uposCode" :label="t('field.code_upos')" required placeholder="UPOS001" :error="errors.uposCode" :hint="t('hint.upos_code_ref')" />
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
          <button
            @click="drawerOpen = false"
            class="px-5 py-2.5 rounded-2xl text-sm font-black uppercase tracking-widest text-slate-500 hover:bg-slate-200 transition"
          >{{ t('common.cancel') }}</button>
          <button
            :disabled="saving"
            @click="onSave"
            class="px-5 py-2.5 rounded-2xl text-sm font-black uppercase tracking-widest bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-60 transition"
          >
            {{ saving ? t('common.saving') : editing ? t('common.save') : t('common.create') }}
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
import { branchApi, uposApi, type Branch, type Upos } from '@/services/centerApi'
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
  { key: 'uposCode', label: t('column.org') },
  { key: 'status', label: t('column.status'), align: 'center' },
  { key: 'createdAt', label: t('column.created_at') },
])

const rows = ref<Branch[]>([])
const total = ref(0)
const page = ref(1)
const limit = ref(20)
const search = ref('')
const filterUposId = ref('')
const loading = ref(false)

const uposOptions = ref<Upos[]>([])

const drawerOpen = ref(false)
const editing = ref<Branch | null>(null)
const saving = ref(false)

interface BranchForm {
  code: string
  name: string
  nameEn?: string
  uposCode: string
  status: string
}

const emptyForm = (): BranchForm => ({
  code: '',
  name: '',
  nameEn: '',
  uposCode: '',
  status: 'active',
})

const form = reactive<BranchForm>(emptyForm())
const errors = reactive<Record<string, string>>({})

async function loadUposOptions() {
  try {
    // Preload a sizeable first page so the dropdown covers most dev orgs.
    // A search-typeahead can replace this when org count grows.
    const res = await uposApi.list({ page: 1, limit: 100 })
    uposOptions.value = res.data
  } catch {
    // silent — user can still filter by typing uposCode in the form
  }
}

async function load() {
  loading.value = true
  try {
    const res = await branchApi.list({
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

function onSearch(value: string) {
  search.value = value
  page.value = 1
  load()
}

function onPage(value: number) {
  page.value = value
  load()
}

function onFilterChange() {
  page.value = 1
  load()
}

function openCreate() {
  editing.value = null
  Object.assign(form, emptyForm())
  clearErrors()
  drawerOpen.value = true
}

function openEdit(row: Branch) {
  editing.value = row
  Object.assign(form, {
    code: row.code,
    name: row.name,
    nameEn: row.nameEn ?? '',
    uposCode: row.uposCode,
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
      await branchApi.update(editing.value.id, form)
    } else {
      await branchApi.create(form)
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

async function onRemove(row: Branch) {
  if (!(await confirm({ title: t('entity.branch.delete_title'), message: `${t('delete.confirm_message')} "${row.name}"`, variant: 'danger', confirmLabel: t('common.delete') }))) return
  try {
    await branchApi.remove(row.id)
    await load()
  } catch (err) {
    showError(err)
  }
}

function formatDate(value: unknown): string {
  if (!value) return '-'
  const d = new Date(String(value))
  if (isNaN(d.getTime())) return String(value)
  return d.toLocaleDateString('th-TH', { year: 'numeric', month: 'short', day: 'numeric' })
}

onMounted(() => {
  loadUposOptions()
  load()
})
</script>
