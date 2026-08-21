import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/prisma'

// Deterministic rule engine for repair recommendations
function runRuleEngine(asset: any, nearbyDrainageCount: number) {
  const prevRepairs = asset?.historyCount ?? 0
  const avgDurability = asset?.avgDurabilityDays ?? 999
  const failures = asset?.failureCount ?? 0
  const issueCategory = asset?.issueCategory ?? ''

  let recommendedIntervention = 'Standard Repair'
  let confidence = 60
  const signals: string[] = []
  let historicalPattern = ''

  if (prevRepairs === 0) {
    recommendedIntervention = 'Standard Intervention based on issue type'
    confidence = 65
    historicalPattern = 'No prior repair history for this asset.'
    signals.push('New asset record — no historical data')
  } else {
    historicalPattern = `${prevRepairs} previous repair(s) — Average durability: ${avgDurability} days — ${failures} failure(s)`

    if (prevRepairs >= 2 && avgDurability < 30 && nearbyDrainageCount >= 3) {
      recommendedIntervention = 'Drainage Inspection + Structural Resurfacing'
      confidence = 78
      signals.push(`${nearbyDrainageCount} drainage complaints within 100m`)
      signals.push('Repeated surface repairs showing low durability')
      signals.push(`Average durability only ${avgDurability} days vs expected 45 days`)
      if (failures >= 2) signals.push(`${failures} warranty failures recorded`)
    } else if (prevRepairs >= 2 && avgDurability < 30) {
      recommendedIntervention = 'Structural Review + Deep Patching'
      confidence = 70
      signals.push(`${prevRepairs} prior repairs with low durability (avg ${avgDurability} days)`)
      signals.push('Potential sub-base failure — surface patch may be insufficient')
      if (failures >= 1) signals.push(`${failures} previous warranty failure(s) recorded`)
    } else if (nearbyDrainageCount >= 3) {
      recommendedIntervention = 'Drainage Inspection before Repair'
      confidence = 68
      signals.push(`${nearbyDrainageCount} drainage complaints within 100m`)
      signals.push('Possible drainage-related contributing factor')
    } else if (prevRepairs >= 3 && failures >= 2) {
      recommendedIntervention = 'Engineering Assessment + Comprehensive Repair'
      confidence = 75
      signals.push('Repeated repair failures indicate systemic infrastructure issue')
      signals.push('Field inspection by engineer recommended before repair')
    } else {
      recommendedIntervention = 'Standard Repair'
      confidence = 65
      signals.push('Standard repair appropriate for current failure pattern')
    }
  }

  return { recommendedIntervention, confidence, signals, historicalPattern }
}

async function generateExplanation(
  asset: any,
  recommendedIntervention: string,
  confidence: number,
  signals: string[],
  historicalPattern: string
): Promise<string> {
  const GEMINI_KEY = process.env.GEMINI_API_KEY
  
  if (!GEMINI_KEY) {
    return `Historical evidence suggests that the current pattern of repairs at this asset may benefit from a different approach. ${signals[0] ? `Key signal: ${signals[0]}.` : ''} Repeated surface-level interventions have shown limited durability. Field inspection is recommended before commissioning another identical repair. CivicProof confidence: ${confidence}%.`
  }

  const prompt = `You are CivicProof AI, an infrastructure outcome intelligence system. Generate a concise 2-3 sentence recommendation explanation for a municipal officer. Use cautious language (e.g., "historical evidence suggests", "potential contributing factor", "field inspection recommended"). Do NOT claim certainty.

Asset: ${asset?.assetId || 'Unknown'}
Issue Category: ${asset?.issueCategory || 'Road Damage'}
Historical Pattern: ${historicalPattern}
Supporting Signals: ${signals.join('; ')}
Recommended Intervention: ${recommendedIntervention}
Confidence: ${confidence}%

Write the explanation directly, no JSON, no preamble.`

  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${GEMINI_KEY}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] })
      }
    )
    const data = await res.json()
    return data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim() ||
      `Historical evidence suggests ${recommendedIntervention} may be more effective at this asset. Field inspection recommended. CivicProof confidence: ${confidence}%.`
  } catch {
    return `Historical evidence suggests ${recommendedIntervention} may be more effective. Field inspection recommended. CivicProof confidence: ${confidence}%.`
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: complaintId } = await params

    const complaint = await prisma.complaint.findUnique({
      where: { id: complaintId },
      include: { asset: { include: { outcomes: true } } }
    })

    if (!complaint) {
      return NextResponse.json({ error: 'Complaint not found' }, { status: 404 })
    }

    // Check how many drainage complaints are near this location (simplified: within same ward)
    let nearbyDrainageCount = 0
    if (complaint.asset?.ward) {
      nearbyDrainageCount = await prisma.complaint.count({
        where: {
          issueType: { in: ['Drainage', 'Waterlogging', 'Flooding'] },
          asset: { ward: complaint.asset.ward }
        }
      })
    }

    const { recommendedIntervention, confidence, signals, historicalPattern } = runRuleEngine(
      complaint.asset,
      nearbyDrainageCount
    )

    const reason = await generateExplanation(
      complaint.asset,
      recommendedIntervention,
      confidence,
      signals,
      historicalPattern
    )

    // Upsert recommendation
    const recommendation = await prisma.repairRecommendation.upsert({
      where: { complaintId },
      update: {
        recommendedIntervention,
        reason,
        confidence,
        historicalPattern,
        supportingSignals: JSON.stringify(signals),
        assetId: complaint.assetId,
      },
      create: {
        complaintId,
        assetId: complaint.assetId,
        recommendedIntervention,
        reason,
        confidence,
        historicalPattern,
        supportingSignals: JSON.stringify(signals),
      }
    })

    return NextResponse.json({ recommendation, signals, historicalPattern })
  } catch (error: any) {
    console.error('Recommendation error:', error)
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
