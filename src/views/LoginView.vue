<template>
  <div class="min-h-screen flex items-center justify-center bg-slate-50 font-['Outfit']">
    <div class="w-full max-w-md">
      <div class="bg-white rounded-3xl shadow-xl shadow-slate-200/50 p-10">
        <!-- Locale toggle — small pill in the header corner -->
        <div class="flex justify-end mb-2">
          <div class="flex items-center bg-slate-100 rounded-2xl p-0.5 text-xs font-bold">
            <button
              @click="setLocale('th')"
              :class="locale === 'th' ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-500 hover:text-slate-700'"
              class="px-3 py-1.5 rounded-xl transition"
            >TH</button>
            <button
              @click="setLocale('en')"
              :class="locale === 'en' ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-500 hover:text-slate-700'"
              class="px-3 py-1.5 rounded-xl transition"
            >EN</button>
          </div>
        </div>

        <!-- Header -->
        <div class="text-center mb-8">
          <h1 class="text-2xl font-black text-slate-800 uppercase tracking-widest italic">UPOS Center</h1>
          <p class="text-slate-400 text-sm mt-2">{{ t('auth.login') }}</p>
        </div>

        <!-- Form -->
        <form @submit.prevent="handleLogin" class="space-y-5">
          <div>
            <label class="block text-sm font-semibold text-slate-600 mb-2">{{ t('auth.username') }}</label>
            <input
              v-model="username"
              type="text"
              required
              class="w-full px-4 py-3 rounded-2xl border border-slate-200 focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100 outline-none transition-all text-sm"
              :placeholder="t('auth.username')"
            />
          </div>
          <div>
            <label class="block text-sm font-semibold text-slate-600 mb-2">{{ t('auth.password') }}</label>
            <input
              v-model="password"
              type="password"
              required
              class="w-full px-4 py-3 rounded-2xl border border-slate-200 focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100 outline-none transition-all text-sm"
              :placeholder="t('auth.password')"
            />
          </div>

          <div v-if="error" class="bg-red-50 text-red-600 text-sm px-4 py-3 rounded-2xl">
            {{ error }}
          </div>

          <button
            type="submit"
            :disabled="authStore.isLoading"
            class="w-full bg-indigo-600 text-white py-3 rounded-2xl font-bold text-sm uppercase tracking-widest hover:bg-indigo-700 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <span v-if="authStore.isLoading">{{ t('common.loading') }}...</span>
            <span v-else>{{ t('auth.sign_in_button') }}</span>
          </button>
        </form>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/authStore'
import { useI18n } from '@/shared/composables/useI18n'
import { useApiError } from '@/shared/composables/useApiError'

const { t, locale, setLocale } = useI18n()
const { toUserMessage } = useApiError()

const router = useRouter()
const authStore = useAuthStore()

const username = ref('')
const password = ref('')
const error = ref('')

async function handleLogin() {
  error.value = ''
  try {
    await authStore.loginByCredentials(username.value, password.value)
    router.replace('/')
  } catch (err) {
    // Route through useApiError so ApiError's typed shape yields a
    // localized message + log traceId; fall back to translated generic.
    error.value = toUserMessage(err) || t('auth.login_failed')
  }
}
</script>
