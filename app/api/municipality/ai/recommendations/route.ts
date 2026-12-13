import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { recordAuditLog, requireMunicipalitySession } from '@/lib/auth'
import { syncAndGetIntelligenceRecommendations } from '@/lib/intelligence'
import { parseDashboardFilters } from '@/lib/filter-params'

export async function GET(request: NextRequest) {
  const { session, errorResponse } = await requireMunicipalitySession(request)
  if (errorResponse) return errorResponse

  try {
    const filters = parseDashboardFilters(request.nextUrl.searchParams)
    const recommendations = await syncAndGetIntelligenceRecommendations(filters, session)
    return NextResponse.json({
      geminiAvailable: Boolean(process.env.GEMINI_API_KEY),
      recommendations,
    })
  } catch (error: any) {
    console.error('Intelligence recommendations error:', error)
    return NextResponse.json({ error: error.message || 'Internal Server Error' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  const { session, errorResponse } = await requireMunicipalitySession(request)
  if (errorResponse) return errorResponse

  try {
    const body = await request.json()
    const { id, decision, reason, modifiedAction } = body as {
      id: string
      decision: 'ACCEPTED' | 'MODIFIED' | 'REJECTED'
      reason?: string
      modifiedAction?: string
    }

    if (!id || !['ACCEPTED', 'MODIFIED', 'REJECTED'].includes(decision)) {
      return NextResponse.json({ error: 'Invalid recommendation decision payload' }, { status: 400 })
    }

    if (decision === 'MODIFIED' && !modifiedAction?.trim()) {
      return NextResponse.json({ error: 'Please provide the modified action details.' }, { status: 400 })
    }

    const updated = await prisma.intelligenceRecommendation.update({
      where: { id },
      data: {
        status: decision,
        decisionReason: reason?.trim() || null,
        modifiedAction: decision === 'MODIFIED' ? modifiedAction?.trim() || null : null,
        decisionBy: session!.userId,
        decisionAt: new Date(),
      },
    })

    // IMPORTANT: Never automatically create or approve a work order on AI decision.
    await recordAuditLog({
      actorId: session!.userId,
      actorRole: session!.role,
      action: 'AI_REC_DECISION',
      entityType: 'IntelligenceRecommendation',
      entityId: id,
      details: {
        decision,
        reason: reason || null,
        modifiedAction: modifiedAction || null,
        title: updated.title,
      },
    })

    return NextResponse.json({ success: true, recommendation: updated })
  } catch (error: any) {
    console.error('Recommendation decision error:', error)
    return NextResponse.json({ error: error.message || 'Internal Server Error' }, { status: 500 })
  }
}
