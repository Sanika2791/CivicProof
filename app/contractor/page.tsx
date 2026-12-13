"use client"

import { useState, useEffect, useCallback } from 'react'
import Link from 'next/link'
import ClaimRepairModal from '@/components/contractor/ClaimRepairModal'
import SubmitAdditionalEvidenceModal from '@/components/contractor/SubmitAdditionalEvidenceModal'
import ContractorPerformanceView from '@/components/contractor/ContractorPerformanceView'
import ContractorWarrantiesView from '@/components/contractor/ContractorWarrantiesView'
import SignOutConfirmModal from '@/components/shared/SignOutConfirmModal'
import {
  CheckCircle2,
  TrendingUp,
  AlertTriangle,
  ShieldCheck,
  PenTool,
  Loader2,
  Bell,
  AlertCircle,
  LogOut,
  Lock,
  Menu,
  X,
} from 'lucide-react'

function StatusBadge({ status }: { status: string }) {
  switch (status) {
    case 'CREATED':
    case 'ASSIGNED':
      return <span style={{ padding: '4px 12px', borderRadius: 100, fontSize: '0.72rem', fontWeight: 700, background: 'rgba(255,201,40,0.1)', color: 'var(--yellow)', border: '1px solid rgba(255,201,40,0.3)' }}>Assigned</span>
    case 'IN_PROGRESS':
      return <span style={{ padding: '4px 12px', borderRadius: 100, fontSize: '0.72rem', fontWeight: 700, background: 'rgba(138,111,245,0.12)', color: 'var(--purple)', border: '1px solid rgba(138,111,245,0.3)' }}>In Progress</span>
    case 'SUBMITTED':
    case 'RESUBMITTED':
      return <span style={{ padding: '4px 12px', borderRadius: 100, fontSize: '0.72rem', fontWeight: 700, background: 'rgba(53,217,197,0.1)', color: 'var(--cyan)', border: '1px solid rgba(53,217,197,0.3)' }}>Submitted for Audit</span>
    case 'EVIDENCE_REQUIRED':
      return <span style={{ padding: '4px 12px', borderRadius: 100, fontSize: '0.72rem', fontWeight: 700, background: 'rgba(255,201,40,0.1)', color: 'var(--yellow)', border: '1px solid rgba(255,201,40,0.3)' }}>Evidence Req.</span>
    case 'WARRANTY_FAILURE':
      return <span style={{ padding: '4px 12px', borderRadius: 100, fontSize: '0.72rem', fontWeight: 700, background: 'rgba(255,79,163,0.1)', color: 'var(--pink)', border: '1px solid rgba(255,79,163,0.3)' }}>Warranty Failure</span>
    case 'VERIFIED':
      return <span style={{ padding: '4px 12px', borderRadius: 100, fontSize: '0.72rem', fontWeight: 700, background: 'rgba(53,208,127,0.1)', color: 'var(--green)', border: '1px solid rgba(53,208,127,0.3)' }}>Verified</span>
    default:
      return <span style={{ padding: '4px 12px', borderRadius: 100, fontSize: '0.72rem', fontWeight: 700, background: 'rgba(255,255,255,0.05)', color: '#7B74A0', border: '1px solid rgba(255,255,255,0.1)' }}>{status}</span>
  }
}

type ContractorTab = 'work_orders' | 'performance' | 'warranties'

export default function ContractorPortal() {
  const [sessionState, setSessionState] = useState<'loading' | 'authorized' | 'unauthenticated' | 'forbidden'>('loading')
  const [sessionInfo, setSessionInfo] = useState<any>(null)

  const [activeTab, setActiveTab] = useState<ContractorTab>('work_orders')
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [workOrders, setWorkOrders] = useState<any[]>([])
  const [contractorData, setContractorData] = useState<any>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [selectedWO, setSelectedWO] = useState<any>(null)
  const [selectedEvidenceWO, setSelectedEvidenceWO] = useState<any>(null)

  const [signOutOpen, setSignOutOpen] = useState(false)
  const [isSigningOut, setIsSigningOut] = useState(false)

  const fetchData = useCallback(async (sess?: any) => {
    try {
      setIsLoading(true)
      const [woRes, contRes] = await Promise.all([
        fetch('/api/work-orders', { cache: 'no-store' }),
        fetch('/api/contractors', { cache: 'no-store' })
      ])
      if (woRes.status === 401) {
        setSessionState('unauthenticated')
        return
      }
      if (woRes.status === 403) {
        setSessionState('forbidden')
        return
      }
      if (!woRes.ok || !contRes.ok) throw new Error('Fetch error')
      const woData = await woRes.json()
      const contData = await contRes.json()
      const targetCode = sess?.userId || sessionInfo?.userId
      const targetDbId = sess?.contractorId || sessionInfo?.contractorId
      const me = Array.isArray(contData)
        ? contData.find((c: any) => (targetDbId && c.id === targetDbId) || (targetCode && c.contractorId === targetCode))
        : null
      if (me) {
        setContractorData(me)
        const myWOs = Array.isArray(woData) ? woData.filter((wo: any) => wo.contractorId === me.id) : []
        setWorkOrders(myWOs)
      }
    } catch (error) {
      console.error('Failed to fetch data', error)
    } finally {
      setIsLoading(false)
    }
  }, [sessionInfo])

  const verifySession = useCallback(async () => {
    try {
      const res = await fetch('/api/auth/session', { cache: 'no-store' })
      const json = await res.json()
      const sess = json?.session
      if (!sess) {
        setSessionInfo(null)
        setSessionState('unauthenticated')
        setIsLoading(false)
        return
      }
      if (sess.role !== 'CONTRACTOR') {
        setSessionInfo(sess)
        setSessionState('forbidden')
        setIsLoading(false)
        return
      }
      setSessionInfo(sess)
      setSessionState('authorized')
      await fetchData(sess)
    } catch {
      setSessionState('unauthenticated')
      setIsLoading(false)
    }
  }, [fetchData])

  useEffect(() => {
    verifySession()
    const onPageShow = (e: PageTransitionEvent) => {
      if (e.persisted) verifySession()
    }
    window.addEventListener('pageshow', onPageShow)
    return () => window.removeEventListener('pageshow', onPageShow)
  }, [])

  const handleConfirmSignOut = async () => {
    setIsSigningOut(true)
    try {
      await fetch('/api/auth/session', { method: 'DELETE', cache: 'no-store' })
      try {
        sessionStorage.clear()
        localStorage.removeItem('civicproof_contractor')
      } catch {
        // ignore storage errors
      }
      setWorkOrders([])
      setContractorData(null)
      setSessionInfo(null)
      setSessionState('unauthenticated')
      window.location.replace('/login')
    } finally {
      setIsSigningOut(false)
    }
  }

  if (sessionState === 'loading') {
    return (
      <div style={{ minHeight: '100vh', background: 'var(--bg-base)', color: 'var(--text)', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10 }}>
        <Loader2 size={22} style={{ animation: 'spin 1s linear infinite', color: 'var(--yellow)' }} />
        <span>Verifying Contractor session...</span>
      </div>
    )
  }

  if (sessionState === 'unauthenticated' || sessionState === 'forbidden') {
    return (
      <div style={{ minHeight: '100vh', background: 'var(--bg-base)', color: 'var(--text)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24 }}>
        <div className="glass-card" style={{ maxWidth: 460, width: '100%', padding: '36px 32px', textAlign: 'center', border: '1px solid rgba(255,201,40,0.3)' }}>
          <div style={{ width: 64, height: 64, borderRadius: '50%', background: 'rgba(255,201,40,0.1)', border: '1px solid rgba(255,201,40,0.3)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 18px' }}>
            <Lock size={28} style={{ color: 'var(--yellow)' }} />
          </div>
          <h1 style={{ fontSize: '1.35rem', fontWeight: 900, marginBottom: 8 }}>
            {sessionState === 'forbidden' ? 'Contractor Session Required' : 'Authentication Required'}
          </h1>
          <p style={{ fontSize: '0.86rem', color: 'var(--text-muted)', lineHeight: 1.6, marginBottom: 24 }}>
            {sessionState === 'forbidden'
              ? `You are currently signed in as ${sessionInfo?.role}. Please sign in with a Contractor account to access Contractor work orders, performance, and warranties.`
              : 'Your session is not active or you have signed out. Please sign in through the Contractor Login portal.'}
          </p>
          <div style={{ display: 'flex', gap: 10, justifyContent: 'center' }}>
            <Link href="/login" className="btn-primary" style={{ background: 'linear-gradient(135deg, var(--yellow), var(--pink))' }}>
              Go to Contractor Login →
            </Link>
            <Link href="/" className="btn-secondary">
              Back to Home
            </Link>
          </div>
        </div>
      </div>
    )
  }

  const score = contractorData?.performanceScore ?? 0
  const isWatch = contractorData?.currentStatus === 'WATCH' || contractorData?.currentStatus === 'AT RISK'

  const hasWarrantyFailure = workOrders.some(wo => wo.status === 'WARRANTY_FAILURE')
  const hasEvidenceRequired = workOrders.some(wo => wo.status === 'EVIDENCE_REQUIRED')

  const navItems: Array<{ id: ContractorTab; label: string; icon: React.ReactNode }> = [
    { id: 'work_orders', label: 'Work Orders', icon: <PenTool size={18} /> },
    { id: 'performance', label: 'Performance', icon: <TrendingUp size={18} /> },
    { id: 'warranties', label: 'Warranties', icon: <ShieldCheck size={18} /> },
  ]

  const sidebarContent = (
    <>
      {/* Logo */}
      <div style={{ padding: '28px 24px', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <svg width="32" height="32" viewBox="0 0 32 32" fill="none">
            <defs>
              <linearGradient id="cont-shield" x1="0" y1="0" x2="32" y2="32" gradientUnits="userSpaceOnUse">
                <stop stopColor="#FFC928" /><stop offset="1" stopColor="#FF4FA3" />
              </linearGradient>
            </defs>
            <path d="M16 2L4 7V15C4 22 9.5 28.4 16 30C22.5 28.4 28 22 28 15V7L16 2Z" fill="url(#cont-shield)" opacity="0.9" />
            <path d="M10 16.5L14 20.5L22 12.5" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <div>
            <span style={{ fontSize: '1rem', fontWeight: 900, letterSpacing: '-0.02em', color: 'var(--text)' }}>CivicProof</span>
            <p style={{ fontSize: '0.65rem', color: 'var(--text-subtle)', marginTop: 1, letterSpacing: '0.05em', textTransform: 'uppercase' }}>Contractor</p>
          </div>
        </div>
      </div>

      {/* Nav */}
      <nav style={{ flex: 1, padding: '16px 12px', display: 'flex', flexDirection: 'column', gap: 4 }}>
        {navItems.map(item => {
          const active = activeTab === item.id
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setActiveTab(item.id)
                setMobileMenuOpen(false)
              }}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 12,
                padding: '11px 14px',
                borderRadius: 10,
                border: active ? '1px solid rgba(255,201,40,0.28)' : '1px solid transparent',
                cursor: 'pointer',
                width: '100%',
                textAlign: 'left',
                fontSize: '0.88rem',
                fontWeight: active ? 700 : 600,
                background: active ? 'rgba(255,201,40,0.12)' : 'transparent',
                color: active ? 'var(--yellow)' : 'var(--text-muted)',
                transition: 'all 0.15s',
              }}
            >
              {item.icon}
              {item.label}
            </button>
          )
        })}
      </nav>

      {/* Bottom-left Account Card + Sign Out */}
      <div style={{ padding: '16px', borderTop: '1px solid rgba(255,255,255,0.05)' }}>
        <div style={{ padding: '14px', borderRadius: 12, background: 'rgba(255,201,40,0.05)', border: '1px solid rgba(255,201,40,0.18)', marginBottom: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
            <div style={{ width: 36, height: 36, borderRadius: 10, background: 'linear-gradient(135deg, var(--yellow), var(--pink))', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, color: '#0D0820', fontSize: '0.9rem', flexShrink: 0 }}>
              {(contractorData?.orgName || 'A')[0]}
            </div>
            <div style={{ overflow: 'hidden' }}>
              <p style={{ fontWeight: 700, fontSize: '0.82rem', color: 'var(--text)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {contractorData?.orgName || sessionInfo?.name || 'Loading...'}
              </p>
              <p style={{ fontSize: '0.7rem', color: 'var(--text-subtle)' }}>
                Contractor ID: {contractorData?.contractorId || sessionInfo?.userId || 'CONT001'}
              </p>
            </div>
          </div>

          {contractorData && (
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                <span style={{ fontSize: '0.7rem', color: 'var(--text-subtle)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>Performance Score</span>
                <span style={{ fontSize: '1rem', fontWeight: 900, color: isWatch ? 'var(--yellow)' : 'var(--green)' }}>{score}</span>
              </div>
              <div style={{ height: 4, background: 'rgba(255,255,255,0.08)', borderRadius: 2, overflow: 'hidden' }}>
                <div style={{ height: '100%', width: `${score}%`, background: isWatch ? 'linear-gradient(90deg, var(--yellow), var(--pink))' : 'linear-gradient(90deg, var(--green), var(--cyan))', borderRadius: 2, transition: 'width 0.5s ease' }} />
              </div>
            </div>
          )}
        </div>

        <button
          type="button"
          id="contractor-sign-out-btn"
          onClick={() => setSignOutOpen(true)}
          style={{
            width: '100%',
            padding: '10px 14px',
            borderRadius: 10,
            background: 'rgba(255,79,163,0.1)',
            border: '1px solid rgba(255,79,163,0.32)',
            color: 'var(--pink)',
            fontWeight: 800,
            fontSize: '0.8rem',
            letterSpacing: '0.05em',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 8,
          }}
        >
          <LogOut size={15} /> SIGN OUT
        </button>
      </div>
    </>
  )

  return (
    <div style={{ minHeight: '100vh', height: '100vh', background: 'var(--bg-base)', color: 'var(--text)', display: 'flex', overflow: 'hidden', fontFamily: '"Inter", system-ui, sans-serif' }}>
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex" style={{ width: 262, background: 'rgba(13,8,32,0.95)', borderRight: '1px solid rgba(255,255,255,0.05)', flexDirection: 'column', flexShrink: 0 }}>
        {sidebarContent}
      </aside>

      {/* Mobile Drawer Sidebar */}
      {mobileMenuOpen && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 300, background: 'rgba(0,0,0,0.7)', display: 'flex' }} onClick={() => setMobileMenuOpen(false)}>
          <aside onClick={e => e.stopPropagation()} style={{ width: 268, height: '100%', background: '#0D0820', borderRight: '1px solid rgba(255,255,255,0.08)', display: 'flex', flexDirection: 'column' }}>
            <div style={{ display: 'flex', justifyContent: 'flex-end', padding: '12px 12px 0' }}>
              <button type="button" onClick={() => setMobileMenuOpen(false)} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}><X size={20} /></button>
            </div>
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main */}
      <main style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
        {/* Top bar */}
        <header style={{ background: 'rgba(18,11,45,0.9)', backdropFilter: 'blur(20px)', borderBottom: '1px solid rgba(255,255,255,0.05)', padding: '0 28px', height: 68, display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexShrink: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <button type="button" className="lg:hidden" onClick={() => setMobileMenuOpen(true)} style={{ padding: 8, borderRadius: 8, background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.08)', color: 'var(--text)', cursor: 'pointer' }}>
              <Menu size={18} />
            </button>
            <h1 style={{ fontSize: '1.2rem', fontWeight: 800, color: 'var(--text)' }}>
              {activeTab === 'work_orders'
                ? 'Contractor Dashboard'
                : activeTab === 'performance'
                ? 'Contractor Performance & Accountability'
                : 'Civic Warranty & Repair Monitoring'}
            </h1>
          </div>
          <button
            type="button"
            onClick={() => setActiveTab('warranties')}
            title="View Warranty Notifications"
            style={{ width: 36, height: 36, borderRadius: 8, border: '1px solid rgba(255,255,255,0.08)', background: 'rgba(255,255,255,0.03)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)', cursor: 'pointer' }}
          >
            <Bell size={17} />
          </button>
        </header>

        <div style={{ flex: 1, overflowY: 'auto', padding: '28px 32px' }}>
          {activeTab === 'performance' && <ContractorPerformanceView />}

          {activeTab === 'warranties' && <ContractorWarrantiesView />}

          {activeTab === 'work_orders' && (
            <>
              {hasWarrantyFailure && (
                <div style={{ marginBottom: 24, padding: '18px 24px', background: 'rgba(255,79,163,0.06)', border: '1px solid rgba(255,79,163,0.3)', borderRadius: 12, display: 'flex', alignItems: 'flex-start', gap: 16 }}>
                  <AlertTriangle size={24} style={{ color: 'var(--pink)', flexShrink: 0, marginTop: 2 }} />
                  <div>
                    <h2 style={{ fontWeight: 900, color: 'var(--pink)', fontSize: '1.05rem', marginBottom: 4, textTransform: 'uppercase', letterSpacing: '0.04em' }}>Warranty Failure Detected</h2>
                    <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>A verified repair has recurred during the active Civic Warranty period. The original work order has been reopened and your performance status is under review.</p>
                  </div>
                </div>
              )}

              {hasEvidenceRequired && (
                <div style={{ marginBottom: 24, padding: '16px 20px', background: 'rgba(255,201,40,0.08)', border: '1px solid rgba(255,201,40,0.3)', borderRadius: 12, display: 'flex', alignItems: 'flex-start', gap: 12 }}>
                  <AlertCircle size={20} style={{ color: 'var(--yellow)', flexShrink: 0, marginTop: 2 }} />
                  <div>
                    <p style={{ fontWeight: 800, color: 'var(--yellow)', fontSize: '0.9rem', marginBottom: 4 }}>Evidence Required</p>
                    <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>The municipality has requested additional evidence for one or more submitted repairs. Please upload the requested files to proceed.</p>
                  </div>
                </div>
              )}

              {/* Performance banner */}
              {contractorData && (
                <div className="glass-card" style={{ padding: '28px', marginBottom: 24, border: isWatch ? '1px solid rgba(255,201,40,0.2)' : '1px solid rgba(53,208,127,0.15)', display: 'flex', flexWrap: 'wrap', gap: 24, alignItems: 'stretch', position: 'relative', overflow: 'hidden' }}>
                  <div style={{ position: 'absolute', top: 0, right: 0, width: 200, height: 200, background: isWatch ? 'rgba(255,201,40,0.04)' : 'rgba(53,208,127,0.04)', borderRadius: '0 0 0 100%' }} />

                  {/* Score ring */}
                  <div style={{ flexShrink: 0, width: 130, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', background: 'rgba(13,8,32,0.5)', borderRadius: 12, border: '1px solid rgba(255,255,255,0.05)', padding: '20px' }}>
                    <p style={{ fontSize: '0.68rem', color: 'var(--text-subtle)', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 8 }}>Score</p>
                    <p style={{ fontSize: '3rem', fontWeight: 900, lineHeight: 1, color: isWatch ? 'var(--yellow)' : 'var(--green)' }}>{score}</p>
                    <span style={{ marginTop: 10, padding: '3px 10px', borderRadius: 100, fontSize: '0.68rem', fontWeight: 800, background: isWatch ? 'rgba(255,201,40,0.15)' : 'rgba(53,208,127,0.15)', color: isWatch ? 'var(--yellow)' : 'var(--green)', border: `1px solid ${isWatch ? 'rgba(255,201,40,0.3)' : 'rgba(53,208,127,0.3)'}` }}>
                      {contractorData.currentStatus}
                    </span>
                  </div>

                  <div style={{ flex: 1, minWidth: 260, display: 'flex', flexDirection: 'column', gap: 12 }}>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 12 }}>
                      {[
                        { label: 'Jobs Completed', value: contractorData.jobsCompleted, icon: <CheckCircle2 size={16} />, color: 'var(--cyan)' },
                        { label: 'Durable Repairs', value: contractorData.durableRepairs, icon: <ShieldCheck size={16} />, color: 'var(--green)' },
                        { label: 'Repeat Failures', value: contractorData.repeatFailures, icon: <AlertTriangle size={16} />, color: 'var(--pink)' },
                        { label: 'Cost Variance', value: contractorData.avgCostVariance, icon: <TrendingUp size={16} />, color: 'var(--yellow)' },
                      ].map(m => (
                        <div key={m.label} style={{ background: 'rgba(13,8,32,0.4)', borderRadius: 10, padding: '14px', border: '1px solid rgba(255,255,255,0.05)' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 6, color: m.color }}>
                            {m.icon}
                            <span style={{ fontSize: '0.68rem', color: 'var(--text-subtle)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>{m.label}</span>
                          </div>
                          <p style={{ fontSize: '1.2rem', fontWeight: 800, color: 'var(--text)' }}>{m.value}</p>
                        </div>
                      ))}
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 12 }}>
                      <div style={{ background: 'rgba(53,217,197,0.05)', borderRadius: 10, padding: '14px', border: '1px solid rgba(53,217,197,0.15)' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                          <span style={{ fontSize: '0.68rem', color: 'var(--text-subtle)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>Actual vs Expected Durability</span>
                          <span style={{ fontSize: '0.75rem', fontWeight: 700, color: contractorData.actualAvgDurability >= contractorData.expectedAvgDurability ? 'var(--green)' : 'var(--pink)' }}>
                            {contractorData.actualAvgDurability >= contractorData.expectedAvgDurability ? 'Above Target' : 'Below Target'}
                          </span>
                        </div>
                        <p style={{ fontSize: '1.2rem', fontWeight: 800, color: 'var(--text)' }}>
                          <span style={{ color: contractorData.actualAvgDurability >= contractorData.expectedAvgDurability ? 'var(--green)' : 'var(--pink)' }}>{contractorData.actualAvgDurability}d</span>
                          <span style={{ color: 'var(--text-subtle)', fontSize: '0.9rem', fontWeight: 600 }}> / {contractorData.expectedAvgDurability}d</span>
                        </p>
                      </div>

                      <div style={{ background: 'rgba(138,111,245,0.05)', borderRadius: 10, padding: '14px', border: '1px solid rgba(138,111,245,0.15)' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                          <span style={{ fontSize: '0.68rem', color: 'var(--text-subtle)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>Cost Per Durable Day</span>
                          <span style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--purple)' }}>Value Metric</span>
                        </div>
                        <p style={{ fontSize: '1.2rem', fontWeight: 800, color: 'var(--text)' }}>
                          ₹{Math.round(contractorData.costPerDurableDay || 0).toLocaleString('en-IN')}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {isWatch && (
                <div style={{ marginBottom: 24, padding: '14px 20px', background: 'rgba(255,201,40,0.06)', border: '1px solid rgba(255,201,40,0.25)', borderRadius: 10, display: 'flex', alignItems: 'flex-start', gap: 12 }}>
                  <AlertTriangle size={18} style={{ color: 'var(--yellow)', flexShrink: 0, marginTop: 2 }} />
                  <div>
                    <p style={{ fontWeight: 700, color: 'var(--yellow)', fontSize: '0.88rem', marginBottom: 4 }}>Performance Review Recommended</p>
                    <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>Your repeat failure rate has been flagged. Ensure rigorous quality control on upcoming repairs to improve your score.</p>
                  </div>
                </div>
              )}

              {/* Work Orders table */}
              <div className="glass-card" style={{ overflow: 'hidden', padding: 0 }}>
                <div style={{ padding: '18px 24px', borderBottom: '1px solid rgba(255,255,255,0.05)', display: 'flex', alignItems: 'center', gap: 10 }}>
                  <PenTool size={16} style={{ color: 'var(--yellow)' }} />
                  <h2 style={{ fontWeight: 700, fontSize: '0.9rem', color: 'var(--text)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>Active Work Orders</h2>
                </div>
                <div style={{ overflowX: 'auto' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.875rem' }}>
                    <thead>
                      <tr style={{ background: 'rgba(13,8,32,0.4)' }}>
                        {['Work Order ID', 'Complaint Ref', 'Issue Type', 'Planned Intervention', 'Approved Cost', 'Deadline', 'Status', 'Actions'].map((h, i) => (
                          <th key={h} style={{ padding: '12px 16px', paddingLeft: i === 0 ? 24 : 16, paddingRight: i === 7 ? 24 : 16, textAlign: i === 7 ? 'right' : 'left', fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-subtle)', textTransform: 'uppercase', letterSpacing: '0.08em', borderBottom: '1px solid rgba(255,255,255,0.05)', whiteSpace: 'nowrap' }}>{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {isLoading ? (
                        <tr><td colSpan={8} style={{ padding: 48, textAlign: 'center', color: 'var(--text-muted)' }}><Loader2 style={{ display: 'inline', animation: 'spin 1s linear infinite' }} size={18} /> Loading work orders...</td></tr>
                      ) : workOrders.length === 0 ? (
                        <tr><td colSpan={8} style={{ padding: 48, textAlign: 'center', color: 'var(--text-muted)' }}>No active work orders assigned to you.</td></tr>
                      ) : workOrders.map(wo => (
                        <tr key={wo.id} style={{ borderBottom: '1px solid rgba(255,255,255,0.04)', transition: 'background 0.15s' }}>
                          <td style={{ padding: '14px 16px', paddingLeft: 24, fontFamily: 'monospace', color: 'var(--yellow)', fontWeight: 800, fontSize: '0.82rem' }}>{wo.workOrderNumber}</td>
                          <td style={{ padding: '14px 16px', fontFamily: 'monospace', color: 'var(--text-subtle)', fontSize: '0.78rem' }}>{wo.complaint?.complaintNumber}</td>
                          <td style={{ padding: '14px 16px', fontWeight: 700, color: 'var(--text)' }}>{wo.complaint?.issueType}</td>
                          <td style={{ padding: '14px 16px', fontWeight: 700, color: 'var(--purple)', fontSize: '0.82rem' }}>{wo.plannedIntervention || 'Standard Repair'}</td>
                          <td style={{ padding: '14px 16px', fontWeight: 700, color: 'var(--cyan)' }}>₹{(wo.approvedCost || 0).toLocaleString('en-IN')}</td>
                          <td style={{ padding: '14px 16px', color: wo.deadline && new Date(wo.deadline) < new Date() ? 'var(--pink)' : 'var(--text-muted)' }}>
                            {wo.deadline ? new Date(wo.deadline).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '—'}
                          </td>
                          <td style={{ padding: '14px 16px' }}><StatusBadge status={wo.status} /></td>
                          <td style={{ padding: '14px 16px', paddingRight: 24, textAlign: 'right' }}>
                            {(wo.status === 'CREATED' || wo.status === 'ASSIGNED' || wo.status === 'IN_PROGRESS') ? (
                              <button
                                onClick={() => setSelectedWO(wo)}
                                style={{ padding: '6px 16px', borderRadius: 8, background: 'var(--yellow)', color: '#0D0820', border: 'none', fontWeight: 800, fontSize: '0.78rem', cursor: 'pointer' }}
                              >
                                Claim Repair
                              </button>
                            ) : wo.status === 'EVIDENCE_REQUIRED' ? (
                              <button
                                onClick={() => setSelectedEvidenceWO(wo)}
                                style={{ padding: '6px 14px', borderRadius: 8, border: '1px solid rgba(255,201,40,0.4)', background: 'rgba(255,201,40,0.08)', color: 'var(--yellow)', fontSize: '0.78rem', fontWeight: 700, cursor: 'pointer' }}
                              >
                                Submit Evidence
                              </button>
                            ) : wo.status === 'WARRANTY_FAILURE' ? (
                              <button
                                type="button"
                                onClick={() => setActiveTab('warranties')}
                                style={{ padding: '6px 14px', borderRadius: 8, border: '1px solid rgba(255,79,163,0.4)', background: 'rgba(255,79,163,0.08)', color: 'var(--pink)', fontSize: '0.78rem', fontWeight: 700, cursor: 'pointer' }}
                              >
                                View Warranty Case
                              </button>
                            ) : wo.status === 'VERIFIED' ? (
                              <span style={{ color: 'var(--green)', fontSize: '0.78rem', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                                <CheckCircle2 size={14} /> Verified
                              </span>
                            ) : (
                              <span style={{ color: 'var(--cyan)', fontSize: '0.78rem', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                                <ShieldCheck size={14} /> Pending Audit
                              </span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}
        </div>
      </main>

      <ClaimRepairModal isOpen={!!selectedWO} onClose={() => setSelectedWO(null)} workOrder={selectedWO} onSuccess={() => fetchData()} />
      <SubmitAdditionalEvidenceModal isOpen={!!selectedEvidenceWO} onClose={() => setSelectedEvidenceWO(null)} workOrder={selectedEvidenceWO} onSuccess={() => fetchData()} />
      <SignOutConfirmModal
        isOpen={signOutOpen}
        isSigningOut={isSigningOut}
        roleLabel="Contractor"
        onCancel={() => setSignOutOpen(false)}
        onConfirm={handleConfirmSignOut}
      />
    </div>
  )
}
