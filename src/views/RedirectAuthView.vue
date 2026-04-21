<template>
  <div class="min-h-screen flex items-center justify-center bg-slate-50 font-['Outfit']">
    <div class="text-center">
      <div v-if="isLoading" class="space-y-4">
        <div class="w-12 h-12 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin mx-auto"></div>
        <p class="text-slate-500 text-sm">กำลังเข้าสู่ระบบ...</p>
      </div>
      <div v-else-if="error" class="space-y-4">
        <div class="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto">
          <svg class="w-8 h-8 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
          </svg>
        </div>
        <p class="text-red-600 font-semibold">เข้าสู่ระบบไม่สำเร็จ</p>
        <p class="text-slate-500 text-sm">{{ error }}</p>
        <router-link
          to="/login"
          class="inline-block mt-4 bg-indigo-600 text-white px-6 py-2.5 rounded-2xl font-bold text-sm hover:bg-indigo-700 transition-all"
        >
          ไปหน้าเข้าสู่ระบบ
        </router-link>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { useAuthStore } from '@/stores/authStore'

const route = useRoute()
const authStore = useAuthStore()

const isLoading = ref(true)
const error = ref('')

onMounted(async () => {
  const accessKey = route.query.accessKey as string

  if (!accessKey) {
    error.value = 'ไม่พบ Access Key'
    isLoading.value = false
    return
  }

  try {
    await authStore.loginByAccessKey(accessKey)
    // Full reload to ensure clean state with token from localStorage
    window.location.href = '/'
  } catch (err: any) {
    error.value = err.response?.data?.message || 'Access Key ไม่ถูกต้องหรือหมดอายุ'
    isLoading.value = false
  }
})
</script>
