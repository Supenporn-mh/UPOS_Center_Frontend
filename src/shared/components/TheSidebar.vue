<template>
  <aside
    :class="isCollapsed ? 'w-20' : 'w-72'"
    class="bg-white border-r border-slate-200/60 flex flex-col transition-all duration-500 ease-in-out z-30 shadow-2xl shadow-indigo-100/20"
  >
    <!-- Logo -->
    <div class="h-24 flex items-center px-8 shrink-0">
      <div class="w-20 h-20 rounded-2xl flex items-center justify-center shadow-lg shadow-indigo-200 shrink-0">
        <span class="text-white font-black text-xl italic">
          <img src="@/assets/logo.png" alt="Logo" class="w-10 h-10">
        </span>
      </div>
      <span v-if="!isCollapsed" class="ml-4 font-black text-2xl tracking-tighter text-slate-800 uppercase italic">{{ t('sidebar.brand') }}</span>
    </div>

    <!-- Navigation -->
    <nav class="flex-1 px-4 py-6 space-y-2 overflow-y-auto hidden-scrollbar">
      <div v-for="group in navGroups" :key="group.labelKey ?? group.label">
        <!-- Group Title (Collapsible) -->
        <button
          v-if="!isCollapsed"
          @click="toggleGroup(group)"
          class="w-full flex items-center justify-between px-4 py-2.5 rounded-xl hover:bg-slate-50 transition-all group"
        >
          <span class="text-[11px] font-black uppercase tracking-widest text-slate-400/70 group-hover:text-slate-600 transition-colors">{{ group.labelKey ? t(group.labelKey) : group.label }}</span>
          <ChevronDown
            class="w-3.5 h-3.5 text-slate-300 group-hover:text-slate-500 transition-all duration-300"
            :class="isGroupOpen(group) ? 'rotate-0' : '-rotate-90'"
          />
        </button>
        <div v-else class="mx-auto mb-2 w-6 border-t border-slate-200"></div>

        <!-- Group Items -->
        <transition name="collapse">
          <div v-show="isCollapsed || isGroupOpen(group)" class="space-y-1 mt-1">
            <router-link
              v-for="item in group.items"
              :key="item.path"
              :to="item.path"
              class="flex items-center px-4 py-3.5 rounded-2xl transition-all duration-300 group relative overflow-hidden"
              :class="isActive(item.path) ? 'bg-indigo-600 text-white shadow-xl shadow-indigo-100' : 'text-slate-400 hover:bg-slate-50 hover:text-slate-700'"
            >
              <component :is="item.icon" class="w-5 h-5 shrink-0" />
              <span v-if="!isCollapsed" class="ml-4 font-bold text-sm tracking-wide">{{ item.nameKey ? t(item.nameKey) : item.name }}</span>

              <!-- Active Indicator dot when collapsed -->
              <div v-if="isCollapsed && isActive(item.path)" class="absolute right-0 top-1/2 -translate-y-1/2 w-1.5 h-1.5 bg-white rounded-full mr-2"></div>
            </router-link>
          </div>
        </transition>
      </div>
    </nav>

    <!-- User Profile -->
    <div class="p-6 border-t border-slate-100">
      <div class="flex items-center p-3 rounded-3xl bg-slate-50 border border-slate-200/40 relative group cursor-pointer hover:bg-white hover:shadow-lg transition-all">
        <div class="w-10 h-10 bg-indigo-100 rounded-xl flex items-center justify-center text-indigo-600 font-bold shrink-0">
          <User class="w-5 h-5" />
        </div>
        <div v-if="!isCollapsed" class="ml-3 overflow-hidden">
          <p class="text-sm font-black text-slate-800 truncate">{{ t('sidebar.user_placeholder') }}</p>
          <p class="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{{ t('sidebar.brand') }}</p>
        </div>
        <ChevronRight v-if="!isCollapsed" class="ml-auto w-4 h-4 text-slate-300 group-hover:text-indigo-400 transition-colors" />
      </div>
    </div>
  </aside>
</template>

<script lang="ts">
import { defineComponent, reactive } from 'vue';
import type { PropType } from 'vue';
import {
  ChevronRight,
  ChevronDown,
  User
} from 'lucide-vue-next';
import type { NavGroup } from '@/shared/types';
import { useI18n } from '@/shared/composables/useI18n';

export default defineComponent({
  name: 'TheSidebar',
  components: {
    ChevronRight,
    ChevronDown,
    User,
  },
  props: {
    navGroups: {
      type: Array as PropType<NavGroup[]>,
      required: true,
    },
    isCollapsed: {
      type: Boolean,
      required: true,
    },
  },
  setup() {
    // Initialize all groups as open. Key on labelKey ?? label so a group
    // keeps its collapsed state across locale toggles (localized label
    // strings would otherwise split state between TH + EN).
    const openGroups = reactive<Record<string, boolean>>({})
    const { t } = useI18n()

    function groupKey(group: NavGroup): string {
      return group.labelKey ?? group.label ?? ''
    }

    function isGroupOpen(group: NavGroup): boolean {
      return openGroups[groupKey(group)] !== false
    }

    function toggleGroup(group: NavGroup) {
      const key = groupKey(group)
      openGroups[key] = !isGroupOpen(group)
    }

    return { t, openGroups, isGroupOpen, toggleGroup }
  },
  methods: {
    isActive(path: string): boolean {
      // Exact match first, then check sub-paths only if this path is not another nav item's parent
      if (this.$route.path === path) return true
      if (!this.$route.path.startsWith(path + '/')) return false
      // Don't match parent if a more specific nav item exists (e.g. /promotions vs /promotions/history)
      const allPaths = this.navGroups.flatMap(g => g.items.map(i => i.path))
      return !allPaths.some(p => p !== path && p.startsWith(path + '/') && this.$route.path.startsWith(p))
    },
  },
});
</script>

<style scoped>
.hidden-scrollbar::-webkit-scrollbar { display: none; }
.hidden-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }

.collapse-enter-active,
.collapse-leave-active {
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  overflow: hidden;
}

.collapse-enter-from,
.collapse-leave-to {
  opacity: 0;
  max-height: 0;
}

.collapse-enter-to,
.collapse-leave-from {
  opacity: 1;
  max-height: 500px;
}
</style>
