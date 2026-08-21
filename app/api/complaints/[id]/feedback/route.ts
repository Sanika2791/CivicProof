import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/prisma'

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const body = await request.json()
    const { feedbackType, photoUrl, latitude, longitude, description, citizenId } = body

    const complaint = await prisma.complaint.findUnique({ where: { id } })
    if (!complaint) return NextResponse.json({ error: 'Complaint not found' }, { status: 404 })

    // 1. Create feedback
    const feedback = await prisma.communityFeedback.create({
      data: {
        complaintId: id,
        citizenId: citizenId || null,
        feedbackType, // 'POSITIVE' or 'NEGATIVE'
        photoUrl,
        latitude,
        longitude,
        description
      }
    })

    // (If this was a robust system, we would trigger an event/analysis if enough negative feedback comes in, but the prompt says: "Do not allow one random user to automatically reopen a municipal case.")

    return NextResponse.json({ success: true, feedback })
  } catch (error: any) {
    console.error('Submit feedback error:', error)
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
