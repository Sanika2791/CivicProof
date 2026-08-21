import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'

export async function GET() {
  try {
    const recommendations = await prisma.repairRecommendation.findMany({
      include: {
        complaint: {
          include: { asset: true }
        },
        asset: true
      },
      orderBy: { createdAt: 'desc' }
    })

    return NextResponse.json(recommendations)
  } catch (error: any) {
    console.error('Recommendations list error:', error)
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
