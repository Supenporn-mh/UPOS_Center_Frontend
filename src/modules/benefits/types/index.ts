export interface Permission {
  id: string
  name: string
  type: 'auto_reset' | 'top_up'
  icon: string
  fundTypes: string[]
  value: number
  frequency: 'Daily' | 'Weekly' | 'Monthly'
  frequencySub: string | null
  timesPerCycle: number | null
  timesPerDay: number | null
  amountPerTime: number | null
  status: 'Active' | 'Inactive'
  // Additional fields from useApp
  timesPerWeek: number | null
  timesPerMonth: number | null
  totalValue: number | null
  specificWeeks: number[]
  monthlyCycleType: 'full_month' | 'first_day' | 'last_day' | 'specific_date'
  monthlyDates: number[]
  monthlySpecificDay: number | null
  matrixDays: number[]
  allowRollover: boolean
  amountPerTimeScope: 'per_day' | 'per_week' | 'per_month'
  topUpRoles: string[]
}

export interface Branch {
  id: string
  name: string
  type: string
  status: 'Active' | 'Inactive'
  permissions: string[]
  pendingSync: boolean
}

export interface Employee {
  id: string
  externalId: string
  name: string
  name_en: string
  email: string
  card_sn: string
  status: 'Active' | 'Inactive'
  groups: string[]
}

export interface GroupRule {
  permId: string
  validFrom: string
  validTo: string
}

export interface EmployeeGroup {
  id: string
  name: string
  rules: GroupRule[]
  status?: 'Active' | 'Inactive'
}

export interface AuditLog {
  id: number
  admin: string
  action: string
  details: string
  timestamp: string
}

export interface User {
  id: string
  name: string
  username: string
  password: string
  role: string
  status: 'Active' | 'Inactive'
}

export interface BranchConfigEntry {
  enabled: boolean
  validFrom: string
  validTo: string
}

export interface BranchConfig {
  [permissionId: string]: BranchConfigEntry
}

export interface Toast {
  type: 'success' | 'error' | 'warning' | 'info'
  message: string
}
