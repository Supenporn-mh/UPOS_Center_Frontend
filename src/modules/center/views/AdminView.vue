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
      :create-label="t('entity.admin.create')"
      @update:search="onSearch"
      @update:page="onPage"
      @create="openCreate"
      @edit="openEdit"
      @remove="onRemove"
    >
      <template #filters>
        <select
          v-model="filterUposId"
          @change="onFilterChange"
          class="px-4 py-2.5 text-sm rounded-2xl bg-slate-50 border border-slate-200/80 focus:outline-none focus:ring-2 focus:ring-indigo-400/40 focus:bg-white transition"
        >
          <option value="">{{ t('filter.all_org') }}</option>
          <option v-for="u in uposOptions" :key="u.id" :value="u.id">{{ u.name }}</option>
        </select>
      </template>
      <template #cell-role="{ value }">
        <span class="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-indigo-50 text-indigo-700">
          {{ value }}
        </span>
      </template>
      <template #cell-status="{ value }">
        <StatusBadge :status="String(value)" />
      </template>
    </DataTable>

    <FormDrawer v-model="drawerOpen" :title="editing ? t('entity.admin.edit') : t('entity.admin.create')">
      <FormField v-model="form.username" :label="t('field.username')" required placeholder="admin01" :error="errors.username" />
      <FormField
        v-if="!editing"
        v-model="form.password"
        :label="t('field.password')"
        type="password"
        required
        :error="errors.password"
        :hint="t('hint.password_create_only')"
      />
      <FormField v-model="form.nameTh" :label="t('field.name_th')" required placeholder="สมชาย ใจดี" :error="errors.nameTh" />
      <FormField v-model="form.nameEn" :label="t('field.name_en')" placeholder="Somchai Jaidee" />
      <FormField
        v-model="form.role"
        :label="t('field.role')"
        type="select"
        required
        :options="ROLE_OPTIONS"
        :error="errors.role"
        :hint="t('hint.admin_role_scope')"
      />
      <FormField
        v-if="needsUpos"
        v-model="form.uposId"
        :label="t('field.org')"
        type="select"
        required
        :options="uposOptions.map(u => ({ value: u.id, label: u.name }))"
        :error="errors.uposId"
      />
      <label v-if="needsBranch" class="block mb-4">
        <span class="block text-xs font-black uppercase tracking-widest text-slate-500 mb-1.5">
          {{ t('field.branch') }} <span class="text-red-500">*</span>
        </span>
        <Typeahead
          v-model="form.branchId"
          :options="formBranchTypeaheadOptions"
          placeholder="ค้นหาสาขา..."
          :empty-hint="t('hint.no_branch_in_org')"
        />
        <span v-if="errors.branchId" class="block mt-1 text-xs text-red-500">{{ errors.branchId }}</span>
        <span v-else class="block mt-1 text-xs text-slate-400">{{ t('hint.branch_in_selected_org') }}</span>
      </label>
      <FormField v-model="form.email" :label="t('field.email')" type="email" placeholder="user@example.com" />
      <FormField v-model="form.phone" :label="t('field.phone')" type="tel" placeholder="08x-xxx-xxxx" />
      <FormField
        v-if="editing"
        v-model="form.status"
        :label="t('field.status')"
        type="select"
        :options="[
          { value: 'active', label: 'ใช้งาน' },
          { value: 'inactive', label: 'ปิด' },
          { value: 'suspended', label: 'ระงับ' },
        ]"
      />

      <template #footer>
        <div class="flex justify-end gap-2">
          <button @click="drawerOpen = false" class="px-5 py-2.5 rounded-2xl text-sm font-black uppercase tracking-widest text-slate-500 hover:bg-slate-200 transition">{{ t('common.cancel') }}</button>
          <button :disabled="saving" @click="onSave" class="px-5 py-2.5 rounded-2xl text-sm font-black uppercase tracking-widest bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-60 transition">
            {{ saving ? t('common.saving') : editing ? t('common.save') : t('common.create') }}
          </button>
        </div>
      </template>
    </FormDrawer>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from 'vue'
import DataTable, { type DataTableColumn } from '../components/DataTable.vue'
import FormDrawer from '../components/FormDrawer.vue'
import FormField from '../components/FormField.vue'
import StatusBadge from '../components/StatusBadge.vue'
import { adminApi, uposApi, branchApi, type Admin, type Upos, type Branch, type CreateAdminBody } from '@/services/centerApi'
import type { UserRole } from '@/shared/types/api'
import { useApiError } from '@/shared/composables/useApiError'
import { ApiError } from '@/shared/utils/ApiError'
import { useConfirm } from '@/stores/confirmStore'
import { useI18n } from '@/shared/composables/useI18n'
import Typeahead, { type TypeaheadOption } from '@/shared/components/Typeahead.vue'

const { showError } = useApiError()
const confirm = useConfirm()
const { t } = useI18n()

// Phase E.7 (2026-04-20): multi-role unlock — backend AdminController.create now
// accepts role from body + validates against Role enum. Platform roles (SUP/SYS)
// skip org scoping (no uposId/branchId/Member); org-scoped roles require branchId
// + auto-create Member.
const ROLE_OPTIONS: Array<{ value: UserRole; label: string }> = [
  { value: 'SUP', label: 'SUP — Super Admin' },
  { value: 'SYS', label: 'SYS — System' },
  { value: 'ADM', label: 'ADM — Admin (org)' },
  { value: 'ADB', label: 'ADB — Admin (branch)' },
  { value: 'KTC', label: 'KTC — Kitchen' },
  { value: 'CSH', label: 'CSH — Cashier' },
  { value: 'MEM', label: 'MEM — Member' },
]

const columns = computed<DataTableColumn[]>(() => [
  { key: 'username', label: t('column.username') },
  { key: 'nameTh', label: t('column.name') },
  { key: 'email', label: t('column.email') },
  { key: 'role', label: t('column.role'), align: 'center' },
  { key: 'status', label: t('column.status'), align: 'center' },
])

const rows = ref<Admin[]>([])
const total = ref(0)
const page = ref(1)
const limit = ref(20)
const search = ref('')
const filterUposId = ref('')
const loading = ref(false)
const uposOptions = ref<Upos[]>([])
const branchOptions = ref<Branch[]>([])

const drawerOpen = ref(false)
const editing = ref<Admin | null>(null)
const saving = ref(false)

interface AdminForm {
  username: string
  password: string
  nameTh: string
  nameEn?: string
  role: UserRole
  uposId?: string
  branchId?: string
  email?: string
  phone?: string
  status?: string
}

const emptyForm = (): AdminForm => ({
  username: '',
  password: '',
  nameTh: '',
  nameEn: '',
  role: 'ADM',
  uposId: '',
  branchId: '',
  email: '',
  phone: '',
  status: 'active',
})

const form = reactive<AdminForm>(emptyForm())
const errors = reactive<Record<string, string>>({})

// Role → required scope fields matrix (mirrors backend access-control matrix).
// SUP/SYS are platform-level; everything else (ADM/ADB/KTC/CSH/MEM) is
// org-scoped AND branch-scoped — backend User model has branchId required
// conditionally (exempt SUP/SYS), and AdminController.create's body schema
// declares branchId as mandatory for ADM path.
const needsUpos = computed(() => form.role !== 'SUP' && form.role !== 'SYS')
const needsBranch = computed(() => form.role !== 'SUP' && form.role !== 'SYS')

const formBranchOptions = computed(() => {
  if (!form.uposId) return []
  const uposCode = uposOptions.value.find((u) => u.id === form.uposId)?.code
  return branchOptions.value.filter((b) => b.upos === form.uposId || b.uposCode === uposCode)
})

const formBranchTypeaheadOptions = computed<TypeaheadOption[]>(() =>
  formBranchOptions.value.map((b) => ({ value: b.id, label: b.name, hint: b.code })),
)

watch(() => form.uposId, () => { form.branchId = '' })

async function loadUposOptions() {
  try { uposOptions.value = (await uposApi.list({ page: 1, limit: 100 })).data } catch { /* silent */ }
}

async function loadBranchOptions() {
  try { branchOptions.value = (await branchApi.list({ page: 1, limit: 200 })).data } catch { /* silent */ }
}

async function load() {
  loading.value = true
  try {
    const res = await adminApi.list({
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
  clearErrors()
  drawerOpen.value = true
}

function openEdit(row: Admin) {
  editing.value = row
  Object.assign(form, {
    username: row.username,
    password: '', // never leaked from backend (P0-1 credentials select:false)
    nameTh: row.nameTh,
    nameEn: row.nameEn ?? '',
    role: row.role,
    uposId: row.uposId ?? '',
    branchId: row.branchId ?? '',
    email: row.email ?? '',
    phone: row.phone ?? '',
    status: row.status,
  })
  clearErrors()
  drawerOpen.value = true
}

function clearErrors() { Object.keys(errors).forEach((k) => delete errors[k]) }

async function onSave() {
  saving.value = true
  clearErrors()
  try {
    if (editing.value) {
      const { password: _drop, ...body } = form
      void _drop
      await adminApi.update(editing.value.id, body)
    } else {
      const body: CreateAdminBody = {
        username: form.username,
        password: form.password,
        nameTh: form.nameTh,
        role: form.role,
        uposId: needsUpos.value ? form.uposId : undefined,
        branchId: needsBranch.value ? form.branchId : undefined,
        email: form.email || undefined,
        phone: form.phone || undefined,
        nameEn: form.nameEn || undefined,
      }
      await adminApi.create(body)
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

async function onRemove(row: Admin) {
  if (!(await confirm({ title: t('entity.admin.delete_title'), message: `${t('delete.confirm_message')} "${row.username}"`, variant: 'danger', confirmLabel: t('common.delete') }))) return
  try {
    await adminApi.remove(row.id)
    await load()
  } catch (err) {
    showError(err)
  }
}

onMounted(() => {
  loadUposOptions()
  loadBranchOptions()
  load()
})
</script>
