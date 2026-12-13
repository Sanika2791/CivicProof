import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { recordAuditLog, requireMunicipalitySession } from '@/lib/auth'

export async function GET(request: NextRequest) {
  const { errorResponse } = await requireMunicipalitySession(request)
  if (errorResponse) return errorResponse

  try {
    const [logs, wards] = await Promise.all([
      prisma.municipalAuditLog.findMany({
        orderBy: { createdAt: 'desc' },
        take: 100,
      }),
      prisma.ward.findMany({ orderBy: { name: 'asc' } }),
    ])
    return NextResponse.json({ logs, wards })
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Internal Server Error' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  const { session, errorResponse } = await requireMunicipalitySession(request)
  if (errorResponse) return errorResponse

  try {
    const body = await request.json()
    const name = String(body.name || '').trim()
    const code = String(body.code || name.replace(/\s+/g, '').toUpperCase()).trim()
    const zone = body.zone ? String(body.zone).trim() : null
    const annualBudget = body.annualBudget !== undefined && body.annualBudget !== '' ? Number(body.annualBudget) : null

    if (!name) {
      return NextResponse.json({ error: 'Ward name is required' }, { status: 400 })
    }
    if (annualBudget !== null && (Number.isNaN(annualBudget) || annualBudget < 0)) {
      return NextResponse.json({ error: 'Annual budget must be a non-negative number' }, { status: 400 })
    }

    const ward = await prisma.ward.upsert({
      where: { name },
      update: { zone, annualBudget },
      create: { name, code, zone, annualBudget },
    })

    await recordAuditLog({
      actorId: session!.userId,
      actorRole: session!.role,
      action: 'BUDGET_UPDATED',
      entityType: 'Ward',
      entityId: ward.id,
      details: { name: ward.name, annualBudget },
    })

    return NextResponse.json({ success: true, ward })
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Internal Server Error' }, { status: 500 })
  }
}
