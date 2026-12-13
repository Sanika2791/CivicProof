import { NextRequest, NextResponse } from 'next/server'
import { requireMunicipalitySession } from '@/lib/auth'
import { getFilterMetadata, getOverviewAnalytics } from '@/lib/intelligence'
import { parseDashboardFilters } from '@/lib/filter-params'

export async function GET(request: NextRequest) {
  const { session, errorResponse } = await requireMunicipalitySession(request)
  if (errorResponse) return errorResponse

  try {
    const filters = parseDashboardFilters(request.nextUrl.searchParams)
    const [overview, meta] = await Promise.all([
      getOverviewAnalytics(filters, session),
      getFilterMetadata(session),
    ])
    return NextResponse.json({ ...overview, filterOptions: meta })
  } catch (error: any) {
    console.error('Overview analytics error:', error)
    return NextResponse.json({ error: error.message || 'Internal Server Error' }, { status: 500 })
  }
}
