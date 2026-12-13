import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { recordAuditLog, requireContractorSession } from '@/lib/auth'

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { session, errorResponse } = await requireContractorSession(request)
  if (errorResponse) return errorResponse

  try {
    const { id } = await params
    const body = await request.json()
    const { action, explanation } = body as {
      action: 'ACKNOWLEDGE' | 'EXPLAIN'
      explanation?: string
    }

    if (!['ACKNOWLEDGE', 'EXPLAIN'].includes(action)) {
      return NextResponse.json(
        { error: 'Invalid action. Contractors may only acknowledge or submit an explanation; final warranty resolution remains under municipal authority.' },
        { status: 400 }
      )
    }

    const warranty = await prisma.civicWarranty.findUnique({
      where: { id },
      include: { workOrder: true },
    })

    if (!warranty) {
      return NextResponse.json({ error: 'Warranty record not found' }, { status: 404 })
    }

    if (warranty.contractorId !== session!.contractorId) {
      return NextResponse.json({ error: 'Forbidden: warranty belongs to another contractor' }, { status: 403 })
    }

    if (action === 'EXPLAIN' && !explanation?.trim()) {
      return NextResponse.json({ error: 'Explanation text is required.' }, { status: 400 })
    }

    const now = new Date()
    const updated = await prisma.civicWarranty.update({
      where: { id },
      data: {
        acknowledgedAt: warranty.acknowledgedAt || now,
        acknowledgedBy: warranty.acknowledgedBy || session!.userId,
        ...(action === 'EXPLAIN'
          ? {
              contractorExplanation: explanation!.trim(),
              explanationSubmittedAt: now,
              reviewStatus: 'PENDING_MUNICIPAL_REVIEW',
            }
          : {}),
      },
    })

    if (action === 'EXPLAIN') {
      await prisma.complaintEvent.create({
        data: {
          complaintId: warranty.complaintId,
          status: warranty.workOrder?.status || 'WARRANTY_REVIEW',
          note: `Contractor (${session!.userId}) submitted warranty response for ${warranty.workOrder?.workOrderNumber}: "${explanation!.trim()}"`,
        },
      })

      await prisma.notification.create({
        data: {
          roleTarget: 'MUNICIPALITY',
          contractorId: session!.contractorId,
          workOrderId: warranty.workOrderId,
          warrantyId: warranty.id,
          type: 'CONTRACTOR_WARRANTY_RESPONSE',
          message: `Contractor ${session!.userId} submitted a warranty explanation for ${warranty.workOrder?.workOrderNumber}. Municipal review required.`,
        },
      })
    }

    await recordAuditLog({
      actorId: session!.userId,
      actorRole: 'CONTRACTOR',
      action: action === 'EXPLAIN' ? 'CONTRACTOR_WARRANTY_EXPLANATION' : 'CONTRACTOR_WARRANTY_ACKNOWLEDGED',
      entityType: 'CivicWarranty',
      entityId: warranty.id,
      details: {
        workOrderId: warranty.workOrderId,
        workOrderNumber: warranty.workOrder?.workOrderNumber,
        explanation: action === 'EXPLAIN' ? explanation!.trim() : null,
      },
    })

    return NextResponse.json({ success: true, warranty: updated })
  } catch (error: any) {
    console.error('Contractor warranty response error:', error)
    return NextResponse.json({ error: error.message || 'Internal Server Error' }, { status: 500 })
  }
}
