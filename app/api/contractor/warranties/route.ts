import { NextRequest, NextResponse } from 'next/server'
import { requireContractorSession } from '@/lib/auth'
import { getContractorWarrantiesData } from '@/lib/contractor-analytics'

export async function GET(request: NextRequest) {
  const { session, errorResponse } = await requireContractorSession(request)
  if (errorResponse) return errorResponse

  try {
    const sp = request.nextUrl.searchParams
    const data = await getContractorWarrantiesData(session!.contractorId!, {
      statusFilter: sp.get('status'),
      search: sp.get('search'),
      startDate: sp.get('startDate'),
      endDate: sp.get('endDate'),
    })

    return NextResponse.json(data, { headers: { 'Cache-Control': 'no-store' } })
  } catch (error: any) {
    console.error('Contractor warranties error:', error)
    return NextResponse.json({ error: error.message || 'Internal Server Error' }, { status: 500 })
  }
}
