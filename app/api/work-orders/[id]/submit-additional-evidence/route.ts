import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/prisma'

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const body = await request.json()
    const { photoUrl, latitude, longitude, explanation, receipts } = body

    const workOrder = await prisma.workOrder.findUnique({
      where: { id },
      include: { repairEvidence: true }
    })

    if (!workOrder) {
      return NextResponse.json({ error: 'Work Order not found' }, { status: 404 })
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

    // 4. Update Complaint Status
    await prisma.complaint.update({
      where: { id: workOrder.complaintId },
      data: { status: 'SUBMITTED_FOR_AUDIT' }
    })

    // 5. Notify Municipality
    await prisma.notification.create({
      data: {
        roleTarget: 'MUNICIPALITY',
        message: `Contractor has submitted additional evidence for Work Order ${workOrder.workOrderNumber}.`
      }
    })

    return NextResponse.json({ success: true })
  } catch (error: any) {
    console.error('Submit additional evidence error:', error)
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
