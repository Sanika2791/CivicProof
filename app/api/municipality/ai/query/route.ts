import { NextRequest, NextResponse } from 'next/server'
import { recordAuditLog, requireMunicipalitySession } from '@/lib/auth'
import { answerMunicipalQuery, DashboardFilters } from '@/lib/intelligence'

export async function POST(request: NextRequest) {
  const { session, errorResponse } = await requireMunicipalitySession(request)
  if (errorResponse) return errorResponse

  try {
    const body = await request.json()
    const question = String(body.question || '').trim()
    if (!question) {
      return NextResponse.json({ error: 'Question is required' }, { status: 400 })
    }

    const filters: DashboardFilters = {
      range: body.filters?.range || '6m',
      startDate: body.filters?.startDate || null,
      endDate: body.filters?.endDate || null,
      ward: body.filters?.ward || 'ALL',
      category: body.filters?.category || 'ALL',
      contractorId: body.filters?.contractorId || 'ALL',
      status: body.filters?.status || 'ALL',
    }

    const answer = await answerMunicipalQuery(question, filters, session)

    await recordAuditLog({
      actorId: session!.userId,
      actorRole: session!.role,
      action: 'AI_QUERY',
      entityType: 'AIQuery',
      entityId: `query-${Date.now()}`,
      details: { question, answerMode: answer.answerMode, filters },
    })

    return NextResponse.json(answer)
  } catch (error: any) {
    console.error('AI query error:', error)
    return NextResponse.json({ error: error.message || 'Internal Server Error' }, { status: 500 })
  }
}
