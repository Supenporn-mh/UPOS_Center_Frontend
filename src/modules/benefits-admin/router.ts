import type { RouteRecordRaw } from 'vue-router'

// Benefits config management — distinct from the existing /benefits/* views
// (which are mock-UI for permission workflow). These routes give admins CRUD
// access to real backend BenefitCredit / BenefitFood / BenefitWallet configs
// and direct employee assignments. See apocaly/contracts/benefits-api.md.
const BENEFIT_ADMIN_ROLES = ['SUP', 'SYS', 'ADM']

export const routes: RouteRecordRaw[] = [
  {
    path: '/admin/benefit-credit',
    name: 'BenefitCredit',
    meta: { titleKey: 'nav.benefit_credit', roles: BENEFIT_ADMIN_ROLES },
    component: () => import('./views/BenefitCreditView.vue'),
  },
  {
    path: '/admin/benefit-food',
    name: 'BenefitFood',
    meta: { titleKey: 'nav.benefit_food', roles: BENEFIT_ADMIN_ROLES },
    component: () => import('./views/BenefitFoodView.vue'),
  },
  {
    path: '/admin/benefit-wallet',
    name: 'BenefitWallet',
    meta: { titleKey: 'nav.benefit_wallet', roles: BENEFIT_ADMIN_ROLES },
    component: () => import('./views/BenefitWalletView.vue'),
  },
  {
    path: '/admin/employee-benefit',
    name: 'EmployeeBenefit',
    meta: { titleKey: 'nav.employee_benefit', roles: BENEFIT_ADMIN_ROLES },
    component: () => import('./views/EmployeeBenefitView.vue'),
  },
  // Point-of-use — Cashier/Kitchen might need access too (wallet use at bill time)
  {
    path: '/admin/wallet-use',
    name: 'WalletUse',
    meta: { titleKey: 'nav.wallet_use', roles: ['SUP', 'SYS', 'ADM', 'ADB', 'CSH'] },
    component: () => import('./views/WalletUseView.vue'),
  },
]
