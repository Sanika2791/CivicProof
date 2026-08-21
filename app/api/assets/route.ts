import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'

export async function GET() {
  try {
    const assets = await prisma.asset.findMany({
      include: {
        complaints: { select: { id: true, status: true, issueType: true } },
        outcomes: { select: { id: true, outcomeStatus: true, actualDurability: true, interventionType: true, approvedCost: true, warrantyFailure: true } },
        recommendations: { select: { id: true, recommendedIntervention: true, confidence: true, accepted: true, selectedIntervention: true } }
      },
      orderBy: { failureCount: 'desc' }
    })

    return NextResponse.json(assets)
  } catch (error: any) {
    console.error('Assets fetch error:', error)
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
