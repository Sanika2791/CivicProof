import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { requireContractorSession } from '@/lib/auth'

export async function POST(request: NextRequest) {
  const { session, errorResponse } = await requireContractorSession(request)
  if (errorResponse) return errorResponse

  try {
    const body = await request.json()
    const notificationId = body.notificationId ? String(body.notificationId) : null

    if (notificationId) {
      await prisma.notification.updateMany({
        where: {
          id: notificationId,
          roleTarget: 'CONTRACTOR',
          OR: [{ contractorId: session!.contractorId }, { contractorId: null }],
        },
        data: { read: true },
      })
    } else {
      await prisma.notification.updateMany({
        where: {
          roleTarget: 'CONTRACTOR',
          OR: [{ contractorId: session!.contractorId }, { contractorId: null }],
        },
        data: { read: true },
      })
    }

    return NextResponse.json({ success: true })
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Internal Server Error' }, { status: 500 })
  }
}
