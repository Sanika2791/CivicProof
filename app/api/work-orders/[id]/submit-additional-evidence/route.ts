import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { recordAuditLog, requireContractorSession } from '@/lib/auth'

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { session, errorResponse } = await requireContractorSession(request)
    if (errorResponse) return errorResponse

    const { id } = await params
    const body = await request.json()
    const { photoUrl, latitude, longitude, explanation, receipts } = body

    const workOrder = await prisma.workOrder.findUnique({
      where: { id },
      include: { repairEvidence: true, warranties: true }
    })

    if (!workOrder) {
      return NextResponse.json({ error: 'Work Order not found' }, { status: 404 })
    }
    if (workOrder.contractorId !== session!.contractorId) {
      return NextResponse.json({ error: 'Forbidden: work order belongs to another contractor' }, { status: 403 })
    }

    if (!workOrder.repairEvidence) {
      return NextResponse.json({ error: 'No existing repair evidence to update' }, { status: 400 })
    }

    // 1. Update Repair Evidence
    await prisma.repairEvidence.update({
      where: { id: workOrder.repairEvidence.id },
      data: {
        repairPhotoUrl: photoUrl || workOrder.repairEvidence.repairPhotoUrl,
        latitude: latitude || workOrder.repairEvidence.latitude,
        longitude: longitude || workOrder.repairEvidence.longitude,
        completionNote: explanation
          ? `${workOrder.repairEvidence.completionNote || ''}\n\n[Additional Info]: ${explanation}`
          : workOrder.repairEvidence.completionNote,
      }
    })

    // 2. Add new receipts if provided
    if (receipts && receipts.length > 0) {
      await prisma.repairReceipt.createMany({
        data: receipts.map((url: string) => ({
          repairEvidenceId: workOrder.repairEvidence!.id,
          fileUrl: url
        }))
      })
    }

    // 3. Update Work Order Status
    await prisma.workOrder.update({
      where: { id },
      data: { status: 'RESUBMITTED' }
    })

    // 4. Update Complaint Status & timeline
    await prisma.complaint.update({
      where: { id: workOrder.complaintId },
      data: { status: 'SUBMITTED_FOR_AUDIT' }
    })

    await prisma.complaintEvent.create({
      data: {
        complaintId: workOrder.complaintId,
        status: 'SUBMITTED_FOR_AUDIT',
        note: `Contractor resubmitted additional evidence for ${workOrder.workOrderNumber}${explanation ? `: "${explanation}"` : ''}.`
      }
    })

    if (workOrder.warranties?.[0]) {
      await prisma.civicWarranty.update({
        where: { id: workOrder.warranties[0].id },
        data: {
          reviewStatus: 'PENDING_MUNICIPAL_REVIEW',
          ...(explanation ? { contractorExplanation: explanation, explanationSubmittedAt: new Date() } : {}),
        }
      })
    }

    // 5. Notify Municipality
    await prisma.notification.create({
      data: {
        roleTarget: 'MUNICIPALITY',
        contractorId: workOrder.contractorId,
        workOrderId: workOrder.id,
        warrantyId: workOrder.warranties?.[0]?.id || null,
        type: 'EVIDENCE_RESUBMITTED',
        message: `Contractor has submitted additional evidence for Work Order ${workOrder.workOrderNumber}.`
      }
    })

    await recordAuditLog({
      actorId: session!.userId,
      actorRole: 'CONTRACTOR',
      action: 'ADDITIONAL_EVIDENCE_SUBMITTED',
      entityType: 'WorkOrder',
      entityId: workOrder.id,
      details: { workOrderNumber: workOrder.workOrderNumber, hasPhoto: Boolean(photoUrl), receiptCount: receipts?.length || 0 },
    })

    return NextResponse.json({ success: true })
  } catch (error: any) {
    console.error('Submit additional evidence error:', error)
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
