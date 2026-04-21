<template>
  <div class="min-h-screen flex items-center justify-center p-6 bg-slate-50">
    <div class="max-w-lg w-full bg-white rounded-3xl border border-slate-200/60 shadow-sm p-8 text-center">
      <div class="w-20 h-20 mx-auto rounded-3xl bg-red-50 text-red-500 flex items-center justify-center mb-6">
        <ShieldOff class="w-10 h-10" />
      </div>
      <h1 class="text-2xl font-black text-slate-800 italic uppercase tracking-wider mb-2">{{ t('forbidden.title') }}</h1>
      <p class="text-sm text-slate-500 mb-1">{{ t('forbidden.message') }}</p>
      <p class="text-xs text-slate-400 mb-6">
        {{ t('forbidden.role_label') }}: <code class="bg-slate-100 px-1.5 py-0.5 rounded">{{ currentRole || '—' }}</code>
      </p>
      <p v-if="attempted" class="text-xs text-slate-400 mb-6 break-all">
        {{ t('forbidden.attempted') }}: <code>{{ attempted }}</code>
      </p>
      <div class="flex gap-2 justify-center">
        <button
          @click="$router.push('/')"
          class="px-5 py-2.5 rounded-2xl text-sm font-black uppercase tracking-widest bg-indigo-600 text-white hover:bg-indigo-700 transition"
        >
          {{ t('forbidden.go_home') }}
        </button>
        <button
          @click="logout"
          class="px-5 py-2.5 rounded-2xl text-sm font-black uppercase tracking-widest bg-slate-100 text-slate-600 hover:bg-slate-200 transition"
        >
          {{ t('auth.logout') }}
        </button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ShieldOff } from 'lucide-vue-next'
import { useAuthStore } from '@/stores/authStore'
import { useI18n } from '@/shared/composables/useI18n'

const { t } = useI18n()
const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()

const currentRole = computed(() => authStore.currentRole)
// Router redirect into /403 preserves the original path in the `from` query
// so users can see what they tried to open — useful for bug reports.
const attempted = computed(() => (route.query.from as string | undefined) ?? '')

async function logout() {
  await authStore.logout()
  router.push('/login')
}
</script>
