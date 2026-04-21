// Backend-driven enum metadata. Single fetch + module-level cache — options
// don't change per-user and rarely change at all, so cache survives until reload.
// See apocaly/contracts/benefits-api.md §Config for the contract.

import { http } from '@/shared/utils/http'

export interface FrequencyTypeOption {
  code: string        // 'DAI' | 'WEE' | 'MON' — backend enum FrequencyType
  labelTh: string
  labelEn: string
}

export interface FrequencyListOption {
  code: string        // 'ALL' | 'WEEK' | 'MONT' | 'MNST' | 'MNEN' | 'MNSI'
  labelTh: string
  labelEn: string
}

export interface FrequencyConfigResponse {
  frequencyTypes: FrequencyTypeOption[]
  weeklyModes: FrequencyListOption[]
  monthlyModes: FrequencyListOption[]
  maxWeeks: number
  maxMonthDays: number
  specificDayFormat: string
}

let cached: FrequencyConfigResponse | null = null
let inflight: Promise<FrequencyConfigResponse> | null = null

export const configApi = {
  /** Fetch once + cache. Subsequent callers get the cached copy. */
  async getFrequencyConfig(): Promise<FrequencyConfigResponse> {
    if (cached) return cached
    if (inflight) return inflight
    inflight = (async () => {
      const res = await http.get<{ data: FrequencyConfigResponse }>('/wallet/benefit/config/frequency')
      cached = res.data.data
      return cached
    })()
    try {
      return await inflight
    } finally {
      inflight = null
    }
  },

  /** For tests / force refresh. */
  clearCache() {
    cached = null
    inflight = null
  },
}
