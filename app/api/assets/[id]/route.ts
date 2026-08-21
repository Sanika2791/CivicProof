import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/prisma'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params

    const asset = await prisma.asset.findUnique({
      where: { id },
      include: {
        complaints: {
          include: {
            workOrders: {
              include: {
                repairEvidence: true,
                verification: true,
              }
            }
          },
          orderBy: { createdAt: 'desc' }
        },
        outcomes: {
          orderBy: { createdAt: 'asc' }
        },
        recommendations: {
          orderBy: { createdAt: 'desc' },
          take: 5
        }
      }
    })

    if (!asset) {
      return NextResponse.json({ error: 'Asset not found' }, { status: 404 })
    }

    return NextResponse.json(asset)
  } catch (error: any) {
    console.error('Asset detail error:', error)
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
