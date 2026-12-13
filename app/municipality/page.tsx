"use client"

import { useState, useEffect } from 'react'
import Link from 'next/link'
import ReviewCaseModal from '@/components/municipality/ReviewCaseModal'
import AuditFileModal from '@/components/municipality/AuditFileModal'
import AssetHistoryModal from '@/components/municipality/AssetHistoryModal'
import GlobalFilterBar from '@/components/municipality/intelligence/GlobalFilterBar'
import OverviewDashboardView from '@/components/municipality/intelligence/OverviewDashboardView'
import WorksRegisterView from '@/components/municipality/intelligence/WorksRegisterView'
import FinancialAnalyticsView from '@/components/municipality/intelligence/FinancialAnalyticsView'
import AssetIntelligenceView from '@/components/municipality/intelligence/AssetIntelligenceView'
import ContractorPerformanceView from '@/components/municipality/intelligence/ContractorPerformanceView'
import AiDecisionAssistantView from '@/components/municipality/intelligence/AiDecisionAssistantView'
import ImportAndSettingsView from '@/components/municipality/intelligence/ImportAndSettingsView'
import { DEFAULT_FILTERS, FilterOptionsMeta, GlobalFilterState } from '@/components/municipality/intelligence/types'
import {
  Search,
  ShieldCheck,
  LayoutDashboard,
  History,
  Settings,
  Loader2,
  Bell,
  AlertTriangle,
  Sparkles,
  TrendingDown,
  ArrowRight,
  ClipboardList,
  IndianRupee,
  BrainCircuit,
  FileSpreadsheet,
  Lock,
  LogOut,
  Menu,
  X,
} from 'lucide-react'

function StatusBadge({ status }: { status: string }) {
  switch (status) {
    case 'REPORTED':
      return <span style={{ padding: '4px 12px', borderRadius: 100, fontSize: '0.72rem', fontWeight: 700, background: 'rgba(255,255,255,0.07)', color: '#B9B4D0', border: '1px solid rgba(255,255,255,0.12)' }}>New</span>
    case 'ANALYZED':
      return <span style={{ padding: '4px 12px', borderRadius: 100, fontSize: '0.72rem', fontWeight: 700, background: 'rgba(138,111,245,0.12)', color: 'var(--purple)', border: '1px solid rgba(138,111,245,0.3)' }}>Analyzed</span>
    case 'ASSIGNED':
    case 'WORK_ORDER_CREATED':
    case 'IN_PROGRESS':
      return <span style={{ padding: '4px 12px', borderRadius: 100, fontSize: '0.72rem', fontWeight: 700, background: 'rgba(255,201,40,0.1)', color: 'var(--yellow)', border: '1px solid rgba(255,201,40,0.3)' }}>In Progress</span>
    case 'SUBMITTED_FOR_AUDIT':
      return <span style={{ padding: '4px 12px', borderRadius: 100, fontSize: '0.72rem', fontWeight: 700, background: 'rgba(53,217,197,0.1)', color: 'var(--cyan)', border: '1px solid rgba(53,217,197,0.3)' }}>Under Verification</span>
    case 'EVIDENCE_REQUESTED':
      return <span style={{ padding: '4px 12px', borderRadius: 100, fontSize: '0.72rem', fontWeight: 700, background: 'rgba(255,201,40,0.1)', color: 'var(--yellow)', border: '1px solid rgba(255,201,40,0.3)' }}>Evidence Requested</span>
    case 'RESOLVED':
    case 'PROVISIONALLY_RESOLVED':
      return <span style={{ padding: '4px 12px', borderRadius: 100, fontSize: '0.72rem', fontWeight: 700, background: 'rgba(53,208,127,0.1)', color: 'var(--green)', border: '1px solid rgba(53,208,127,0.3)' }}>Verified</span>
    case 'REOPENED':
      return <span style={{ padding: '4px 12px', borderRadius: 100, fontSize: '0.72rem', fontWeight: 700, background: 'rgba(255,79,163,0.1)', color: 'var(--pink)', border: '1px solid rgba(255,79,163,0.3)' }}>Reopened</span>
    default:
      return <span style={{ padding: '4px 12px', borderRadius: 100, fontSize: '0.72rem', fontWeight: 700, background: 'rgba(255,255,255,0.05)', color: '#7B74A0', border: '1px solid rgba(255,255,255,0.1)' }}>{status}</span>
  }
}

const navItems = [
  { id: 'overview', label: 'Overview', icon: <LayoutDashboard size={18} />, color: 'var(--cyan)' },
  { id: 'queue', label: 'Complaints & Work Orders', icon: <ClipboardList size={18} />, color: 'var(--purple)' },
  { id: 'register', label: 'Works Register', icon: <FileSpreadsheet size={18} />, color: 'var(--yellow)' },
  { id: 'financial', label: 'Financial Analytics', icon: <IndianRupee size={18} />, color: 'var(--green)' },
  { id: 'assets', label: 'Asset Intelligence', icon: <History size={18} />, color: 'var(--cyan)' },
  { id: 'contractors', label: 'Contractor Performance', icon: <ShieldCheck size={18} />, color: 'var(--yellow)' },
  { id: 'ai', label: 'AI Decision Assistant', icon: <BrainCircuit size={18} />, color: 'var(--purple)' },
  { id: 'recommendations', label: 'Repair Recommendations', icon: <Sparkles size={18} />, color: 'var(--pink)' },
  { id: 'settings', label: 'Data Import & Settings', icon: <Settings size={18} />, color: 'var(--text-muted)' },
]

const PAGE_TITLES: Record<string, { title: string; subtitle: string }> = {
  overview: {
    title: 'Municipal Intelligence Dashboard',
    subtitle: 'Complete visibility into civic infrastructure, repair operations and public expenditure.',
  },
  queue: {
    title: 'Complaints & Work Orders',
    subtitle: 'Analyse reported complaints, assign contractors, and audit repair completion evidence.',
  },
  register: {
    title: 'Infrastructure Work Register',
    subtitle: 'Complete searchable historical record of every civic repair and work order.',
  },
  financial: {
    title: 'Municipal Expenditure & Financial Intelligence',
    subtitle: 'Track approved budgets, submitted claims, verified expenditure, cost variance, and alerts.',
  },
  assets: {
    title: 'Infrastructure Health & Asset Memory',
    subtitle: 'Persistent asset records, chronic failure clusters, and GPS hotspot intelligence.',
  },
  contractors: {
    title: 'Contractor Performance & Accountability',
    subtitle: 'Fair, category-aware evaluation of contractor durability, timeliness, and evidence compliance.',
  },
  ai: {
    title: 'CivicProof AI — Municipal Decision Intelligence',
    subtitle: 'Evidence-grounded natural-language analytics and decision support under human authority.',
  },
  recommendations: {
    title: 'Repair Recommendations',
    subtitle: 'Case-level intervention suggestions derived from asset history and drainage context.',
  },
  settings: {
    title: 'Historical Data Import & Governance Settings',
    subtitle: 'Import historical municipal records, configure ward budgets, and review audit trails.',
  },
}

export default function MunicipalityPortal() {
  const [sessionState, setSessionState] = useState<'loading' | 'authorized' | 'unauthenticated' | 'forbidden'>('loading')
  const [sessionInfo, setSessionInfo] = useState<any>(null)

  const [complaints, setComplaints] = useState<any[]>([])
  const [recommendations, setRecommendations] = useState<any[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [activeTab, setActiveTab] = useState<string>('overview')
  const [queueSearch, setQueueSearch] = useState('')
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  const [filters, setFilters] = useState<GlobalFilterState>({ ...DEFAULT_FILTERS })
  const [filterOptions, setFilterOptions] = useState<FilterOptionsMeta | null>(null)
  const [targetAssetDbId, setTargetAssetDbId] = useState<string | null>(null)

  const [selectedComplaint, setSelectedComplaint] = useState<any>(null)
  const [selectedAudit, setSelectedAudit] = useState<any>(null)
  const [selectedAssetForHistory, setSelectedAssetForHistory] = useState<any>(null)

  const checkSessionAndLoad = async () => {
    try {
      const authRes = await fetch('/api/auth/session')
      const authJson = await authRes.json()
      const sess = authJson?.session
      if (!sess) {
        setSessionState('unauthenticated')
        setIsLoading(false)
        return
      }
      if (sess.role !== 'MUNICIPALITY') {
        setSessionInfo(sess)
        setSessionState('forbidden')
        setIsLoading(false)
        return
      }
      setSessionInfo(sess)
      setSessionState('authorized')
      await fetchOperationalData()
    } catch (e) {
      console.error('Session check failed', e)
      setSessionState('unauthenticated')
      setIsLoading(false)
    }
  }

  const fetchOperationalData = async () => {
    try {
      setIsLoading(true)
      const [compRes, recRes] = await Promise.all([
        fetch('/api/complaints'),
        fetch('/api/municipality/recommendations'),
      ])
      if (compRes.ok) setComplaints(await compRes.json())
      if (recRes.ok) setRecommendations(await recRes.json())
    } catch (error) {
      console.error('Failed to fetch operational data', error)
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    checkSessionAndLoad()
  }, [])

  const handleSignOut = async () => {
    await fetch('/api/auth/session', { method: 'DELETE' })
    window.location.href = '/login'
  }

  if (sessionState === 'loading') {
    return (
      <div style={{ minHeight: '100vh', background: 'var(--bg-base)', color: 'var(--text)', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10 }}>
        <Loader2 size={22} style={{ animation: 'spin 1s linear infinite', color: 'var(--cyan)' }} />
        <span>Verifying Municipal Officer session...</span>
      </div>
    )
  }

  if (sessionState === 'unauthenticated' || sessionState === 'forbidden') {
    return (
      <div style={{ minHeight: '100vh', background: 'var(--bg-base)', color: 'var(--text)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24 }}>
        <div className="glass-card" style={{ maxWidth: 480, width: '100%', padding: '36px 32px', textAlign: 'center', border: '1px solid rgba(138,111,245,0.3)' }}>
          <div style={{ width: 64, height: 64, borderRadius: '50%', background: 'rgba(255,79,163,0.12)', border: '1px solid rgba(255,79,163,0.35)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 18px' }}>
            <Lock size={28} style={{ color: 'var(--pink)' }} />
          </div>
          <h1 style={{ fontSize: '1.35rem', fontWeight: 900, marginBottom: 8 }}>
            {sessionState === 'forbidden' ? 'Access Restricted — Municipal Role Required' : 'Municipal Authentication Required'}
          </h1>
          <p style={{ fontSize: '0.86rem', color: 'var(--text-muted)', lineHeight: 1.6, marginBottom: 24 }}>
            {sessionState === 'forbidden'
              ? `You are currently signed in as ${sessionInfo?.role}. Municipal expenditure, asset intelligence, and AI decision support are restricted to authorised municipal officers.`
              : 'Please authenticate through the Municipality Login portal to access the Municipal Intelligence Dashboard.'}
          </p>
          <div style={{ display: 'flex', gap: 10, justifyContent: 'center' }}>
            <Link href="/login" className="btn-primary">
              Go to Municipality Login →
            </Link>
            <Link href="/" className="btn-secondary">
              Back to Home
            </Link>
          </div>
        </div>
      </div>
    )
  }

  // Queue metrics
  const filteredQueueComplaints = complaints.filter(c => {
    if (!queueSearch.trim()) return true
    const s = queueSearch.toLowerCase()
    return (
      c.complaintNumber?.toLowerCase().includes(s) ||
      c.issueType?.toLowerCase().includes(s) ||
      c.address?.toLowerCase().includes(s) ||
      c.asset?.assetId?.toLowerCase().includes(s)
    )
  })
  const totalComplaints = complaints.length
  const openTickets = complaints.filter(c => ['REPORTED', 'ANALYZED', 'ASSIGNED', 'WORK_ORDER_CREATED', 'IN_PROGRESS', 'EVIDENCE_REQUESTED'].includes(c.status)).length
  const underVerification = complaints.filter(c => c.status === 'SUBMITTED_FOR_AUDIT').length
  const provenResolved = complaints.filter(c => ['RESOLVED', 'PROVISIONALLY_RESOLVED'].includes(c.status)).length
  const reopenedFailure = complaints.filter(c => c.status === 'REOPENED').length

  const headerMeta = PAGE_TITLES[activeTab] || PAGE_TITLES.overview
  const showGlobalFilters = ['overview', 'register', 'financial', 'assets', 'contractors', 'ai'].includes(activeTab)

  const sidebarContent = (
    <>
      <div style={{ padding: '24px 20px', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <svg width="32" height="32" viewBox="0 0 32 32" fill="none">
            <defs>
              <linearGradient id="muni-shield" x1="0" y1="0" x2="32" y2="32" gradientUnits="userSpaceOnUse">
                <stop stopColor="#35D9C5" /><stop offset="1" stopColor="#8A6FF5" />
              </linearGradient>
            </defs>
            <path d="M16 2L4 7V15C4 22 9.5 28.4 16 30C22.5 28.4 28 22 28 15V7L16 2Z" fill="url(#muni-shield)" opacity="0.9" />
            <path d="M10 16.5L14 20.5L22 12.5" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <div>
            <span style={{ fontSize: '1rem', fontWeight: 900, letterSpacing: '-0.02em', color: 'var(--text)' }}>CivicProof</span>
            <p style={{ fontSize: '0.65rem', color: 'var(--cyan)', marginTop: 1, letterSpacing: '0.06em', textTransform: 'uppercase', fontWeight: 700 }}>Municipality Portal</p>
          </div>
        </div>
      </div>

      <nav style={{ flex: 1, padding: '14px 12px', display: 'flex', flexDirection: 'column', gap: 4, overflowY: 'auto' }}>
        {navItems.map(item => {
          const isActive = activeTab === item.id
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
                gap: 11,
                padding: '10px 12px',
                borderRadius: 10,
                border: isActive ? '1px solid rgba(53,217,197,0.28)' : '1px solid transparent',
                cursor: 'pointer',
                width: '100%',
                textAlign: 'left',
                fontSize: '0.84rem',
                fontWeight: isActive ? 700 : 600,
                background: isActive ? 'rgba(53,217,197,0.1)' : 'transparent',
                color: isActive ? 'var(--cyan)' : 'var(--text-muted)',
                transition: 'all 0.15s',
              }}
            >
              <span style={{ color: isActive ? 'var(--cyan)' : item.color, flexShrink: 0 }}>{item.icon}</span>
              <span style={{ flex: 1 }}>{item.label}</span>
              {item.id === 'recommendations' && recommendations.filter(r => !r.accepted && r.complaint?.status !== 'RESOLVED').length > 0 && (
                <span style={{ background: 'var(--purple)', color: '#fff', fontSize: '0.65rem', padding: '2px 6px', borderRadius: 10, fontWeight: 800 }}>
                  {recommendations.filter(r => !r.accepted && r.complaint?.status !== 'RESOLVED').length}
                </span>
              )}
              {item.id === 'queue' && underVerification > 0 && (
                <span style={{ background: 'rgba(53,217,197,0.2)', color: 'var(--cyan)', fontSize: '0.65rem', padding: '2px 6px', borderRadius: 10, fontWeight: 800 }}>
                  {underVerification}
                </span>
              )}
            </button>
          )
        })}
      </nav>

      <div style={{ padding: '16px', borderTop: '1px solid rgba(255,255,255,0.06)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px', borderRadius: 10, background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.06)', marginBottom: 8 }}>
          <div style={{ width: 36, height: 36, borderRadius: 10, background: 'linear-gradient(135deg, var(--purple), var(--cyan))', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, color: '#0D0820', fontSize: '0.9rem', flexShrink: 0 }}>M</div>
          <div style={{ overflow: 'hidden', flex: 1 }}>
            <p style={{ fontWeight: 700, fontSize: '0.82rem', color: 'var(--text)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{sessionInfo?.name || 'Municipal Officer'}</p>
            <p style={{ fontSize: '0.7rem', color: 'var(--text-subtle)' }}>{sessionInfo?.userId || 'MUNI001'} • {sessionInfo?.jurisdiction || 'ALL'}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={handleSignOut}
          className="btn-ghost"
          style={{ width: '100%', justifyContent: 'center', fontSize: '0.76rem', color: 'var(--text-subtle)' }}
        >
          <LogOut size={14} /> Switch Role / Sign Out
        </button>
      </div>
    </>
  )

  return (
    <div style={{ minHeight: '100vh', height: '100vh', background: 'var(--bg-base)', color: 'var(--text)', display: 'flex', overflow: 'hidden', fontFamily: '"Inter", system-ui, sans-serif' }}>
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex" style={{ width: 268, background: '#0D0820', borderRight: '1px solid rgba(255,255,255,0.06)', flexDirection: 'column', flexShrink: 0 }}>
        {sidebarContent}
      </aside>

      {/* Mobile Drawer Sidebar */}
      {mobileMenuOpen && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 300, background: 'rgba(0,0,0,0.7)', display: 'flex' }} onClick={() => setMobileMenuOpen(false)}>
          <aside onClick={e => e.stopPropagation()} style={{ width: 272, height: '100%', background: '#0D0820', borderRight: '1px solid rgba(255,255,255,0.08)', display: 'flex', flexDirection: 'column' }}>
            <div style={{ display: 'flex', justifyContent: 'flex-end', padding: '12px 12px 0' }}>
              <button type="button" onClick={() => setMobileMenuOpen(false)} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}><X size={20} /></button>
            </div>
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content */}
      <main style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden', background: 'linear-gradient(180deg, #120B2D 0%, #171034 100%)' }}>
        {/* Top Bar */}
        <header style={{ background: 'rgba(18,11,45,0.92)', backdropFilter: 'blur(20px)', borderBottom: '1px solid rgba(255,255,255,0.06)', padding: '12px 28px', minHeight: 72, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16, flexShrink: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <button type="button" className="lg:hidden" onClick={() => setMobileMenuOpen(true)} style={{ padding: 8, borderRadius: 8, background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.08)', color: 'var(--text)', cursor: 'pointer' }}>
              <Menu size={18} />
            </button>
            <div>
              <h1 style={{ fontSize: '1.15rem', fontWeight: 900, color: 'var(--text)', lineHeight: 1.2 }}>{headerMeta.title}</h1>
              <p style={{ fontSize: '0.76rem', color: 'var(--text-muted)', marginTop: 2 }}>{headerMeta.subtitle}</p>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            {activeTab === 'queue' && (
              <div style={{ position: 'relative' }}>
                <Search size={15} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-subtle)' }} />
                <input
                  type="text"
                  value={queueSearch}
                  onChange={e => setQueueSearch(e.target.value)}
                  placeholder="Search queue..."
                  style={{ background: '#0D1425', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 8, paddingLeft: 34, paddingRight: 12, paddingTop: 7, paddingBottom: 7, fontSize: '0.82rem', color: 'var(--text)', outline: 'none', width: 210 }}
                />
              </div>
            )}
            <span className="hidden sm:inline-block" style={{ fontSize: '0.7rem', fontWeight: 700, color: 'var(--cyan)', background: 'rgba(53,217,197,0.08)', border: '1px solid rgba(53,217,197,0.2)', padding: '5px 10px', borderRadius: 8 }}>
              Proven Resolved
            </span>
            <button type="button" onClick={() => setActiveTab('recommendations')} title="Pending Recommendations" style={{ width: 36, height: 36, borderRadius: 8, border: '1px solid rgba(255,255,255,0.08)', background: 'rgba(255,255,255,0.03)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)', cursor: 'pointer' }}>
              <Bell size={17} />
            </button>
          </div>
        </header>

        {/* Scrollable Workspace Body */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '24px 28px' }}>
          {showGlobalFilters && (
            <GlobalFilterBar
              filters={filters}
              onChange={setFilters}
              options={filterOptions}
            />
          )}

          {activeTab === 'overview' && (
            <OverviewDashboardView
              filters={filters}
              onUpdateFilters={setFilters}
              onNavigateTab={setActiveTab}
              onOptionsLoaded={setFilterOptions}
            />
          )}

          {activeTab === 'register' && (
            <WorksRegisterView
              filters={filters}
              onOpenAssetByDbId={assetDbId => {
                setTargetAssetDbId(assetDbId)
                setActiveTab('assets')
              }}
            />
          )}

          {activeTab === 'financial' && (
            <FinancialAnalyticsView filters={filters} />
          )}

          {activeTab === 'assets' && (
            <AssetIntelligenceView
              filters={filters}
              initialAssetDbId={targetAssetDbId}
              onClearInitialAsset={() => setTargetAssetDbId(null)}
            />
          )}

          {activeTab === 'contractors' && (
            <ContractorPerformanceView filters={filters} />
          )}

          {activeTab === 'ai' && (
            <AiDecisionAssistantView
              filters={filters}
              onNavigateTab={setActiveTab}
              onOpenAssetByCode={assetDbId => {
                setTargetAssetDbId(assetDbId)
                setActiveTab('assets')
              }}
            />
          )}

          {activeTab === 'settings' && (
            <ImportAndSettingsView onDataMutated={fetchOperationalData} />
          )}

          {/* EXISTING OPERATIONAL QUEUE TAB — 100% PRESERVED */}
          {activeTab === 'queue' && (
            <div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 16, marginBottom: 28 }}>
                {[
                  { label: 'Total', value: totalComplaints, color: 'var(--text-muted)', border: 'rgba(255,255,255,0.08)', bg: 'rgba(255,255,255,0.03)' },
                  { label: 'Open Tickets', value: openTickets, color: 'var(--yellow)', border: 'rgba(255,201,40,0.25)', bg: 'rgba(255,201,40,0.06)' },
                  { label: 'Under Verification', value: underVerification, color: 'var(--cyan)', border: 'rgba(53,217,197,0.25)', bg: 'rgba(53,217,197,0.06)' },
                  { label: 'Verified', value: provenResolved, color: 'var(--green)', border: 'rgba(53,208,127,0.25)', bg: 'rgba(53,208,127,0.06)' },
                  { label: 'Reopened', value: reopenedFailure, color: 'var(--pink)', border: 'rgba(255,79,163,0.25)', bg: 'rgba(255,79,163,0.06)' },
                ].map(s => (
                  <div key={s.label} style={{ background: s.bg, border: `1px solid ${s.border}`, borderRadius: 12, padding: '18px 20px' }}>
                    <p style={{ fontSize: '0.72rem', fontWeight: 700, color: s.color, textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 8 }}>{s.label}</p>
                    <p style={{ fontSize: '2rem', fontWeight: 900, color: 'var(--text)' }}>{s.value}</p>
                  </div>
                ))}
              </div>

              <div className="glass-card" style={{ overflow: 'hidden', padding: 0, marginBottom: 32 }}>
                <div style={{ padding: '18px 24px', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                  <h2 style={{ fontWeight: 700, fontSize: '0.9rem', color: 'var(--text)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>Active Queue</h2>
                </div>
                <div style={{ overflowX: 'auto' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.875rem' }}>
                    <thead>
                      <tr style={{ background: 'rgba(13,8,32,0.4)' }}>
                        {['Ref ID', 'Issue Type', 'Asset / Location', 'Risk Score', 'Status', 'Action'].map((h, i) => (
                          <th key={h} style={{ padding: '12px 16px', paddingLeft: i === 0 ? 24 : 16, paddingRight: i === 5 ? 24 : 16, textAlign: i === 5 ? 'right' : 'left', fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-subtle)', textTransform: 'uppercase', letterSpacing: '0.08em', borderBottom: '1px solid rgba(255,255,255,0.05)', whiteSpace: 'nowrap' }}>{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {isLoading ? (
                        <tr><td colSpan={6} style={{ padding: 48, textAlign: 'center', color: 'var(--text-muted)' }}><Loader2 style={{ display: 'inline', animation: 'spin 1s linear infinite' }} size={18} /> Loading...</td></tr>
                      ) : filteredQueueComplaints.length === 0 ? (
                        <tr><td colSpan={6} style={{ padding: 48, textAlign: 'center', color: 'var(--text-muted)' }}>No records available for the selected filters.</td></tr>
                      ) : filteredQueueComplaints.map(comp => (
                        <tr key={comp.id} style={{ borderBottom: '1px solid rgba(255,255,255,0.04)', transition: 'background 0.15s' }}>
                          <td style={{ padding: '14px 16px', paddingLeft: 24, fontFamily: 'monospace', color: 'var(--cyan)', fontWeight: 700, fontSize: '0.82rem' }}>{comp.complaintNumber}</td>
                          <td style={{ padding: '14px 16px', fontWeight: 700, color: 'var(--text)' }}>{comp.issueType}</td>
                          <td style={{ padding: '14px 16px' }}>
                            <div style={{ color: 'var(--text)', fontSize: '0.82rem' }}>{comp.asset ? comp.asset.assetId : '—'}</div>
                            <div style={{ color: 'var(--text-subtle)', fontSize: '0.75rem', maxWidth: 180, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{comp.address}</div>
                          </td>
                          <td style={{ padding: '14px 16px' }}>
                            {comp.riskScore ? (
                              <span style={{ fontWeight: 800, fontSize: '1rem', color: comp.riskScore > 75 ? 'var(--pink)' : comp.riskScore > 40 ? 'var(--yellow)' : 'var(--cyan)' }}>
                                {comp.riskScore}
                              </span>
                            ) : <span style={{ color: 'var(--text-subtle)' }}>—</span>}
                          </td>
                          <td style={{ padding: '14px 16px' }}><StatusBadge status={comp.status} /></td>
                          <td style={{ padding: '14px 16px', paddingRight: 24, textAlign: 'right' }}>
                            {(comp.status === 'REPORTED' || comp.status === 'ANALYZED') ? (
                              <button onClick={() => setSelectedComplaint(comp)} style={{ padding: '6px 16px', borderRadius: 8, background: 'var(--purple)', color: 'white', border: 'none', fontWeight: 700, fontSize: '0.78rem', cursor: 'pointer' }}>
                                Review Case
                              </button>
                            ) : comp.status === 'SUBMITTED_FOR_AUDIT' || comp.status === 'UNDER_VERIFICATION' ? (
                              <button onClick={() => setSelectedAudit(comp)} style={{ padding: '6px 14px', borderRadius: 8, border: '1px solid rgba(53,217,197,0.4)', background: 'rgba(53,217,197,0.08)', color: 'var(--cyan)', fontSize: '0.78rem', fontWeight: 700, cursor: 'pointer' }}>Audit Repair</button>
                            ) : (
                              <span style={{ color: 'var(--text-subtle)', fontSize: '0.78rem' }}>Monitoring</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {reopenedFailure > 0 && (
                <div className="glass-card" style={{ overflow: 'hidden', padding: 0, border: '1px solid rgba(255,79,163,0.3)' }}>
                  <div style={{ padding: '18px 24px', borderBottom: '1px solid rgba(255,255,255,0.05)', background: 'rgba(255,79,163,0.05)', display: 'flex', alignItems: 'center', gap: 8 }}>
                    <AlertTriangle size={18} style={{ color: 'var(--pink)' }} />
                    <h2 style={{ fontWeight: 700, fontSize: '0.9rem', color: 'var(--pink)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>Warranty Failures</h2>
                  </div>
                  <div style={{ overflowX: 'auto' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.875rem' }}>
                      <thead>
                        <tr style={{ background: 'rgba(13,8,32,0.4)' }}>
                          <th style={{ padding: '12px 16px', paddingLeft: 24, textAlign: 'left', fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-subtle)', textTransform: 'uppercase' }}>Complaint</th>
                          <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-subtle)', textTransform: 'uppercase' }}>Asset / Location</th>
                          <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-subtle)', textTransform: 'uppercase' }}>Status</th>
                          <th style={{ padding: '12px 16px', paddingRight: 24, textAlign: 'right', fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-subtle)', textTransform: 'uppercase' }}>Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        {complaints.filter(c => c.status === 'REOPENED').map(comp => (
                          <tr key={comp.id} style={{ borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
                            <td style={{ padding: '14px 16px', paddingLeft: 24, fontFamily: 'monospace', color: 'var(--cyan)', fontWeight: 700, fontSize: '0.82rem' }}>{comp.complaintNumber}</td>
                            <td style={{ padding: '14px 16px' }}>
                              <div style={{ color: 'var(--text)', fontSize: '0.82rem' }}>{comp.asset ? comp.asset.assetId : '—'}</div>
                              <div style={{ color: 'var(--text-subtle)', fontSize: '0.75rem' }}>{comp.address}</div>
                            </td>
                            <td style={{ padding: '14px 16px' }}><StatusBadge status={comp.status} /></td>
                            <td style={{ padding: '14px 16px', paddingRight: 24, textAlign: 'right' }}>
                              <button onClick={() => setSelectedComplaint(comp)} style={{ padding: '6px 14px', borderRadius: 8, border: '1px solid rgba(255,79,163,0.4)', background: 'rgba(255,79,163,0.08)', color: 'var(--pink)', fontSize: '0.78rem', fontWeight: 700, cursor: 'pointer' }}>Review Recurrence</button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* EXISTING CASE-LEVEL REPAIR RECOMMENDATIONS TAB — PRESERVED */}
          {activeTab === 'recommendations' && (
            <div>
              <div style={{ marginBottom: 24, padding: '20px 24px', background: 'rgba(138,111,245,0.08)', border: '1px solid rgba(138,111,245,0.25)', borderRadius: 16, display: 'flex', gap: 16, alignItems: 'flex-start' }}>
                <Sparkles size={24} style={{ color: 'var(--purple)', flexShrink: 0 }} />
                <div>
                  <h2 style={{ fontSize: '1rem', fontWeight: 800, color: 'var(--text)', marginBottom: 4 }}>Pending Complaint Repair Recommendations</h2>
                  <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>CivicProof has detected historical patterns that suggest an alternative intervention strategy for the following issues. Review these cases to optimize infrastructure durability.</p>
                </div>
              </div>

              <div className="glass-card" style={{ overflow: 'hidden', padding: 0 }}>
                <div style={{ overflowX: 'auto' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.875rem' }}>
                    <thead>
                      <tr style={{ background: 'rgba(13,8,32,0.4)' }}>
                        <th style={{ padding: '12px 16px', paddingLeft: 24, textAlign: 'left', fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-subtle)', textTransform: 'uppercase' }}>Issue</th>
                        <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-subtle)', textTransform: 'uppercase' }}>Asset Pattern</th>
                        <th style={{ padding: '12px 16px', textAlign: 'left', fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-subtle)', textTransform: 'uppercase' }}>Recommended Intervention</th>
                        <th style={{ padding: '12px 16px', paddingRight: 24, textAlign: 'right', fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-subtle)', textTransform: 'uppercase' }}>Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {isLoading ? (
                        <tr><td colSpan={4} style={{ padding: 48, textAlign: 'center', color: 'var(--text-muted)' }}><Loader2 style={{ display: 'inline', animation: 'spin 1s linear infinite' }} size={18} /> Loading recommendations...</td></tr>
                      ) : recommendations.filter(r => !r.accepted && r.complaint?.status !== 'RESOLVED' && r.complaint?.status !== 'PROVISIONALLY_RESOLVED').length === 0 ? (
                        <tr><td colSpan={4} style={{ padding: 48, textAlign: 'center', color: 'var(--text-muted)' }}>No pending recommendations.</td></tr>
                      ) : recommendations.filter(r => !r.accepted && r.complaint?.status !== 'RESOLVED' && r.complaint?.status !== 'PROVISIONALLY_RESOLVED').map(rec => (
                        <tr key={rec.id} style={{ borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
                          <td style={{ padding: '16px', paddingLeft: 24 }}>
                            <div style={{ color: 'var(--cyan)', fontFamily: 'monospace', fontWeight: 700, fontSize: '0.82rem' }}>{rec.complaint?.complaintNumber}</div>
                            <div style={{ color: 'var(--text)', fontWeight: 600, fontSize: '0.8rem', marginTop: 2 }}>{rec.complaint?.issueType}</div>
                          </td>
                          <td style={{ padding: '16px' }}>
                            <div style={{ color: 'var(--purple)', fontWeight: 700, fontSize: '0.8rem' }}>{rec.asset?.assetId}</div>
                            <div style={{ color: 'var(--text-subtle)', fontSize: '0.75rem', marginTop: 2, display: 'flex', alignItems: 'center', gap: 4 }}>
                              <TrendingDown size={12} style={{ color: 'var(--pink)' }}/> {rec.historicalPattern?.split('—')[1]?.trim() || 'Low durability pattern'}
                            </div>
                          </td>
                          <td style={{ padding: '16px' }}>
                            <div style={{ color: 'var(--text)', fontWeight: 800, fontSize: '0.85rem' }}>{rec.recommendedIntervention}</div>
                            <div style={{ color: 'var(--text-muted)', fontSize: '0.75rem', marginTop: 4 }}>
                              <span style={{ color: 'var(--cyan)', fontWeight: 700 }}>{rec.confidence}% Confidence</span>
                            </div>
                          </td>
                          <td style={{ padding: '16px', paddingRight: 24, textAlign: 'right' }}>
                            <button
                              onClick={() => setSelectedComplaint(rec.complaint)}
                              style={{ padding: '6px 14px', borderRadius: 8, background: 'var(--purple)', color: 'white', border: 'none', fontWeight: 700, fontSize: '0.78rem', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 6 }}
                            >
                              Review & Decide <ArrowRight size={14} />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </div>
      </main>

      <ReviewCaseModal isOpen={!!selectedComplaint} onClose={() => { setSelectedComplaint(null); fetchOperationalData(); }} complaint={selectedComplaint} onSuccess={fetchOperationalData} />
      <AuditFileModal isOpen={!!selectedAudit} onClose={() => { setSelectedAudit(null); fetchOperationalData(); }} workOrder={selectedAudit} onSuccess={fetchOperationalData} />
      <AssetHistoryModal isOpen={!!selectedAssetForHistory} onClose={() => setSelectedAssetForHistory(null)} asset={selectedAssetForHistory} />
    </div>
  )
}
