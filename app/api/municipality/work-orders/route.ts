import { NextRequest, NextResponse } from 'next/server'
import { requireMunicipalitySession } from '@/lib/auth'
import { getWorksRegister } from '@/lib/intelligence'
import { parseDashboardFilters } from '@/lib/filter-params'

export async function GET(request: NextRequest) {
  const { session, errorResponse } = await requireMunicipalitySession(request)
  if (errorResponse) return errorResponse

  try {
    const sp = request.nextUrl.searchParams
    const filters = parseDashboardFilters(sp)
    const minCostStr = sp.get('minCost')
    const maxCostStr = sp.get('maxCost')
    const page = parseInt(sp.get('page') || '1', 10)
    const pageSize = parseInt(sp.get('pageSize') || '15', 10)

    const result = await getWorksRegister(
      {
        ...filters,
        search: sp.get('search'),
        minCost: minCostStr !== null && minCostStr !== '' ? Number(minCostStr) : null,
        maxCost: maxCostStr !== null && maxCostStr !== '' ? Number(maxCostStr) : null,
        page: Number.isNaN(page) ? 1 : page,
        pageSize: Number.isNaN(pageSize) ? 15 : pageSize,
      },
      session
    )

    return NextResponse.json({
      items: result.items,
      pagination: result.pagination,
      period: result.period,
    })
  } catch (error: any) {
    console.error('Works register error:', error)
    return NextResponse.json({ error: error.message || 'Internal Server Error' }, { status: 500 })
  }
}
