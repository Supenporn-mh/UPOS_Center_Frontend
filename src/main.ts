import { createApp } from 'vue'
import { createPinia } from 'pinia'
import PhosphorIcons from '@phosphor-icons/vue'
import './style.css'
import App from './App.vue'
import router from './router'
import { useAuthStore } from '@/stores/authStore'

const app = createApp(App)
app.use(createPinia())
app.use(PhosphorIcons)
app.use(router)

// Rehydrate user/upos from JWT on cold start when only the token survived
// (gateway `/auth/me` is TODO — see apocaly/frontend/api-mapping.md §6).
// Must run after Pinia is installed and before router guards evaluate protected routes.
useAuthStore().hydrateFromToken()

app.mount('#app')
