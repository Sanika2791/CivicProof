import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/prisma'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const {
      assetId, complaintId, workOrderId, contractorId,
      interventionType, approvedCost, actualCost,
      predictedDurability, actualDurability,
      warrantyFailure, recurrence, outcomeStatus
    } = body

    // Determine durability status
    let durabilityStatus = 'MET_EXPECTATION'
    if (actualDurability && predictedDurability) {
      if (actualDurability >= predictedDurability * 1.1) durabilityStatus = 'ABOVE_EXPECTATION'
      else if (actualDurability < predictedDurability * 0.8) durabilityStatus = 'BELOW_EXPECTATION'
    }

    const outcome = await prisma.outcome.create({
      data: {
        assetId, complaintId, workOrderId, contractorId,
        interventionType, approvedCost, actualCost,
        predictedDurability, actualDurability,
        warrantyFailure: warrantyFailure ?? false,
        recurrence: recurrence ?? false,
        outcomeStatus: outcomeStatus ?? 'PENDING',
        durabilityStatus,
      }
    })

    // Update asset aggregates if we have an asset
    if (assetId) {
      const allOutcomes = await prisma.outcome.findMany({
        where: { assetId, actualDurability: { not: null } }
      })
      const failures = allOutcomes.filter(o => o.warrantyFailure).length
      const avgDur = allOutcomes.length > 0
        ? Math.round(allOutcomes.reduce((a, o) => a + (o.actualDurability ?? 0), 0) / allOutcomes.length)
        : 0
      const totalSpend = allOutcomes.reduce((a, o) => a + (o.approvedCost ?? 0), 0)

      const isChronic = allOutcomes.length >= 2 && avgDur < 30
      await prisma.asset.update({
        where: { id: assetId },
        data: {
          failureCount: failures,
          historyCount: allOutcomes.length,
          avgDurabilityDays: avgDur,
          totalSpend,
          status: isChronic ? 'CHRONIC_FAILURE' : failures > 0 ? 'WATCH' : 'NORMAL',
          lastRepairDate: new Date(),
        }
      })
    }

    // Update contractor outcome performance
    if (contractorId && actualDurability) {
      const contractorOutcomes = await prisma.outcome.findMany({
        where: { contractorId, actualDurability: { not: null } }
      })
      const avgActual = contractorOutcomes.length > 0
        ? Math.round(contractorOutcomes.reduce((a, o) => a + (o.actualDurability ?? 0), 0) / contractorOutcomes.length)
        : actualDurability
      
      const totalCost = contractorOutcomes.reduce((a, o) => a + (o.actualCost ?? 0), 0)
      const totalDurability = contractorOutcomes.reduce((a, o) => a + (o.actualDurability ?? 0), 0)
      const cpdd = totalDurability > 0 ? totalCost / totalDurability : 0

      await prisma.contractor.update({
        where: { id: contractorId },
        data: { actualAvgDurability: avgActual, costPerDurableDay: cpdd }
      })
    }

    return NextResponse.json(outcome, { status: 201 })
  } catch (error: any) {
    console.error('Outcome create error:', error)
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const assetId = searchParams.get('assetId')
    const contractorId = searchParams.get('contractorId')

    const outcomes = await prisma.outcome.findMany({
      where: {
        ...(assetId ? { assetId } : {}),
        ...(contractorId ? { contractorId } : {}),
      },
      include: {
        asset: true,
        contractor: true,
      },
      orderBy: { createdAt: 'desc' }
    })

    return NextResponse.json(outcomes)
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
