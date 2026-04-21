<template>
  <div v-if="isOpen" class="fixed inset-0 z-[100] flex items-center justify-center p-4">
    <!-- Backdrop -->
    <div class="absolute inset-0 bg-black/40 backdrop-blur-sm transition-opacity" @click="handleClose"></div>

    <!-- Modal Content -->
    <div class="relative bg-white w-full max-w-5xl rounded-3xl shadow-2xl overflow-hidden animate-in zoom-in-95 duration-300 flex flex-col max-h-[90vh]">

      <!-- Header -->
      <div class="px-10 py-8 border-b border-gray-100 flex items-center justify-between">
        <div class="space-y-1">
          <h3 class="text-2xl font-medium text-gray-900 tracking-tight">เลือกรายชื่อ</h3>
          <p class="text-sm font-bold text-indigo-600 uppercase tracking-widest">{{ groupName || 'Controller' }}</p>
        </div>
        <button @click="handleClose" class="w-10 h-10 rounded-full hover:bg-gray-100 flex items-center justify-center text-gray-400 transition-colors">
          <X :size="24" />
        </button>
      </div>

      <!-- Body: Dual Pane -->
      <div class="flex-1 flex overflow-hidden">
        <!-- Left Pane: Selection Pool -->
        <div class="w-7/12 border-r border-gray-100 flex flex-col">
          <div class="p-8 pb-4">
             <div class="relative group">
               <Search class="absolute left-4 top-1/2 -translate-y-1/2 text-gray-300 group-focus-within:text-indigo-500 transition-colors" :size="20" />
               <input v-model="searchTerm" placeholder="ค้นหาโดย รหัส / ชื่อ-นามสกุล / Card SN"
                 class="w-full pl-12 pr-4 py-4 bg-gray-50 border border-transparent rounded-xl text-sm font-medium focus:bg-white focus:border-indigo-500 outline-none transition-all shadow-inner" />
             </div>
          </div>

          <div class="flex-1 overflow-y-auto p-8 pt-0 space-y-2 custom-scrollbar">
             <!-- Table Header -->
             <div class="flex items-center px-4 py-3 bg-gray-50/50 rounded-xl text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-4">
                <div class="w-10">
                  <input type="checkbox"
                    :checked="selectedTemp.length > 0 && selectedTemp.length === filteredAvailable.length"
                    @change="toggleSelectAllAvailable"
                    class="w-4 h-4 rounded border-gray-300 text-indigo-600 cursor-pointer">
                </div>
                <div class="flex-1">รหัสพนักงาน ↑↓</div>
                <div class="flex-1">ชื่อ-นามสกุล (TH) ↑↓</div>
                <div class="flex-1">Card SN ↑↓</div>
             </div>

             <div v-for="emp in filteredAvailable" :key="emp.id"
                @click="toggleSelection(emp)"
                class="flex items-center px-4 py-4 rounded-xl border transition-all cursor-pointer group"
                :class="isSelected(emp.id) ? 'bg-indigo-50 border-indigo-200' : 'bg-white border-transparent hover:border-indigo-100 hover:bg-indigo-50/30'">
                <div class="w-10">
                   <div class="w-5 h-5 rounded border-2 flex items-center justify-center transition-all"
                     :class="isSelected(emp.id) ? 'bg-indigo-600 border-indigo-600 text-white' : 'bg-white border-gray-200 group-hover:border-indigo-400'">
                     <Check v-if="isSelected(emp.id)" :size="12" stroke-width="4" />
                   </div>
                </div>
                <div class="flex-1 text-xs font-medium text-gray-600">{{ emp.externalId }}</div>
                <div class="flex-1 text-xs font-bold text-gray-900">{{ emp.name }}</div>
                <div class="flex-1 text-xs text-gray-500 font-mono truncate">{{ emp.card_sn || '-' }}</div>
             </div>

             <div v-if="filteredAvailable.length === 0" class="py-20 text-center space-y-3">
                <div class="w-12 h-12 bg-gray-50 rounded-xl mx-auto flex items-center justify-center text-gray-300">
                   <Search :size="24" />
                </div>
                <p class="text-xs font-bold text-gray-400 uppercase tracking-widest">ไม่พบผลลัพธ์</p>
             </div>
          </div>
        </div>

        <!-- Right Pane: Selected Tray -->
        <div class="w-5/12 bg-white flex flex-col">
          <div class="p-8 border-b border-gray-50">
             <p class="text-sm font-bold text-gray-900 uppercase tracking-widest">เลือก {{ selectedTemp.length }} รายชื่อ</p>
          </div>

          <div class="flex-1 overflow-y-auto p-8 space-y-3 custom-scrollbar">
             <div v-for="emp in selectedTemp" :key="'sel-'+emp.id"
                class="flex items-center justify-between p-4 bg-indigo-50 border border-indigo-100 rounded-xl animate-in fade-in slide-in-from-right-2">
                <div class="flex items-center gap-3">
                   <div class="w-10 h-10 rounded-xl bg-white flex items-center justify-center text-indigo-600 shadow-sm">
                      <User :size="20" />
                   </div>
                   <div>
                      <p class="text-sm font-bold text-gray-900 leading-tight">{{ emp.name }}</p>
                      <p class="text-[10px] font-medium text-gray-400 uppercase">{{ emp.externalId }}</p>
                   </div>
                </div>
                <button @click="removeFromSelection(emp.id)" class="w-8 h-8 rounded-lg flex items-center justify-center text-gray-400 hover:text-red-600 hover:bg-white transition-all">
                   <Trash2 :size="16" />
                </button>
             </div>

             <div v-if="selectedTemp.length === 0" class="flex-1 flex flex-col items-center justify-center h-full text-center space-y-4 opacity-50">
                 <div class="w-16 h-16 rounded-xl bg-gray-50 flex items-center justify-center text-gray-200 border border-dashed border-gray-200">
                    <User :size="32" />
                 </div>
                 <p class="text-xs font-bold text-gray-300 uppercase tracking-widest leading-relaxed">ยังไม่ได้เลือกรายชื่อ<br>กรุณาเลือกรายชื่อจากด้านซ้าย</p>
             </div>
          </div>
        </div>
      </div>

      <!-- Footer -->
      <div class="px-10 py-8 border-t border-gray-100 flex items-center justify-end gap-4 bg-gray-50/30">
        <button @click="handleClose" class="px-10 py-4 text-xs font-bold text-indigo-600 border border-indigo-600 rounded-xl uppercase tracking-widest hover:bg-indigo-50 transition-all active:scale-95">
          ยกเลิก
        </button>
        <button @click="handleConfirm" :disabled="selectedTemp.length === 0"
          class="px-12 py-4 bg-indigo-600 text-white rounded-xl text-xs font-bold uppercase tracking-widest shadow-xl shadow-indigo-500/20 hover:bg-indigo-700 disabled:opacity-50 disabled:shadow-none transition-all active:scale-95">
          ยืนยัน
        </button>
      </div>

    </div>
  </div>
</template>

<script lang="ts">
import { defineComponent } from 'vue'
import { Search, X, Trash2, Check, User, ChevronRight, ChevronLeft } from 'lucide-vue-next'

export default defineComponent({
  name: 'MemberSelectionModal',
  components: { Search, X, Trash2, Check, User, ChevronRight, ChevronLeft },
  props: {
    isOpen: Boolean,
    allEmployees: {
      type: Array,
      default: () => []
    },
    alreadyInGroupIds: {
      type: Array,
      default: () => []
    },
    branchName: String,
    groupName: String
  },
  emits: ['close', 'confirm'],
  data() {
    return {
      searchTerm: '',
      selectedTemp: [] as any[]
    }
  },
  computed: {
    availableEmployees(): any[] {
      return this.allEmployees.filter((emp: any) => !this.alreadyInGroupIds.includes(emp.id))
    },
    filteredAvailable(): any[] {
      if (!this.searchTerm) return this.availableEmployees
      const term = this.searchTerm.toLowerCase()
      return this.availableEmployees.filter((emp: any) =>
        emp.name.toLowerCase().includes(term) ||
        emp.externalId.toLowerCase().includes(term)
      )
    }
  },
  methods: {
    isSelected(empId: any): boolean {
      return this.selectedTemp.some((e: any) => e.id === empId)
    },
    toggleSelection(emp: any): void {
      const index = this.selectedTemp.findIndex((e: any) => e.id === emp.id)
      if (index === -1) {
        this.selectedTemp.push(emp)
      } else {
        this.selectedTemp.splice(index, 1)
      }
    },
    removeFromSelection(empId: any): void {
      this.selectedTemp = this.selectedTemp.filter((e: any) => e.id !== empId)
    },
    handleConfirm(): void {
      this.$emit('confirm', [...this.selectedTemp])
      this.selectedTemp = []
    },
    toggleSelectAllAvailable(): void {
      if (this.selectedTemp.length === this.filteredAvailable.length) {
        this.selectedTemp = []
      } else {
        this.selectedTemp = [...this.filteredAvailable]
      }
    },
    handleClose(): void {
      this.selectedTemp = []
      this.$emit('close')
    }
  }
})
</script>

<style scoped>
.custom-scrollbar::-webkit-scrollbar {
  width: 4px;
}
.custom-scrollbar::-webkit-scrollbar-track {
  background: transparent;
}
.custom-scrollbar::-webkit-scrollbar-thumb {
  background: #E5E7EB;
  border-radius: 10px;
}
.custom-scrollbar::-webkit-scrollbar-thumb:hover {
  background: #D1D5DB;
}
</style>
