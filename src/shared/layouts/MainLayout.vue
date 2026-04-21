<template>
  <div class="flex h-screen bg-slate-50 font-['Outfit'] overflow-hidden">
    <!-- Sidebar -->
    <TheSidebar :nav-groups="visibleNavGroups" :is-collapsed="isCollapsed" />

    <!-- Main Content -->
    <main class="flex-1 flex flex-col min-w-0 relative overflow-hidden">
      <!-- Top Header -->
      <header class="h-20 bg-white/80 backdrop-blur-md border-b border-slate-200/60 px-10 flex items-center justify-between shrink-0 z-20 sticky top-0">
        <div class="flex items-center">
            <h1 class="text-xl font-black text-slate-800 uppercase tracking-widest italic">{{ ($route.meta.titleKey ? t($route.meta.titleKey as string) : ($route.meta.title as string)) || t('header.page_title_fallback') }}</h1>
        </div>
        <div class="flex items-center space-x-2">
            <!-- Locale toggle — persists via useI18n().setLocale → localStorage -->
            <div class="flex items-center bg-slate-100 rounded-2xl p-0.5 text-xs font-bold">
              <button
                @click="setLocale('th')"
                :class="locale === 'th' ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-500 hover:text-slate-700'"
                class="px-3 py-1.5 rounded-xl transition"
                title="ไทย"
              >TH</button>
              <button
                @click="setLocale('en')"
                :class="locale === 'en' ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-500 hover:text-slate-700'"
                class="px-3 py-1.5 rounded-xl transition"
                title="English"
              >EN</button>
            </div>
            <button @click="handleLogout" class="bg-indigo-50 text-indigo-600 px-6 py-2.5 rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-indigo-100 transition-all flex items-center shadow-sm">
                <LogOut class="w-4 h-4 mr-2" />
                {{ t('auth.logout') }}
            </button>
        </div>
      </header>

      <!-- View Wrapper -->
      <div class="flex-1 overflow-y-auto p-10 hidden-scrollbar custom-scrollbar bg-slate-50/50">
          <router-view v-slot="{ Component, route }">
              <component :is="Component" :key="route.path" />
          </router-view>
      </div>
    </main>
  </div>
</template>

<script lang="ts">
import { defineComponent } from 'vue';
import type { PropType } from 'vue';
import {
  LayoutDashboard,
  LogOut,
} from 'lucide-vue-next';
import type { NavGroup } from '@/shared/types';
import { useAuthStore } from '@/stores/authStore';
import TheSidebar from '@/shared/components/TheSidebar.vue';
import { useI18n } from '@/shared/composables/useI18n';

export default defineComponent({
  name: 'MainLayout',
  components: {
    LayoutDashboard,
    LogOut,
    TheSidebar,
  },
  props: {
    navGroups: {
      type: Array as PropType<NavGroup[]>,
      required: true,
    },
  },
  setup() {
    const authStore = useAuthStore();
    // Expose the i18n composable to both template ($setup via `return`) and
    // Options-API handlers below. `locale` is a Vue ref so template uses .value
    // implicitly; template bindings read as `locale` unwrapped.
    const { t, locale, setLocale } = useI18n();
    return { authStore, t, locale, setLocale };
  },
  data() {
    return {
      isCollapsed: false,
    };
  },
  computed: {
    currentRole(): string {
      return this.authStore.currentRole;
    },
    visibleNavGroups(): NavGroup[] {
      const role = this.currentRole;
      // Explicit allowlist — every nav item declares which roles may see it.
      // No SUP/SYS bypass because some surfaces (table management, POS, kitchen)
      // are tied to a specific uposId that SUP doesn't carry in its JWT.
      // Platform-wide items (master data, benefits admin, promotion) already
      // list `SUP` in their `roles` arrays, so nothing regresses.
      return this.navGroups
        .map(group => ({
          ...group,
          items: group.items.filter(item => item.roles.includes(role)),
        }))
        .filter(group => group.items.length > 0);
    },
  },
  methods: {
    async handleLogout() {
      await this.authStore.logout();
      this.$router.push('/login');
    },
  },
});
</script>

<style scoped>
.hidden-scrollbar::-webkit-scrollbar { display: none; }
.hidden-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }

.custom-scrollbar::-webkit-scrollbar { width: 6px; }
.custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
.custom-scrollbar::-webkit-scrollbar-thumb { background: #e2e8f0; border-radius: 10px; }
.custom-scrollbar::-webkit-scrollbar-thumb:hover { background: #cbd5e1; }

.fade-slide-enter-active,
.fade-slide-leave-active {
  transition: all 0.4s cubic-bezier(0.4, 0, 0.2, 1);
}

.fade-slide-enter-from {
  opacity: 0;
  transform: translateY(20px);
}

.fade-slide-leave-to {
  opacity: 0;
  transform: translateY(-20px);
}
</style>
