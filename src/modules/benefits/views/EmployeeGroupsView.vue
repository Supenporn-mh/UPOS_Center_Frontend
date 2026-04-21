<template>
  <div class="max-w-7xl mx-auto space-y-6">
    <!-- Phase E.1 + E.6: ADM/SUP group master CRUD + tabbed detail (permissions + members). -->
    <div>
      <h1 class="text-2xl font-black tracking-tight text-slate-900">กลุ่มพนักงาน</h1>
      <p class="mt-1 text-sm text-slate-500">สร้าง/แก้ไขกลุ่ม → กำหนดสิทธิ์สวัสดิการให้กลุ่ม + จัดการสมาชิก</p>
    </div>

    <div class="grid grid-cols-1 lg:grid-cols-[320px_1fr] gap-6">
      <!-- Left: Group list + CRUD -->
      <section class="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm h-fit">
        <div class="flex items-center justify-between mb-3">
          <h2 class="text-sm font-black uppercase tracking-widest text-slate-600">รายการกลุ่ม</h2>
          <button @click="openCreate" class="px-3 py-1.5 rounded-xl text-xs font-black uppercase tracking-widest bg-indigo-600 text-white hover:bg-indigo-700">+ สร้างกลุ่ม</button>
        </div>
        <ul v-if="groups.length > 0" class="space-y-1">
          <li
            v-for="group in groups"
            :key="group.id"
            @click="selectGroup(group)"
            :class="['px-3 py-2 rounded-xl cursor-pointer transition text-sm', selectedGroup?.id === group.id ? 'bg-indigo-50 border border-indigo-200' : 'hover:bg-slate-50']"
          >
            <div class="flex items-center justify-between">
              <div class="min-w-0">
                <div class="font-black truncate">{{ group.name }}</div>
                <div class="text-xs text-slate-500 font-mono">{{ group.code }}</div>
              </div>
              <button @click.stop="onRemove(group)" class="text-xs text-red-600 font-black uppercase ml-2 shrink-0">ลบ</button>
            </div>
          </li>
        </ul>
        <p v-else class="text-xs text-slate-400 text-center py-8">ไม่มีกลุ่ม</p>
      </section>

      <!-- Right: Tabbed detail (permissions + members) -->
      <section class="rounded-3xl border border-slate-200 bg-white shadow-sm">
        <div v-if="!selectedGroup" class="p-12 text-center text-sm text-slate-400">เลือกกลุ่มจากซ้ายเพื่อจัดการ</div>
        <div v-else>
          <!-- Tab bar -->
          <div class="flex items-center border-b border-slate-100 px-4">
            <button
              @click="activeTab = 'permissions'"
              :class="[
                'px-5 py-4 text-sm font-black border-b-2 -mb-px transition',
                activeTab === 'permissions' ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-slate-500 hover:text-slate-700'
              ]"
            >กำหนดสิทธิ์</button>
            <button
              @click="activeTab = 'members'"
              :class="[
                'px-5 py-4 text-sm font-black border-b-2 -mb-px transition',
                activeTab === 'members' ? 'border-indigo-600 text-indigo-600' : 'border-transparent text-slate-500 hover:text-slate-700'
              ]"
            >จัดการสมาชิก</button>
          </div>

          <!-- Tab 1: Permissions -->
          <div v-if="activeTab === 'permissions'" class="p-6 space-y-6">
            <div class="text-sm font-black uppercase tracking-widest text-indigo-600">ข้อมูลทั่วไป</div>

            <div class="grid grid-cols-1 md:grid-cols-[1fr_1fr_auto] gap-3 items-end">
              <div>
                <label class="text-xs font-black uppercase tracking-widest text-slate-500">รหัสกลุ่ม (Group ID)</label>
                <div class="mt-1.5 px-5 py-3 rounded-2xl bg-slate-50 border border-slate-200 text-sm font-black text-slate-500 font-mono">
                  {{ selectedGroup.code }}
                </div>
              </div>
              <div>
                <label class="text-xs font-black uppercase tracking-widest text-slate-500">ชื่อกลุ่มพนักงาน</label>
                <input
                  v-model="nameInput"
                  type="text"
                  class="mt-1.5 w-full px-5 py-3 rounded-2xl bg-white border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
                />
              </div>
              <button
                :disabled="saving || nameInput.trim() === selectedGroup.name"
                @click="onSaveName"
                class="px-6 py-3 rounded-2xl text-sm font-black bg-slate-900 text-white hover:bg-slate-800 disabled:opacity-50 transition"
              >
                {{ saving ? 'บันทึก...' : 'บันทึก' }}
              </button>
            </div>

            <!-- Benefits assignment -->
            <div>
              <div class="flex items-center justify-between mb-3">
                <div class="text-sm font-black uppercase tracking-widest text-indigo-600">กำหนดสิทธิ์สวัสดิการ</div>
                <span class="text-xs text-slate-400">เลือกสิทธิ์ที่กลุ่มนี้จะได้รับ</span>
              </div>
              <div v-if="benefitsLoading" class="text-center py-8 text-sm text-slate-400">กำลังโหลด...</div>
              <div v-else-if="benefitItems.length === 0" class="rounded-2xl border border-dashed border-slate-200 bg-slate-50 p-8 text-center">
                <p class="text-sm text-slate-500">ยังไม่มีสิทธิ์ใน UPOS นี้ — รอ SUP มอบสิทธิ์ใน "การจัดการสาขา" ก่อน</p>
              </div>
              <div v-else class="grid grid-cols-1 md:grid-cols-2 gap-3">
                <button
                  v-for="item in benefitItems"
                  :key="`${item.kind}-${item.id}`"
                  type="button"
                  @click="onToggleBenefit(item)"
                  :disabled="savingBenefit === `${item.kind}-${item.id}`"
                  :class="[
                    'flex items-center gap-3 rounded-2xl border-2 px-4 py-4 text-left transition',
                    item.inGroup ? 'border-indigo-500 bg-indigo-50/50 shadow-sm' : 'border-slate-200 bg-white hover:border-slate-300',
                    savingBenefit === `${item.kind}-${item.id}` ? 'opacity-60' : '',
                  ]"
                >
                  <div
                    :class="[
                      'w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 transition',
                      item.inGroup ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-500',
                    ]"
                  >
                    <component :is="iconFor(item.kind)" class="w-5 h-5" />
                  </div>
                  <div class="flex-1 min-w-0">
                    <div class="font-black text-sm text-slate-900 truncate">{{ item.name }}</div>
                    <div class="text-xs text-slate-500 mt-0.5">{{ kindLabel(item.kind) }}</div>
                  </div>
                  <div
                    :class="[
                      'w-6 h-6 rounded-full flex items-center justify-center shrink-0',
                      item.inGroup ? 'bg-indigo-600' : 'border-2 border-slate-300 bg-white',
                    ]"
                  >
                    <Check v-if="item.inGroup" class="w-4 h-4 text-white stroke-[3]" />
                  </div>
                </button>
              </div>
            </div>
          </div>

          <!-- Tab 2: Members -->
          <div v-else class="p-6 space-y-4">
            <div class="flex gap-2">
              <input
                v-model="addEmployeeNo"
                placeholder="employeeNo"
                class="flex-1 px-4 py-2.5 rounded-2xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
                @keyup.enter="onAddMember"
              />
              <button @click="onAddMember" class="px-5 py-2.5 rounded-2xl text-sm font-black bg-indigo-600 text-white hover:bg-indigo-700">+ เพิ่มสมาชิก</button>
            </div>
            <ul v-if="members.length > 0" class="space-y-1">
              <li v-for="m in members" :key="m.employeeId" class="flex items-center justify-between px-4 py-2.5 rounded-2xl bg-slate-50 text-sm">
                <span class="font-mono font-black">{{ m.employeeId }}</span>
                <button @click="onRemoveMember(m)" class="text-xs text-red-600 font-black uppercase">ออกจากกลุ่ม</button>
              </li>
            </ul>
            <p v-else class="text-sm text-slate-400 text-center py-8">ยังไม่มีสมาชิก</p>
          </div>
        </div>
      </section>
    </div>

    <!-- Create group drawer (name + upos only; benefits picked on detail tab) -->
    <FormDrawer v-model="drawerOpen" :title="'สร้างกลุ่ม'">
      <FormField v-model="form.uposCode" label="UPOS code" required placeholder="UPOS001" :error="errors.uposCode" />
      <FormField v-model="form.code" label="Group code" required placeholder="MGR" :error="errors.code" />
      <FormField v-model="form.name" label="ชื่อกลุ่ม" required placeholder="Manager" :error="errors.name" />
      <template #footer>
        <div class="flex justify-end gap-2">
          <button @click="drawerOpen = false" class="px-5 py-2.5 rounded-2xl text-sm font-black uppercase tracking-widest text-slate-500 hover:bg-slate-200 transition">ยกเลิก</button>
          <button :disabled="saving" @click="onSaveCreate" class="px-5 py-2.5 rounded-2xl text-sm font-black uppercase tracking-widest bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-60 transition">
            {{ saving ? 'กำลังบันทึก...' : 'สร้าง' }}
          </button>
        </div>
      </template>
    </FormDrawer>
  </div>
</template>

<script setup lang="ts">
import { onMounted, reactive, ref, watch } from 'vue'
import { Check, RefreshCcw, Wallet, Soup } from 'lucide-vue-next'
import FormDrawer from '@/modules/center/components/FormDrawer.vue'
import FormField from '@/modules/center/components/FormField.vue'
import {
  groupApi,
  employeeGroupApi,
  type Group,
  type EmployeeInGroup,
  type GroupBody,
  type GroupBenefitItem,
} from '@/modules/benefits/services/benefitsApi'
import { useApiError } from '@/shared/composables/useApiError'
import { ApiError } from '@/shared/utils/ApiError'
import { useConfirm } from '@/stores/confirmStore'
import { useToastStore } from '@/stores/toastStore'

type Kind = 'credit' | 'food' | 'wallet'
type Tab = 'permissions' | 'members'

const { showError } = useApiError()
const confirm = useConfirm()
const toast = useToastStore()

const groups = ref<Group[]>([])
const selectedGroup = ref<Group | null>(null)
const activeTab = ref<Tab>('permissions')

// Permissions tab state
const nameInput = ref('')
const benefitItems = ref<GroupBenefitItem[]>([])
const benefitsLoading = ref(false)
const savingBenefit = ref<string | null>(null)

// Members tab state
const members = ref<EmployeeInGroup[]>([])
const addEmployeeNo = ref('')

// Create drawer
const drawerOpen = ref(false)
const saving = ref(false)
const form = reactive<GroupBody>({ uposCode: '', code: '', name: '' })
const errors = reactive<Record<string, string>>({})

function clearErrors() { Object.keys(errors).forEach((k) => delete errors[k]) }

function iconFor(kind: Kind) {
  if (kind === 'food') return Soup
  if (kind === 'wallet') return Wallet
  return RefreshCcw
}
function kindLabel(kind: Kind): string {
  if (kind === 'credit') return 'รีเซ็ตอัตโนมัติ'
  if (kind === 'food') return 'สิทธิ์อาหาร'
  return 'ระบบเติมเงิน'
}

async function loadGroups() {
  try {
    const res = await groupApi.list({ limit: 100 })
    groups.value = res.data
  } catch (err) {
    showError(err)
  }
}

async function selectGroup(g: Group) {
  selectedGroup.value = g
  nameInput.value = g.name
  // Load data for whichever tab becomes visible
  await Promise.all([loadBenefits(g.id), loadMembers(g.id)])
}

async function loadBenefits(groupId: string) {
  benefitsLoading.value = true
  try {
    const res = await groupApi.getBenefits(groupId)
    benefitItems.value = res.items
  } catch (err) {
    showError(err)
  } finally {
    benefitsLoading.value = false
  }
}

async function loadMembers(groupId: string) {
  try {
    members.value = await employeeGroupApi.getGroupEmployees(groupId)
  } catch (err) {
    showError(err)
  }
}

async function onToggleBenefit(item: GroupBenefitItem) {
  if (!selectedGroup.value) return
  const key = `${item.kind}-${item.id}`
  savingBenefit.value = key
  // Compute desired full list with this item flipped
  const desired = benefitItems.value
    .map((b) => ({ ...b, inGroup: b.id === item.id && b.kind === item.kind ? !b.inGroup : b.inGroup }))
    .filter((b) => b.inGroup)
    .map((b) => ({ kind: b.kind, benefitId: b.id }))
  try {
    await groupApi.setBenefits(selectedGroup.value.id, desired)
    // Optimistic update — flip locally
    item.inGroup = !item.inGroup
    toast.push('success', item.inGroup ? 'เพิ่มสิทธิ์เข้ากลุ่มแล้ว' : 'ถอดสิทธิ์ออกจากกลุ่มแล้ว')
  } catch (err) {
    showError(err)
  } finally {
    savingBenefit.value = null
  }
}

async function onSaveName() {
  if (!selectedGroup.value) return
  const next = nameInput.value.trim()
  if (!next || next === selectedGroup.value.name) return
  saving.value = true
  try {
    await groupApi.update(selectedGroup.value.id, { name: next })
    selectedGroup.value.name = next
    // Refresh groups list to reflect name change in left panel
    await loadGroups()
    toast.push('success', 'บันทึกชื่อกลุ่มสำเร็จ')
  } catch (err) {
    showError(err)
  } finally {
    saving.value = false
  }
}

function openCreate() {
  Object.assign(form, { uposCode: '', code: '', name: '' })
  clearErrors()
  drawerOpen.value = true
}

async function onSaveCreate() {
  saving.value = true
  clearErrors()
  try {
    await groupApi.create(form)
    drawerOpen.value = false
    await loadGroups()
  } catch (err) {
    if (err instanceof ApiError && err.code === 'VALIDATION_ERROR' && Array.isArray(err.details)) {
      ;(err.details as Array<{ key: string; message: string }>).forEach(({ key, message }) => (errors[key] = message))
    } else {
      showError(err)
    }
  } finally {
    saving.value = false
  }
}

async function onRemove(g: Group) {
  if (!(await confirm({ title: 'ลบกลุ่ม', message: `ลบกลุ่ม "${g.name}" หรือไม่?`, variant: 'danger', confirmLabel: 'ลบ' }))) return
  try {
    await groupApi.remove(g.id)
    if (selectedGroup.value?.id === g.id) selectedGroup.value = null
    await loadGroups()
  } catch (err) {
    showError(err)
  }
}

async function onAddMember() {
  const employeeNo = addEmployeeNo.value.trim()
  if (!employeeNo || !selectedGroup.value) return
  try {
    await employeeGroupApi.addEmployeeToGroup(employeeNo, {
      groupId: selectedGroup.value.id,
      uposCode: selectedGroup.value.uposCode,
    })
    addEmployeeNo.value = ''
    await loadMembers(selectedGroup.value.id)
    toast.push('success', 'เพิ่มสมาชิกสำเร็จ')
  } catch (err) {
    showError(err)
  }
}

async function onRemoveMember(m: EmployeeInGroup) {
  if (!selectedGroup.value) return
  try {
    await employeeGroupApi.removeEmployeeFromGroup(m.employeeId, selectedGroup.value.id)
    await loadMembers(selectedGroup.value.id)
  } catch (err) {
    showError(err)
  }
}

// Keep nameInput in sync when group changes from left panel
watch(selectedGroup, (g) => {
  if (g) nameInput.value = g.name
})

onMounted(loadGroups)
</script>
