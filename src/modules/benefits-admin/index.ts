import { Wallet, Gift, Coins, UserPlus, Zap } from 'lucide-vue-next'
import type { NavItem, NavGroup } from '@/shared/types'
import { ROLE } from '@/shared/constants'

export { routes } from './router'

// Phase E.1 (ADR-007): SUP uses /benefits/permissions (MasterBenefitsView tabs)
// instead of this group — drop SUP from the allowlists to avoid sidebar duplication.
const ADMIN_VIEWERS = [ROLE.ADMIN]
const POS_VIEWERS = [ROLE.ADMIN, ROLE.ADMIN_BRANCH, ROLE.CASHIER]

export const navItems: NavItem[] = [
  { nameKey: 'nav.benefit_credit', path: '/admin/benefit-credit', icon: Coins, roles: ADMIN_VIEWERS },
  { nameKey: 'nav.benefit_food', path: '/admin/benefit-food', icon: Gift, roles: ADMIN_VIEWERS },
  { nameKey: 'nav.benefit_wallet', path: '/admin/benefit-wallet', icon: Wallet, roles: ADMIN_VIEWERS },
  { nameKey: 'nav.employee_benefit', path: '/admin/employee-benefit', icon: UserPlus, roles: ADMIN_VIEWERS },
  { nameKey: 'nav.wallet_use', path: '/admin/wallet-use', icon: Zap, roles: POS_VIEWERS },
]

export const navGroup: NavGroup = {
  labelKey: 'nav.group.benefits_admin',
  items: navItems,
}
