<template>
  <nav class="flex items-center gap-2 text-[13px] font-medium animate-in fade-in slide-in-from-left-2 duration-500">
    <div v-for="(crumb, index) in breadcrumbs" :key="index" class="flex items-center gap-2">
      <button
        @click="navigate(crumb.path)"
        class="transition-all uppercase tracking-widest text-[11px]"
        :class="[
          (index === breadcrumbs.length - 1 || crumb.path === '#')
            ? 'text-gray-900 font-bold cursor-default'
            : 'text-gray-400 hover:text-indigo-600 cursor-pointer pointer-events-auto'
        ]"
        :disabled="index === breadcrumbs.length - 1 || crumb.path === '#'"
      >
        {{ crumb.label }}
      </button>

      <span v-if="index < breadcrumbs.length - 1" class="text-gray-300 px-1 opacity-50">/</span>
    </div>
  </nav>
</template>

<script lang="ts">
import { defineComponent } from 'vue'
import { ChevronRight } from 'lucide-vue-next'
import { ROLE } from '@/shared/constants'

export default defineComponent({
  name: 'BreadcrumbNavigation',
  components: { ChevronRight },
  props: {
    userRole: { type: String, required: true },
    managingBranch: { type: Object, default: null }
  },
  computed: {
    branchName(): string {
      return this.managingBranch?.name || 'สาขา'
    },
    breadcrumbs(): Array<{ label: string; path: string }> {
      const crumbs: Array<{ label: string; path: string }> = []

      // 1. Root level (Always shows 'Admin')
      const rootPath = this.userRole === ROLE.ADMIN ? '/branches' : '/wallet-config'
      crumbs.push({ label: 'Admin', path: rootPath })

      // 2. Logic based on Role & Context
      const currentPath = this.$route.path
      const isBranchModule = ['/wallet-config', '/employee-groups', '/employees'].includes(currentPath)

      if (isBranchModule && this.userRole === ROLE.ADMIN) {
        // System Admin: Show the path to the branch
        crumbs.push({ label: 'การจัดการสาขา', path: '/branches' })
        if (this.managingBranch) {
          // Branch Name as a non-clickable label
          crumbs.push({ label: this.branchName, path: '#' })
        }
      }

      // 3. Current Page Label (Last item)
      const pageLabel = (this.$route.meta?.label as string) || 'หน้าหลัก'
      crumbs.push({ label: pageLabel, path: '#' })

      return crumbs
    }
  },
  methods: {
    navigate(path: string): void {
      if (path !== '#') {
        this.$router.push(path)
      }
    }
  }
})
</script>
