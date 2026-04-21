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
      :create-label="t('entity.benefit_wallet.create')"
      @update:search="onSearch"
      @update:page="onPage"
      @create="openCreate"
      @edit="openEdit"
      @remove="onRemove"
    >
      <template #cell-status="{ value }">
        <StatusBadge :status="String(value).toLowerCase()" />
      </template>
    </DataTable>

    <FormDrawer v-model="drawerOpen" :title="editing ? t('entity.benefit_wallet.edit') : t('entity.benefit_wallet.create')">
      <!-- Phase E.1 (ADR-007): uposCodes no longer in create form — SUP assigns via "การจัดการสาขา" -->
      <FormField v-model="form.code" :label="t('field.code_wallet')" required placeholder="WALLET_MONTHLY" :error="errors.code" />
      <FormField v-model="form.name" :label="t('field.name')" required placeholder="กระเป๋าสวัสดิการรายเดือน" :error="errors.name" />
      <FormField v-model.number="form.perUseAmountCap" :label="t('field.per_use_amount_cap')" type="number" placeholder="500" />
      <FormField v-model.number="form.perCycleUsageCount" :label="t('field.per_cycle_usage_count')" type="number" placeholder="10" />
      <FormField v-model.number="form.perCycleAmount" :label="t('field.per_cycle_amount')" type="number" placeholder="5000" />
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
        <strong>{{ t('amber.note_label') }}</strong> {{ t('amber.benefit_wallet_tx_ops') }}
      </p>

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
import DataTable, { type DataTableColumn } from '@/modules/center/components/DataTable.vue'
import FormDrawer from '@/modules/center/components/FormDrawer.vue'
import FormField from '@/modules/center/components/FormField.vue'
import StatusBadge from '@/modules/center/components/StatusBadge.vue'
import { benefitWalletApi, type BenefitWallet } from '@/modules/benefits/services/benefitsApi'
import { useApiError } from '@/shared/composables/useApiError'
import { ApiError } from '@/shared/utils/ApiError'
import { useConfirm } from '@/stores/confirmStore'
import { useI18n } from '@/shared/composables/useI18n'

const { showError } = useApiError()
const confirm = useConfirm()
const { t } = useI18n()

const columns = computed<DataTableColumn[]>(() => [
  // Phase E.1 (ADR-007): uposCodes[] display
  { key: 'uposCodesDisplay', label: t('column.org') },
  { key: 'code', label: t('column.code') },
  { key: 'name', label: t('column.name') },
  { key: 'perUseAmountCap', label: t('column.max_amount') + '/ครั้ง', align: 'right' },
  { key: 'perCycleAmount', label: t('column.max_amount') + '/รอบ', align: 'right' },
  { key: 'status', label: t('column.status'), align: 'center' },
])

const rows = ref<BenefitWallet[]>([])
const total = ref(0)
const page = ref(1)
const limit = ref(20)
const search = ref('')
const loading = ref(false)

const drawerOpen = ref(false)
const editing = ref<BenefitWallet | null>(null)
const saving = ref(false)

interface WalletForm {
  code: string
  name: string
  perUseAmountCap?: number
  perCycleUsageCount?: number
  perCycleAmount?: number
  status: 'ACTIVE' | 'INACTIVE'
}

const emptyForm = (): WalletForm => ({
  code: '',
  name: '',
  perUseAmountCap: undefined,
  perCycleUsageCount: undefined,
  perCycleAmount: undefined,
  status: 'ACTIVE',
})

function displayUposCodes(codes?: string[]): string {
  if (!codes || codes.length === 0) return '-'
  if (codes.length === 1) return codes[0]
  return `${codes[0]} +${codes.length - 1}`
}

const form = reactive<WalletForm>(emptyForm())
const errors = reactive<Record<string, string>>({})

async function load() {
  loading.value = true
  try {
    const res = await benefitWalletApi.list({ page: page.value, limit: limit.value, search: search.value || undefined })
    rows.value = res.data.map((r) => ({ ...r, uposCodesDisplay: displayUposCodes(r.uposCodes) } as BenefitWallet & { uposCodesDisplay: string }))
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

function openEdit(row: BenefitWallet) {
  editing.value = row
  Object.assign(form, {
    code: row.code,
    name: row.name,
    perUseAmountCap: row.perUseAmountCap,
    perCycleUsageCount: row.perCycleUsageCount,
    perCycleAmount: row.perCycleAmount,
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
    const body: Partial<BenefitWallet> = {
      // Phase E.1 (ADR-007): preserve uposCodes on edit; empty on create
      uposCodes: editing.value?.uposCodes ?? [],
      code: form.code,
      name: form.name,
      perUseAmountCap: form.perUseAmountCap,
      perCycleUsageCount: form.perCycleUsageCount,
      perCycleAmount: form.perCycleAmount,
      status: form.status,
    }
    if (editing.value) {
      await benefitWalletApi.update(editing.value.id, body)
    } else {
      await benefitWalletApi.create(body)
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

async function onRemove(row: BenefitWallet) {
  if (!(await confirm({ title: t('entity.benefit_wallet.delete_title'), message: `${t('delete.confirm_message')} "${row.name}"`, variant: 'danger', confirmLabel: t('common.delete') }))) return
  try {
    await benefitWalletApi.remove(row.id)
    await load()
  } catch (err) {
    showError(err)
  }
}

onMounted(load)
</script>
