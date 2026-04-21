<template>
  <Teleport to="body">
    <Transition name="confirm">
      <div
        v-if="pending"
        class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm"
        @click.self="onCancel"
        @keydown.esc="onCancel"
      >
        <div class="bg-white rounded-3xl border border-slate-200/60 shadow-2xl max-w-md w-full p-6 space-y-4">
          <div class="flex items-start gap-4">
            <div
              class="w-12 h-12 rounded-2xl flex items-center justify-center shrink-0"
              :class="iconWrapClass"
            >
              <component :is="iconFor" class="w-6 h-6" />
            </div>
            <div class="flex-1 min-w-0 pt-1">
              <h3 v-if="pending.title" class="text-base font-black text-slate-800 uppercase tracking-wider mb-1">
                {{ pending.title }}
              </h3>
              <p class="text-sm text-slate-700 whitespace-pre-line">{{ pending.message }}</p>
              <p v-if="pending.detail" class="text-xs text-slate-400 mt-2 whitespace-pre-line">{{ pending.detail }}</p>
            </div>
          </div>

          <div class="flex justify-end gap-2 pt-2">
            <button
              @click="onCancel"
              class="px-5 py-2.5 rounded-2xl text-sm font-black uppercase tracking-widest text-slate-500 hover:bg-slate-100 transition"
            >
              {{ pending.cancelLabel ?? t('common.cancel') }}
            </button>
            <button
              ref="confirmBtn"
              @click="onConfirm"
              class="px-5 py-2.5 rounded-2xl text-sm font-black uppercase tracking-widest text-white transition"
              :class="confirmBtnClass"
            >
              {{ pending.confirmLabel ?? t('common.confirm') }}
            </button>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import { storeToRefs } from 'pinia'
import { AlertTriangle, AlertCircle, HelpCircle } from 'lucide-vue-next'
import { useConfirmStore } from '@/stores/confirmStore'
import { useI18n } from '@/shared/composables/useI18n'

const { t } = useI18n()

const store = useConfirmStore()
const { pending } = storeToRefs(store)

const confirmBtn = ref<HTMLButtonElement | null>(null)

// Autofocus the primary action so Enter-to-confirm works naturally.
watch(pending, async (p) => {
  if (!p) return
  await nextTick()
  confirmBtn.value?.focus()
})

const iconFor = computed(() => {
  switch (pending.value?.variant) {
    case 'danger': return AlertCircle
    case 'warning': return AlertTriangle
    default: return HelpCircle
  }
})

const iconWrapClass = computed(() => {
  switch (pending.value?.variant) {
    case 'danger': return 'bg-red-50 text-red-500'
    case 'warning': return 'bg-amber-50 text-amber-500'
    default: return 'bg-indigo-50 text-indigo-500'
  }
})

const confirmBtnClass = computed(() => {
  switch (pending.value?.variant) {
    case 'danger': return 'bg-red-600 hover:bg-red-700'
    case 'warning': return 'bg-amber-600 hover:bg-amber-700'
    default: return 'bg-indigo-600 hover:bg-indigo-700'
  }
})

function onConfirm() { store.answer(true) }
function onCancel() { store.answer(false) }
</script>

<style scoped>
.confirm-enter-active,
.confirm-leave-active {
  transition: opacity 0.2s ease;
}
.confirm-enter-active > div,
.confirm-leave-active > div {
  transition: transform 0.3s cubic-bezier(0.4, 0, 0.2, 1), opacity 0.2s ease;
}
.confirm-enter-from,
.confirm-leave-to {
  opacity: 0;
}
.confirm-enter-from > div,
.confirm-leave-to > div {
  transform: translateY(20px) scale(0.95);
  opacity: 0;
}
</style>
