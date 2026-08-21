import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/prisma'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { newComplaintId } = body

    const newComplaint = await prisma.complaint.findUnique({
      where: { id: newComplaintId }
    })

    if (!newComplaint || !newComplaint.latitude || !newComplaint.longitude) {
      return NextResponse.json({ message: 'Insufficient data for recurrence check' })
    }

    // Find active warranties
    const activeWarranties = await prisma.civicWarranty.findMany({
      where: { status: 'ACTIVE' },
      include: { complaint: true, workOrder: true }
    })

    let detectedRecurrence = null

    for (const warranty of activeWarranties) {
      const orig = warranty.complaint
      
      // Simulating GPS Proximity and Issue Match
      if (orig.issueType === newComplaint.issueType && orig.latitude && orig.longitude) {
        // Very basic coordinate distance simulation
        const latDiff = Math.abs(orig.latitude - newComplaint.latitude)
        const lngDiff = Math.abs(orig.longitude - newComplaint.longitude)
        
        // Approx distance in degrees; for demo, if it's very small or deterministic
        if (latDiff < 0.01 && lngDiff < 0.01) {
          
          // Simulated OpenCV/Embeddings similarity
          const similarityScore = 93.0 // Simulated 93% match for demo
          const distanceMeters = 12.0 // Simulated 12m distance
          
          // Confirmed Recurrence
          detectedRecurrence = await prisma.recurrenceCase.create({
            data: {
              originalComplaintId: orig.id,
              newComplaintId: newComplaint.id,
              similarityScore,
              distanceMeters,
              issueMatch: true,
              warrantyActive: true,
              confidence: similarityScore,
              status: 'CONFIRMED'
            }
          })

          // 1. Reopen Original Complaint
          await prisma.complaint.update({
            where: { id: orig.id },
            data: { status: 'REOPENED' }
          })

          // 2. Fail the Warranty
          await prisma.civicWarranty.update({
            where: { id: warranty.id },
            data: { status: 'FAILED' }
          })

          // 3. Update Original Work Order
          await prisma.workOrder.update({
            where: { id: warranty.workOrderId },
            data: { status: 'WARRANTY_FAILURE' }
          })

          // 4. Notify Municipality
          await prisma.notification.create({
            data: {
              roleTarget: 'MUNICIPALITY',
              message: `Possible warranty recurrence detected for ${orig.complaintNumber}. New report: ${newComplaint.complaintNumber}.`
            }
          })

          // 5. Notify Contractor
          await prisma.notification.create({
            data: {
              roleTarget: 'CONTRACTOR',
              message: `Warranty failure detected for ${warranty.workOrder.workOrderNumber}. Municipal review required.`
            }
          })

          break // Just link to the first one found for demo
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
