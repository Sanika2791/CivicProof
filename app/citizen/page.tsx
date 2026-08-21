"use client"

import { useState, useEffect } from 'react'
import ReportIssueModal from '@/components/citizen/ReportIssueModal'
import TrackDetailsModal from '@/components/citizen/TrackDetailsModal'
import { PlusCircle, Search, Clock, CheckCircle2, AlertTriangle, FileText, Loader2, LogOut, Bell, ThumbsUp, ThumbsDown, MapPin } from 'lucide-react'

function StatusBadge({ status }: { status: string }) {
  switch (status) {
    case 'REPORTED':
    case 'PENDING_AI_ANALYSIS':
      return <span style={{ padding: '4px 12px', borderRadius: 100, fontSize: '0.72rem', fontWeight: 700, background: 'rgba(255,255,255,0.07)', color: '#B9B4D0', border: '1px solid rgba(255,255,255,0.12)' }}>Reported</span>
    case 'ANALYZED':
      return <span style={{ padding: '4px 12px', borderRadius: 100, fontSize: '0.72rem', fontWeight: 700, background: 'rgba(138,111,245,0.12)', color: 'var(--purple)', border: '1px solid rgba(138,111,245,0.3)' }}>Under Analysis</span>
    case 'ASSIGNED':
      return <span style={{ padding: '4px 12px', borderRadius: 100, fontSize: '0.72rem', fontWeight: 700, background: 'rgba(255,201,40,0.1)', color: 'var(--yellow)', border: '1px solid rgba(255,201,40,0.3)' }}>Assigned</span>
    case 'WORK_ORDER_CREATED':
      return <span style={{ padding: '4px 12px', borderRadius: 100, fontSize: '0.72rem', fontWeight: 700, background: 'rgba(138,111,245,0.12)', color: 'var(--purple)', border: '1px solid rgba(138,111,245,0.3)' }}>Work Order Created</span>
    case 'IN_PROGRESS':
      return <span style={{ padding: '4px 12px', borderRadius: 100, fontSize: '0.72rem', fontWeight: 700, background: 'rgba(255,201,40,0.1)', color: 'var(--yellow)', border: '1px solid rgba(255,201,40,0.3)' }}>In Progress</span>
    case 'SUBMITTED_FOR_AUDIT':
      return <span style={{ padding: '4px 12px', borderRadius: 100, fontSize: '0.72rem', fontWeight: 700, background: 'rgba(53,217,197,0.1)', color: 'var(--cyan)', border: '1px solid rgba(53,217,197,0.3)' }}>Submitted for Audit</span>
    case 'PROVISIONALLY_RESOLVED':
      return <span style={{ padding: '4px 12px', borderRadius: 100, fontSize: '0.72rem', fontWeight: 700, background: 'rgba(53,208,127,0.1)', color: 'var(--green)', border: '1px solid rgba(53,208,127,0.3)' }}>Repair Verified</span>
    case 'RESOLVED':
      return <span style={{ padding: '4px 12px', borderRadius: 100, fontSize: '0.72rem', fontWeight: 700, background: 'rgba(53,208,127,0.1)', color: 'var(--green)', border: '1px solid rgba(53,208,127,0.3)' }}>Resolved</span>
    case 'REOPENED':
      return <span style={{ padding: '4px 12px', borderRadius: 100, fontSize: '0.72rem', fontWeight: 700, background: 'rgba(255,79,163,0.1)', color: 'var(--pink)', border: '1px solid rgba(255,79,163,0.3)' }}>Reopened</span>
    default:
      return <span style={{ padding: '4px 12px', borderRadius: 100, fontSize: '0.72rem', fontWeight: 700, background: 'rgba(255,255,255,0.05)', color: '#7B74A0', border: '1px solid rgba(255,255,255,0.1)' }}>{status}</span>
  }
}

function RiskBadge({ level }: { level: string | null }) {
  if (!level) return <span style={{ color: '#7B74A0', fontSize: '0.8rem' }}>—</span>
  const colors: Record<string, string> = { Low: '#35D07F', Medium: '#FFC928', High: '#FF4FA3', Critical: '#FF5C6C' }
  return <span style={{ fontWeight: 700, fontSize: '0.8rem', color: colors[level] || '#B9B4D0' }}>{level}</span>
}

export default function CitizenPortal() {
  const [isReportModalOpen, setIsReportModalOpen] = useState(false)
  const [trackComplaint, setTrackComplaint] = useState<any>(null)
  const [complaints, setComplaints] = useState<any[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [search, setSearch] = useState('')

  const fetchComplaints = async () => {
    try {
      setIsLoading(true)
      const res = await fetch('/api/complaints')
      if (!res.ok) throw new Error('Failed to fetch')
      const data = await res.json()
      setComplaints(Array.isArray(data) ? data : [])
    } catch (error) {
      console.error('Failed to fetch complaints', error)
      setComplaints([])
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => { fetchComplaints() }, [])

  const activeCount = complaints.filter(c => !['RESOLVED', 'REOPENED', 'PROVISIONALLY_RESOLVED'].includes(c.status)).length
  const inProgressCount = complaints.filter(c => ['IN_PROGRESS', 'WORK_ORDER_CREATED', 'ASSIGNED'].includes(c.status)).length
  const resolvedCount = complaints.filter(c => c.status === 'RESOLVED' || c.status === 'PROVISIONALLY_RESOLVED').length
  const reopenedCount = complaints.filter(c => c.status === 'REOPENED').length

  const handleFeedback = async (id: string, type: 'POSITIVE' | 'NEGATIVE') => {
    try {
      await fetch(`/api/complaints/${id}/feedback`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ feedbackType: type, description: type === 'NEGATIVE' ? 'Problem still exists.' : 'Looks good.' })
      })
      alert("Feedback recorded. Thank you!")
    } catch (error) {
      console.error(error)
    }
  }

  const filtered = complaints.filter(c =>
    !search ||
    c.complaintNumber?.toLowerCase().includes(search.toLowerCase()) ||
    c.issueType?.toLowerCase().includes(search.toLowerCase()) ||
    c.address?.toLowerCase().includes(search.toLowerCase())
  )

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg-base)', color: 'var(--text)', fontFamily: '"Inter", system-ui, sans-serif' }}>
      {/* Ambient background */}
      <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, pointerEvents: 'none', zIndex: 0 }}>
        <div className="ambient-orb" style={{ width: 500, height: 500, top: -100, left: -100, background: 'rgba(138,111,245,0.08)' }} />
        <div className="ambient-orb" style={{ width: 400, height: 400, bottom: -100, right: -100, background: 'rgba(53,217,197,0.06)', animationDelay: '4s' }} />
      </div>

      {/* Header */}
      <header style={{
        position: 'sticky', top: 0, zIndex: 50,
        background: 'rgba(13,8,32,0.85)', backdropFilter: 'blur(20px)',
        borderBottom: '1px solid rgba(138,111,245,0.12)',
        padding: '0 32px', height: 72,
        display: 'flex', alignItems: 'center', justifyContent: 'space-between'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          {/* Logo inline */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <svg width="32" height="32" viewBox="0 0 32 32" fill="none">
              <defs>
                <linearGradient id="cp-shield" x1="0" y1="0" x2="32" y2="32" gradientUnits="userSpaceOnUse">
                  <stop stopColor="#35D9C5" /><stop offset="1" stopColor="#8A6FF5" />
                </linearGradient>
              </defs>
              <path d="M16 2L4 7V15C4 22 9.5 28.4 16 30C22.5 28.4 28 22 28 15V7L16 2Z" fill="url(#cp-shield)" opacity="0.9" />
              <path d="M10 16.5L14 20.5L22 12.5" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <span style={{ fontSize: '1.1rem', fontWeight: 900, letterSpacing: '-0.02em', color: 'var(--text)' }}>CivicProof</span>
          </div>
          <div style={{ width: 1, height: 24, background: 'rgba(255,255,255,0.1)' }} />
          <span style={{ fontSize: '0.9rem', color: 'var(--text-muted)' }}>
            Welcome, <strong style={{ color: 'var(--cyan)' }}>Sanika Jadhav</strong>
          </span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <button
            onClick={() => setIsReportModalOpen(true)}
            className="btn-primary"
            style={{ padding: '10px 20px', fontSize: '0.85rem', gap: 8 }}
          >
            <PlusCircle size={16} />
            Report New Issue
          </button>
          <button style={{ width: 40, height: 40, borderRadius: 10, border: '1px solid rgba(255,255,255,0.08)', background: 'rgba(255,255,255,0.03)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)', cursor: 'pointer' }}>
            <Bell size={18} />
          </button>
          <div style={{ width: 40, height: 40, borderRadius: 10, background: 'linear-gradient(135deg, var(--cyan), var(--purple))', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: '0.9rem', color: '#0D0820' }}>
            SJ
          </div>
        </div>
      </header>

      <main style={{ position: 'relative', zIndex: 1, maxWidth: 1280, margin: '0 auto', padding: '40px 32px' }}>
        {/* Page heading */}
        <div style={{ marginBottom: 32 }}>
          <h1 style={{ fontSize: '1.8rem', fontWeight: 900, letterSpacing: '-0.03em', color: 'var(--text)', marginBottom: 6 }}>My Reports</h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>Track and manage all your submitted civic complaints.</p>
        </div>

        {/* Stats */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16, marginBottom: 32 }}>
          {[
            { label: 'Active Reports', value: activeCount, icon: <FileText size={20} />, color: 'var(--cyan)', bg: 'rgba(53,217,197,0.08)', border: 'rgba(53,217,197,0.2)' },
            { label: 'In Progress', value: inProgressCount, icon: <Clock size={20} />, color: 'var(--yellow)', bg: 'rgba(255,201,40,0.08)', border: 'rgba(255,201,40,0.2)' },
            { label: 'Resolved', value: resolvedCount, icon: <CheckCircle2 size={20} />, color: 'var(--green)', bg: 'rgba(53,208,127,0.08)', border: 'rgba(53,208,127,0.2)' },
            { label: 'Reopened', value: reopenedCount, icon: <AlertTriangle size={20} />, color: 'var(--pink)', bg: 'rgba(255,79,163,0.08)', border: 'rgba(255,79,163,0.2)' },
          ].map((stat) => (
            <div key={stat.label} className="glass-card" style={{ padding: '24px', border: `1px solid ${stat.border}`, position: 'relative', overflow: 'hidden' }}>
              <div style={{ position: 'absolute', top: 0, right: 0, width: 80, height: 80, background: stat.bg, borderRadius: '0 0 0 100%' }} />
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
                <div style={{ padding: 10, background: stat.bg, borderRadius: 10, color: stat.color }}>{stat.icon}</div>
                <span style={{ fontSize: '2.2rem', fontWeight: 900, color: 'var(--text)' }}>{stat.value}</span>
              </div>
              <p style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.08em' }}>{stat.label}</p>
            </div>
          ))}
        </div>

        {/* Table */}
        <div className="glass-card" style={{ overflow: 'hidden', padding: 0 }}>
          <div style={{ padding: '20px 24px', borderBottom: '1px solid rgba(255,255,255,0.05)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h2 style={{ fontWeight: 700, fontSize: '1rem', color: 'var(--text)' }}>Complaint History</h2>
            <div style={{ position: 'relative' }}>
              <Search size={15} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-subtle)' }} />
              <input
                type="text"
                placeholder="Search..."
                value={search}
                onChange={e => setSearch(e.target.value)}
                style={{ background: 'rgba(13,8,32,0.6)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 8, paddingLeft: 36, paddingRight: 16, paddingTop: 8, paddingBottom: 8, fontSize: '0.85rem', color: 'var(--text)', outline: 'none', width: 200 }}
              />
            </div>
          </div>

          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.875rem' }}>
              <thead>
                <tr style={{ background: 'rgba(13,8,32,0.4)' }}>
                  {['Complaint No.', 'Issue Type', 'Risk', 'Location', 'Status', 'Action'].map((h, i) => (
                    <th key={h} style={{ padding: '12px 16px', paddingLeft: i === 0 ? 24 : 16, paddingRight: i === 5 ? 24 : 16, textAlign: i === 5 ? 'right' : 'left', fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-subtle)', textTransform: 'uppercase', letterSpacing: '0.08em', borderBottom: '1px solid rgba(255,255,255,0.05)', whiteSpace: 'nowrap' }}>
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {isLoading ? (
                  <tr>
                    <td colSpan={6} style={{ padding: 48, textAlign: 'center', color: 'var(--text-muted)' }}>
                      <Loader2 style={{ display: 'inline', animation: 'spin 1s linear infinite', marginRight: 8 }} size={18} />
                      Loading reports...
                    </td>
                  </tr>
                ) : filtered.length === 0 ? (
                  <tr>
                    <td colSpan={6} style={{ padding: 48, textAlign: 'center', color: 'var(--text-muted)' }}>
                      {complaints.length === 0 ? 'No reports yet. Submit your first complaint!' : 'No results match your search.'}
                    </td>
                  </tr>
                ) : filtered.map((comp, idx) => (
                  <tr key={comp.id} style={{ borderBottom: '1px solid rgba(255,255,255,0.04)', transition: 'background 0.15s' }} onMouseEnter={e => (e.currentTarget.style.background = 'rgba(255,255,255,0.02)')} onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}>
                    <td style={{ padding: '14px 16px', paddingLeft: 24, fontFamily: 'monospace', color: 'var(--cyan)', fontWeight: 700, fontSize: '0.82rem' }}>{comp.complaintNumber}</td>
                    <td style={{ padding: '14px 16px', fontWeight: 700, color: 'var(--text)' }}>{comp.issueType}</td>
                    <td style={{ padding: '14px 16px' }}><RiskBadge level={comp.riskLevel} /></td>
                    <td style={{ padding: '14px 16px', color: 'var(--text-muted)', maxWidth: 180, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{comp.address || '—'}</td>
                    <td style={{ padding: '14px 16px' }}><StatusBadge status={comp.status} /></td>
                    <td style={{ padding: '14px 16px', paddingRight: 24, textAlign: 'right' }}>
                      <button
                        onClick={() => setTrackComplaint(comp)}
                        style={{ padding: '6px 14px', borderRadius: 8, border: '1px solid rgba(53,217,197,0.3)', background: 'rgba(53,217,197,0.06)', color: 'var(--cyan)', fontSize: '0.78rem', fontWeight: 700, cursor: 'pointer', transition: 'all 0.15s' }}
                        onMouseEnter={e => { (e.target as HTMLElement).style.background = 'rgba(53,217,197,0.15)' }}
                        onMouseLeave={e => { (e.target as HTMLElement).style.background = 'rgba(53,217,197,0.06)' }}
                      >
                        Track Details
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Nearby Civic Updates */}
        <div style={{ marginTop: 40 }}>
          <h2 style={{ fontSize: '1.2rem', fontWeight: 900, color: 'var(--text)', marginBottom: 16 }}>Nearby Civic Updates</h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16 }}>
            {complaints.filter(c => c.status === 'PROVISIONALLY_RESOLVED' || c.status === 'RESOLVED').map(update => (
              <div key={update.id} className="glass-card" style={{ padding: '20px', border: '1px solid rgba(53,208,127,0.3)', background: 'rgba(53,208,127,0.05)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
                  <CheckCircle2 size={16} style={{ color: 'var(--green)' }} />
                  <span style={{ fontSize: '0.85rem', fontWeight: 800, color: 'var(--green)' }}>{update.issueType} Repaired</span>
                </div>
                <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: 12, display: 'flex', alignItems: 'center', gap: 6 }}>
                  <MapPin size={12} /> {update.address || 'Nearby Location'}
                </p>
                <p style={{ fontSize: '0.75rem', color: 'var(--text)', marginBottom: 16 }}>"Repair verified by municipality."</p>
                
                <div style={{ display: 'flex', gap: 8 }}>
                  <button onClick={() => handleFeedback(update.id, 'POSITIVE')} style={{ flex: 1, padding: '8px', borderRadius: 8, background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', color: 'var(--text-muted)', fontSize: '0.75rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, cursor: 'pointer' }}>
                    <ThumbsUp size={14} /> Still Fixed
                  </button>
                  <button onClick={() => handleFeedback(update.id, 'NEGATIVE')} style={{ flex: 1, padding: '8px', borderRadius: 8, background: 'rgba(255,79,163,0.05)', border: '1px solid rgba(255,79,163,0.2)', color: 'var(--pink)', fontSize: '0.75rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, cursor: 'pointer' }}>
                    <ThumbsDown size={14} /> Problem Exists
                  </button>
                </div>
              </div>
            ))}
            {complaints.filter(c => c.status === 'PROVISIONALLY_RESOLVED' || c.status === 'RESOLVED').length === 0 && (
              <div style={{ padding: 24, gridColumn: '1 / -1', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.85rem', background: 'rgba(255,255,255,0.02)', borderRadius: 12, border: '1px solid rgba(255,255,255,0.05)' }}>
                No verified nearby updates to show right now.
              </div>
            )}
          </div>
        </div>

      </main>

      <ReportIssueModal isOpen={isReportModalOpen} onClose={() => setIsReportModalOpen(false)} onSuccess={fetchComplaints} />
      <TrackDetailsModal isOpen={!!trackComplaint} onClose={() => setTrackComplaint(null)} complaint={trackComplaint} />
    </div>
  )
}
