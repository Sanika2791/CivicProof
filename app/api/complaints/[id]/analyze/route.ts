import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import { analyzeComplaintImage } from '@/lib/ai'

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const p = await params
    const id = p.id
    
    const complaint = await prisma.complaint.findUnique({
      where: { id }
    })
    
    if (!complaint) {
      return NextResponse.json({ error: 'Not found' }, { status: 404 })
    }
    
    // In a real app we'd fetch the image from the URL.
    // For now we pass the description to Gemini.
    const analysis = await analyzeComplaintImage(complaint.description)
    
    const updatedComplaint = await prisma.complaint.update({
      where: { id },
      data: {
        issueType: analysis.issue_type,
        riskScore: analysis.risk_score,
        riskLevel: analysis.severity,
        riskExplanation: analysis.risk_explanation,
        status: 'ANALYZED'
      }
    })
    
    await prisma.complaintEvent.create({
      data: {
        complaintId: id,
        status: 'ANALYZED',
        note: `AI Analysis Complete: Risk Score ${analysis.risk_score} (${analysis.severity})`
      }
    })
    
    return NextResponse.json(updatedComplaint)
  } catch (error) {
    console.error('Error analyzing complaint:', error)
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 })
  }
}
