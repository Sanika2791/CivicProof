import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/prisma'

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const body = await request.json()
    const { decision, reason, scores } = body

    const workOrder = await prisma.workOrder.findUnique({
      where: { id },
      include: { complaint: true, contractor: true }
    })

    if (!workOrder) {
      return NextResponse.json({ error: 'Work Order not found' }, { status: 404 })
    }

    // Use upsert so re-submitting doesn't crash on unique constraint
    const verification = await prisma.verificationResult.upsert({
      where: { workOrderId: workOrder.id },
      update: {
        decision,
        reason,
        integrityScore: scores?.integrity || 0,
        visualScore: scores?.visual || 0,
        gpsScore: scores?.gps || 0,
        timestampScore: scores?.timestamp || 0,
        evidenceScore: scores?.evidence || 0,
        costScore: scores?.cost || 0,
      },
      create: {
        complaintId: workOrder.complaintId,
        workOrderId: workOrder.id,
        decision,
        reason,
        integrityScore: scores?.integrity || 0,
        visualScore: scores?.visual || 0,
        gpsScore: scores?.gps || 0,
        timestampScore: scores?.timestamp || 0,
        evidenceScore: scores?.evidence || 0,
        costScore: scores?.cost || 0,
      }
    })

    if (decision === 'APPROVE') {
      await prisma.workOrder.update({ where: { id }, data: { status: 'VERIFIED' } })
      await prisma.complaint.update({ where: { id: workOrder.complaintId }, data: { status: 'PROVISIONALLY_RESOLVED' } })

      if (workOrder.contractorId) {
        const startDate = new Date()
        const endDate = new Date()
        endDate.setDate(endDate.getDate() + 30)
        await prisma.civicWarranty.upsert({
          where: { complaintId: workOrder.complaintId },
          update: { status: 'ACTIVE', startDate, endDate },
          create: {
            complaintId: workOrder.complaintId,
            workOrderId: workOrder.id,
            assetId: workOrder.assetId,
            contractorId: workOrder.contractorId,
            startDate,
            endDate,
            status: 'ACTIVE'
          }
        })
      }

      if (workOrder.complaint.citizenId) {
        await prisma.notification.create({
          data: {
            userId: workOrder.complaint.citizenId,
            roleTarget: 'CITIZEN',
            message: `Your complaint ${workOrder.complaint.complaintNumber} has been repaired and verified. A 30-day Civic Warranty is now active.`
          }
        })
      }

    } else if (decision === 'REQUEST_EVIDENCE') {
      await prisma.workOrder.update({ where: { id }, data: { status: 'EVIDENCE_REQUIRED' } })
      await prisma.complaint.update({ where: { id: workOrder.complaintId }, data: { status: 'EVIDENCE_REQUESTED' } })
      await prisma.notification.create({
        data: {
          roleTarget: 'CONTRACTOR',
          message: `Additional evidence required for Work Order ${workOrder.workOrderNumber}. Reason: ${reason || 'See verification notes.'}`
        }
      })

    } else if (decision === 'REOPEN') {
      await prisma.workOrder.update({ where: { id }, data: { status: 'REOPENED' } })
      await prisma.complaint.update({ where: { id: workOrder.complaintId }, data: { status: 'REOPENED' } })

      if (workOrder.contractorId) {
        await prisma.contractor.update({ where: { id: workOrder.contractorId }, data: { currentStatus: 'AT RISK' } })
      }

      if (workOrder.complaint.citizenId) {
        await prisma.notification.create({
          data: {
            userId: workOrder.complaint.citizenId,
            roleTarget: 'CITIZEN',
            message: `The submitted repair could not be verified for ${workOrder.complaint.complaintNumber}. The complaint has been reopened.`
          }
        })
      }
    }

    return NextResponse.json({ success: true, verification })
  } catch (error: any) {
    console.error('Verify error:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}
