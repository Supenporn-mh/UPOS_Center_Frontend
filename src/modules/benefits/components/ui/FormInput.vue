<template>
  <input
    :type="type"
    :value="modelValue"
    @input="onInput"
    :placeholder="placeholder"
    :disabled="disabled"
    class="w-full px-4 py-4 bg-gray-50 rounded-xl text-gray-900 font-medium placeholder-gray-300 border border-transparent focus:border-indigo-100 focus:bg-white focus:ring-2 focus:ring-indigo-500/10 outline-none transition-all disabled:opacity-30 disabled:cursor-not-allowed"
  />
</template>

<script lang="ts">
import { defineComponent } from 'vue'

export default defineComponent({
  name: 'FormInput',
  props: {
    modelValue: { type: [String, Number], default: '' },
    placeholder: { type: String, default: '' },
    type: { type: String, default: 'text' },
    disabled: { type: Boolean, default: false }
  },
  emits: ['update:modelValue'],
  methods: {
    onInput(event: Event): void {
      this.$emit('update:modelValue', (event.target as HTMLInputElement).value)
    }
  }
})
</script>
