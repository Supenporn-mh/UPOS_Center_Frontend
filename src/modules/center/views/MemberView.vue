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
      :create-label="t('entity.member.create')"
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

    <FormDrawer v-model="drawerOpen" :title="editing ? t('entity.member.edit') : t('entity.member.create')">
      <FormField v-model="form.code" :label="t('field.code_member')" required placeholder="MEM001" :error="errors.code" />

      <div v-if="!editing" class="mb-4 p-4 rounded-2xl bg-slate-50 border border-slate-200/60">
        <p class="text-xs font-black uppercase tracking-widest text-slate-500 mb-2">{{ t('member.account_block_title') }}</p>
        <p class="text-xs text-slate-400 mb-3">{{ t('member.account_block_note') }}</p>
        <FormField v-model="form.username" :label="t('field.username')" required placeholder="member01" :error="errors.username" />
        <FormField v-model="form.password" :label="t('field.password')" type="password" required :error="errors.password" />
        <FormField v-model="form.apiKey" :label="t('field.api_key')" :placeholder="t('hint.api_key_example')" />
      </div>

      <FormField v-model="form.firstName" :label="t('field.first_name')" placeholder="สมชาย" :error="errors.firstName" :hint="t('hint.name_split')" />
      <FormField v-model="form.lastName" :label="t('field.last_name')" placeholder="ใจดี" :error="errors.lastName" />
      <FormField v-model="form.nameTh" :label="t('field.name_combined')" placeholder="สมชาย ใจดี" :hint="t('hint.name_combined_alt')" />
      <FormField v-model="form.nameEn" :label="t('field.name_en')" placeholder="Somchai Jaidee" />
      <FormField v-model="form.email" :label="t('field.email')" type="email" placeholder="member@example.com" />
      <FormField v-model="form.phone" :label="t('field.phone')" type="tel" placeholder="08x-xxx-xxxx" />
      <FormField
        v-model="form.uposId"
        :label="t('field.org')"
        type="select"
        required
        :options="uposOptions.map(u => ({ value: u.id, label: u.name }))"
        :error="errors.uposId"
      />
      <label class="block mb-4">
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
      </label>
      <FormField
        v-if="editing"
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
import { memberApi, uposApi, branchApi, type Member, type Upos, type Branch, type CreateMemberBody } from '@/services/centerApi'
import { useApiError } from '@/shared/composables/useApiError'
import { ApiError } from '@/shared/utils/ApiError'
import { useConfirm } from '@/stores/confirmStore'
import { useI18n } from '@/shared/composables/useI18n'
import { usePlatformRole } from '@/shared/composables/usePlatformRole'
import Typeahead, { type TypeaheadOption } from '@/shared/components/Typeahead.vue'

const { showError } = useApiError()
const confirm = useConfirm()
const { t } = useI18n()
const isPlatformRole = usePlatformRole()

const columns = computed<DataTableColumn[]>(() => [
  { key: 'code', label: t('column.code') },
  { key: 'firstName', label: t('column.name') },
  { key: 'lastName', label: t('column.name_en', 'นามสกุล') /* reuse slot */ },
  { key: 'phone', label: t('column.phone') },
  { key: 'status', label: t('column.status'), align: 'center' },
])

const rows = ref<Member[]>([])
const total = ref(0)
const page = ref(1)
const limit = ref(20)
const search = ref('')
const filterUposId = ref('')
const loading = ref(false)
const uposOptions = ref<Upos[]>([])
const branchOptions = ref<Branch[]>([])

const drawerOpen = ref(false)
const editing = ref<Member | null>(null)
const saving = ref(false)

// Backend supports dual-accept: (firstName + lastName) OR nameTh (split on last
// whitespace). FE exposes all three fields so power users can choose either.
interface MemberForm {
  username: string
  password: string
  apiKey?: string
  code: string
  firstName?: string
  lastName?: string
  nameTh?: string
  nameEn?: string
  phone?: string
  email?: string
  uposId: string
  branchId: string
  status?: string
}

const emptyForm = (): MemberForm => ({
  username: '',
  password: '',
  apiKey: '',
  code: '',
  firstName: '',
  lastName: '',
  nameTh: '',
  nameEn: '',
  phone: '',
  email: '',
  uposId: '',
  branchId: '',
  status: 'active',
})

const form = reactive<MemberForm>(emptyForm())
const errors = reactive<Record<string, string>>({})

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
    const res = await memberApi.list({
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

function openEdit(row: Member) {
  editing.value = row
  Object.assign(form, {
    username: '', // not used on edit — member-side update doesn't touch User fields
    password: '',
    apiKey: '',
    code: row.code,
    firstName: row.firstName,
    lastName: row.lastName,
    nameTh: row.nameTh ?? '',
    nameEn: row.nameEn ?? '',
    phone: row.phone ?? '',
    email: row.email ?? '',
    uposId: row.uposId,
    branchId: row.branchId,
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
      // Update only Member-side fields — username/password rotations happen
      // through the Admin screen (backend has no inline password update yet)
      const { username: _u, password: _p, apiKey: _k, ...body } = form
      void _u; void _p; void _k
      await memberApi.update(editing.value.id, body)
    } else {
      const body: CreateMemberBody = {
        username: form.username,
        password: form.password,
        apiKey: form.apiKey || undefined,
        code: form.code,
        firstName: form.firstName || undefined,
        lastName: form.lastName || undefined,
        nameTh: form.nameTh || undefined,
        nameEn: form.nameEn || undefined,
        phone: form.phone || undefined,
        email: form.email || undefined,
        uposId: form.uposId,
        branchId: form.branchId,
      }
      await memberApi.create(body)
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

async function onRemove(row: Member) {
  if (!(await confirm({ title: t('entity.member.delete_title'), message: `${t('delete.confirm_message')} "${row.firstName} ${row.lastName}"`, detail: t('delete.detail.member_card'), variant: 'danger', confirmLabel: t('common.delete') }))) return
  try {
    await memberApi.remove(row.id)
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
