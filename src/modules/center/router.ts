import type { RouteRecordRaw } from 'vue-router'

// Role allowlists match the backend's center-api.md §Access-control matrix.
// SUP (super admin) + SYS (system/machine) can touch everything; ADM manages
// org/branch/users; ADB is branch-scoped so it's excluded from org-level routes.
// Card admin adds ADB (ADM + ADB + SUP + SYS) per backend route config.
const ORG_ROLES = ['SUP', 'SYS', 'ADM']
const CARD_ROLES = ['SUP', 'SYS', 'ADM', 'ADB']

export const routes: RouteRecordRaw[] = [
  // Organization structure
  {
    path: '/admin/upos',
    name: 'CenterUpos',
    meta: { titleKey: 'nav.upos', roles: ORG_ROLES },
    component: () => import('./views/UposView.vue'),
  },
  {
    path: '/admin/branch',
    name: 'CenterBranch',
    meta: { titleKey: 'nav.branch', roles: ORG_ROLES },
    component: () => import('./views/BranchView.vue'),
  },

  // People
  {
    path: '/admin/admin',
    name: 'CenterAdmin',
    meta: { titleKey: 'nav.admin', roles: ORG_ROLES },
    component: () => import('./views/AdminView.vue'),
  },
  {
    path: '/admin/member',
    name: 'CenterMember',
    meta: { titleKey: 'nav.member', roles: ORG_ROLES },
    component: () => import('./views/MemberView.vue'),
  },
  {
    path: '/admin/card',
    name: 'CenterCard',
    meta: { titleKey: 'nav.card_long', roles: CARD_ROLES },
    component: () => import('./views/CardDataView.vue'),
  },

  // Catalog
  {
    path: '/admin/category',
    name: 'CenterCategory',
    meta: { titleKey: 'nav.category_long', roles: ORG_ROLES },
    component: () => import('./views/CategoryView.vue'),
  },
  {
    path: '/admin/panel',
    name: 'CenterPanel',
    meta: { titleKey: 'nav.panel_long', roles: ORG_ROLES },
    component: () => import('./views/PanelView.vue'),
  },
  {
    path: '/admin/product',
    name: 'CenterProduct',
    meta: { titleKey: 'nav.product', roles: ORG_ROLES },
    component: () => import('./views/ProductView.vue'),
  },
  {
    path: '/admin/product-attribute',
    name: 'CenterProductAttribute',
    meta: { titleKey: 'nav.product_attribute', roles: ORG_ROLES },
    component: () => import('./views/ProductAttributeView.vue'),
  },
]
