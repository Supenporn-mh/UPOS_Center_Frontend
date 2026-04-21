import {
  Building2,
  MapPin,
  UserCog,
  Users,
  CreditCard,
  FolderTree,
  LayoutGrid,
  Package,
} from 'lucide-vue-next'
import type { NavItem, NavGroup } from '@/shared/types'
import { ROLE } from '@/shared/constants'

export { routes } from './router'

// Nav items — grouped visually in the sidebar under "Master Data"
// Role split:
//   SUP/SYS — platform ops (upos CRUD + admin-user CRUD) + everything org-scoped
//   ADM     — org-scoped only: branch/member/card/category/panel/product of their own UPOS
//             (upos + admin hidden — SUP owns those)
//   ADB     — branch-scoped read (card)
const PLATFORM_VIEWERS = [ROLE.SUPER_ADMIN, ROLE.SYSTEM]
const ORG_VIEWERS = [ROLE.ADMIN, ROLE.SUPER_ADMIN, ROLE.SYSTEM]
const CARD_VIEWERS = [ROLE.ADMIN, ROLE.ADMIN_BRANCH, ROLE.SUPER_ADMIN, ROLE.SYSTEM]

export const navItems: NavItem[] = [
  // Organization structure — SUP/SYS only (ADM doesn't create orgs or other admins)
  { nameKey: 'nav.upos', path: '/admin/upos', icon: Building2, roles: PLATFORM_VIEWERS },
  { nameKey: 'nav.branch', path: '/admin/branch', icon: MapPin, roles: ORG_VIEWERS },

  // People
  { nameKey: 'nav.admin', path: '/admin/admin', icon: UserCog, roles: PLATFORM_VIEWERS },
  { nameKey: 'nav.member', path: '/admin/member', icon: Users, roles: ORG_VIEWERS },
  { nameKey: 'nav.card', path: '/admin/card', icon: CreditCard, roles: CARD_VIEWERS },

  // Catalog — Product Attributes are edited inline in the Product edit drawer
  // (no separate nav entry); the `/admin/product-attribute` route is kept for
  // deep-link compatibility only.
  { nameKey: 'nav.category', path: '/admin/category', icon: FolderTree, roles: ORG_VIEWERS },
  { nameKey: 'nav.panel', path: '/admin/panel', icon: LayoutGrid, roles: ORG_VIEWERS },
  { nameKey: 'nav.product', path: '/admin/product', icon: Package, roles: ORG_VIEWERS },
]

export const navGroup: NavGroup = {
  labelKey: 'nav.group.master_data',
  items: navItems,
}
