import { Building2, Shield, Users, FolderTree, ScrollText, CheckSquare } from 'lucide-vue-next'
import type { NavItem, NavGroup } from '@/shared/types'
import { ROLE } from '@/shared/constants'

export { routes } from './router'

// Phase E.1 (ADR-007): sidebar 7 → 5 items.
// - Dropped "จัดการผู้ใช้งาน" (duplicate of /admin/admin in Master Data)
// - Dropped "ตั้งค่า Wallet" (duplicate of /admin/benefit-wallet in benefits-admin)
// - Role split:
//   - SUP/SYS: master benefit catalog + UPOS assignment (permissions + branches)
//   - ADM/ADB: employee-scoped ops (groups + employees + audit logs) — SUP doesn't touch
//     per-UPOS employee records; ADM of each UPOS manages its own.
export const navItems: NavItem[] = [
  { name: 'สิทธิ์สวัสดิการกลาง', path: '/benefits/permissions', icon: Shield, roles: [ROLE.SUPER_ADMIN, ROLE.SYSTEM] },
  { name: 'การจัดการสาขา', path: '/benefits/branches', icon: Building2, roles: [ROLE.SUPER_ADMIN, ROLE.SYSTEM] },
  // Phase E.6: ADM opts in to SUP-assigned benefits for their UPOS + sets date window
  { name: 'เลือกใช้สวัสดิการ', path: '/benefits/select', icon: CheckSquare, roles: [ROLE.ADMIN, ROLE.ADMIN_BRANCH] },
  { name: 'กลุ่มพนักงาน', path: '/benefits/employee-groups', icon: FolderTree, roles: [ROLE.ADMIN, ROLE.ADMIN_BRANCH] },
  { name: 'รายชื่อพนักงาน', path: '/benefits/employees', icon: Users, roles: [ROLE.ADMIN, ROLE.ADMIN_BRANCH] },
  { name: 'ประวัติการทำรายการ', path: '/benefits/audit-logs', icon: ScrollText, roles: [ROLE.ADMIN, ROLE.ADMIN_BRANCH] },
]

export const navGroup: NavGroup = {
  label: 'สวัสดิการ',
  items: navItems,
}
