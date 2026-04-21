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
      :create-label="t('entity.upos.create')"
      @update:search="onSearch"
      @update:page="onPage"
      @create="openCreate"
      @edit="openEdit"
      @remove="onRemove"
    >
      <template #cell-status="{ value }">
        <StatusBadge :status="String(value)" />
      </template>
      <template #cell-createdAt="{ value }">
        {{ formatDate(value) }}
      </template>
    </DataTable>

    <FormDrawer v-model="drawerOpen" :title="editing ? t('entity.upos.edit') : t('entity.upos.create')">
      <FormField v-model="form.code" :label="t('field.code_upos')" required placeholder="UPOS001" :error="errors.code" />
      <FormField v-model="form.name" :label="t('field.name_th')" required placeholder="บริษัท ..." :error="errors.name" />
      <FormField v-model="form.nameEn" :label="t('field.name_en')" placeholder="Company name" />
      <FormField v-model="form.taxId" :label="t('field.tax_id')" placeholder="1234567890123" />
      <FormField v-model="form.contactPerson" :label="t('field.contact_person')" placeholder="ชื่อผู้ประสานงาน" />
      <FormField v-model="form.timezone" :label="t('field.timezone')" placeholder="Asia/Bangkok" />
      <FormField v-model="form.logoUrl" :label="t('field.logo_url')" placeholder="https://..." />

      <!-- Legacy-POS integration credentials. Required on create so the sync
           job (`UposUtils.syncUpos`) can pull master data from the legacy
           system. On edit, leave password empty to keep the stored value. -->
      <div class="pt-4 border-t border-slate-200/60">
        <h4 class="text-xs font-black uppercase tracking-widest text-slate-500 mb-3">
          {{ t('field.integration_section', 'Legacy POS Integration') }}
        </h4>
        <FormField
          v-model="form.apiUrl"
          :label="t('field.api_url', 'API URL')"
          :required="!editing"
          placeholder="https://legacy-pos.example.com"
          :error="errors.apiUrl"
          :hint="t('hint.api_url', 'Endpoint ของ legacy POS ใช้ sync ข้อมูลต้นทาง')"
        />
        <FormField
          v-model="form.username"
          :label="t('field.username', 'ชื่อผู้ใช้')"
          :required="!editing"
          placeholder="sync-user"
          :error="errors.username"
        />
        <FormField
          v-model="form.password"
          :label="t('field.password', 'รหัสผ่าน')"
          :required="!editing"
          type="password"
          :placeholder="editing ? t('hint.password_unchanged', 'เว้นว่างหากไม่เปลี่ยน') : '••••••••'"
          :error="errors.password"
        />
      </div>

      <FormField
        v-model="form.status"
        :label="t('field.status')"
        type="select"
        :options="[
          { value: 'active', label: 'ใช้งาน' },
          { value: 'inactive', label: 'ปิด' },
          { value: 'pending', label: 'รออนุมัติ' },
          { value: 'suspended', label: 'ระงับ' },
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
import { uposApi, type Upos } from '@/services/centerApi'
import { useApiError } from '@/shared/composables/useApiError'
import { ApiError } from '@/shared/utils/ApiError'
import { useConfirm } from '@/stores/confirmStore'
import { useI18n } from '@/shared/composables/useI18n'

const { showError } = useApiError()
const confirm = useConfirm()
const { t } = useI18n()

// Columns are computed so headers retranslate when the user flips locale.
const columns = computed<DataTableColumn[]>(() => [
  { key: 'code', label: t('column.code') },
  { key: 'name', label: t('column.name') },
  { key: 'nameEn', label: t('column.name_en') },
  { key: 'contactPerson', label: t('column.name', 'ผู้ติดต่อ') /* TODO: add contact-person key */ },
  { key: 'status', label: t('column.status'), align: 'center' },
  { key: 'createdAt', label: t('column.created_at') },
])

const rows = ref<Upos[]>([])
const total = ref(0)
const page = ref(1)
const limit = ref(20)
const search = ref('')
const loading = ref(false)

const drawerOpen = ref(false)
const editing = ref<Upos | null>(null)
const saving = ref(false)

interface UposForm {
  code: string
  name: string
  nameEn?: string
  taxId?: string
  contactPerson?: string
  timezone?: string
  logoUrl?: string
  status: string
  // Legacy-POS integration — required on create, optional on edit
  apiUrl?: string
  username?: string
  password?: string
}

const emptyForm = (): UposForm => ({
  code: '',
  name: '',
  nameEn: '',
  taxId: '',
  contactPerson: '',
  timezone: 'Asia/Bangkok',
  logoUrl: '',
  status: 'active',
  apiUrl: '',
  username: '',
  password: '',
})

const form = reactive<UposForm>(emptyForm())
const errors = reactive<Record<string, string>>({})

async function load() {
  loading.value = true
  try {
    const res = await uposApi.list({ page: page.value, limit: limit.value, search: search.value || undefined })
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
  // debounce-on-keystroke not implemented; form uses enter-to-filter via raw binding
  load()
}

function onPage(value: number) {
  page.value = value
  load()
}

function openCreate() {
  editing.value = null
  Object.assign(form, emptyForm())
  clearErrors()
  drawerOpen.value = true
}

function openEdit(row: Upos) {
  editing.value = row
  Object.assign(form, {
    code: row.code,
    name: row.name,
    nameEn: row.nameEn ?? '',
    taxId: row.taxId ?? '',
    contactPerson: row.contactPerson ?? '',
    timezone: row.timezone ?? '',
    logoUrl: row.logoUrl ?? '',
    status: row.status,
    // Integration credentials — GET responses strip `username`/`password`
    // (select:false). `apiUrl` is safe to show; leave password empty so the
    // admin only sends a new value when explicitly replacing it.
    apiUrl: (row as Upos & { apiUrl?: string }).apiUrl ?? '',
    username: '',
    password: '',
  })
  clearErrors()
  drawerOpen.value = true
}

function clearErrors() {
  Object.keys(errors).forEach((k) => delete errors[k])
}

function setErrorsFromApiError(err: ApiError) {
  if (err.details && typeof err.details === 'object') {
    clearErrors()
    Object.entries(err.details as Record<string, string>).forEach(([k, v]) => (errors[k] = v))
  }
}

async function onSave() {
  saving.value = true
  clearErrors()
  try {
    if (editing.value) {
      // On edit, drop empty integration fields so "leave blank = keep existing"
      // semantics work (empty string would otherwise overwrite stored creds).
      const patch: Record<string, unknown> = { ...form }
      for (const k of ['apiUrl', 'username', 'password'] as const) {
        if (!patch[k]) delete patch[k]
      }
      await uposApi.update(editing.value.id, patch as Partial<Upos>)
    } else {
      await uposApi.create(form)
    }
    drawerOpen.value = false
    await load()
  } catch (err) {
    if (err instanceof ApiError && err.code === 'VALIDATION_ERROR') {
      setErrorsFromApiError(err)
    } else {
      showError(err)
    }
  } finally {
    saving.value = false
  }
}

async function onRemove(row: Upos) {
  if (!(await confirm({ title: t('entity.upos.delete_title'), message: `${t('delete.confirm_message')} "${row.name}"`, variant: 'danger', confirmLabel: t('common.delete') }))) return
  try {
    await uposApi.remove(row.id)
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

onMounted(load)
</script>
