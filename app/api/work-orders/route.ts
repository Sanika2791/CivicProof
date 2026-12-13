import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { getSession, recordAuditLog } from '@/lib/auth'

export async function POST(request: Request) {
  try {
    const data = await request.json()
    const { complaintId, assetId, departmentId, contractorId, approvedCost, deadline, repairScope, plannedIntervention, recommendedIntervention } = data
    
    // Generate a Work Order Number
    const count = await prisma.workOrder.count()
    const workOrderNumber = `WO-${new Date().getFullYear()}-${(count + 7000).toString().padStart(4, '0')}`

    const now = new Date()
    const workOrder = await prisma.workOrder.create({
      data: {
        workOrderNumber,
        complaintId,
        assetId,
        departmentId,
        contractorId,
        approvedCost: parseFloat(approvedCost),
        deadline: new Date(deadline),
        startedAt: now,
        repairScope,
        plannedIntervention: plannedIntervention || null,
        recommendedIntervention: recommendedIntervention || null,
        status: 'ASSIGNED',
      }
    })
    
    // Update the Complaint status
    await prisma.complaint.update({
      where: { id: complaintId },
      data: { status: 'WORK_ORDER_CREATED' }
    })
    
    await prisma.complaintEvent.create({
      data: {
        complaintId,
        status: 'WORK_ORDER_CREATED',
        note: `Work Order ${workOrderNumber} created and assigned. Planned intervention: ${plannedIntervention || 'Standard Repair'}.`
      }
    })

    const session = await getSession(request)
    await recordAuditLog({
      actorId: session?.userId || 'MUNI001',
      actorRole: session?.role || 'MUNICIPALITY',
      action: 'WORK_ORDER_CREATED',
      entityType: 'WorkOrder',
      entityId: workOrder.id,
      details: { workOrderNumber, complaintId, approvedCost: parseFloat(approvedCost), contractorId },
    })
    
    return NextResponse.json(workOrder, { status: 201 })
  } catch (error) {
    console.error('Error creating work order:', error)
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 })
  }
}

export async function GET(request: Request) {
  try {
    const session = await getSession(request)
    if (!session) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401, headers: { 'Cache-Control': 'no-store' } })
    }
    if (!['CONTRACTOR', 'MUNICIPALITY'].includes(session.role)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403, headers: { 'Cache-Control': 'no-store' } })
    }

    const { searchParams } = new URL(request.url)
    const contractorId = searchParams.get('contractorId')
    const status = searchParams.get('status')
    
    const where: any = {}
    // Contractors can only view their own work orders and never other contractors' financial records
    if (session.role === 'CONTRACTOR') {
      if (!session.contractorId) {
        return NextResponse.json({ error: 'Contractor session missing contractorId' }, { status: 403 })
      }
      where.contractorId = session.contractorId
    } else if (contractorId) {
      where.contractorId = contractorId
    }
    if (status) where.status = status
    
    const workOrders = await prisma.workOrder.findMany({
      where,
      include: {
        complaint: true,
        asset: true,
        department: true,
        contractor: true,
        repairEvidence: true
      },
      orderBy: { createdAt: 'desc' }
    })
    
    return NextResponse.json(workOrders, { headers: { 'Cache-Control': 'no-store' } })
  } catch (error) {
    console.error('Error fetching work orders:', error)
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 })
  }
}
