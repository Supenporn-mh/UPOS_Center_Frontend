import type { RouteRecordRaw } from 'vue-router'

// Role allowlists — backend tables-service currently accepts any authenticated
// user, but FE is more restrictive for POS/kitchen screens.
// Phase E.5: ADM excluded from day-to-day ops (POS/kitchen/tools) — floor plan only.
const POS_ROLES = ['ADB', 'CSH']
const KITCHEN_ROLES = ['ADB', 'KTC']
const TOOLS_ROLES = ['ADB']

export const routes: RouteRecordRaw[] = [
  {
    path: '/tables',
    name: 'FloorPlan',
    meta: { titleKey: 'nav.tables' },
    component: () => import('./views/FloorPlan.vue'),
  },
  {
    path: '/tables/order',
    name: 'OrderView',
    meta: { titleKey: 'page.order', roles: POS_ROLES },
    component: () => import('./views/OrderView.vue'),
  },
  {
    path: '/tables/kitchen',
    name: 'KitchenView',
    meta: { titleKey: 'nav.kitchen', roles: KITCHEN_ROLES },
    component: () => import('./views/KitchenView.vue'),
  },
  {
    path: '/tables/tools',
    name: 'TableTools',
    meta: { titleKey: 'page.table_tools', roles: TOOLS_ROLES },
    component: () => import('./views/TableToolsView.vue'),
  },
  {
    path: '/tables/menu',
    name: 'MenuManagement',
    meta: { title: 'จัดการเมนู' /* legacy — mock view pending backend design */ },
    component: () => import('./views/MenuManagement.vue'),
  },
]
