import type { RouteRecordRaw } from 'vue-router'

export const routes: RouteRecordRaw[] = [
  {
    path: '/promotions',
    name: 'PromotionsList',
    meta: { title: 'รายการโปรโมชัน' },
    component: () => import('./views/PromotionList.vue'),
  },
  {
    path: '/promotions/create',
    name: 'PromotionsCreate',
    meta: { title: 'สร้างโปรโมชัน' },
    component: () => import('./views/PromotionForm.vue'),
  },
  {
    path: '/promotions/:id/edit',
    name: 'PromotionsEdit',
    meta: { title: 'แก้ไขโปรโมชัน' },
    component: () => import('./views/PromotionForm.vue'),
    props: true,
  },
  {
    path: '/promotions/:id',
    name: 'PromotionsDetail',
    meta: { title: 'รายละเอียดโปรโมชัน' },
    component: () => import('./views/PromotionForm.vue'),
    props: (route) => ({ id: route.params.id, readonly: true }),
  },
  {
    path: '/promotions/history',
    name: 'PromotionsHistory',
    meta: { title: 'ประวัติการใช้งานโปรโมชัน' },
    component: () => import('./views/HistoryView.vue'),
  },
  {
    path: '/promotions/dashboard',
    name: 'PromotionsDashboard',
    meta: { title: 'แดชบอร์ดภาพรวม' },
    component: () => import('./views/DashboardView.vue'),
  },
  {
    path: '/promotions/reports',
    name: 'PromotionsReports',
    meta: { title: 'รายงานภาพรวม' },
    component: () => import('./views/ReportView.vue'),
  },
  {
    path: '/promotions/pos-display',
    name: 'PromotionsPosDisplay',
    meta: { title: 'แสดงผลบนหน้า POS' },
    component: () => import('./views/PosDisplayView.vue'),
  },
  {
    path: '/promotions/panels',
    name: 'PromotionsPanelManagement',
    meta: { title: 'รายการ Panel' },
    component: () => import('./views/PanelManagementView.vue'),
  },
]
