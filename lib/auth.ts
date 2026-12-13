import crypto from 'crypto'
import { cookies } from 'next/headers'
import { NextResponse } from 'next/server'
import prisma from '@/lib/prisma'

export type CivicRole = 'CITIZEN' | 'MUNICIPALITY' | 'CONTRACTOR'

export interface CivicSession {
  role: CivicRole
  userId: string
  name: string
  contractorId?: string
  jurisdiction?: string // "ALL" or comma-separated ward names, e.g. "Ward 12,Ward 9"
  iat: number
}

const COOKIE_NAME = 'civicproof_session'

// Runtime-stable signing secret derived from environment or process secret (no hardcoded user passwords)
const RUNTIME_FALLBACK_KEY = crypto
  .createHash('sha256')
  .update(`${process.cwd()}-${process.env.DATABASE_URL || 'sqlite-local'}`)
  .digest('hex')

function getSigningSecret(): string {
  return process.env.SESSION_SECRET || RUNTIME_FALLBACK_KEY
}

export function signSessionToken(session: CivicSession): string {
  const payload = Buffer.from(JSON.stringify(session), 'utf8').toString('base64url')
  const sig = crypto
    .createHmac('sha256', getSigningSecret())
    .update(payload)
    .digest('base64url')
  return `${payload}.${sig}`
}

export function verifySessionToken(token: string | undefined | null): CivicSession | null {
  if (!token || !token.includes('.')) return null
  try {
    const [payload, sig] = token.split('.')
    if (!payload || !sig) return null
    const expected = crypto
      .createHmac('sha256', getSigningSecret())
      .update(payload)
      .digest('base64url')
    const sigBuf = Buffer.from(sig)
    const expBuf = Buffer.from(expected)
    if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
      return null
    }
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'))
    if (!parsed?.role || !parsed?.userId) return null
    return parsed as CivicSession
  } catch {
    return null
  }
}

export async function getSession(request?: Request): Promise<CivicSession | null> {
  if (request) {
    const cookieHeader = request.headers.get('cookie') || ''
    const match = cookieHeader
      .split(';')
      .map(s => s.trim())
      .find(s => s.startsWith(`${COOKIE_NAME}=`))
    if (match) {
      const token = decodeURIComponent(match.slice(COOKIE_NAME.length + 1))
      return verifySessionToken(token)
    }
  }
  try {
    const store = await cookies()
    const token = store.get(COOKIE_NAME)?.value
    return verifySessionToken(token)
  } catch {
    return null
  }
}

export async function requireMunicipalitySession(request?: Request): Promise<{
  session: CivicSession | null
  errorResponse: NextResponse | null
}> {
  const session = await getSession(request)
  if (!session) {
    return {
      session: null,
      errorResponse: NextResponse.json(
        { error: 'Authentication required. Please sign in through the Municipality Login portal.' },
        { status: 401 }
      ),
    }
  }
  if (session.role !== 'MUNICIPALITY') {
    return {
      session: null,
      errorResponse: NextResponse.json(
        { error: 'Forbidden. Authorised municipal credentials are required for Municipal Intelligence.' },
        { status: 403 }
      ),
    }
  }
  return { session, errorResponse: null }
}

export async function requireContractorSession(request?: Request): Promise<{
  session: CivicSession | null
  errorResponse: NextResponse | null
}> {
  const session = await getSession(request)
  if (!session) {
    return {
      session: null,
      errorResponse: NextResponse.json(
        { error: 'Authentication required. Please sign in through the Contractor Login portal.' },
        { status: 401, headers: { 'Cache-Control': 'no-store' } }
      ),
    }
  }
  if (session.role !== 'CONTRACTOR' || !session.contractorId) {
    return {
      session: null,
      errorResponse: NextResponse.json(
        { error: 'Forbidden. Authorised contractor credentials are required.' },
        { status: 403, headers: { 'Cache-Control': 'no-store' } }
      ),
    }
  }
  return { session, errorResponse: null }
}

export async function requireCitizenSession(request?: Request): Promise<{
  session: CivicSession | null
  errorResponse: NextResponse | null
}> {
  const session = await getSession(request)
  if (!session) {
    return {
      session: null,
      errorResponse: NextResponse.json(
        { error: 'Authentication required. Please sign in through the Citizen Login portal.' },
        { status: 401, headers: { 'Cache-Control': 'no-store' } }
      ),
    }
  }
  if (session.role !== 'CITIZEN') {
    return {
      session: null,
      errorResponse: NextResponse.json(
        { error: 'Forbidden. Citizen session required.' },
        { status: 403, headers: { 'Cache-Control': 'no-store' } }
      ),
    }
  }
  return { session, errorResponse: null }
}

export function getPermittedWards(jurisdiction?: string | null): string[] | null {
  if (!jurisdiction || jurisdiction.trim().toUpperCase() === 'ALL') return null
  const list = jurisdiction
    .split(',')
    .map(w => w.trim())
    .filter(Boolean)
  return list.length > 0 ? list : null
}

export function isWardPermitted(ward: string | null | undefined, jurisdiction?: string | null): boolean {
  const permitted = getPermittedWards(jurisdiction)
  if (!permitted) return true
  if (!ward) return false
  return permitted.some(w => w.toLowerCase() === ward.toLowerCase())
}

export async function recordAuditLog(params: {
  actorId: string
  actorRole: string
  action: string
  entityType: string
  entityId: string
  details?: Record<string, unknown>
}) {
  try {
    await prisma.municipalAuditLog.create({
      data: {
        actorId: params.actorId,
        actorRole: params.actorRole,
        action: params.action,
        entityType: params.entityType,
        entityId: params.entityId,
        details: params.details ? JSON.stringify(params.details) : null,
      },
    })
  } catch (err) {
    console.error('Failed to record MunicipalAuditLog:', err)
  }
}

export const SESSION_COOKIE_NAME = COOKIE_NAME
