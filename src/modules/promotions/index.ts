import { Tag, ScrollText } from 'lucide-vue-next'
import type { NavItem, NavGroup } from '@/shared/types'
import { ROLE } from '@/shared/constants'

export { routes } from './router'

export const navItems: NavItem[] = [
  { name: 'รายการโปรโมชัน', path: '/promotions', icon: Tag, roles: [ROLE.ADMIN, ROLE.SUPER_ADMIN] },
  { name: 'ประวัติการใช้งานโปรโมชัน', path: '/promotions/history', icon: ScrollText, roles: [ROLE.ADMIN, ROLE.SUPER_ADMIN] },
]

export const navGroup: NavGroup = {
  label: 'โปรโมชัน',
  items: navItems,
}
