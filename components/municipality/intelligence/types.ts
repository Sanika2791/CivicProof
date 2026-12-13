export type DateRangePreset = '1m' | '6m' | '1y' | '5y' | 'custom'

export interface GlobalFilterState {
  range: DateRangePreset
  startDate: string
  endDate: string
  ward: string
  category: string
  contractorId: string
  status: string
}

export const DEFAULT_FILTERS: GlobalFilterState = {
  range: '6m',
  startDate: '',
  endDate: '',
  ward: 'ALL',
  category: 'ALL',
  contractorId: 'ALL',
  status: 'ALL',
}

export interface FilterOptionsMeta {
  wards: string[]
  categories: string[]
  contractors: Array<{ id: string; contractorId: string; orgName: string }>
  statuses: Array<{ value: string; label: string }>
  dataCoverage?: {
    earliestDate: string | null
    latestDate: string | null
    totalComplaintsInDb: number
    totalWorkOrdersInDb: number
  }
}

export function buildFilterQueryString(filters: GlobalFilterState, extra?: Record<string, string | number | undefined | null>): string {
  const sp = new URLSearchParams()
  sp.set('range', filters.range)
  if (filters.range === 'custom') {
    if (filters.startDate) sp.set('startDate', filters.startDate)
    if (filters.endDate) sp.set('endDate', filters.endDate)
  }
  if (filters.ward && filters.ward !== 'ALL') sp.set('ward', filters.ward)
  if (filters.category && filters.category !== 'ALL') sp.set('category', filters.category)
  if (filters.contractorId && filters.contractorId !== 'ALL') sp.set('contractorId', filters.contractorId)
  if (filters.status && filters.status !== 'ALL') sp.set('status', filters.status)
  if (extra) {
    for (const [k, v] of Object.entries(extra)) {
      if (v !== undefined && v !== null && String(v) !== '') {
        sp.set(k, String(v))
      }
    }
  }
  return sp.toString()
}

export function formatINR(amount: number | null | undefined): string {
  if (amount === null || amount === undefined || Number.isNaN(amount)) return '—'
  return `₹${Math.round(amount).toLocaleString('en-IN')}`
}

export function formatDateIN(dateStr: string | null | undefined): string {
  if (!dateStr) return '—'
  const d = new Date(dateStr)
  if (Number.isNaN(d.getTime())) return '—'
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
}
