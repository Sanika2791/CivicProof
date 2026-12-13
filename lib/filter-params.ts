import { DashboardFilters, DateRangePreset } from '@/lib/intelligence'

export function parseDashboardFilters(searchParams: URLSearchParams): DashboardFilters {
  const rawRange = searchParams.get('range') || '6m'
  const validRanges: DateRangePreset[] = ['1m', '6m', '1y', '5y', 'custom']
  const range: DateRangePreset = validRanges.includes(rawRange as DateRangePreset)
    ? (rawRange as DateRangePreset)
    : '6m'

  return {
    range,
    startDate: searchParams.get('startDate'),
    endDate: searchParams.get('endDate'),
    ward: searchParams.get('ward') || 'ALL',
    category: searchParams.get('category') || 'ALL',
    contractorId: searchParams.get('contractorId') || 'ALL',
    status: searchParams.get('status') || 'ALL',
  }
}
