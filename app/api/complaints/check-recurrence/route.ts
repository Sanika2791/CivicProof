import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { computePerceptualSimilarity, haversineMeters, inspectImageFile } from '@/lib/audit-ai'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { newComplaintId } = body

    const newComplaint = await prisma.complaint.findUnique({
      where: { id: newComplaintId },
    })

    if (!newComplaint || !newComplaint.latitude || !newComplaint.longitude) {
      return NextResponse.json({ message: 'Insufficient data for recurrence check' })
    }

    const activeWarranties = await prisma.civicWarranty.findMany({
      where: { status: 'ACTIVE' },
      include: { complaint: true, workOrder: true },
    })

    let detectedRecurrence = null
    const newImg = newComplaint.photoUrl ? await inspectImageFile(newComplaint.photoUrl) : null

    for (const warranty of activeWarranties) {
      const orig = warranty.complaint
      if (!orig || orig.id === newComplaint.id) continue

      if (orig.issueType === newComplaint.issueType && orig.latitude && orig.longitude) {
        const distanceMeters = Math.round(
          haversineMeters(orig.latitude, orig.longitude, newComplaint.latitude, newComplaint.longitude)
        )

        if (distanceMeters <= 100) {
          let similarityScore = 75.0
          if (newImg?.exists && orig.photoUrl) {
            const origImg = await inspectImageFile(orig.photoUrl)
            if (origImg.exists) {
              similarityScore = computePerceptualSimilarity(origImg, newImg).similarityPercent
            }
          }

          const confidence = Math.round(
            Math.min(99, Math.max(40, (distanceMeters <= 30 ? 90 : 75) * 0.5 + similarityScore * 0.5))
          )
          const status = distanceMeters <= 50 && similarityScore >= 55 ? 'CONFIRMED' : 'POSSIBLE'

          detectedRecurrence = await prisma.recurrenceCase.create({
            data: {
              originalComplaintId: orig.id,
              newComplaintId: newComplaint.id,
              similarityScore,
              distanceMeters,
              issueMatch: true,
              warrantyActive: true,
              confidence,
              status,
            },
          })

          if (status === 'CONFIRMED') {
            await prisma.complaint.update({
              where: { id: orig.id },
              data: { status: 'REOPENED' },
            })

            await prisma.civicWarranty.update({
              where: { id: warranty.id },
              data: { status: 'FAILED', reviewStatus: 'PENDING_MUNICIPAL_REVIEW' },
            })

            await prisma.workOrder.update({
              where: { id: warranty.workOrderId },
              data: { status: 'WARRANTY_FAILURE' },
            })
          }

          await prisma.notification.create({
            data: {
              roleTarget: 'MUNICIPALITY',
              contractorId: warranty.contractorId,
              workOrderId: warranty.workOrderId,
              warrantyId: warranty.id,
              type: status === 'CONFIRMED' ? 'WARRANTY_FAILURE' : 'POSSIBLE_RECURRENCE',
              message: `${status === 'CONFIRMED' ? 'Confirmed' : 'Possible'} warranty recurrence (${distanceMeters}m, ${similarityScore}% match) for ${orig.complaintNumber}. New report: ${newComplaint.complaintNumber}.`,
            },
          })

          await prisma.notification.create({
            data: {
              roleTarget: 'CONTRACTOR',
              contractorId: warranty.contractorId,
              workOrderId: warranty.workOrderId,
              warrantyId: warranty.id,
              type: status === 'CONFIRMED' ? 'WARRANTY_FAILURE' : 'POSSIBLE_RECURRENCE',
              message: `${status === 'CONFIRMED' ? 'Warranty failure' : 'Possible recurrence'} detected for ${warranty.workOrder.workOrderNumber} (${distanceMeters}m away). Municipal review required.`,
            },
          })

          break
        }
      }
    }

    if (detectedRecurrence) {
      return NextResponse.json({ success: true, recurrence: detectedRecurrence })
    }

    return NextResponse.json({ success: true, message: 'No recurrence detected' })
  } catch (error: any) {
    console.error('Recurrence check error:', error)
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
