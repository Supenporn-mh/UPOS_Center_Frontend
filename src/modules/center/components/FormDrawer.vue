<template>
  <Teleport to="body">
    <Transition name="drawer">
      <div v-if="modelValue" class="fixed inset-0 z-40 flex" @keydown.esc="close">
        <!-- Backdrop -->
        <div class="flex-1 bg-slate-900/30 backdrop-blur-sm" @click="close" />

        <!-- Drawer panel -->
        <aside class="w-full max-w-xl bg-white flex flex-col shadow-2xl">
          <!-- Header -->
          <header class="px-6 py-5 border-b border-slate-200 flex items-center justify-between">
            <h2 class="text-lg font-black text-slate-800 uppercase tracking-widest italic">{{ title }}</h2>
            <button
              @click="close"
              class="p-2 rounded-xl text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition"
            >
              <X class="w-5 h-5" />
            </button>
          </header>

          <!-- Scrollable body -->
          <div class="flex-1 overflow-y-auto p-6 custom-scrollbar">
            <slot />
          </div>

          <!-- Footer -->
          <footer v-if="$slots.footer" class="px-6 py-4 border-t border-slate-200 bg-slate-50/60">
            <slot name="footer" />
          </footer>
        </aside>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup lang="ts">
import { X } from 'lucide-vue-next'

/**
 * Right-side drawer used for every Center admin create/edit form.
 * `modelValue` follows v-model convention so parents can `v-model="open"`.
 */
const props = defineProps<{
  modelValue: boolean
  title: string
}>()

const emit = defineEmits<{
  (e: 'update:modelValue', value: boolean): void
}>()

function close() {
  emit('update:modelValue', false)
}
</script>

<style scoped>
.custom-scrollbar::-webkit-scrollbar { width: 6px; }
.custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
.custom-scrollbar::-webkit-scrollbar-thumb { background: #e2e8f0; border-radius: 10px; }

.drawer-enter-active,
.drawer-leave-active {
  transition: opacity 0.2s ease;
}
.drawer-enter-active aside,
.drawer-leave-active aside {
  transition: transform 0.3s cubic-bezier(0.4, 0, 0.2, 1);
}
.drawer-enter-from,
.drawer-leave-to {
  opacity: 0;
}
.drawer-enter-from aside,
.drawer-leave-to aside {
  transform: translateX(100%);
}
</style>
