import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const p = await params
    const id = p.id
    const data = await request.json()
    const { actualCost, repairPhotoUrl, latitude, longitude, completionNote, receipts, actualInterventionDescription } = data

    // Validate if the work order exists
    const workOrder = await prisma.workOrder.findUnique({
      where: { id }
    })

    if (!workOrder) {
      return NextResponse.json({ error: 'Work Order not found' }, { status: 404 })
    }

    // Create RepairEvidence
    const repairEvidence = await prisma.repairEvidence.create({
      data: {
        workOrderId: id,
        actualCost: parseFloat(actualCost),
        repairPhotoUrl,
        latitude: latitude ? parseFloat(latitude) : null,
        longitude: longitude ? parseFloat(longitude) : null,
        completionNote,
        actualInterventionDescription: actualInterventionDescription || null,
        status: 'SUBMITTED',
        receipts: {
          create: receipts.map((url: string) => ({
            fileUrl: url
          }))
        }
      }
    })

    // Update WorkOrder status
    await prisma.workOrder.update({
      where: { id },
      data: { status: 'SUBMITTED' }
    })

    // Update Complaint status
    await prisma.complaint.update({
      where: { id: workOrder.complaintId },
      data: { status: 'SUBMITTED_FOR_AUDIT' }
    })

    // Add event
    await prisma.complaintEvent.create({
      data: {
        complaintId: workOrder.complaintId,
        status: 'SUBMITTED_FOR_AUDIT',
        note: `Contractor submitted repair evidence for audit. Actual cost: ₹${actualCost}`
      }
    })

    return NextResponse.json(repairEvidence, { status: 201 })
  } catch (error) {
    console.error('Error claiming repair:', error)
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 })
  }
}
