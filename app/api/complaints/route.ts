import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'

// Helper: find nearby asset within ~30 metres using lat/lon
function distanceMetres(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371000
  const dLat = (lat2 - lat1) * Math.PI / 180
  const dLon = (lon2 - lon1) * Math.PI / 180
  const a = Math.sin(dLat/2) ** 2 + Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * Math.sin(dLon/2) ** 2
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const status = searchParams.get('status')
    
    let where = {}
    if (status) {
      where = { status }
    }
    
    const complaints = await prisma.complaint.findMany({
      where,
      include: {
        asset: {
          include: {
            outcomes: { orderBy: { createdAt: 'asc' } },
            recommendations: { orderBy: { createdAt: 'desc' }, take: 1 }
          }
        },
        workOrders: {
          include: {
            contractor: true,
            repairEvidence: { include: { receipts: true } },
            verification: true,
          }
        },
        recommendation: true,
        events: true,
        warranty: true,
      },
      orderBy: { createdAt: 'desc' }
    })
    
    return NextResponse.json(complaints)
  } catch (error) {
    console.error('Error fetching complaints:', error)
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 })
  }
}

export async function POST(request: Request) {
  try {
    const data = await request.json()
    const { issueType, description, photoUrl, latitude, longitude, address, citizenId } = data
    
    // Generate a Complaint Number
    const count = await prisma.complaint.count()
    const complaintNumber = `CP-${new Date().getFullYear()}-${(count + 1000).toString().padStart(6, '0')}`

    // Asset matching: find a nearby asset within ~30m
    let matchedAssetId: string | null = null
    if (latitude && longitude) {
      const allAssets = await prisma.asset.findMany()
      for (const asset of allAssets) {
        if (asset.latitude && asset.longitude) {
          const dist = distanceMetres(latitude, longitude, asset.latitude, asset.longitude)
          if (dist <= 30) {
            matchedAssetId = asset.id
            break
          }
        }
      }

      // If no match, create new asset
      if (!matchedAssetId) {
        const assetType = issueType === 'Pothole' ? 'Road' :
                          issueType === 'Drainage' ? 'Drainage' :
                          issueType === 'Streetlight' ? 'Streetlight' : 'Infrastructure'
        const assetCount = await prisma.asset.count()
        const newAssetId = `${assetType.toUpperCase().substring(0, 4)}-W00-${(assetCount + 100).toString().padStart(4, '0')}`
        const newAsset = await prisma.asset.create({
          data: {
            assetId: newAssetId,
            type: assetType,
            location: address || 'Unknown',
            latitude,
            longitude,
            issueCategory: issueType,
            status: 'NORMAL',
          }
        })
        matchedAssetId = newAsset.id
      }
    }

    const complaint = await prisma.complaint.create({
      data: {
        complaintNumber,
        issueType,
        description,
        photoUrl,
        latitude,
        longitude,
        address,
        citizenId,
        status: 'REPORTED',
        assetId: matchedAssetId,
      }
    })
    
    await prisma.complaintEvent.create({
      data: {
        complaintId: complaint.id,
        status: 'REPORTED',
        note: 'Complaint registered by citizen.'
      }
    })
    
    return NextResponse.json(complaint, { status: 201 })
  } catch (error) {
    console.error('Error creating complaint:', error)
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 })
  }
}
