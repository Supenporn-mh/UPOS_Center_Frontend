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
      :create-label="t('entity.benefit_credit.create')"
      @update:search="onSearch"
      @update:page="onPage"
      @create="openCreate"
      @edit="openEdit"
      @remove="onRemove"
    >
      <template #cell-status="{ value }">
        <StatusBadge :status="mapStatus(String(value))" />
      </template>
    </DataTable>

    <FormDrawer v-model="drawerOpen" :title="editing ? t('entity.benefit_credit.edit') : t('entity.benefit_credit.create')">
      <!-- Phase E.1 (ADR-007): uposCodes no longer in create form. SUP assigns per-UPOS via "การจัดการสาขา" → "แก้ไขสิทธิสวัสดิการ" -->
      <FormField v-model="form.code" :label="t('field.code_benefit')" required placeholder="CREDIT_MEAL" :error="errors.code" />
      <FormField v-model="form.name" :label="t('field.name_benefit')" required placeholder="คูปองอาหารรายวัน" :error="errors.name" />
      <FormField v-model.number="form.maxAmount" :label="t('field.max_amount_cycle')" type="number" placeholder="500" />
      <FormField
        v-model="form.allowRollover"
        :label="t('field.allow_rollover')"
        type="select"
        :options="[
          { value: 'false', label: t('benefit.rollover.no') },
          { value: 'true', label: t('benefit.rollover.yes') },
        ]"
      />
      <FormField
        v-model="form.status"
        :label="t('field.status')"
        type="select"
        :options="[
          { value: 'ACTIVE', label: 'ใช้งาน' },
          { value: 'INACTIVE', label: 'ปิด' },
        ]"
      />

      <p class="mt-4 p-3 rounded-2xl bg-amber-50 border border-amber-200/60 text-xs text-amber-700">
        <strong>{{ t('amber.note_label') }}</strong> {{ t('amber.benefit_credit_complex') }}
      </p>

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
import DataTable, { type DataTableColumn } from '@/modules/center/components/DataTable.vue'
import FormDrawer from '@/modules/center/components/FormDrawer.vue'
import FormField from '@/modules/center/components/FormField.vue'
import StatusBadge from '@/modules/center/components/StatusBadge.vue'
import { benefitCreditApi, type BenefitCredit } from '@/modules/benefits/services/benefitsApi'
import { useApiError } from '@/shared/composables/useApiError'
import { ApiError } from '@/shared/utils/ApiError'
import { useConfirm } from '@/stores/confirmStore'
import { useI18n } from '@/shared/composables/useI18n'

const { showError } = useApiError()
const confirm = useConfirm()
const { t } = useI18n()

const columns = computed<DataTableColumn[]>(() => [
  // Phase E.1 (ADR-007): uposCodes[] — render first entry + "+N" if many
  { key: 'uposCodesDisplay', label: t('column.org') },
  { key: 'code', label: t('column.code') },
  { key: 'name', label: t('column.name') },
  { key: 'maxAmount', label: t('column.max_amount'), align: 'right' },
  { key: 'status', label: t('column.status'), align: 'center' },
])

function displayUposCodes(codes?: string[]): string {
  if (!codes || codes.length === 0) return '-'
  if (codes.length === 1) return codes[0]
  return `${codes[0]} +${codes.length - 1}`
}

const rows = ref<BenefitCredit[]>([])
const total = ref(0)
const page = ref(1)
const limit = ref(20)
const search = ref('')
const loading = ref(false)

const drawerOpen = ref(false)
const editing = ref<BenefitCredit | null>(null)
const saving = ref(false)

interface CreditForm {
  code: string
  name: string
  maxAmount?: number
  allowRollover: string
  status: string
}

const emptyForm = (): CreditForm => ({
  code: '',
  name: '',
  maxAmount: undefined,
  allowRollover: 'false',
  status: 'ACTIVE',
})

const form = reactive<CreditForm>(emptyForm())
const errors = reactive<Record<string, string>>({})

// Backend status is ACTIVE/INACTIVE uppercase; StatusBadge expects lowercase.
function mapStatus(s: string): string {
  return s.toLowerCase()
}

async function load() {
  loading.value = true
  try {
    const res = await benefitCreditApi.list({ page: page.value, limit: limit.value, search: search.value || undefined })
    // Phase E.1: synthesize uposCodesDisplay for DataTable column
    rows.value = res.data.map((r) => ({ ...r, uposCodesDisplay: displayUposCodes(r.uposCodes) } as BenefitCredit & { uposCodesDisplay: string }))
    total.value = res.total
  } catch (err) {
    showError(err)
  } finally {
    loading.value = false
  }
}

function onSearch(v: string) { search.value = v; page.value = 1; load() }
function onPage(v: number) { page.value = v; load() }

function openCreate() {
  editing.value = null
  Object.assign(form, emptyForm())
  clearErrors()
  drawerOpen.value = true
}

function openEdit(row: BenefitCredit) {
  editing.value = row
  Object.assign(form, {
    code: row.code,
    name: row.name,
    maxAmount: row.maxAmount,
    allowRollover: row.rollover ? 'true' : 'false',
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
    const body: Partial<BenefitCredit> = {
      // Phase E.1 (ADR-007): on create → empty uposCodes (SUP assigns via UposBenefitsView);
      // on edit → preserve existing uposCodes so other edits don't wipe assignment
      uposCodes: editing.value?.uposCodes ?? [],
      code: form.code,
      name: form.name,
      maxAmount: form.maxAmount,
      rollover: form.allowRollover === 'true',
      status: form.status as BenefitCredit['status'],
    }
    if (editing.value) {
      await benefitCreditApi.update(editing.value.id, body)
    } else {
      await benefitCreditApi.create(body)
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

async function onRemove(row: BenefitCredit) {
  if (!(await confirm({ title: t('entity.benefit_credit.delete_title'), message: `${t('delete.confirm_message')} "${row.name}"`, variant: 'danger', confirmLabel: t('common.delete') }))) return
  try {
    await benefitCreditApi.remove(row.id)
    await load()
  } catch (err) {
    showError(err)
  }
}

onMounted(load)
</script>
