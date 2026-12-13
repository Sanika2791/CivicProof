import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { getSession, recordAuditLog } from '@/lib/auth'

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const body = await request.json()
    const { decision, reason, scores } = body
    const session = await getSession(request)
    const actorId = session?.userId || 'MUNI001'

    const workOrder = await prisma.workOrder.findUnique({
      where: { id },
      include: { complaint: true, contractor: true, repairEvidence: true }
    })

    if (!workOrder) {
      return NextResponse.json({ error: 'Work Order not found' }, { status: 404 })
    }

    // Use upsert so re-submitting doesn't crash on unique constraint
    const verification = await prisma.verificationResult.upsert({
      where: { workOrderId: workOrder.id },
      update: {
        municipalityUserId: actorId,
        decision,
        reason,
        integrityScore: scores?.integrity || 0,
        visualScore: scores?.visual || 0,
        gpsScore: scores?.gps || 0,
        timestampScore: scores?.timestamp || 0,
        evidenceScore: scores?.evidence || 0,
        costScore: scores?.cost || 0,
        interventionMatchScore: scores?.interventionMatch || 0,
        verifiedAt: new Date(),
      },
      create: {
        complaintId: workOrder.complaintId,
        workOrderId: workOrder.id,
        municipalityUserId: actorId,
        decision,
        reason,
        integrityScore: scores?.integrity || 0,
        visualScore: scores?.visual || 0,
        gpsScore: scores?.gps || 0,
        timestampScore: scores?.timestamp || 0,
        evidenceScore: scores?.evidence || 0,
        costScore: scores?.cost || 0,
        interventionMatchScore: scores?.interventionMatch || 0,
      }
    })

    if (decision === 'APPROVE') {
      const verifiedAt = new Date()
      await prisma.workOrder.update({
        where: { id },
        data: {
          status: 'VERIFIED',
          completedAt: workOrder.completedAt || workOrder.repairEvidence?.submittedAt || verifiedAt,
        }
      })
      await prisma.complaint.update({ where: { id: workOrder.complaintId }, data: { status: 'PROVISIONALLY_RESOLVED' } })

      await prisma.complaintEvent.create({
        data: {
          complaintId: workOrder.complaintId,
          status: 'PROVISIONALLY_RESOLVED',
          note: `Municipally verified (${workOrder.workOrderNumber}). Integrity Score: ${scores?.integrity ?? 0}/100. 30-day Civic Warranty active.`,
        }
      })

      // Update Asset cumulative verified spend & history count
      const targetAssetId = workOrder.assetId || workOrder.complaint.assetId
      if (targetAssetId) {
        const verifiedSpend = workOrder.repairEvidence?.actualCost ?? workOrder.approvedCost ?? 0
        await prisma.asset.update({
          where: { id: targetAssetId },
          data: {
            totalSpend: { increment: verifiedSpend },
            historyCount: { increment: 1 },
            lastRepairDate: verifiedAt,
          }
        })
      }

      // Ensure an Outcome tracking entry exists for durability observation
      const existingOutcome = await prisma.outcome.findFirst({ where: { workOrderId: workOrder.id } })
      if (!existingOutcome) {
        await prisma.outcome.create({
          data: {
            assetId: targetAssetId,
            complaintId: workOrder.complaintId,
            workOrderId: workOrder.id,
            contractorId: workOrder.contractorId,
            interventionType: workOrder.plannedIntervention || workOrder.repairEvidence?.actualInterventionDescription || 'Standard Repair',
            approvedCost: workOrder.approvedCost,
            actualCost: workOrder.repairEvidence?.actualCost ?? null,
            predictedDurability: 45,
            repairVerifiedAt: verifiedAt,
            outcomeStatus: 'PENDING', // Active 30-day observation window
          }
        })
      }

      if (workOrder.contractorId) {
        const startDate = new Date()
        const endDate = new Date()
        endDate.setDate(endDate.getDate() + 30)
        const warranty = await prisma.civicWarranty.upsert({
          where: { complaintId: workOrder.complaintId },
          update: { status: 'ACTIVE', startDate, endDate, reviewStatus: 'NONE' },
          create: {
            complaintId: workOrder.complaintId,
            workOrderId: workOrder.id,
            assetId: workOrder.assetId,
            contractorId: workOrder.contractorId,
            startDate,
            endDate,
            status: 'ACTIVE',
            reviewStatus: 'NONE'
          }
        })
        await prisma.notification.create({
          data: {
            roleTarget: 'CONTRACTOR',
            contractorId: workOrder.contractorId,
            workOrderId: workOrder.id,
            warrantyId: warranty.id,
            type: 'WARRANTY_STARTED',
            message: `Work Order ${workOrder.workOrderNumber} verified. 30-day Civic Warranty is now active until ${endDate.toLocaleDateString('en-IN')}.`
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
      await prisma.complaintEvent.create({
        data: {
          complaintId: workOrder.complaintId,
          status: 'EVIDENCE_REQUESTED',
          note: `Additional repair evidence requested for ${workOrder.workOrderNumber}. Reason: ${reason || 'See verification notes.'}`,
        }
      })
      await prisma.notification.create({
        data: {
          roleTarget: 'CONTRACTOR',
          contractorId: workOrder.contractorId || null,
          workOrderId: workOrder.id,
          type: 'EVIDENCE_REQUESTED',
          message: `Additional evidence required for Work Order ${workOrder.workOrderNumber}. Reason: ${reason || 'See verification notes.'}`
        }
      })

    } else if (decision === 'REOPEN') {
      await prisma.workOrder.update({ where: { id }, data: { status: 'REOPENED' } })
      await prisma.complaint.update({ where: { id: workOrder.complaintId }, data: { status: 'REOPENED' } })
      await prisma.complaintEvent.create({
        data: {
          complaintId: workOrder.complaintId,
          status: 'REOPENED',
          note: `Work Order ${workOrder.workOrderNumber} rejected and reopened. Reason: ${reason || 'Verification failed.'}`,
        }
      })

      if (workOrder.contractorId) {
        await prisma.contractor.update({ where: { id: workOrder.contractorId }, data: { currentStatus: 'AT RISK' } })
        await prisma.notification.create({
          data: {
            roleTarget: 'CONTRACTOR',
            contractorId: workOrder.contractorId,
            workOrderId: workOrder.id,
            type: 'MUNICIPAL_DECISION',
            message: `Municipal review reopened Work Order ${workOrder.workOrderNumber}. Reason: ${reason || 'Verification rejected.'}`
          }
        })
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

    await recordAuditLog({
      actorId,
      actorRole: session?.role || 'MUNICIPALITY',
      action: 'VERIFICATION_DECISION',
      entityType: 'VerificationResult',
      entityId: verification.id,
      details: { workOrderId: workOrder.id, workOrderNumber: workOrder.workOrderNumber, decision, reason: reason || null },
    })

    return NextResponse.json({ success: true, verification })
  } catch (error: any) {
    console.error('Verify error:', error)
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}
