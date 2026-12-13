import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { getSession, recordAuditLog } from '@/lib/auth'

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: complaintId } = await params
    const body = await request.json()
    const { accepted, selectedIntervention, decisionReason, workOrderId } = body
    const session = await getSession(request)

    // Update the recommendation record
    const recommendation = await prisma.repairRecommendation.update({
      where: { complaintId },
      data: {
        accepted,
        selectedIntervention,
        decisionReason,
        decisionBy: session?.userId || 'MUNI001',
        decisionAt: new Date(),
      }
    })

    await recordAuditLog({
      actorId: session?.userId || 'MUNI001',
      actorRole: session?.role || 'MUNICIPALITY',
      action: 'REPAIR_REC_DECISION',
      entityType: 'RepairRecommendation',
      entityId: recommendation.id,
      details: { complaintId, accepted, selectedIntervention, decisionReason: decisionReason || null },
    })

    // If a work order is being created/updated, store planned intervention
    if (workOrderId) {
      await prisma.workOrder.update({
        where: { id: workOrderId },
        data: {
          plannedIntervention: selectedIntervention,
          recommendedIntervention: recommendation.recommendedIntervention,
        }
      })
    }

    return NextResponse.json({ success: true, recommendation })
  } catch (error: any) {
    console.error('Decision error:', error)
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
