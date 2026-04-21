import { Map, Receipt, ChefHat, Wrench } from 'lucide-vue-next'
import type { NavItem, NavGroup } from '@/shared/types'
import { ROLE } from '@/shared/constants'

export { routes } from './router'

// Role policy — storefront ops are scoped to operational roles only.
//
// SUP / SYS are **platform-level** (no uposId in their JWT) and don't belong
// in day-to-day table management: zones/tables are tied to a specific upos
// so a SUP create would fail backend validation anyway (`upos: ""`). Keep
// them focused on master-data governance (org/branch/admin/member/product/…).
//
// Phase E.5 (2026-04-19): ADM scope trimmed to floor-plan only. Daily POS /
// kitchen / table-tools belong to operational roles (ADB/CSH/KTC). ADM sets
// up the layout; hands-on ops are run by branch-level staff.
//
// ADM       = floor plan setup (zones + tables layout) only
// ADB       = branch manager — full view (plan + POS + kitchen + tools)
// CSH       = cashier (POS order entry + checkout)
// KTC       = kitchen staff (view queue + mark served)
export const navItems: NavItem[] = [
  { nameKey: 'nav.tables', path: '/tables', icon: Map, roles: [ROLE.ADMIN, ROLE.ADMIN_BRANCH] },
  { nameKey: 'nav.order', path: '/tables/order', icon: Receipt, roles: [ROLE.ADMIN_BRANCH, ROLE.CASHIER] },
  { nameKey: 'nav.kitchen', path: '/tables/kitchen', icon: ChefHat, roles: [ROLE.ADMIN_BRANCH, ROLE.KITCHEN] },
  { nameKey: 'nav.table_tools', path: '/tables/tools', icon: Wrench, roles: [ROLE.ADMIN_BRANCH] },
]

export const navGroup: NavGroup = {
  labelKey: 'nav.group.storefront',
  items: navItems,
}
