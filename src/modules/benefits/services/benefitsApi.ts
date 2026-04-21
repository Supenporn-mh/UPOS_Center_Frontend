// Typed API module for the benefits-service — gateway proxy prefix `/wallet/*`.
// See apocaly/contracts/benefits-api.md for the full contract.
//
// The existing `benefitsService.ts` is a 100% in-memory mock; this module is
// the typed surface that Phase D views will consume directly. Mock service is
// retained until all views have migrated (tracked in apocaly/frontend/api-mapping.md).

import { http, list } from '@/shared/utils/http'
import type { PaginatedEnvelope } from '@/shared/types/api'

// ─── Shared types ────────────────────────────────────────────────────────────

export type BenefitFrequency = 'DAILY' | 'WEEKLY' | 'MONTHLY' | 'YEARLY' | 'CYCLE'
export type BenefitStatus = 'ACTIVE' | 'INACTIVE'

export interface ListParams {
  search?: string
  uposCode?: string
  status?: BenefitStatus
  page?: number
  limit?: number
}

/** Minimal success shape for ops that return `{ data: { id } }`. */
export interface IdResponse {
  id: string
}

// ─── 2. BenefitCredit (5) ────────────────────────────────────────────────────

export interface BenefitCredit {
  id: string
  // Phase E.1 (ADR-007): single uposCode → uposCodes[]
  uposCodes: string[]
  code: string
  name: string
  details?: string
  frequencyConfig: Record<string, unknown>
  benefitProgram?: Record<string, unknown>
  groupIds: string[]
  rollover?: boolean
  maxAmount?: number
  status: BenefitStatus
  createdAt: string
  updatedAt: string
}

export const benefitCreditApi = {
  list(params: ListParams = {}): Promise<PaginatedEnvelope<BenefitCredit>> {
    return list<BenefitCredit>('/wallet/benefit-credit/list', { params })
  },
  async getById(creditId: string): Promise<BenefitCredit> {
    const res = await http.get<{ data: BenefitCredit }>(`/wallet/benefit-credit/${creditId}`)
    return res.data.data
  },
  async create(body: Partial<BenefitCredit>): Promise<IdResponse> {
    const res = await http.post<{ data: IdResponse }>('/wallet/benefit-credit', body)
    return res.data.data
  },
  async update(creditId: string, body: Partial<BenefitCredit>): Promise<IdResponse> {
    const res = await http.put<{ data: IdResponse }>(`/wallet/benefit-credit/${creditId}`, body)
    return res.data.data
  },
  async remove(creditId: string): Promise<void> {
    await http.delete(`/wallet/benefit-credit/${creditId}`)
  },
}

// ─── 3. BenefitFood (5) ──────────────────────────────────────────────────────

export interface BenefitFood {
  id: string
  // Phase E.1 (ADR-007): single uposCode → uposCodes[]
  uposCodes: string[]
  code: string
  name: string
  details?: string
  frequencyConfig: Record<string, unknown>
  periodConfig?: Record<string, unknown>
  groupIds: string[]
  status: BenefitStatus
  createdAt: string
  updatedAt: string
}

export const benefitFoodApi = {
  list(params: ListParams = {}): Promise<PaginatedEnvelope<BenefitFood>> {
    return list<BenefitFood>('/wallet/benefit-food/list', { params })
  },
  async getById(foodId: string): Promise<BenefitFood> {
    const res = await http.get<{ data: BenefitFood }>(`/wallet/benefit-food/${foodId}`)
    return res.data.data
  },
  async create(body: Partial<BenefitFood>): Promise<IdResponse> {
    const res = await http.post<{ data: IdResponse }>('/wallet/benefit-food', body)
    return res.data.data
  },
  async update(foodId: string, body: Partial<BenefitFood>): Promise<IdResponse> {
    const res = await http.put<{ data: IdResponse }>(`/wallet/benefit-food/${foodId}`, body)
    return res.data.data
  },
  async remove(foodId: string): Promise<void> {
    await http.delete(`/wallet/benefit-food/${foodId}`)
  },
}

// ─── 4. BenefitWallet (7 — 5 CRUD + use/top-up/withdraw) ─────────────────────

export interface BenefitWallet {
  id: string
  // Phase E.1 (ADR-007): single uposCode → uposCodes[]
  uposCodes: string[]
  code: string
  name: string
  details?: string
  frequencyConfig: Record<string, unknown>
  periodConfig?: Record<string, unknown>
  maxUsagePerCycle?: number | null
  maxAmountPerUse?: number | null
  maxAmountPerCycle?: number | null
  groupIds: string[]
  status: BenefitStatus
  createdAt: string
  updatedAt: string
}

export interface WalletLedgerEntry {
  id: string
  walletId: string
  employeeId: string
  uposCode: string
  amount: number
  balanceAfter: number
  kind: 'USE' | 'TOP_UP' | 'WITHDRAW'
  referenceId?: string
  createdAt: string
}

export interface WalletUseBody {
  uposCode: string
  employeeId: string
  walletId: string
  amount: number
  referenceId?: string
}

export const benefitWalletApi = {
  list(params: ListParams = {}): Promise<PaginatedEnvelope<BenefitWallet>> {
    return list<BenefitWallet>('/wallet/benefit-wallet/list', { params })
  },
  async getById(walletId: string): Promise<BenefitWallet> {
    const res = await http.get<{ data: BenefitWallet }>(`/wallet/benefit-wallet/${walletId}`)
    return res.data.data
  },
  async create(body: Partial<BenefitWallet>): Promise<IdResponse> {
    const res = await http.post<{ data: IdResponse }>('/wallet/benefit-wallet', body)
    return res.data.data
  },
  async update(walletId: string, body: Partial<BenefitWallet>): Promise<IdResponse> {
    const res = await http.put<{ data: IdResponse }>(`/wallet/benefit-wallet/${walletId}`, body)
    return res.data.data
  },
  async remove(walletId: string): Promise<void> {
    await http.delete(`/wallet/benefit-wallet/${walletId}`)
  },

  /**
   * ⚡ Transactional — creates ledger entry + upserts BenefitSnapshot atomically.
   * Requires backend replica set. Throws `ApiError` with `FORBIDDEN` when the
   * employee is not eligible; `VALIDATION_ERROR` for quota/cap violations.
   */
  async use(body: WalletUseBody): Promise<WalletLedgerEntry> {
    const res = await http.post<{ data: WalletLedgerEntry }>('/wallet/benefit-wallet/use', body)
    return res.data.data
  },

  async topUp(body: WalletUseBody): Promise<WalletLedgerEntry> {
    const res = await http.post<{ data: WalletLedgerEntry }>('/wallet/benefit-wallet/top-up', body)
    return res.data.data
  },

  async withdraw(body: WalletUseBody): Promise<WalletLedgerEntry> {
    const res = await http.post<{ data: WalletLedgerEntry }>('/wallet/benefit-wallet/withdraw', body)
    return res.data.data
  },
}

// ─── 5. EmployeeGroup (4) ────────────────────────────────────────────────────

export interface GroupMembership {
  employeeId: string
  groupId: string
  uposCode: string
  createdAt: string
}

export interface EmployeeInGroup {
  employeeId: string
  employeeName?: string
  joinedAt: string
}

export const employeeGroupApi = {
  async getEmployeeGroups(employeeId: string): Promise<GroupMembership[]> {
    const res = await http.get<{ data: GroupMembership[] }>(`/wallet/employee-group/employee/${employeeId}`)
    return res.data.data
  },
  async addEmployeeToGroup(employeeId: string, body: { groupId: string; uposCode: string }): Promise<GroupMembership> {
    const res = await http.post<{ data: GroupMembership }>(`/wallet/employee-group/employee/${employeeId}`, body)
    return res.data.data
  },
  async removeEmployeeFromGroup(employeeId: string, groupId: string): Promise<void> {
    await http.delete(`/wallet/employee-group/employee/${employeeId}/group/${groupId}`)
  },
  async getGroupEmployees(groupId: string): Promise<EmployeeInGroup[]> {
    const res = await http.get<{ data: EmployeeInGroup[] }>(`/wallet/employee-group/group/${groupId}/employees`)
    return res.data.data
  },
}

// ─── 6. EmployeeBenefit — direct assignment (7) ──────────────────────────────

export interface EmployeeBenefits {
  credits: BenefitCredit[]
  foods: BenefitFood[]
  wallets: BenefitWallet[]
}

export const employeeBenefitApi = {
  async getAll(employeeId: string): Promise<EmployeeBenefits> {
    const res = await http.get<{ data: EmployeeBenefits }>(`/wallet/employee-benefit/${employeeId}`)
    return res.data.data
  },
  async assignCredit(employeeId: string, creditId: string): Promise<void> {
    await http.post(`/wallet/employee-benefit/${employeeId}/credit`, { creditId })
  },
  async unassignCredit(employeeId: string, creditId: string): Promise<void> {
    await http.delete(`/wallet/employee-benefit/${employeeId}/credit/${creditId}`)
  },
  async assignFood(employeeId: string, foodId: string): Promise<void> {
    await http.post(`/wallet/employee-benefit/${employeeId}/food`, { foodId })
  },
  async unassignFood(employeeId: string, foodId: string): Promise<void> {
    await http.delete(`/wallet/employee-benefit/${employeeId}/food/${foodId}`)
  },
  async assignWallet(employeeId: string, walletId: string): Promise<void> {
    await http.post(`/wallet/employee-benefit/${employeeId}/wallet`, { walletId })
  },
  async unassignWallet(employeeId: string, walletId: string): Promise<void> {
    await http.delete(`/wallet/employee-benefit/${employeeId}/wallet/${walletId}`)
  },
}

// ─── 7. Benefit (unified) (2) ────────────────────────────────────────────────

/**
 * Eligibility view — merges group-based AND direct-assignment entitlements
 * per the OR rule (apocaly/contracts/benefits-api.md §8). Remaining/balance
 * fields live on each entry so the caller can render a quick status card.
 */
export interface EmployeeEligibility {
  credits: Array<BenefitCredit & { remaining: number; cycleEnd: string }>
  foods: Array<BenefitFood & { remaining: number; nextResetAt: string }>
  wallets: Array<BenefitWallet & { balance: number; cycleEnd: string }>
}

export interface UseBatchItem {
  benefitId: string
  amount?: number
}

export interface UseBatchBody {
  uposCode: string
  employeeId: string
  items: UseBatchItem[]
  referenceId?: string
}

export interface UseBatchResult {
  usages: Array<{ id: string; benefitId: string; amount: number; kind: 'CREDIT' | 'FOOD' | 'WALLET' }>
}

export const benefitApi = {
  async getEmployeeEligibility(uposCode: string, employeeId: string): Promise<EmployeeEligibility> {
    const res = await http.get<{ data: EmployeeEligibility }>('/wallet/benefit/employee', {
      params: { uposCode, employeeId },
    })
    return res.data.data
  },
  /**
   * ⚡ Transactional batch — all N usages land or rollback together. Requires
   * backend replica set. A single validation failure aborts the whole batch.
   */
  async useBatch(body: UseBatchBody): Promise<UseBatchResult> {
    const res = await http.post<{ data: UseBatchResult }>('/wallet/benefit/use', body)
    return res.data.data
  },
}

// ─── 8. Group master CRUD (5) — Phase E.1 NEW ────────────────────────────────

export interface Group {
  id: string
  uposCode: string
  code: string
  name: string
  createdAt: string
  updatedAt: string
}

export interface GroupBody {
  uposCode: string
  code: string
  name: string
}

export interface GroupListParams {
  search?: string
  uposCode?: string
  page?: number
  limit?: number
}

export const groupApi = {
  list(params: GroupListParams = {}): Promise<PaginatedEnvelope<Group>> {
    return list<Group>('/wallet/group/list', { params })
  },
  async getById(groupId: string): Promise<Group> {
    const res = await http.get<{ data: Group }>(`/wallet/group/${groupId}`)
    return res.data.data
  },
  async create(body: GroupBody): Promise<IdResponse> {
    const res = await http.post<{ data: IdResponse }>('/wallet/group', body)
    return res.data.data
  },
  async update(groupId: string, body: Partial<GroupBody>): Promise<IdResponse> {
    const res = await http.put<{ data: IdResponse }>(`/wallet/group/${groupId}`, body)
    return res.data.data
  },
  async remove(groupId: string): Promise<void> {
    await http.delete(`/wallet/group/${groupId}`)
  },
  // Phase E.6: group ↔ benefit assignment
  async getBenefits(groupId: string): Promise<GroupBenefitsResponse> {
    const res = await http.get<{ data: GroupBenefitsResponse }>(`/wallet/group/${groupId}/benefits`)
    return res.data.data
  },
  async setBenefits(groupId: string, items: Array<{ kind: 'credit' | 'food' | 'wallet'; benefitId: string }>): Promise<void> {
    await http.put(`/wallet/group/${groupId}/benefits`, { items })
  },
}

export interface GroupBenefitItem {
  kind: 'credit' | 'food' | 'wallet'
  id: string
  code: string
  name: string
  inGroup: boolean
}

export interface GroupBenefitsResponse {
  group: { id: string; code: string; name: string; uposCode: string }
  items: GroupBenefitItem[]
}

// ─── 9. Employee read-only (2) — Phase E.1 NEW ──────────────────────────────

export interface Employee {
  id: string
  uposCode: string
  branchCode: string
  employeeNo: string
  username: string
  role: string
  status: string
  cardNo?: string
  group?: string
  credit?: (BenefitCredit | string)[]
  food?: (BenefitFood | string)[]
  wallet?: (BenefitWallet | string)[]
  createdAt: string
  updatedAt: string
}

export interface EmployeeListParams {
  search?: string
  uposCode?: string
  branchCode?: string
  groupId?: string
  page?: number
  limit?: number
}

export interface EmployeeDetailResponse {
  employee: Employee
  // `group` is the populated master (code + name) from GroupModel; null if orphaned.
  groups: Array<{
    id: string
    groupId: string
    employeeId: string
    uposCode: string
    group: { code: string; name: string } | null
  }>
}

export const employeeApi = {
  list(params: EmployeeListParams = {}): Promise<PaginatedEnvelope<Employee>> {
    return list<Employee>('/wallet/employee/list', { params })
  },
  async getByNo(employeeNo: string): Promise<EmployeeDetailResponse> {
    const res = await http.get<{ data: EmployeeDetailResponse }>(`/wallet/employee/${employeeNo}`)
    return res.data.data
  },
}

// ─── 10. BenefitUsage transaction history (1) — Phase E.1 NEW ───────────────

export interface BenefitUsageRecord {
  id: string
  uposCode: string
  employeeId: string
  benefitId: string
  benefitType: 'CREDIT' | 'FOOD' | 'WALLET'
  amount?: number
  referenceId?: string
  usedAt: string
  createdAt: string
}

export interface BenefitUsageListParams {
  uposCode?: string
  employeeId?: string
  benefitId?: string
  benefitType?: 'CREDIT' | 'FOOD' | 'WALLET'
  referenceId?: string
  from?: string   // ISO date
  to?: string     // ISO date
  page?: number
  limit?: number
}

export const benefitUsageApi = {
  list(params: BenefitUsageListParams = {}): Promise<PaginatedEnvelope<BenefitUsageRecord>> {
    return list<BenefitUsageRecord>('/wallet/benefit-usage/list', { params })
  },
}

// ─── 11. Sync (manual trigger) — Phase E.5 NEW ──────────────────────────────

export interface SyncResult {
  message: string
  counts: { upos: number; branches: number; members: number }
}

export const syncApi = {
  /** Trigger manual pull of UPOS/Branch/Member from gateway. Backend runs the same
   *  pipeline as the 5-min cron; returns post-sync counts. */
  async trigger(): Promise<SyncResult> {
    const res = await http.post<{ data: SyncResult }>('/wallet/sync', {})
    return res.data.data
  },
}

// ─── 12. UposBenefit (ADM per-UPOS opt-in) — Phase E.6 NEW ──────────────────
//
// 2-level benefit assignment:
//   1. SUP: benefit.uposCodes[] — benefit becomes eligible at picked UPOSes
//   2. ADM: this endpoint — toggles enabled + sets startDate/endDate per benefit
//
// ADM can only toggle/date — cannot edit benefit config (that's SUP-only).

export type BenefitKind = 'credit' | 'food' | 'wallet'

export interface UposBenefitItem {
  kind: BenefitKind
  id: string
  code: string
  name: string
  details?: string
  maxAmount?: number | null
  enabled: boolean
  startDate: string | null        // ISO date
  endDate: string | null
}

export interface UposBenefitListResponse {
  uposCode: string
  uposName: string
  summary: { total: number; active: number }
  items: UposBenefitItem[]
}

export interface UposBenefitUpsertBody {
  enabled?: boolean
  startDate?: string | null       // ISO date
  endDate?: string | null
}

export const uposBenefitApi = {
  async list(): Promise<UposBenefitListResponse> {
    const res = await http.get<{ data: UposBenefitListResponse }>('/wallet/upos-benefit/list')
    return res.data.data
  },
  async upsert(kind: BenefitKind, benefitId: string, body: UposBenefitUpsertBody): Promise<void> {
    await http.put(`/wallet/upos-benefit/${kind}/${benefitId}`, body)
  },
}
