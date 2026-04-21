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
      :create-label="t('entity.product.create')"
      @update:search="onSearch"
      @update:page="onPage"
      @create="openCreate"
      @edit="openEdit"
      @remove="onRemove"
    >
      <template #filters>
        <!-- Cascading filter chain: org → branch → panel. Each level narrows
             the options below; changing a parent clears its children. -->
        <select
          v-if="isPlatformRole"
          v-model="filterUposId"
          @change="onFilterUposChange"
          class="px-4 py-2.5 text-sm rounded-2xl bg-slate-50 border border-slate-200/80 focus:outline-none focus:ring-2 focus:ring-indigo-400/40 focus:bg-white transition"
        >
          <option value="">{{ t('filter.all_org') }}</option>
          <option v-for="u in uposOptions" :key="u.id" :value="u.id">{{ u.name }}</option>
        </select>
        <select
          v-model="filterBranchId"
          @change="onFilterBranchChange"
          class="px-4 py-2.5 text-sm rounded-2xl bg-slate-50 border border-slate-200/80 focus:outline-none focus:ring-2 focus:ring-indigo-400/40 focus:bg-white transition"
        >
          <option value="">{{ t('filter.all_branch') }}</option>
          <option v-for="b in filteredBranchOptions" :key="b.id" :value="b.id">{{ b.name }}</option>
        </select>
        <select
          v-model="filterPanelId"
          @change="onFilterChange"
          class="px-4 py-2.5 text-sm rounded-2xl bg-slate-50 border border-slate-200/80 focus:outline-none focus:ring-2 focus:ring-indigo-400/40 focus:bg-white transition"
        >
          <option value="">{{ t('filter.all_panel') }}</option>
          <option v-for="p in filteredListPanelOptions" :key="p.id" :value="p.id">{{ p.name }}</option>
        </select>
      </template>
      <template #cell-price="{ value }">
        {{ value != null ? `฿${Number(value).toLocaleString()}` : '-' }}
      </template>
      <template #cell-status="{ value }">
        <StatusBadge :status="String(value)" />
      </template>
    </DataTable>

    <FormDrawer v-model="drawerOpen" :title="editing ? t('entity.product.edit') : t('entity.product.create')">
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
          {{ t('field.panel') }} <span class="text-red-500">*</span>
        </span>
        <Typeahead
          v-model="form.panelId"
          :options="panelTypeaheadOptions"
          placeholder="ค้นหาหน้าจอ..."
          :empty-hint="t('hint.no_panel_in_org')"
        />
        <span v-if="errors.panelId" class="block mt-1 text-xs text-red-500">{{ errors.panelId }}</span>
        <span v-else class="block mt-1 text-xs text-slate-400">{{ t('hint.product_panel') }}</span>
      </label>
      <FormField v-model="form.code" :label="t('field.code_product')" required placeholder="PROD001" :error="errors.code" />
      <FormField v-model="form.name" :label="t('field.name_product_th')" required placeholder="ข้าวผัดกุ้ง" :error="errors.name" />
      <FormField v-model="form.nameEn" :label="t('field.name_en')" placeholder="Fried rice" />
      <FormField v-model.number="form.price" :label="t('field.price_baht')" type="number" placeholder="120" />
      <FormField v-model="form.description" :label="t('field.description')" type="textarea" placeholder="รายละเอียดสินค้า" />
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

      <!-- ─── Attributes (product-scoped) ─────────────────────────────── -->
      <!-- Moved from standalone page per UX request — attributes are always
           tied to a product and easier to manage here. Create mode shows a
           hint to save first since backend needs a productId reference. -->
      <div class="pt-6 mt-2 border-t border-slate-200/60">
        <div class="flex items-center justify-between mb-3">
          <div>
            <h4 class="text-xs font-black uppercase tracking-widest text-slate-600">
              ตัวเลือกสินค้า (Attributes)
            </h4>
            <p class="text-[11px] text-slate-400 mt-0.5">
              ขนาด / สี / ระดับความเผ็ด — แต่ละสินค้ามีได้หลายกลุ่ม
            </p>
          </div>
          <button
            v-if="editing"
            type="button"
            :disabled="attrEditorIdx !== null || attrLoading"
            @click="openAttrCreate"
            class="px-3 py-1.5 rounded-xl text-xs font-bold bg-indigo-50 text-indigo-600 hover:bg-indigo-100 disabled:opacity-60 disabled:cursor-not-allowed transition"
          >
            + เพิ่ม Attribute
          </button>
        </div>

        <p v-if="!editing" class="text-xs text-amber-700 bg-amber-50 px-3 py-2 rounded-xl italic">
          บันทึกสินค้าก่อน แล้วเปิดแก้ไขอีกครั้งเพื่อเพิ่ม attributes
        </p>

        <div v-else-if="attrLoading" class="text-xs text-slate-400 italic py-4">
          กำลังโหลด...
        </div>

        <div v-else class="space-y-2">
          <!-- Existing attributes + inline edit form per row -->
          <div
            v-for="(attr, idx) in attrRows"
            :key="attr.id"
            class="rounded-2xl border border-slate-200/70 bg-slate-50/60"
          >
            <!-- Collapsed row -->
            <div v-if="attrEditorIdx !== idx" class="px-4 py-3 flex items-center gap-3">
              <div class="flex-1 min-w-0">
                <div class="flex items-center gap-2">
                  <span class="text-sm font-bold text-slate-800 truncate">{{ attr.name }}</span>
                  <code v-if="attr.attributeId" class="text-[10px] text-slate-400">{{ attr.attributeId }}</code>
                </div>
                <div v-if="attr.values?.length" class="flex flex-wrap gap-1 mt-1">
                  <span
                    v-for="val in attr.values"
                    :key="val.id || val.name"
                    class="px-2 py-0.5 rounded-md bg-white text-[11px] text-slate-600 border border-slate-200"
                  >
                    {{ val.name }}<span v-if="val.price" class="text-emerald-600 ml-1">+{{ val.price }}</span>
                  </span>
                </div>
                <span v-else class="text-[11px] text-slate-400 italic">— ไม่มีตัวเลือก —</span>
              </div>
              <button
                type="button"
                @click="openAttrEdit(idx)"
                class="p-1.5 rounded-lg text-slate-400 hover:bg-indigo-50 hover:text-indigo-600 transition"
              >
                <Pencil class="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                @click="onAttrRemove(attr)"
                class="p-1.5 rounded-lg text-slate-400 hover:bg-red-50 hover:text-red-500 transition"
              >
                <Trash2 class="w-3.5 h-3.5" />
              </button>
            </div>

            <!-- Expanded inline editor -->
            <div v-else class="p-4 space-y-3 bg-white border-2 border-indigo-400/40 rounded-2xl">
              <div class="grid grid-cols-2 gap-2">
                <label class="block">
                  <span class="block text-[11px] font-black uppercase tracking-widest text-slate-500 mb-1">ชื่อ *</span>
                  <input
                    v-model="attrForm.name"
                    type="text"
                    placeholder="ขนาด"
                    class="w-full px-3 py-2 text-sm rounded-xl bg-slate-50 border border-slate-200/80 focus:outline-none focus:ring-2 focus:ring-indigo-400/40"
                  />
                </label>
                <label class="block">
                  <span class="block text-[11px] font-black uppercase tracking-widest text-slate-500 mb-1">Attribute ID</span>
                  <input
                    v-model="attrForm.attributeId"
                    type="text"
                    placeholder="SIZE"
                    class="w-full px-3 py-2 text-sm rounded-xl bg-slate-50 border border-slate-200/80 focus:outline-none focus:ring-2 focus:ring-indigo-400/40"
                  />
                </label>
              </div>
              <div>
                <div class="flex items-center justify-between mb-1">
                  <span class="text-[11px] font-black uppercase tracking-widest text-slate-500">ตัวเลือก (Values)</span>
                  <button type="button" @click="attrForm.values.push({ id: '', name: '', price: 0 })" class="px-2 py-0.5 rounded-lg text-[11px] font-bold bg-indigo-50 text-indigo-600 hover:bg-indigo-100 transition">
                    + เพิ่ม
                  </button>
                </div>
                <div class="space-y-1.5">
                  <div v-for="(val, vIdx) in attrForm.values" :key="vIdx" class="flex items-center gap-1.5">
                    <input v-model="val.name" type="text" placeholder="ชื่อตัวเลือก" class="flex-1 px-2.5 py-1.5 text-sm rounded-lg bg-slate-50 border border-slate-200/80 focus:outline-none focus:ring-2 focus:ring-indigo-400/40" />
                    <input v-model.number="val.price" type="number" placeholder="ราคา (+)" class="w-24 px-2.5 py-1.5 text-sm rounded-lg bg-slate-50 border border-slate-200/80 focus:outline-none focus:ring-2 focus:ring-indigo-400/40" />
                    <button type="button" @click="attrForm.values.splice(vIdx, 1)" class="p-1.5 rounded-lg text-slate-400 hover:bg-red-50 hover:text-red-500 transition">
                      <X class="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <p v-if="!attrForm.values.length" class="text-[11px] text-slate-400 italic">ยังไม่มี — กด "+ เพิ่ม"</p>
                </div>
              </div>
              <div class="flex justify-end gap-2 pt-1">
                <button type="button" @click="cancelAttrEdit" class="px-3 py-1.5 rounded-xl text-xs font-bold text-slate-500 hover:bg-slate-100 transition">ยกเลิก</button>
                <button type="button" :disabled="attrSaving" @click="onAttrSave" class="px-3 py-1.5 rounded-xl text-xs font-bold bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-60 transition">
                  {{ attrSaving ? 'กำลังบันทึก...' : 'บันทึก' }}
                </button>
              </div>
            </div>
          </div>

          <p v-if="!attrRows.length && attrEditorIdx === null" class="text-xs text-slate-400 italic py-3 text-center">
            ยังไม่มี attribute — คลิก "+ เพิ่ม Attribute" ด้านบน
          </p>
        </div>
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
import { computed, onMounted, reactive, ref, watch } from 'vue'
import DataTable, { type DataTableColumn } from '../components/DataTable.vue'
import FormDrawer from '../components/FormDrawer.vue'
import FormField from '../components/FormField.vue'
import StatusBadge from '../components/StatusBadge.vue'
import { Pencil, Trash2, X } from 'lucide-vue-next'
import {
  productApi,
  productAttributeApi,
  uposApi,
  panelApi,
  branchApi,
  type Product,
  type Upos,
  type Panel,
  type Branch,
  type ProductAttribute,
  type ProductAttributeValue,
} from '@/services/centerApi'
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
  { key: 'name', label: t('column.name') },
  { key: 'nameEn', label: t('column.name_en') },
  { key: 'price', label: t('column.price'), align: 'right' },
  { key: 'sortOrder', label: t('column.sort_order'), align: 'center' },
  { key: 'status', label: t('column.status'), align: 'center' },
])

const rows = ref<Product[]>([])
const total = ref(0)
const page = ref(1)
const limit = ref(20)
const search = ref('')
// Cascading filters: org → branch → panel. Each level scopes the next.
const filterUposId = ref('')
const filterBranchId = ref('')
const filterPanelId = ref('')
const loading = ref(false)
const uposOptions = ref<Upos[]>([])
const branchOptions = ref<Branch[]>([])
const allPanels = ref<Panel[]>([])

// ─── Form drawer: panel options scoped to the product being edited ─────────
// Panels shown in the edit-drawer picker are scoped to the product's own org
// + branch so we don't surface cross-org panels that the backend would
// reject anyway.
const panelOptions = computed(() => {
  let pool = allPanels.value
  if (form.uposId) pool = pool.filter((p) => p.uposId === form.uposId)
  if (form.branchId) pool = pool.filter((p) => p.branchId === form.branchId)
  return pool
})

const panelTypeaheadOptions = computed<TypeaheadOption[]>(() =>
  panelOptions.value.map((p) => ({ value: p.id, label: p.name, hint: p.code })),
)

// ─── List filter: cascading org → branch → panel ────────────────────────────
// Branch dropdown narrows to the currently-selected org (otherwise we'd show
// branches that, if picked, would yield empty product lists anyway).
const filteredBranchOptions = computed(() => {
  if (!filterUposId.value) return branchOptions.value
  const uposCode = uposOptions.value.find((u) => u.id === filterUposId.value)?.code
  return branchOptions.value.filter((b) => b.upos === filterUposId.value || b.uposCode === uposCode)
})

// Panel dropdown narrows by whichever of org/branch are chosen. Matches the
// edit-drawer `panelOptions` logic but reads the list filters instead.
const filteredListPanelOptions = computed(() => {
  let pool = allPanels.value
  if (filterUposId.value) pool = pool.filter((p) => p.uposId === filterUposId.value)
  if (filterBranchId.value) pool = pool.filter((p) => p.branchId === filterBranchId.value)
  return pool
})

const drawerOpen = ref(false)
const editing = ref<Product | null>(null)
const saving = ref(false)

interface ProductForm {
  uposId: string
  panelId: string
  code: string
  name: string
  nameEn?: string
  price?: number
  description?: string
  imageUrl?: string
  sortOrder: number
  status: string
}

const emptyForm = (): ProductForm => ({
  uposId: '',
  panelId: '',
  code: '',
  name: '',
  nameEn: '',
  price: undefined,
  description: '',
  imageUrl: '',
  sortOrder: 0,
  status: 'active',
})

const form = reactive<ProductForm>(emptyForm())
const errors = reactive<Record<string, string>>({})

watch(() => form.uposId, () => { form.panelId = '' })

async function loadUposOptions() {
  try { uposOptions.value = (await uposApi.list({ page: 1, limit: 100 })).data }
  catch { /* silent */ }
}

async function loadBranchOptions() {
  try { branchOptions.value = (await branchApi.list({ page: 1, limit: 200 })).data }
  catch { /* silent */ }
}

async function loadPanelOptions() {
  try { allPanels.value = (await panelApi.list({ page: 1, limit: 500 })).data }
  catch { /* silent */ }
}

async function load() {
  loading.value = true
  try {
    const res = await productApi.list({
      page: page.value,
      limit: limit.value,
      search: search.value || undefined,
      uposId: filterUposId.value || undefined,
      branchId: filterBranchId.value || undefined,
      panelId: filterPanelId.value || undefined,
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

// Cascading-filter handlers: clear children so we don't leak a stale
// selection that belongs to the old parent scope.
function onFilterUposChange() {
  filterBranchId.value = ''
  filterPanelId.value = ''
  page.value = 1
  load()
}
function onFilterBranchChange() {
  filterPanelId.value = ''
  page.value = 1
  load()
}

function openCreate() {
  editing.value = null
  Object.assign(form, emptyForm())
  // Pre-seed from the active list filter so the common "filter then add" flow
  // doesn't force the admin to re-pick the same org/branch.
  form.uposId = filterUposId.value || uposOptions.value[0]?.id || ''
  form.branchId = filterBranchId.value || ''
  form.panelId = filterPanelId.value || ''
  clearErrors()
  drawerOpen.value = true
}

function openEdit(row: Product) {
  editing.value = row
  Object.assign(form, {
    uposId: row.uposId,
    panelId: row.panelId,
    code: row.code,
    name: row.name,
    nameEn: row.nameEn ?? '',
    price: row.price,
    description: row.description ?? '',
    imageUrl: row.imageUrl ?? '',
    sortOrder: row.sortOrder ?? 0,
    status: row.status,
  })
  clearErrors()
  drawerOpen.value = true
  loadAttrs()
}

function clearErrors() { Object.keys(errors).forEach((k) => delete errors[k]) }

async function onSave() {
  saving.value = true
  clearErrors()
  try {
    if (editing.value) {
      await productApi.update(editing.value.id, form)
    } else {
      await productApi.create(form)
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

async function onRemove(row: Product) {
  if (!(await confirm({ title: t('entity.product.delete_title'), message: `${t('delete.confirm_message')} "${row.name}"`, detail: t('delete.detail.product_attribute_cascade'), variant: 'danger', confirmLabel: t('common.delete') }))) return
  try {
    await productApi.remove(row.id)
    await load()
  } catch (err) {
    showError(err)
  }
}

// ─── Inline Attributes management (per-product) ─────────────────────────────
// Replaces the standalone ProductAttributeView page. State resets whenever
// the Product edit drawer opens for a different row.

const attrRows = ref<ProductAttribute[]>([])
const attrLoading = ref(false)
const attrSaving = ref(false)
/** Index into `attrRows` currently being edited; `-1` = creating a new one; `null` = collapsed. */
const attrEditorIdx = ref<number | null>(null)

interface AttrForm {
  attributeId?: string
  name: string
  values: Array<ProductAttributeValue & { price?: number }>
}

const emptyAttrForm = (): AttrForm => ({ attributeId: '', name: '', values: [] })
const attrForm = reactive<AttrForm>(emptyAttrForm())

async function loadAttrs() {
  if (!editing.value) return
  attrLoading.value = true
  try {
    const res = await productAttributeApi.list({ productId: editing.value.id, page: 1, limit: 100 })
    attrRows.value = res.data
  } catch (err) {
    showError(err)
  } finally {
    attrLoading.value = false
  }
}

function openAttrCreate() {
  Object.assign(attrForm, emptyAttrForm())
  // Prepend a placeholder row to drive the UI into editor mode at index 0.
  attrRows.value.unshift({
    id: '__draft__',
    productId: editing.value?.id ?? '',
    attributeId: '',
    name: '',
    values: [],
    createdAt: '',
    updatedAt: '',
  })
  attrEditorIdx.value = 0
}

function openAttrEdit(idx: number) {
  const row = attrRows.value[idx]
  if (!row) return
  Object.assign(attrForm, {
    attributeId: row.attributeId ?? '',
    name: row.name,
    values: row.values.map((v) => ({ ...v })),   // clone to avoid mutating the stored row
  })
  attrEditorIdx.value = idx
}

function cancelAttrEdit() {
  // Drop the draft row if this was an abandoned create (`id === '__draft__'`)
  if (attrEditorIdx.value !== null) {
    const row = attrRows.value[attrEditorIdx.value]
    if (row && row.id === '__draft__') attrRows.value.splice(attrEditorIdx.value, 1)
  }
  attrEditorIdx.value = null
  Object.assign(attrForm, emptyAttrForm())
}

async function onAttrSave() {
  if (!editing.value || attrEditorIdx.value === null) return
  const current = attrRows.value[attrEditorIdx.value]
  if (!current) return

  const body = {
    productId: editing.value.id,
    attributeId: attrForm.attributeId || undefined,
    name: attrForm.name.trim(),
    values: attrForm.values
      .filter((v) => v.name.trim().length > 0)
      .map((v) => ({ name: v.name.trim(), price: Number(v.price ?? 0) || 0 })),
  }

  if (!body.name) {
    showError(new ApiError('VALIDATION_ERROR', 'กรุณาใส่ชื่อ attribute', 400, ''))
    return
  }

  attrSaving.value = true
  try {
    if (current.id === '__draft__') {
      await productAttributeApi.create(body as unknown as Partial<ProductAttribute>)
    } else {
      await productAttributeApi.update(current.id, body as unknown as Partial<ProductAttribute>)
    }
    attrEditorIdx.value = null
    Object.assign(attrForm, emptyAttrForm())
    await loadAttrs()
  } catch (err) {
    showError(err)
  } finally {
    attrSaving.value = false
  }
}

async function onAttrRemove(row: ProductAttribute) {
  const ok = await confirm({
    title: 'ลบ attribute',
    message: `ลบ attribute "${row.name}"?`,
    variant: 'danger',
    confirmLabel: t('common.delete'),
  })
  if (!ok) return
  try {
    await productAttributeApi.remove(row.id)
    await loadAttrs()
  } catch (err) {
    showError(err)
  }
}

// Collapse attribute editor when the drawer is closed externally, so
// re-opening for another row starts with a clean UI.
watch(drawerOpen, (open) => {
  if (!open) {
    attrRows.value = []
    attrEditorIdx.value = null
    Object.assign(attrForm, emptyAttrForm())
  }
})

onMounted(() => {
  loadUposOptions()
  loadBranchOptions()
  loadPanelOptions()
  load()
})
</script>
