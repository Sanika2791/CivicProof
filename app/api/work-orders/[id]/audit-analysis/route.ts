import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { requireMunicipalitySession } from '@/lib/auth'
import { analyzeWorkOrderAudit } from '@/lib/audit-ai'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { errorResponse } = await requireMunicipalitySession(request)
  if (errorResponse) return errorResponse

  try {
    const { id } = await params
    const workOrder = await prisma.workOrder.findUnique({
      where: { id },
      include: {
        complaint: true,
        repairEvidence: { include: { receipts: true } },
        contractor: true,
        asset: true,
      },
    })

    if (!workOrder) {
      return NextResponse.json({ error: 'Work Order not found' }, { status: 404 })
    }

    const analysis = await analyzeWorkOrderAudit(workOrder)
    return NextResponse.json(analysis, { headers: { 'Cache-Control': 'no-store' } })
  } catch (error: any) {
    console.error('Audit analysis error:', error)
    return NextResponse.json({ error: error.message || 'Internal Server Error' }, { status: 500 })
  }
}
