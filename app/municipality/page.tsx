"use client"

import { useState, useEffect } from 'react'
import ReviewCaseModal from '@/components/municipality/ReviewCaseModal'
import AuditFileModal from '@/components/municipality/AuditFileModal'
import AssetHistoryModal from '@/components/municipality/AssetHistoryModal'
import { Filter, Search, ShieldCheck, LayoutDashboard, History, Settings, Loader2, Bell, AlertTriangle, Sparkles, TrendingDown, ArrowRight } from 'lucide-react'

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
  { id: 'queue', label: 'Operations Queue', icon: <LayoutDashboard size={18} />, color: 'var(--purple)' },
  { id: 'recommendations', label: 'Recommendations', icon: <Sparkles size={18} />, color: 'var(--purple)' },
  { id: 'assets', label: 'Asset Intelligence', icon: <History size={18} />, color: 'var(--cyan)' },
  { id: 'contractors', label: 'Contractors', icon: <ShieldCheck size={18} />, color: 'var(--yellow)' },
  { id: 'settings', label: 'Settings', icon: <Settings size={18} />, color: 'var(--text-subtle)' },
]

export default function MunicipalityPortal() {
  const [complaints, setComplaints] = useState<any[]>([])
  const [contractors, setContractors] = useState<any[]>([])
  const [assets, setAssets] = useState<any[]>([])
  const [recommendations, setRecommendations] = useState<any[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [activeTab, setActiveTab] = useState<string>('queue')
  
  const [selectedComplaint, setSelectedComplaint] = useState<any>(null)
  const [selectedAudit, setSelectedAudit] = useState<any>(null)
  const [selectedAssetForHistory, setSelectedAssetForHistory] = useState<any>(null)

  const fetchData = async () => {
    try {
      setIsLoading(true)
      const [compRes, contRes, assetsRes, recRes] = await Promise.all([
        fetch('/api/complaints'),
        fetch('/api/contractors'),
        fetch('/api/assets'),
        fetch('/api/municipality/recommendations')
      ])
      
      if (compRes.ok) setComplaints(await compRes.json())
      if (contRes.ok) setContractors(await contRes.json())
      if (assetsRes.ok) setAssets(await assetsRes.json())
      if (recRes.ok) setRecommendations(await recRes.json())
      
    } catch (error) {
      console.error('Failed to fetch data', error)
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => { fetchData() }, [])

  // Metrics
  const totalComplaints = complaints.length
  const openTickets = complaints.filter(c => ['REPORTED', 'ANALYZED', 'ASSIGNED', 'WORK_ORDER_CREATED', 'IN_PROGRESS'].includes(c.status)).length
  const underVerification = complaints.filter(c => c.status === 'SUBMITTED_FOR_AUDIT').length
  const provenResolved = complaints.filter(c => ['RESOLVED', 'PROVISIONALLY_RESOLVED'].includes(c.status)).length
  const reopenedFailure = complaints.filter(c => c.status === 'REOPENED').length

  const chronicAssets = assets.filter(a => a.status === 'CHRONIC_FAILURE').length
  const totalFailures = assets.reduce((sum, a) => sum + (a.failureCount || 0), 0)

  return (
    <div style={{ minHeight: '100vh', height: '100vh', background: 'var(--bg-base)', color: 'var(--text)', display: 'flex', overflow: 'hidden', fontFamily: '"Inter", system-ui, sans-serif' }}>

      {/* Sidebar */}
      <aside style={{ width: 256, background: 'rgba(13,8,32,0.95)', borderRight: '1px solid rgba(255,255,255,0.05)', display: 'flex', flexDirection: 'column', flexShrink: 0 }}>
        {/* Logo */}
        <div style={{ padding: '28px 24px', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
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
              <p style={{ fontSize: '0.65rem', color: 'var(--text-subtle)', marginTop: 1, letterSpacing: '0.05em', textTransform: 'uppercase' }}>Municipality</p>
            </div>
          </div>
        </div>

        {/* Nav */}
        <nav style={{ flex: 1, padding: '16px 12px', display: 'flex', flexDirection: 'column', gap: 4 }}>
          {navItems.map(item => (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              style={{
                display: 'flex', alignItems: 'center', gap: 12, padding: '11px 14px', borderRadius: 10,
                border: 'none', cursor: 'pointer', width: '100%', textAlign: 'left', fontSize: '0.88rem', fontWeight: 600,
                background: activeTab === item.id ? `rgba(138,111,245,0.12)` : 'transparent',
                color: activeTab === item.id ? 'var(--purple)' : 'var(--text-muted)',
                transition: 'all 0.15s'
              }}
              onMouseEnter={e => { if (activeTab !== item.id) (e.currentTarget.style.background = 'rgba(255,255,255,0.04)') }}
              onMouseLeave={e => { if (activeTab !== item.id) (e.currentTarget.style.background = 'transparent') }}
            >
              {item.icon}
              {item.label}
              {item.id === 'recommendations' && recommendations.filter(r => !r.accepted && r.complaint?.status !== 'RESOLVED').length > 0 && (
                <span style={{ marginLeft: 'auto', background: 'var(--purple)', color: '#fff', fontSize: '0.65rem', padding: '2px 6px', borderRadius: 10, fontWeight: 800 }}>
                  {recommendations.filter(r => !r.accepted && r.complaint?.status !== 'RESOLVED').length}
                </span>
              )}
            </button>
          ))}
        </nav>

        {/* User */}
        <div style={{ padding: '20px 16px', borderTop: '1px solid rgba(255,255,255,0.05)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '10px 10px', borderRadius: 10, background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.06)' }}>
            <div style={{ width: 38, height: 38, borderRadius: 10, background: 'linear-gradient(135deg, var(--purple), var(--cyan))', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, color: '#0D0820', fontSize: '0.9rem', flexShrink: 0 }}>M</div>
            <div style={{ overflow: 'hidden' }}>
              <p style={{ fontWeight: 700, fontSize: '0.85rem', color: 'var(--text)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>Municipal Officer</p>
              <p style={{ fontSize: '0.72rem', color: 'var(--text-subtle)' }}>MUNI001</p>
            </div>
          </div>
        </div>
      </aside>

      {/* Main */}
      <main style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
        {/* Top bar */}
        <header style={{ background: 'rgba(18,11,45,0.9)', backdropFilter: 'blur(20px)', borderBottom: '1px solid rgba(255,255,255,0.05)', padding: '0 32px', height: 68, display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexShrink: 0 }}>
          <h1 style={{ fontSize: '1.2rem', fontWeight: 800, color: 'var(--text)' }}>
            {activeTab === 'queue' ? 'Operations Dashboard' : 
             activeTab === 'contractors' ? 'Contractor Performance' : 
             activeTab === 'assets' ? 'Asset Intelligence' : 
             activeTab === 'recommendations' ? 'Repair Recommendations' : 'Settings'}
          </h1>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{ position: 'relative' }}>
              <Search size={15} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-subtle)' }} />
              <input type="text" placeholder="Search complaints, assets..." style={{ background: 'rgba(13,8,32,0.6)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 8, paddingLeft: 36, paddingRight: 16, paddingTop: 8, paddingBottom: 8, fontSize: '0.85rem', color: 'var(--text)', outline: 'none', width: 240 }} />
            </div>
            <button style={{ padding: '8px', borderRadius: 8, border: '1px solid rgba(255,255,255,0.08)', background: 'rgba(255,255,255,0.03)', color: 'var(--text-muted)', cursor: 'pointer' }}><Filter size={17} /></button>
            <button style={{ width: 36, height: 36, borderRadius: 8, border: '1px solid rgba(255,255,255,0.08)', background: 'rgba(255,255,255,0.03)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)', cursor: 'pointer' }}><Bell size={17} /></button>
          </div>
        </header>

        {/* Body */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '32px' }}>
          
          {/* QUEUE TAB */}
          {activeTab === 'queue' && (
            <div>
              {/* Stats row */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 16, marginBottom: 32 }}>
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

              {/* Queue table */}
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
                      ) : complaints.length === 0 ? (
                        <tr><td colSpan={6} style={{ padding: 48, textAlign: 'center', color: 'var(--text-muted)' }}>Queue is empty.</td></tr>
                      ) : complaints.map(comp => (
                        <tr key={comp.id} style={{ borderBottom: '1px solid rgba(255,255,255,0.04)', transition: 'background 0.15s' }}
                          onMouseEnter={e => (e.currentTarget.style.background = 'rgba(255,255,255,0.02)')}
                          onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}>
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
                              <button onClick={() => setSelectedComplaint(comp)} style={{ padding: '6px 16px', borderRadius: 8, background: 'var(--purple)', color: 'white', border: 'none', fontWeight: 700, fontSize: '0.78rem', cursor: 'pointer', transition: 'opacity 0.15s' }}
                                onMouseEnter={e => (e.currentTarget.style.opacity = '0.85')} onMouseLeave={e => (e.currentTarget.style.opacity = '1')}>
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

              {/* Warranty Failures Queue */}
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

          {/* ASSETS TAB */}
          {activeTab === 'assets' && (
            <div>
              {/* Asset Metrics */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16, marginBottom: 32 }}>
                {[
                  { label: 'Total Managed Assets', value: assets.length, color: 'var(--cyan)' },
                  { label: 'Chronic Failure Assets', value: chronicAssets, color: 'var(--pink)' },
                  { label: 'Total Recorded Failures', value: totalFailures, color: 'var(--yellow)' },
                  { label: 'Avg Network Durability', value: `${Math.round(assets.reduce((s, a) => s + (a.avgDurabilityDays || 0), 0) / (assets.length || 1))}d`, color: 'var(--text)' },
                ].map(s => (
                  <div key={s.label} className="glass-card" style={{ padding: '20px' }}>
                    <p style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-subtle)', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 8 }}>{s.label}</p>
                    <p style={{ fontSize: '1.8rem', fontWeight: 900, color: s.color }}>{s.value}</p>
                  </div>
                ))}
              </div>

              {/* Assets Table */}
              <div className="glass-card" style={{ overflow: 'hidden', padding: 0 }}>
                <div style={{ padding: '18px 24px', borderBottom: '1px solid rgba(255,255,255,0.05)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <h2 style={{ fontWeight: 700, fontSize: '0.9rem', color: 'var(--text)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>Asset Memory Registry</h2>
                </div>
                <div style={{ overflowX: 'auto' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.875rem' }}>
                    <thead>
                      <tr style={{ background: 'rgba(13,8,32,0.4)' }}>
                        {['Asset ID / Type', 'Location', 'Repairs', 'Failures', 'Avg Durability', 'Total Spend', 'Status', 'History'].map((h, i) => (
                          <th key={h} style={{ padding: '12px 16px', paddingLeft: i === 0 ? 24 : 16, paddingRight: i === 7 ? 24 : 16, textAlign: i === 7 ? 'right' : 'left', fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-subtle)', textTransform: 'uppercase', letterSpacing: '0.08em', borderBottom: '1px solid rgba(255,255,255,0.05)', whiteSpace: 'nowrap' }}>{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {isLoading ? (
                        <tr><td colSpan={8} style={{ padding: 48, textAlign: 'center', color: 'var(--text-muted)' }}><Loader2 style={{ display: 'inline', animation: 'spin 1s linear infinite' }} size={18} /> Loading assets...</td></tr>
                      ) : assets.length === 0 ? (
                        <tr><td colSpan={8} style={{ padding: 48, textAlign: 'center', color: 'var(--text-muted)' }}>No assets tracked yet.</td></tr>
                      ) : assets.map(asset => (
                        <tr key={asset.id} style={{ borderBottom: '1px solid rgba(255,255,255,0.04)', transition: 'background 0.15s' }}
                          onMouseEnter={e => (e.currentTarget.style.background = 'rgba(255,255,255,0.02)')}
                          onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}>
                          <td style={{ padding: '14px 16px', paddingLeft: 24 }}>
                            <div style={{ fontFamily: 'monospace', color: 'var(--cyan)', fontWeight: 700, fontSize: '0.85rem' }}>{asset.assetId}</div>
                            <div style={{ color: 'var(--text-subtle)', fontSize: '0.75rem' }}>{asset.type}</div>
                          </td>
                          <td style={{ padding: '14px 16px', color: 'var(--text)', fontSize: '0.8rem' }}>{asset.location}</td>
                          <td style={{ padding: '14px 16px', color: 'var(--text)', fontWeight: 700 }}>{asset.historyCount}</td>
                          <td style={{ padding: '14px 16px', color: asset.failureCount > 0 ? 'var(--pink)' : 'var(--text-subtle)', fontWeight: asset.failureCount > 0 ? 800 : 400 }}>{asset.failureCount}</td>
                          <td style={{ padding: '14px 16px' }}>
                            {asset.avgDurabilityDays ? (
                              <span style={{ color: asset.avgDurabilityDays < 30 ? 'var(--pink)' : 'var(--green)', fontWeight: 700 }}>{asset.avgDurabilityDays} days</span>
                            ) : <span style={{ color: 'var(--text-subtle)' }}>—</span>}
                          </td>
                          <td style={{ padding: '14px 16px', color: 'var(--yellow)', fontWeight: 700 }}>₹{(asset.totalSpend || 0).toLocaleString()}</td>
                          <td style={{ padding: '14px 16px' }}>
                            <span style={{
                              padding: '4px 10px', borderRadius: 100, fontSize: '0.68rem', fontWeight: 800,
                              background: asset.status === 'CHRONIC_FAILURE' ? 'rgba(255,79,163,0.15)' : asset.status === 'WATCH' ? 'rgba(255,201,40,0.15)' : 'rgba(53,208,127,0.1)',
                              color: asset.status === 'CHRONIC_FAILURE' ? 'var(--pink)' : asset.status === 'WATCH' ? 'var(--yellow)' : 'var(--green)'
                            }}>
                              {asset.status.replace('_', ' ')}
                            </span>
                          </td>
                          <td style={{ padding: '14px 16px', paddingRight: 24, textAlign: 'right' }}>
                            <button 
                              onClick={() => setSelectedAssetForHistory(asset)}
                              style={{ padding: '6px 12px', borderRadius: 8, border: '1px solid rgba(255,255,255,0.1)', background: 'rgba(255,255,255,0.05)', color: 'var(--text)', fontSize: '0.75rem', fontWeight: 600, cursor: 'pointer' }}
                            >
                              Timeline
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

          {/* RECOMMENDATIONS TAB */}
          {activeTab === 'recommendations' && (
            <div>
              <div style={{ marginBottom: 24, padding: '20px 24px', background: 'rgba(138,111,245,0.08)', border: '1px solid rgba(138,111,245,0.25)', borderRadius: 16, display: 'flex', gap: 16, alignItems: 'flex-start' }}>
                <Sparkles size={24} style={{ color: 'var(--purple)', flexShrink: 0 }} />
                <div>
                  <h2 style={{ fontSize: '1rem', fontWeight: 800, color: 'var(--text)', marginBottom: 4 }}>Pending Repair Recommendations</h2>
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
                            <div style={{ color: 'var(--text-muted)', fontSize: '0.75rem', marginTop: 4, display: 'flex', alignItems: 'center', gap: 6 }}>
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

          {/* CONTRACTORS TAB */}
          {activeTab === 'contractors' && (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(380px, 1fr))', gap: 20 }}>
              {contractors.map(c => (
                <div key={c.id} className="glass-card" style={{ padding: '28px', border: c.currentStatus === 'WATCH' ? '1px solid rgba(255,201,40,0.2)' : '1px solid rgba(53,208,127,0.15)', position: 'relative', overflow: 'hidden' }}>
                  <div style={{ position: 'absolute', top: 0, right: 0, width: 100, height: 100, background: c.currentStatus === 'WATCH' ? 'rgba(255,201,40,0.05)' : 'rgba(53,208,127,0.05)', borderRadius: '0 0 0 100%' }} />
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 20 }}>
                    <div>
                      <h3 style={{ fontWeight: 800, fontSize: '1rem', color: 'var(--text)', marginBottom: 4 }}>{c.orgName}</h3>
                      <p style={{ fontFamily: 'monospace', fontSize: '0.78rem', color: 'var(--text-subtle)' }}>{c.contractorId}</p>
                    </div>
                    <span style={{ padding: '4px 12px', borderRadius: 100, fontSize: '0.72rem', fontWeight: 800, background: c.currentStatus === 'WATCH' ? 'rgba(255,201,40,0.12)' : 'rgba(53,208,127,0.12)', color: c.currentStatus === 'WATCH' ? 'var(--yellow)' : 'var(--green)', border: `1px solid ${c.currentStatus === 'WATCH' ? 'rgba(255,201,40,0.3)' : 'rgba(53,208,127,0.3)'}` }}>
                      {c.currentStatus}
                    </span>
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12, marginBottom: 20 }}>
                    {[
                      { label: 'Score', value: c.performanceScore, color: c.performanceScore < 80 ? 'var(--yellow)' : 'var(--green)' },
                      { label: 'Jobs Done', value: c.jobsCompleted, color: 'var(--text)' },
                      { label: 'Failures', value: c.repeatFailures, color: c.repeatFailures > 10 ? 'var(--pink)' : 'var(--green)' },
                    ].map(m => (
                      <div key={m.label} style={{ background: 'rgba(13,8,32,0.5)', borderRadius: 10, padding: '12px', border: '1px solid rgba(255,255,255,0.05)' }}>
                        <p style={{ fontSize: '0.68rem', color: 'var(--text-subtle)', marginBottom: 4, textTransform: 'uppercase', letterSpacing: '0.06em' }}>{m.label}</p>
                        <p style={{ fontSize: '1.4rem', fontWeight: 900, color: m.color }}>{m.value}</p>
                      </div>
                    ))}
                  </div>
                  
                  {/* Outcome Performance specific metrics */}
                  <div style={{ background: 'rgba(255,255,255,0.03)', borderRadius: 8, padding: 12, marginBottom: 16, border: '1px solid rgba(255,255,255,0.05)' }}>
                    <p style={{ fontSize: '0.68rem', fontWeight: 700, color: 'var(--cyan)', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 10 }}>Outcome Performance</p>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8, fontSize: '0.8rem' }}>
                      <span style={{ color: 'var(--text-subtle)' }}>Actual vs Expected Durability</span>
                      <span style={{ fontWeight: 700, color: c.actualAvgDurability >= c.expectedAvgDurability ? 'var(--green)' : 'var(--pink)' }}>
                        {c.actualAvgDurability}d / {c.expectedAvgDurability}d
                      </span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem' }}>
                      <span style={{ color: 'var(--text-subtle)' }}>Cost per Durable Day</span>
                      <span style={{ fontWeight: 700, color: 'var(--text)' }}>
                        ₹{Math.round(c.costPerDurableDay || 0).toLocaleString()}
                      </span>
                    </div>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, fontSize: '0.8rem' }}>
                    {[
                      { label: 'Avg Completion', value: c.avgCompletion },
                      { label: 'Cost Variance', value: c.avgCostVariance },
                      { label: 'Durable Repairs', value: c.durableRepairs },
                      { label: 'Compliance', value: c.evidenceCompliance },
                    ].map(m => (
                      <div key={m.label} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 0', borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
                        <span style={{ color: 'var(--text-subtle)' }}>{m.label}</span>
                        <span style={{ fontWeight: 600, color: 'var(--text)' }}>{m.value}</span>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}

        </div>
      </main>

      <ReviewCaseModal isOpen={!!selectedComplaint} onClose={() => { setSelectedComplaint(null); fetchData(); }} complaint={selectedComplaint} onSuccess={fetchData} />
      <AuditFileModal isOpen={!!selectedAudit} onClose={() => { setSelectedAudit(null); fetchData(); }} workOrder={selectedAudit} onSuccess={fetchData} />
      <AssetHistoryModal isOpen={!!selectedAssetForHistory} onClose={() => setSelectedAssetForHistory(null)} asset={selectedAssetForHistory} />
    </div>
  )
}
