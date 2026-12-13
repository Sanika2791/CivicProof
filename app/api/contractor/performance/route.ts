import { NextRequest, NextResponse } from 'next/server'
import { requireContractorSession } from '@/lib/auth'
import { ContractorRangePreset, getContractorPerformanceData } from '@/lib/contractor-analytics'

export async function GET(request: NextRequest) {
  const { session, errorResponse } = await requireContractorSession(request)
  if (errorResponse) return errorResponse

  try {
    const sp = request.nextUrl.searchParams
    const rawRange = sp.get('range') || 'all'
    const validRanges: ContractorRangePreset[] = ['1m', '6m', '1y', 'all', 'custom']
    const range: ContractorRangePreset = validRanges.includes(rawRange as ContractorRangePreset)
      ? (rawRange as ContractorRangePreset)
      : 'all'

    const data = await getContractorPerformanceData(session!.contractorId!, {
      range,
      startDate: sp.get('startDate'),
      endDate: sp.get('endDate'),
      search: sp.get('search'),
    })

    if (!data) {
      return NextResponse.json({ error: 'Contractor not found' }, { status: 404 })
    }

    return NextResponse.json(data, { headers: { 'Cache-Control': 'no-store' } })
  } catch (error: any) {
    console.error('Contractor performance error:', error)
    return NextResponse.json({ error: error.message || 'Internal Server Error' }, { status: 500 })
  }
}
