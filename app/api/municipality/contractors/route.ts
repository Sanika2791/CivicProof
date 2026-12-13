import { NextRequest, NextResponse } from 'next/server'
import { requireMunicipalitySession } from '@/lib/auth'
import { getContractorAnalytics } from '@/lib/intelligence'
import { parseDashboardFilters } from '@/lib/filter-params'

export async function GET(request: NextRequest) {
  const { session, errorResponse } = await requireMunicipalitySession(request)
  if (errorResponse) return errorResponse

  try {
    const filters = parseDashboardFilters(request.nextUrl.searchParams)
    const result = await getContractorAnalytics(filters, session)
    return NextResponse.json(result)
  } catch (error: any) {
    console.error('Contractor analytics error:', error)
    return NextResponse.json({ error: error.message || 'Internal Server Error' }, { status: 500 })
  }
}
