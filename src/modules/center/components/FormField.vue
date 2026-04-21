<template>
  <label class="block mb-4">
    <span class="block text-xs font-black uppercase tracking-widest text-slate-500 mb-1.5">
      {{ label }}
      <span v-if="required" class="text-red-500">*</span>
    </span>

    <select
      v-if="type === 'select'"
      :value="modelValue"
      @change="$emit('update:modelValue', ($event.target as HTMLSelectElement).value)"
      class="w-full px-4 py-2.5 text-sm rounded-2xl bg-slate-50 border border-slate-200/80 focus:outline-none focus:ring-2 focus:ring-indigo-400/40 focus:bg-white transition"
    >
      <option v-for="opt in options" :key="opt.value" :value="opt.value">{{ opt.label }}</option>
    </select>

    <textarea
      v-else-if="type === 'textarea'"
      :value="modelValue"
      @input="$emit('update:modelValue', ($event.target as HTMLTextAreaElement).value)"
      :placeholder="placeholder"
      rows="3"
      class="w-full px-4 py-2.5 text-sm rounded-2xl bg-slate-50 border border-slate-200/80 focus:outline-none focus:ring-2 focus:ring-indigo-400/40 focus:bg-white transition"
    />

    <input
      v-else
      :type="type"
      :value="modelValue"
      @input="$emit('update:modelValue', ($event.target as HTMLInputElement).value)"
      :placeholder="placeholder"
      :autocomplete="type === 'password' ? 'new-password' : 'off'"
      class="w-full px-4 py-2.5 text-sm rounded-2xl bg-slate-50 border border-slate-200/80 focus:outline-none focus:ring-2 focus:ring-indigo-400/40 focus:bg-white transition"
    />

    <span v-if="error" class="block mt-1 text-xs text-red-500">{{ error }}</span>
    <span v-else-if="hint" class="block mt-1 text-xs text-slate-400">{{ hint }}</span>
  </label>
</template>

<script setup lang="ts">
/**
 * Single form field wrapper — supports text / email / tel / password / number
 * / textarea / select. `error` preempts `hint` when set.
 */
defineProps<{
  label: string
  modelValue: string | number | undefined
  type?: 'text' | 'email' | 'tel' | 'password' | 'number' | 'textarea' | 'select'
  placeholder?: string
  hint?: string
  error?: string
  required?: boolean
  options?: Array<{ value: string; label: string }>
}>()

defineEmits<{
  (e: 'update:modelValue', value: string): void
}>()
</script>
