<template>
  <div class="relative" ref="dropdownRef">
    <button
      @click="toggleOpen"
      class="w-full flex items-center justify-between pl-6 pr-5 py-4 bg-white border border-gray-100 rounded-[20px] text-sm font-medium text-gray-600 outline-none shadow-sm hover:bg-gray-50 transition-all uppercase tracking-widest"
    >
      <span>{{ displayLabel }}</span>
      <ChevronDown :size="16" stroke-width="3" class="text-gray-300 transition-transform" :class="isOpen ? 'rotate-180' : ''" />
    </button>

    <div v-if="isOpen" class="absolute z-50 top-full mt-2 w-full bg-white rounded-[20px] shadow-xl border border-gray-100 overflow-hidden py-2 animate-in fade-in zoom-in-95 duration-200">
      <button
        @click="toggleOption('All')"
        class="w-full px-5 py-3 flex items-center gap-3 hover:bg-gray-50 transition-colors text-left"
      >
        <div class="w-5 h-5 rounded-md flex items-center justify-center transition-colors"
             :class="isSelected('All') ? 'bg-indigo-600 border-indigo-600 text-white' : 'border-2 border-gray-200 bg-white'">
          <Check v-if="isSelected('All')" :size="12" stroke-width="4" />
        </div>
        <span class="text-sm font-medium text-gray-800">ทั้งหมด</span>
      </button>

      <button
        v-for="opt in options"
        :key="typeof opt === 'string' ? opt : opt.value"
        @click="toggleOption(opt)"
        class="w-full px-5 py-3 flex items-center gap-3 hover:bg-gray-50 transition-colors text-left"
      >
        <div class="w-5 h-5 rounded-md flex items-center justify-center transition-colors"
             :class="isSelected(opt) ? 'bg-indigo-600 border-indigo-600 text-white' : 'border-2 border-gray-200 bg-white'">
          <Check v-if="isSelected(opt)" :size="12" stroke-width="4" />
        </div>
        <span class="text-sm font-medium text-gray-800">{{ getLabel(opt) }}</span>
      </button>
    </div>
  </div>
</template>

<script lang="ts">
import { defineComponent, type PropType } from 'vue'
import { ChevronDown, Check } from 'lucide-vue-next'

export default defineComponent({
  name: 'MultiSelectDropdown',
  components: { ChevronDown, Check },
  props: {
    modelValue: {
      type: Array as PropType<Array<string | {value: string, label: string}>>,
      default: () => []
    },
    options: {
      type: Array as PropType<Array<string | {value: string, label: string}>>,
      required: true
    },
    placeholder: {
      type: String,
      default: 'เลือก...'
    }
  },
  emits: ['update:modelValue'],
  data() {
    return {
      isOpen: false
    }
  },
  computed: {
    displayLabel(): string {
      if (this.modelValue.length === 0) return this.placeholder
      if (this.modelValue.length === this.options.length) return 'ทั้งหมด'
      return this.modelValue.length + ' รายการ'
    }
  },
  mounted() {
    document.addEventListener('click', this.closeDropdown)
  },
  unmounted() {
    document.removeEventListener('click', this.closeDropdown)
  },
  methods: {
    toggleOpen(): void {
      this.isOpen = !this.isOpen
    },
    closeDropdown(e: Event): void {
      const dropdownEl = this.$refs.dropdownRef as HTMLElement | undefined
      if (dropdownEl && !dropdownEl.contains(e.target as Node)) {
        this.isOpen = false
      }
    },
    toggleOption(option: any): void {
      const newValue = [...this.modelValue]
      if (option === 'All') {
        if (newValue.length === this.options.length) {
          this.$emit('update:modelValue', [])
        } else {
          this.$emit('update:modelValue', this.options.map((o: any) => typeof o === 'string' ? o : o.value))
        }
        return
      }

      const val = typeof option === 'string' ? option : option.value
      const index = newValue.indexOf(val)

      if (index === -1) {
        newValue.push(val)
      } else {
        newValue.splice(index, 1)
      }
      this.$emit('update:modelValue', newValue)
    },
    isSelected(option: any): boolean {
      if (option === 'All') return this.modelValue.length === this.options.length
      const val = typeof option === 'string' ? option : option.value
      return this.modelValue.includes(val)
    },
    getLabel(option: any): string {
      return typeof option === 'string' ? option : option.label
    }
  }
})
</script>
