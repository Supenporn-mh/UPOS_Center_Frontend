<template>
  <div class="relative min-w-[160px]">
    <component v-if="icon" :is="icon" class="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" :size="18" />
    <select
      :value="modelValue"
      @change="onChange"
      class="w-full pr-10 py-3 bg-white border border-gray-100 rounded-xl text-sm font-medium text-gray-600 appearance-none cursor-pointer outline-none shadow-sm hover:bg-gray-50 transition-all"
      :class="icon ? 'pl-12' : 'pl-4'"
    >
      <option v-for="opt in options" :key="getValue(opt)" :value="getValue(opt)">{{ getLabel(opt) }}</option>
    </select>
    <ChevronRight class="absolute right-3 top-1/2 -translate-y-1/2 rotate-90 text-gray-300 pointer-events-none" :size="14" />
  </div>
</template>

<script lang="ts">
import { defineComponent } from 'vue'
import { ChevronRight } from 'lucide-vue-next'

export default defineComponent({
  name: 'SelectFilter',
  components: { ChevronRight },
  props: {
    modelValue: { type: [String, Number], default: '' },
    options: {
      type: Array,
      required: true
    },
    icon: { type: Object, default: null }
  },
  emits: ['update:modelValue'],
  methods: {
    getLabel(opt: any): string {
      return typeof opt === 'string' ? opt : opt.label
    },
    getValue(opt: any): string {
      return typeof opt === 'string' ? opt : opt.value
    },
    onChange(event: Event): void {
      this.$emit('update:modelValue', (event.target as HTMLSelectElement).value)
    }
  }
})
</script>
