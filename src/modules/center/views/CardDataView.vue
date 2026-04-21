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
      :create-label="t('entity.card.create')"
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
      <template #cell-types="{ value }">
        <span class="inline-flex flex-wrap gap-1">
          <span v-for="t in (value as string[])" :key="t" class="px-2 py-0.5 rounded-full text-xs bg-slate-100 text-slate-600">{{ t }}</span>
        </span>
      </template>
      <template #cell-status="{ value }">
        <StatusBadge :status="String(value)" />
      </template>
      <template #cell-expiryDate="{ value }">
        {{ formatDate(value) }}
      </template>
    </DataTable>

    <FormDrawer v-model="drawerOpen" :title="editing ? t('entity.card.edit') : t('entity.card.create')">
      <FormField
        v-model="form.uposId"
        :label="t('field.org')"
        type="select"
        required
        :options="uposOptions.map(u => ({ value: u.id, label: u.name }))"
        :error="errors.uposId"
      />
      <FormField v-model="form.cardNo" :label="t('field.card_no')" required placeholder="CARD-0001" :error="errors.cardNo" :hint="t('hint.card_unique_compound')" />

      <label class="block mb-4">
        <span class="block text-xs font-black uppercase tracking-widest text-slate-500 mb-1.5">
          {{ t('field.card_types') }} <span class="text-red-500">*</span>
        </span>
        <div class="flex flex-wrap gap-2">
          <label
            v-for="opt in CARD_TYPE_OPTIONS"
            :key="opt.value"
            class="inline-flex items-center gap-2 px-4 py-2 rounded-2xl border cursor-pointer transition"
            :class="form.types.includes(opt.value) ? 'bg-indigo-50 border-indigo-300 text-indigo-700' : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'"
          >
            <input
              type="checkbox"
              class="sr-only"
              :checked="form.types.includes(opt.value)"
              @change="toggleType(opt.value)"
            />
            {{ opt.label }}
          </label>
        </div>
        <span v-if="errors.types" class="block mt-1 text-xs text-red-500">{{ errors.types }}</span>
      </label>

      <!-- memberId picker — async typeahead hitting /center/member/list search -->
      <label class="block mb-4">
        <span class="block text-xs font-black uppercase tracking-widest text-slate-500 mb-1.5">
          {{ t('field.member_link') }}
        </span>
        <Typeahead
          v-model="form.memberId"
          :async-search="searchMembers"
          placeholder="พิมพ์ชื่อ / รหัสสมาชิก เพื่อค้นหา..."
          :empty-hint="t('hint.no_member')"
        />
        <span class="block mt-1 text-xs text-slate-400">{{ t('hint.member_optional') }}</span>
      </label>
      <FormField v-model="form.expiryDate" :label="t('field.expiry_iso')" type="text" placeholder="2027-12-31T23:59:59Z" :hint="t('hint.expiry_empty_never')" />
      <FormField
        v-model="form.status"
        :label="t('field.status')"
        type="select"
        :options="[
          { value: 'active', label: 'ใช้งาน' },
          { value: 'inactive', label: 'ปิด' },
          { value: 'lost', label: 'สูญหาย' },
          { value: 'replaced', label: 'เปลี่ยนใหม่' },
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
import { computed, onMounted, reactive, ref } from 'vue'
import DataTable, { type DataTableColumn } from '../components/DataTable.vue'
import FormDrawer from '../components/FormDrawer.vue'
import FormField from '../components/FormField.vue'
import StatusBadge from '../components/StatusBadge.vue'
import { cardDataApi, uposApi, memberApi, type CardData, type Upos } from '@/services/centerApi'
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

const CARD_TYPE_OPTIONS: Array<{ value: string; label: string }> = [
  { value: 'access', label: 'Access' },
  { value: 'member', label: 'Member' },
  { value: 'employee', label: 'Employee' },
  { value: 'payment', label: 'Payment' },
]

const columns = computed<DataTableColumn[]>(() => [
  { key: 'cardNo', label: t('column.card_no') },
  { key: 'types', label: t('column.types') },
  { key: 'memberId', label: t('column.member') },
  { key: 'expiryDate', label: t('column.expiry') },
  { key: 'status', label: t('column.status'), align: 'center' },
])

const rows = ref<CardData[]>([])
const total = ref(0)
const page = ref(1)
const limit = ref(20)
const search = ref('')
const filterUposId = ref('')
const loading = ref(false)
const uposOptions = ref<Upos[]>([])

const drawerOpen = ref(false)
const editing = ref<CardData | null>(null)
const saving = ref(false)

interface CardForm {
  uposId: string
  cardNo: string
  types: string[]
  memberId?: string
  expiryDate?: string
  status: string
}

const emptyForm = (): CardForm => ({
  uposId: '',
  cardNo: '',
  types: ['access'], // default to access per backend seed pattern
  memberId: '',
  expiryDate: '',
  status: 'active',
})

const form = reactive<CardForm>(emptyForm())
const errors = reactive<Record<string, string>>({})

function toggleType(t: string) {
  const idx = form.types.indexOf(t)
  if (idx >= 0) form.types.splice(idx, 1)
  else form.types.push(t)
}

// Async member search — feeds the Typeahead in the edit drawer. Scoped to
// the currently-selected uposId so the typeahead doesn't surface cross-org
// members (backend would reject anyway).
async function searchMembers(query: string): Promise<TypeaheadOption[]> {
  if (!query) return []
  try {
    const res = await memberApi.list({
      page: 1,
      limit: 20,
      search: query,
      uposId: form.uposId || filterUposId.value || undefined,
    })
    return res.data.map((m) => ({
      value: m.id,
      label: `${m.firstName} ${m.lastName}`.trim() || m.code,
      hint: `${m.code}${m.phone ? ` · ${m.phone}` : ''}`,
    }))
  } catch {
    return []
  }
}

async function loadUposOptions() {
  try { uposOptions.value = (await uposApi.list({ page: 1, limit: 100 })).data } catch { /* silent */ }
}

async function load() {
  loading.value = true
  try {
    const res = await cardDataApi.list({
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
  form.uposId = filterUposId.value || uposOptions.value[0]?.id || ''
  clearErrors()
  drawerOpen.value = true
}

function openEdit(row: CardData) {
  editing.value = row
  Object.assign(form, {
    uposId: row.uposId,
    cardNo: row.cardNo,
    types: [...row.types],
    memberId: row.memberId ?? '',
    expiryDate: row.expiryDate ?? '',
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
    const body = {
      uposId: form.uposId,
      cardNo: form.cardNo,
      types: form.types,
      memberId: form.memberId || undefined,
      expiryDate: form.expiryDate || undefined,
      status: form.status,
    }
    if (editing.value) {
      await cardDataApi.update(editing.value.id, body)
    } else {
      await cardDataApi.create(body)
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

async function onRemove(row: CardData) {
  if (!(await confirm({ title: t('entity.card.delete_title'), message: `${t('delete.confirm_message')} "${row.cardNo}"`, detail: t('delete.detail.card_member_block'), variant: 'danger', confirmLabel: t('common.delete') }))) return
  try {
    await cardDataApi.remove(row.id)
    await load()
  } catch (err) {
    showError(err)
  }
}

function formatDate(value: unknown): string {
  if (!value) return 'ไม่หมดอายุ'
  const d = new Date(String(value))
  if (isNaN(d.getTime())) return String(value)
  return d.toLocaleDateString('th-TH', { year: 'numeric', month: 'short', day: 'numeric' })
}

onMounted(() => {
  loadUposOptions()
  load()
})
</script>
