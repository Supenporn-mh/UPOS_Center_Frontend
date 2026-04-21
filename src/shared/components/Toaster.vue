<template>
  <Teleport to="body">
    <div class="fixed top-6 right-6 z-50 flex flex-col gap-2 pointer-events-none" aria-live="polite">
      <TransitionGroup name="toast">
        <div
          v-for="t in toasts"
          :key="t.id"
          class="pointer-events-auto min-w-[280px] max-w-md rounded-2xl border shadow-lg px-4 py-3 flex items-start gap-3"
          :class="levelClasses(t.level)"
          role="alert"
        >
          <component :is="iconFor(t.level)" class="w-5 h-5 shrink-0 mt-0.5" />
          <div class="flex-1 min-w-0">
            <p class="text-sm font-bold">{{ t.message }}</p>
            <p v-if="t.detail" class="text-xs opacity-70 mt-0.5 break-all">{{ t.detail }}</p>
          </div>
          <button
            @click="toastStore.dismiss(t.id)"
            class="p-1 rounded-lg opacity-60 hover:opacity-100 hover:bg-black/5 transition shrink-0"
            :aria-label="`Dismiss ${t.level}`"
          >
            <X class="w-4 h-4" />
          </button>
        </div>
      </TransitionGroup>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { storeToRefs } from 'pinia'
import { CheckCircle2, XCircle, AlertTriangle, Info, X } from 'lucide-vue-next'
import { useToastStore, type ToastLevel } from '@/stores/toastStore'

const toastStore = useToastStore()
const { toasts } = storeToRefs(toastStore)
void computed // keep import for tree-shake safety if unused later

const LEVEL_CLASSES: Record<ToastLevel, string> = {
  success: 'bg-emerald-50 border-emerald-200 text-emerald-800',
  error:   'bg-red-50 border-red-200 text-red-800',
  warning: 'bg-amber-50 border-amber-200 text-amber-800',
  info:    'bg-indigo-50 border-indigo-200 text-indigo-800',
}

const LEVEL_ICON = {
  success: CheckCircle2,
  error: XCircle,
  warning: AlertTriangle,
  info: Info,
}

function levelClasses(level: ToastLevel): string {
  return LEVEL_CLASSES[level]
}

function iconFor(level: ToastLevel) {
  return LEVEL_ICON[level]
}
</script>

<style scoped>
.toast-enter-active,
.toast-leave-active {
  transition: transform 0.3s cubic-bezier(0.4, 0, 0.2, 1), opacity 0.2s ease;
}
.toast-enter-from {
  transform: translateX(120%);
  opacity: 0;
}
.toast-leave-to {
  transform: translateX(120%);
  opacity: 0;
}
</style>
