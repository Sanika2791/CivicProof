import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { analyzeComplaintImage } from '@/lib/ai'
import { inspectImageFile } from '@/lib/audit-ai'

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const p = await params
    const id = p.id

    const complaint = await prisma.complaint.findUnique({
      where: { id },
    })

    if (!complaint) {
      return NextResponse.json({ error: 'Not found' }, { status: 404 })
    }

    // Load actual uploaded complaint photo from disk if present
    let base64Image: string | undefined
    let mimeType: string | undefined
    if (complaint.photoUrl) {
      const img = await inspectImageFile(complaint.photoUrl)
      if (img.exists && img.buffer) {
        base64Image = img.buffer.toString('base64')
        mimeType = img.mimeType
      }
    }

    const analysis = await analyzeComplaintImage(
      complaint.description,
      base64Image,
      mimeType,
      complaint.issueType,
      complaint.address
    )

    const updatedComplaint = await prisma.complaint.update({
      where: { id },
      data: {
        issueType: analysis.issue_type,
        riskScore: analysis.risk_score,
        riskLevel: analysis.severity,
        riskExplanation: analysis.risk_explanation,
        status: 'ANALYZED',
      },
    })

    await prisma.complaintEvent.create({
      data: {
        complaintId: id,
        status: 'ANALYZED',
        note: `AI Analysis Complete: ${analysis.issue_type} — Risk Score ${analysis.risk_score} (${analysis.severity})`,
      },
    })

    return NextResponse.json(updatedComplaint)
  } catch (error) {
    console.error('Error analyzing complaint:', error)
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 })
  }
}
