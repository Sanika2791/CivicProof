import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { requireContractorSession } from '@/lib/auth'

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { session, errorResponse } = await requireContractorSession(request)
    if (errorResponse) return errorResponse

    const p = await params
    const id = p.id
    const data = await request.json()
    const {
      actualCost,
      materialCost,
      labourCost,
      equipmentCost,
      transportationCost,
      otherExpenses,
      repairPhotoUrl,
      latitude,
      longitude,
      completionNote,
      actualInterventionDescription,
      receipts,
    } = data

    // Validate if the work order exists and belongs to the authenticated contractor
    const workOrder = await prisma.workOrder.findUnique({
      where: { id }
    })

    if (!workOrder) {
      return NextResponse.json({ error: 'Work Order not found' }, { status: 404 })
    }
    if (workOrder.contractorId !== session!.contractorId) {
      return NextResponse.json({ error: 'Forbidden: work order belongs to another contractor' }, { status: 403 })
    }

    const optNum = (v: unknown) =>
      v !== undefined && v !== null && String(v).trim() !== '' && !Number.isNaN(Number(v)) ? Number(v) : null

    // Create RepairEvidence
    const repairEvidence = await prisma.repairEvidence.create({
      data: {
        workOrderId: id,
        actualCost: parseFloat(actualCost),
        materialCost: optNum(materialCost),
        labourCost: optNum(labourCost),
        equipmentCost: optNum(equipmentCost),
        transportationCost: optNum(transportationCost),
        otherExpenses: optNum(otherExpenses),
        repairPhotoUrl,
        latitude: latitude ? parseFloat(latitude) : null,
        longitude: longitude ? parseFloat(longitude) : null,
        completionNote,
        actualInterventionDescription: actualInterventionDescription || null,
        status: 'SUBMITTED',
        receipts: {
          create: (Array.isArray(receipts) ? receipts : []).map((url: string) => ({
            fileUrl: url
          }))
        }
      }
    })

    // Update WorkOrder status and completion timestamp
    await prisma.workOrder.update({
      where: { id },
      data: { status: 'SUBMITTED', completedAt: new Date() }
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
