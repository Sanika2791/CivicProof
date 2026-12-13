import { NextRequest, NextResponse } from 'next/server'
import prisma from '@/lib/prisma'
import {
  CivicRole,
  CivicSession,
  getSession,
  recordAuditLog,
  SESSION_COOKIE_NAME,
  signSessionToken,
} from '@/lib/auth'

export async function GET(request: NextRequest) {
  const session = await getSession(request)
  return NextResponse.json({ session }, { headers: { 'Cache-Control': 'no-store, no-cache, must-revalidate' } })
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const role = body.role as CivicRole
    if (!['CITIZEN', 'MUNICIPALITY', 'CONTRACTOR'].includes(role)) {
      return NextResponse.json({ error: 'Invalid role' }, { status: 400 })
    }

    let session: CivicSession

    if (role === 'MUNICIPALITY') {
      const requestedId = String(body.userId || 'MUNI001').trim().toUpperCase()
      const muniUser = await prisma.user.findFirst({
        where: {
          role: 'MUNICIPALITY',
          OR: [{ employeeId: requestedId }, { email: 'muni001@civicproof.gov' }],
        },
      })
      session = {
        role: 'MUNICIPALITY',
        userId: muniUser?.employeeId || requestedId,
        name: muniUser?.name || 'Municipal Officer',
        jurisdiction: muniUser?.jurisdiction || 'ALL',
        iat: Date.now(),
      }
      await recordAuditLog({
        actorId: session.userId,
        actorRole: 'MUNICIPALITY',
        action: 'MUNICIPAL_LOGIN',
        entityType: 'User',
        entityId: muniUser?.id || session.userId,
        details: { jurisdiction: session.jurisdiction },
      })
    } else if (role === 'CONTRACTOR') {
      const code = String(body.contractorId || 'CONT001').trim().toUpperCase()
      const contractor = await prisma.contractor.findUnique({
        where: { contractorId: code },
      })
      if (!contractor) {
        return NextResponse.json({ error: 'Contractor not found' }, { status: 404 })
      }
      session = {
        role: 'CONTRACTOR',
        userId: contractor.contractorId,
        name: contractor.orgName,
        contractorId: contractor.id,
        iat: Date.now(),
      }
    } else {
      const phone = body.phone ? String(body.phone).trim() : undefined
      const citizen = await prisma.user.findFirst({
        where: phone ? { role: 'CITIZEN', phone } : { role: 'CITIZEN' },
      })
      session = {
        role: 'CITIZEN',
        userId: citizen?.id || 'citizen-demo',
        name: citizen?.name || String(body.name || 'Citizen'),
        iat: Date.now(),
      }
    }

    const token = signSessionToken(session)
    const response = NextResponse.json({ success: true, session })
    response.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 24 * 7, // 7 days
    })
    return response
  } catch (error) {
    console.error('Session POST error:', error)
    return NextResponse.json({ error: 'Failed to create session' }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest) {
  const session = await getSession(request)
  if (session) {
    await recordAuditLog({
      actorId: session.userId,
      actorRole: session.role,
      action: 'USER_SIGN_OUT',
      entityType: 'User',
      entityId: session.userId,
      details: { role: session.role },
    })
  }
  const response = NextResponse.json(
    { success: true },
    { headers: { 'Cache-Control': 'no-store, no-cache, must-revalidate' } }
  )
  response.cookies.set(SESSION_COOKIE_NAME, '', {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: 0,
  })
  return response
}
