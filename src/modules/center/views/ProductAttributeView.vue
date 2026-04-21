<template>
  <div class="max-w-7xl mx-auto space-y-6">
    <!-- Parent product picker — ProductAttribute is always scoped to a product -->
    <div class="bg-white rounded-3xl border border-slate-200/60 shadow-sm p-6 flex items-center gap-4">
      <div class="flex-1">
        <label class="block text-xs font-black uppercase tracking-widest text-slate-500 mb-1.5">สินค้า</label>
        <select
          v-model="selectedProductId"
          @change="onProductChange"
          class="w-full px-4 py-2.5 text-sm rounded-2xl bg-slate-50 border border-slate-200/80 focus:outline-none focus:ring-2 focus:ring-indigo-400/40 focus:bg-white transition"
        >
          <option value="">— เลือกสินค้าเพื่อดู attributes —</option>
          <option v-for="p in productOptions" :key="p.id" :value="p.id">{{ p.code }} — {{ p.name }}</option>
        </select>
      </div>
    </div>

    <DataTable
      v-if="selectedProductId"
      :columns="columns"
      :rows="rows"
      :total="total"
      :page="page"
      :limit="limit"
      :loading="loading"
      :search="''"
      :create-label="t('entity.product_attribute.create')"
      @update:page="onPage"
      @create="openCreate"
      @edit="openEdit"
      @remove="onRemove"
    >
      <template #cell-values="{ value }">
        <span class="text-slate-500 text-xs">
          {{ (value as Array<{ name: string }>).map(v => v.name).join(', ') }}
        </span>
      </template>
    </DataTable>

    <FormDrawer v-model="drawerOpen" :title="editing ? t('entity.product_attribute.edit') : t('entity.product_attribute.create')">
      <FormField v-model="form.attributeId" :label="t('field.attribute_id')" placeholder="SIZE, COLOR" :hint="t('hint.attribute_unique_product')" :error="errors.attributeId" />
      <FormField v-model="form.name" :label="t('field.name_th')" required placeholder="ขนาด / สี / ระดับความเผ็ด" :error="errors.name" />

      <div class="mb-4">
        <div class="flex items-center justify-between mb-2">
          <span class="text-xs font-black uppercase tracking-widest text-slate-500">ตัวเลือก (Values)</span>
          <button
            type="button"
            @click="addValue"
            class="px-3 py-1 rounded-xl text-xs font-bold bg-indigo-50 text-indigo-600 hover:bg-indigo-100 transition"
          >
            + เพิ่มตัวเลือก
          </button>
        </div>
        <div class="space-y-2">
          <div
            v-for="(val, idx) in form.values"
            :key="idx"
            class="flex items-center gap-2"
          >
            <input
              v-model="val.name"
              type="text"
              placeholder="ชื่อตัวเลือก"
              class="flex-1 px-3 py-2 text-sm rounded-xl bg-slate-50 border border-slate-200/80 focus:outline-none focus:ring-2 focus:ring-indigo-400/40"
            />
            <input
              v-model.number="val.price"
              type="number"
              placeholder="ราคาเพิ่ม (+)"
              class="w-32 px-3 py-2 text-sm rounded-xl bg-slate-50 border border-slate-200/80 focus:outline-none focus:ring-2 focus:ring-indigo-400/40"
            />
            <button
              type="button"
              @click="form.values.splice(idx, 1)"
              class="p-2 rounded-xl text-slate-400 hover:bg-red-50 hover:text-red-600 transition"
            >
              <Trash2 class="w-4 h-4" />
            </button>
          </div>
          <p v-if="!form.values.length" class="text-xs text-slate-400 italic">
            ยังไม่มีตัวเลือก — คลิก "เพิ่มตัวเลือก" ด้านบน
          </p>
        </div>
        <span v-if="errors.values" class="block mt-1 text-xs text-red-500">{{ errors.values }}</span>
      </div>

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
import { Trash2 } from 'lucide-vue-next'
import DataTable, { type DataTableColumn } from '../components/DataTable.vue'
import FormDrawer from '../components/FormDrawer.vue'
import FormField from '../components/FormField.vue'
import { productAttributeApi, productApi, type ProductAttribute, type ProductAttributeValue, type Product } from '@/services/centerApi'
import { useApiError } from '@/shared/composables/useApiError'
import { ApiError } from '@/shared/utils/ApiError'
import { useConfirm } from '@/stores/confirmStore'
import { useI18n } from '@/shared/composables/useI18n'

const { showError } = useApiError()
const confirm = useConfirm()
const { t } = useI18n()

const columns = computed<DataTableColumn[]>(() => [
  { key: 'attributeId', label: 'Attribute ID' },
  { key: 'name', label: t('column.name') },
  { key: 'values', label: t('column.name', 'ตัวเลือก') /* reuse — no dedicated values key */ },
])

const rows = ref<ProductAttribute[]>([])
const total = ref(0)
const page = ref(1)
const limit = ref(20)
const loading = ref(false)

const productOptions = ref<Product[]>([])
const selectedProductId = ref('')

const drawerOpen = ref(false)
const editing = ref<ProductAttribute | null>(null)
const saving = ref(false)

interface AttrForm {
  attributeId?: string
  name: string
  values: ProductAttributeValue[]
}

const emptyForm = (): AttrForm => ({ attributeId: '', name: '', values: [] })
const form = reactive<AttrForm>(emptyForm())
const errors = reactive<Record<string, string>>({})

function addValue() {
  // Values carry their own id post-create; UI uses name+price only. Backend
  // regenerates ids on save — so newly-added rows leave it blank.
  form.values.push({ id: '', name: '', price: 0 })
}

async function loadProductOptions() {
  try { productOptions.value = (await productApi.list({ page: 1, limit: 500 })).data }
  catch { /* silent */ }
}

async function load() {
  if (!selectedProductId.value) {
    rows.value = []
    total.value = 0
    return
  }
  loading.value = true
  try {
    const res = await productAttributeApi.list({
      productId: selectedProductId.value,
      page: page.value,
      limit: limit.value,
    })
    rows.value = res.data
    total.value = res.total
  } catch (err) {
    showError(err)
  } finally {
    loading.value = false
  }
}

function onProductChange() { page.value = 1; load() }
function onPage(v: number) { page.value = v; load() }

function openCreate() {
  editing.value = null
  Object.assign(form, emptyForm())
  clearErrors()
  drawerOpen.value = true
}

function openEdit(row: ProductAttribute) {
  editing.value = row
  Object.assign(form, {
    attributeId: row.attributeId ?? '',
    name: row.name,
    values: row.values.map((v) => ({ ...v })), // clone to avoid mutating row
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
      productId: selectedProductId.value,
      attributeId: form.attributeId || undefined,
      name: form.name,
      values: form.values
        .filter((v) => v.name.trim().length > 0)
        .map((v) => ({ name: v.name, price: v.price ?? 0 })),
    }
    if (editing.value) {
      await productAttributeApi.update(editing.value.id, body as unknown as Partial<ProductAttribute>)
    } else {
      await productAttributeApi.create(body as unknown as Partial<ProductAttribute>)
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

async function onRemove(row: ProductAttribute) {
  if (!(await confirm({ title: t('entity.product_attribute.delete_title'), message: `${t('delete.confirm_message')} "${row.name}"`, variant: 'danger', confirmLabel: t('common.delete') }))) return
  try {
    await productAttributeApi.remove(row.id)
    await load()
  } catch (err) {
    showError(err)
  }
}

onMounted(() => {
  loadProductOptions()
})
</script>
