import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { analyzeComplaintImage } from '@/lib/ai'

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const p = await params
    const id = p.id
    
    const complaint = await prisma.complaint.findUnique({
      where: { id },
      include: {
        asset: true,
        workOrders: {
          include: {
            contractor: true,
            repairEvidence: true
          }
        },
        events: true
      }
    })
    
    if (!complaint) {
      return NextResponse.json({ error: 'Not found' }, { status: 404 })
    }
    
    return NextResponse.json(complaint)
  } catch (error) {
    console.error('Error fetching complaint:', error)
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 })
  }
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  // This could handle basic updates
  return NextResponse.json({ error: 'Method not allowed' }, { status: 405 })
}
