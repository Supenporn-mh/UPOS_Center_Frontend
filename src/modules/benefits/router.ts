import type { RouteRecordRaw } from 'vue-router'
import { ROLE } from '@/shared/constants'

// Phase E.1 (ADR-007): sidebar rationalized 7 → 5 items.
// Dropped: /benefits/users (dup of /admin/admin), /benefits/wallet-config
// (dup of /admin/benefit-wallet), /benefits/branches/:id (merged into list drawer).
export const routes: RouteRecordRaw[] = [
  {
    path: '/benefits/permissions',
    name: 'BenefitsMasterBenefits',
    meta: { title: 'สิทธิ์สวัสดิการกลาง', roles: [ROLE.SUPER_ADMIN, ROLE.SYSTEM] },
    component: () => import('./views/MasterBenefitsView.vue'),
  },
  {
    path: '/benefits/branches',
    name: 'BenefitsUposBenefits',
    meta: { title: 'การจัดการสาขา', roles: [ROLE.SUPER_ADMIN, ROLE.SYSTEM] },
    component: () => import('./views/UposBenefitsView.vue'),
  },
  {
    // Phase E.6: ADM per-UPOS opt-in for SUP-assigned benefits
    path: '/benefits/select',
    name: 'BenefitsUposSelect',
    meta: { title: 'เลือกใช้สวัสดิการ', roles: [ROLE.ADMIN, ROLE.ADMIN_BRANCH] },
    component: () => import('./views/UposSelectBenefitView.vue'),
  },
  {
    path: '/benefits/employee-groups',
    name: 'BenefitsEmployeeGroups',
    // Phase E.1: ADM/ADB only — SUP is excluded per role split (employee ops owned by UPOS admin)
    meta: { title: 'กลุ่มพนักงาน', roles: [ROLE.ADMIN, ROLE.ADMIN_BRANCH] },
    component: () => import('./views/EmployeeGroupsView.vue'),
  },
  {
    path: '/benefits/employees',
    name: 'BenefitsEmployees',
    meta: { title: 'รายชื่อพนักงาน', roles: [ROLE.ADMIN, ROLE.ADMIN_BRANCH] },
    component: () => import('./views/EmployeesView.vue'),
  },
  {
    path: '/benefits/audit-logs',
    name: 'BenefitsAuditLogs',
    meta: { title: 'ประวัติการทำรายการ', roles: [ROLE.ADMIN, ROLE.ADMIN_BRANCH] },
    component: () => import('./views/AuditLogsView.vue'),
  },
]
