import { createRouter, createWebHistory } from 'vue-router'
import MainLayout from '@/shared/layouts/MainLayout.vue'
import * as tableManagement from '@/modules/table-management'
import * as benefits from '@/modules/benefits'
import * as benefitsAdmin from '@/modules/benefits-admin'
import * as promotions from '@/modules/promotions'
import * as center from '@/modules/center'
import type { NavGroup } from '@/shared/types'
import { useAuthStore } from '@/stores/authStore'
import type { UserRole } from '@/shared/types/api'

// Register all modules here
// Order controls nav sidebar order: Master Data → Benefits Admin → Tables →
// legacy Benefits (permission workflow UI) → Promotions.
const modules = [center, benefitsAdmin, tableManagement, benefits, promotions]

// Collect all nav groups from modules
export const allNavGroups: NavGroup[] = modules.map(m => m.navGroup)

// Collect all routes from modules
const moduleRoutes = modules.flatMap(m => m.routes)

const router = createRouter({
  history: createWebHistory(),
  routes: [
    {
      path: '/login',
      name: 'Login',
      component: () => import('@/views/LoginView.vue'),
      meta: { public: true },
    },
    {
      path: '/auth/redirect',
      name: 'AuthRedirect',
      component: () => import('@/views/RedirectAuthView.vue'),
      meta: { public: true },
    },
    {
      // Authenticated-but-unauthorized landing. Shown when `meta.roles` gate
      // rejects the current role. `?from=...` carries the attempted path.
      path: '/403',
      name: 'Forbidden',
      component: () => import('@/views/ForbiddenView.vue'),
    },
    {
      path: '/',
      component: MainLayout,
      props: { navGroups: allNavGroups },
      children: [
        { path: '', redirect: '/tables' },
        ...moduleRoutes,
      ],
    },
  ],
})

// ─── Navigation guard ────────────────────────────────────────────────────────
// Three-tier check:
//   1. `meta.public` routes bypass auth entirely (login / redirect)
//   2. Authentication gate — unauthenticated → /login with redirect param
//   3. Authorization gate — `meta.roles?: UserRole[]` matched against `authStore.currentRole`
//
// Module routes can opt in by setting `meta: { roles: ['SUP', 'ADM'] }` — see
// apocaly/frontend/api-mapping.md for the role → capability matrix.
router.beforeEach((to) => {
  const authStore = useAuthStore()

  // Public bypass
  if (to.meta.public) {
    if (authStore.isAuthenticated && to.name === 'Login') return '/'
    return true
  }

  // Authentication gate
  if (!authStore.isAuthenticated) {
    return { path: '/login', query: { redirect: to.fullPath } }
  }

  // Authorization gate — `meta.roles` checked against authStore.currentRole.
  // Failed check lands on /403 carrying `from=` so the view can tell the user
  // which URL they attempted.
  const allowed = (to.meta as { roles?: UserRole[] }).roles
  if (allowed && allowed.length > 0) {
    const role = authStore.currentRole
    if (!role || !allowed.includes(role as UserRole)) {
      return { path: '/403', query: { from: to.fullPath } }
    }
  }

  return true
})

export default router
