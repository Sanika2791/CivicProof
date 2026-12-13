"use client"

import { useCallback, useEffect, useState } from 'react'
import {
  AlertTriangle,
  Bell,
  CheckCircle2,
  Clock,
  Eye,
  Loader2,
  MessageSquare,
  Search,
  ShieldAlert,
  ShieldCheck,
  UploadCloud,
  X,
} from 'lucide-react'
import { formatDateIN, formatINR } from '@/components/municipality/intelligence/types'

const STATUS_FILTERS = [
  { id: 'ALL', label: 'All Warranties' },
  { id: 'ACTIVE', label: 'Active' },
  { id: 'EXPIRING_SOON', label: 'Expiring Soon' },
  { id: 'COMPLETED', label: 'Completed Observation Period' },
  { id: 'RECURRENCE', label: 'Recurrence Detected' },
  { id: 'FAILED', label: 'Warranty Failure' },
  { id: 'PENDING_REVIEW', label: 'Pending Review' },
]

function WarrantyBadge({ status }: { status: string }) {
  const styles: Record<string, { bg: string; color: string; label: string }> = {
    ACTIVE: { bg: 'rgba(53,217,197,0.14)', color: 'var(--cyan)', label: 'Active' },
    EXPIRING_SOON: { bg: 'rgba(255,201,40,0.16)', color: 'var(--yellow)', label: 'Expiring Soon' },
    COMPLETED_OBSERVATION: { bg: 'rgba(53,208,127,0.14)', color: 'var(--green)', label: 'Completed Observation' },
    WARRANTY_FAILURE: { bg: 'rgba(255,79,163,0.16)', color: 'var(--pink)', label: 'Warranty Failure' },
  }
  const st = styles[status] || { bg: 'rgba(255,255,255,0.06)', color: 'var(--text-muted)', label: status }
  return (
    <span style={{ padding: '4px 10px', borderRadius: 100, fontSize: '0.68rem', fontWeight: 800, background: st.bg, color: st.color, whiteSpace: 'nowrap' }}>
      {st.label}
    </span>
  )
}

export default function ContractorWarrantiesView() {
  const [statusFilter, setStatusFilter] = useState('ALL')
  const [search, setSearch] = useState('')
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const [data, setData] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [selectedWarranty, setSelectedWarranty] = useState<any>(null)

  const [explanationText, setExplanationText] = useState('')
  const [submittingAction, setSubmittingAction] = useState(false)
  const [actionMessage, setActionMessage] = useState<string | null>(null)
  const [evidenceFile, setEvidenceFile] = useState<File | null>(null)
  const [evidenceReceipt, setEvidenceReceipt] = useState<File | null>(null)

  const loadWarranties = useCallback(async () => {
    setLoading(true)
    try {
      const sp = new URLSearchParams()
      if (statusFilter !== 'ALL') sp.set('status', statusFilter)
      if (search.trim()) sp.set('search', search.trim())
      if (startDate) sp.set('startDate', startDate)
      if (endDate) sp.set('endDate', endDate)

      const res = await fetch(`/api/contractor/warranties?${sp.toString()}`, { cache: 'no-store' })
      if (res.ok) {
        const json = await res.json()
        setData(json)
        setSelectedWarranty((prev: any) =>
          prev ? (json.warranties || []).find((w: any) => w.id === prev.id) || prev : null
        )
      }
    } catch (e) {
      console.error(e)
    } finally {
      setLoading(false)
    }
  }, [statusFilter, search, startDate, endDate])

  useEffect(() => {
    loadWarranties()
  }, [loadWarranties])

  const handleAcknowledge = async (warrantyId: string) => {
    setSubmittingAction(true)
    setActionMessage(null)
    try {
      const res = await fetch(`/api/contractor/warranties/${warrantyId}/respond`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'ACKNOWLEDGE' }),
      })
      if (res.ok) {
        setActionMessage('Notification acknowledged.')
        await loadWarranties()
      }
    } finally {
      setSubmittingAction(false)
    }
  }

  const handleSubmitExplanation = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedWarranty || !explanationText.trim()) return
    setSubmittingAction(true)
    setActionMessage(null)
    try {
      const res = await fetch(`/api/contractor/warranties/${selectedWarranty.id}/respond`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'EXPLAIN', explanation: explanationText }),
      })
      if (res.ok) {
        setExplanationText('')
        setActionMessage('Explanation submitted and forwarded for municipal review.')
        await loadWarranties()
      } else {
        const err = await res.json().catch(() => ({}))
        alert(err.error || 'Failed to submit explanation')
      }
    } finally {
      setSubmittingAction(false)
    }
  }

  const handleUploadAdditionalEvidence = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!selectedWarranty) return
    if (!evidenceFile && !evidenceReceipt && !explanationText.trim()) {
      alert('Please select a photo, receipt, or enter an explanation.')
      return
    }
    setSubmittingAction(true)
    setActionMessage(null)
    try {
      let photoUrl = ''
      if (evidenceFile) {
        const fd = new FormData()
        fd.append('file', evidenceFile)
        const r = await fetch('/api/upload', { method: 'POST', body: fd })
        const d = await r.json()
        if (d.url) photoUrl = d.url
      }
      const receipts: string[] = []
      if (evidenceReceipt) {
        const fd = new FormData()
        fd.append('file', evidenceReceipt)
        const r = await fetch('/api/upload', { method: 'POST', body: fd })
        const d = await r.json()
        if (d.url) receipts.push(d.url)
      }

      const res = await fetch(`/api/work-orders/${selectedWarranty.workOrderDbId}/submit-additional-evidence`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          photoUrl,
          explanation: explanationText.trim() || 'Additional warranty evidence uploaded.',
          receipts,
        }),
      })
      if (res.ok) {
        setEvidenceFile(null)
        setEvidenceReceipt(null)
        setExplanationText('')
        setActionMessage('Additional evidence submitted to the municipality for audit.')
        await loadWarranties()
      } else {
        const err = await res.json().catch(() => ({}))
        alert(err.error || 'Upload failed')
      }
    } finally {
      setSubmittingAction(false)
    }
  }

  const handleMarkNotifRead = async (notificationId?: string) => {
    await fetch('/api/contractor/notifications', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ notificationId }),
    }).catch(console.error)
    await loadWarranties()
  }

  const s = data?.summary || {
    totalWarranties: 0,
    activeWarranties: 0,
    expiringSoon: 0,
    completedObservations: 0,
    warrantyFailures: 0,
    pendingReview: 0,
  }
  const warranties = data?.warranties || []
  const notifications = data?.notifications || []

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
      {/* Header Banner */}
      <div style={{ background: '#0D1425', border: '1px solid rgba(53,217,197,0.22)', borderRadius: 16, padding: '18px 20px', display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
        <div>
          <h2 style={{ fontSize: '1.25rem', fontWeight: 900, color: 'var(--text)' }}>Civic Warranty & Repair Monitoring</h2>
          <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginTop: 2 }}>
            Monitor warranty obligations and track the long-term outcomes of completed repairs.
          </p>
        </div>
        <div style={{ padding: '8px 12px', borderRadius: 10, background: 'rgba(138,111,245,0.1)', border: '1px solid rgba(138,111,245,0.28)', fontSize: '0.74rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 6 }}>
          <ShieldAlert size={14} style={{ color: 'var(--purple)' }} />
          Final warranty verification & closure remain strictly under municipal authority.
        </div>
      </div>

      {/* 5A. Warranty Summary Cards (6 cards) */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))', gap: 14 }}>
        {[
          { label: 'Total Warranties', value: s.totalWarranties, color: 'var(--text)' },
          { label: 'Active Warranties', value: s.activeWarranties, color: 'var(--cyan)' },
          { label: 'Expiring Soon (≤7d)', value: s.expiringSoon, color: 'var(--yellow)' },
          { label: 'Completed Observation', value: s.completedObservations, color: 'var(--green)' },
          { label: 'Warranty Failures', value: s.warrantyFailures, color: s.warrantyFailures > 0 ? 'var(--pink)' : 'var(--green)' },
          { label: 'Pending Review', value: s.pendingReview, color: 'var(--purple)' },
        ].map(c => (
          <div key={c.label} style={{ background: '#0D1425', border: '1px solid rgba(255,255,255,0.07)', borderRadius: 14, padding: '16px 18px' }}>
            <p style={{ fontSize: '0.7rem', fontWeight: 700, color: 'var(--text-muted)', marginBottom: 6 }}>{c.label}</p>
            <p style={{ fontSize: '1.7rem', fontWeight: 900, color: c.color }}>{c.value}</p>
          </div>
        ))}
      </div>

      {/* 5G. Contractor Warranty Notifications */}
      {notifications.length > 0 && (
        <div style={{ background: '#0D1425', border: '1px solid rgba(255,201,40,0.24)', borderRadius: 16, padding: 18 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
            <h3 style={{ fontSize: '0.9rem', fontWeight: 800, color: 'var(--yellow)', display: 'flex', alignItems: 'center', gap: 8 }}>
              <Bell size={15} /> Warranty & Compliance Notifications ({notifications.filter((n: any) => !n.read).length} unread)
            </h3>
            <button type="button" onClick={() => handleMarkNotifRead()} style={{ background: 'none', border: 'none', color: 'var(--cyan)', fontSize: '0.74rem', fontWeight: 700, cursor: 'pointer' }}>
              Mark all read
            </button>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, maxHeight: 190, overflowY: 'auto' }}>
            {notifications.slice(0, 8).map((n: any) => (
              <div
                key={n.id}
                onClick={() => {
                  const target = warranties.find((w: any) => w.id === n.warrantyId || w.workOrderDbId === n.workOrderId)
                  if (target) setSelectedWarranty(target)
                  if (n.persisted && !n.read) handleMarkNotifRead(n.id)
                }}
                style={{
                  padding: '10px 12px',
                  borderRadius: 10,
                  background: n.read ? 'rgba(255,255,255,0.02)' : 'rgba(255,201,40,0.08)',
                  border: `1px solid ${n.type === 'WARRANTY_FAILURE' ? 'rgba(255,79,163,0.3)' : 'rgba(255,255,255,0.07)'}`,
                  cursor: 'pointer',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 10,
                  fontSize: '0.78rem',
                }}
              >
                <span style={{ color: n.type === 'WARRANTY_FAILURE' ? 'var(--pink)' : 'var(--text)' }}>{n.message}</span>
                <span style={{ color: 'var(--text-subtle)', fontSize: '0.7rem', whiteSpace: 'nowrap' }}>{formatDateIN(n.createdAt)}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 5B. Warranty Filters */}
      <div style={{ background: '#0D1425', border: '1px solid rgba(255,255,255,0.07)', borderRadius: 14, padding: '16px 20px', display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          {STATUS_FILTERS.map(f => (
            <button
              key={f.id}
              type="button"
              onClick={() => setStatusFilter(f.id)}
              style={{
                padding: '6px 12px',
                borderRadius: 8,
                fontSize: '0.75rem',
                fontWeight: 700,
                cursor: 'pointer',
                border: statusFilter === f.id ? '1px solid var(--cyan)' : '1px solid rgba(255,255,255,0.08)',
                background: statusFilter === f.id ? 'rgba(53,217,197,0.14)' : 'rgba(255,255,255,0.03)',
                color: statusFilter === f.id ? 'var(--cyan)' : 'var(--text-muted)',
              }}
            >
              {f.label}
            </button>
          ))}
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center' }}>
          <div style={{ position: 'relative', flex: '1 1 240px' }}>
            <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-subtle)' }} />
            <input
              type="text"
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search Work Order ID, Complaint ID, Asset ID..."
              className="form-input"
              style={{ paddingLeft: 32, paddingTop: 8, paddingBottom: 8, fontSize: '0.8rem' }}
            />
          </div>
          <input type="date" value={startDate} onChange={e => setStartDate(e.target.value)} aria-label="Warranty start from" className="form-input" style={{ width: 'auto', padding: '7px 10px', fontSize: '0.78rem' }} />
          <input type="date" value={endDate} onChange={e => setEndDate(e.target.value)} aria-label="Warranty start to" className="form-input" style={{ width: 'auto', padding: '7px 10px', fontSize: '0.78rem' }} />
        </div>
      </div>

      {/* 5C. Warranty Records Table */}
      <div style={{ background: '#0D1425', border: '1px solid rgba(255,255,255,0.07)', borderRadius: 16, overflow: 'hidden' }}>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.8rem' }}>
            <thead>
              <tr style={{ background: 'rgba(23,16,52,0.85)' }}>
                {['Warranty ID', 'Work Order ID', 'Complaint ID', 'Asset ID', 'Issue Type', 'Location', 'Verified Date', 'Start Date', 'End Date', 'Days Left', 'Status', 'Action'].map(h => (
                  <th key={h} style={{ padding: '11px 12px', textAlign: 'left', fontSize: '0.67rem', fontWeight: 800, color: 'var(--text-subtle)', textTransform: 'uppercase', borderBottom: '1px solid rgba(255,255,255,0.06)', whiteSpace: 'nowrap' }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={12} style={{ padding: 48, textAlign: 'center', color: 'var(--text-muted)' }}><Loader2 size={18} style={{ display: 'inline', animation: 'spin 1s linear infinite', marginRight: 8 }} /> Loading warranties...</td></tr>
              ) : warranties.length === 0 ? (
                <tr><td colSpan={12} style={{ padding: 48, textAlign: 'center', color: 'var(--text-subtle)' }}>No warranty records match the selected filters.</td></tr>
              ) : warranties.map((w: any) => (
                <tr
                  key={w.id}
                  onClick={() => { setSelectedWarranty(w); setActionMessage(null) }}
                  style={{ borderBottom: '1px solid rgba(255,255,255,0.04)', cursor: 'pointer' }}
                  onMouseEnter={e => (e.currentTarget.style.background = 'rgba(53,217,197,0.04)')}
                  onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}
                >
                  <td style={{ padding: '12px', fontFamily: 'monospace', fontWeight: 800, color: 'var(--purple)' }}>{w.warrantyCode}</td>
                  <td style={{ padding: '12px', fontFamily: 'monospace', fontWeight: 800, color: 'var(--yellow)' }}>{w.workOrderNumber}</td>
                  <td style={{ padding: '12px', fontFamily: 'monospace', color: 'var(--cyan)' }}>{w.complaintNumber}</td>
                  <td style={{ padding: '12px', fontFamily: 'monospace', color: 'var(--text)' }}>{w.assetId}</td>
                  <td style={{ padding: '12px', fontWeight: 600 }}>{w.issueType}</td>
                  <td style={{ padding: '12px', color: 'var(--text-muted)', maxWidth: 150, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{w.location}</td>
                  <td style={{ padding: '12px', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>{formatDateIN(w.verificationDate)}</td>
                  <td style={{ padding: '12px', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>{formatDateIN(w.startDate)}</td>
                  <td style={{ padding: '12px', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>{formatDateIN(w.endDate)}</td>
                  <td style={{ padding: '12px', fontWeight: 800, color: w.daysRemaining > 0 ? 'var(--cyan)' : 'var(--text-subtle)' }}>
                    {w.computedStatus === 'WARRANTY_FAILURE' ? 'Failed' : w.computedStatus === 'COMPLETED_OBSERVATION' ? '0d (Done)' : `${w.daysRemaining}d`}
                  </td>
                  <td style={{ padding: '12px' }}><WarrantyBadge status={w.computedStatus} /></td>
                  <td style={{ padding: '12px' }}>
                    <button
                      type="button"
                      onClick={e => { e.stopPropagation(); setSelectedWarranty(w); setActionMessage(null) }}
                      style={{ display: 'inline-flex', alignItems: 'center', gap: 4, padding: '5px 10px', borderRadius: 7, background: 'rgba(53,217,197,0.12)', border: '1px solid rgba(53,217,197,0.35)', color: 'var(--cyan)', fontSize: '0.73rem', fontWeight: 700, cursor: 'pointer' }}
                    >
                      <Eye size={13} /> Details
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* 5D, 5E, 5F: Warranty Detail Drawer */}
      {selectedWarranty && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 260, display: 'flex', justifyContent: 'flex-end', background: 'rgba(5,3,18,0.78)', backdropFilter: 'blur(8px)' }} onClick={() => setSelectedWarranty(null)}>
          <div onClick={e => e.stopPropagation()} style={{ width: '100%', maxWidth: 740, height: '100%', background: '#0D1425', borderLeft: '1px solid rgba(53,217,197,0.3)', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
            <div style={{ padding: '20px 24px', background: 'linear-gradient(135deg, rgba(138,111,245,0.12), rgba(53,217,197,0.06))', borderBottom: '1px solid rgba(255,255,255,0.06)', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <div>
                <p style={{ fontSize: '0.68rem', color: 'var(--cyan)', fontWeight: 800, textTransform: 'uppercase' }}>Civic Warranty Record</p>
                <h3 style={{ fontSize: '1.25rem', fontWeight: 900, color: 'var(--text)' }}>
                  {selectedWarranty.warrantyCode} • {selectedWarranty.workOrderNumber}
                </h3>
                <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                  {selectedWarranty.complaintNumber} • Asset {selectedWarranty.assetId} • {selectedWarranty.location}
                </p>
              </div>
              <button type="button" onClick={() => setSelectedWarranty(null)} style={{ padding: 8, borderRadius: 8, background: 'rgba(255,255,255,0.05)', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}><X size={18} /></button>
            </div>

            <div style={{ flex: 1, overflowY: 'auto', padding: 24, display: 'flex', flexDirection: 'column', gap: 18 }}>
              {actionMessage && (
                <div style={{ padding: '10px 14px', borderRadius: 10, background: 'rgba(53,208,127,0.12)', border: '1px solid rgba(53,208,127,0.35)', color: 'var(--green)', fontSize: '0.82rem', fontWeight: 700 }}>
                  <CheckCircle2 size={14} style={{ display: 'inline', marginRight: 6 }} />
                  {actionMessage}
                </div>
              )}

              {/* Prominent Recurrence / Warranty Failure Warning */}
              {(selectedWarranty.computedStatus === 'WARRANTY_FAILURE' || selectedWarranty.hasRecurrence) && (
                <div style={{ padding: 16, borderRadius: 14, background: 'rgba(255,79,163,0.1)', border: '1px solid rgba(255,79,163,0.4)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: 'var(--pink)', fontWeight: 900, fontSize: '0.95rem', marginBottom: 8 }}>
                    <AlertTriangle size={18} /> WARRANTY FAILURE DETECTED
                  </div>
                  <p style={{ fontSize: '0.8rem', color: 'var(--text)', marginBottom: 8 }}>
                    Original Work Order: <strong>{selectedWarranty.workOrderNumber}</strong> • Asset ID: <strong>{selectedWarranty.assetId}</strong> • Original Complaint: <strong>{selectedWarranty.complaintNumber}</strong>
                  </p>
                  {(selectedWarranty.detail.recurrences || []).map((rec: any) => (
                    <div key={rec.id} style={{ padding: 10, borderRadius: 8, background: 'rgba(13,20,37,0.8)', marginTop: 8, fontSize: '0.78rem' }}>
                      <p style={{ color: 'var(--pink)', fontWeight: 700 }}>
                        Related Recurrence Report: {rec.newComplaintNumber} ({rec.status})
                      </p>
                      <p style={{ color: 'var(--text-muted)', marginTop: 3 }}>
                        Detected: {formatDateIN(rec.detectedAt)} • Distance: {rec.distanceMeters}m • Issue Match: {rec.issueMatch ? 'Yes' : 'No'} • Visual Similarity: {Math.round(rec.similarityScore)}%
                      </p>
                      {rec.newComplaintPhotoUrl && (
                        <img src={rec.newComplaintPhotoUrl} alt="Recurrence" style={{ marginTop: 8, width: 150, height: 90, objectFit: 'cover', borderRadius: 8 }} />
                      )}
                    </div>
                  ))}
                  <p style={{ fontSize: '0.74rem', color: 'var(--text-muted)', marginTop: 10 }}>
                    Municipal Review Status: <strong style={{ color: 'var(--yellow)' }}>{selectedWarranty.reviewStatus}</strong>
                  </p>
                </div>
              )}

              {/* 5E. 30-Day Warranty Countdown */}
              <div style={{ background: '#171034', borderRadius: 14, padding: 16, border: '1px solid rgba(53,217,197,0.2)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                  <span style={{ fontSize: '0.74rem', fontWeight: 800, color: 'var(--cyan)', textTransform: 'uppercase', display: 'flex', alignItems: 'center', gap: 6 }}>
                    <Clock size={14} /> Warranty Observation Countdown ({selectedWarranty.totalDurationDays} days)
                  </span>
                  <WarrantyBadge status={selectedWarranty.computedStatus} />
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 8, fontSize: '0.76rem', marginBottom: 10 }}>
                  <div><span style={{ color: 'var(--text-subtle)', display: 'block' }}>Verified On</span><strong>{formatDateIN(selectedWarranty.verificationDate)}</strong></div>
                  <div><span style={{ color: 'var(--text-subtle)', display: 'block' }}>Start Date</span><strong>{formatDateIN(selectedWarranty.startDate)}</strong></div>
                  <div><span style={{ color: 'var(--text-subtle)', display: 'block' }}>End Date</span><strong>{formatDateIN(selectedWarranty.endDate)}</strong></div>
                  <div><span style={{ color: 'var(--text-subtle)', display: 'block' }}>Elapsed / Left</span><strong>{selectedWarranty.daysElapsed}d / {selectedWarranty.daysRemaining}d</strong></div>
                </div>
                <div style={{ height: 8, borderRadius: 100, background: 'rgba(255,255,255,0.08)', overflow: 'hidden' }}>
                  <div style={{ width: `${selectedWarranty.progressPct}%`, height: '100%', background: selectedWarranty.computedStatus === 'WARRANTY_FAILURE' ? 'var(--pink)' : 'linear-gradient(90deg, var(--purple), var(--cyan))', borderRadius: 100 }} />
                </div>
              </div>

              {/* 5D. Visual Timeline */}
              <div style={{ background: '#171034', borderRadius: 14, padding: 16 }}>
                <p style={{ fontSize: '0.72rem', fontWeight: 800, color: 'var(--purple)', textTransform: 'uppercase', marginBottom: 10 }}>Warranty Lifecycle Timeline</p>
                <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 6, fontSize: '0.72rem', fontWeight: 700 }}>
                  <span style={{ padding: '4px 8px', borderRadius: 6, background: 'rgba(53,208,127,0.14)', color: 'var(--green)' }}>REPAIR VERIFIED</span>
                  <span>→</span>
                  <span style={{ padding: '4px 8px', borderRadius: 6, background: 'rgba(53,217,197,0.14)', color: 'var(--cyan)' }}>WARRANTY STARTED</span>
                  <span>→</span>
                  <span style={{ padding: '4px 8px', borderRadius: 6, background: 'rgba(138,111,245,0.14)', color: 'var(--purple)' }}>UNDER OBSERVATION</span>
                  <span>→</span>
                  <span style={{ padding: '4px 8px', borderRadius: 6, background: selectedWarranty.hasRecurrence ? 'rgba(255,79,163,0.16)' : 'rgba(53,208,127,0.14)', color: selectedWarranty.hasRecurrence ? 'var(--pink)' : 'var(--green)' }}>
                    {selectedWarranty.hasRecurrence ? 'RECURRENCE FLAGGED' : 'NO RECURRENCE'}
                  </span>
                  <span>→</span>
                  <span style={{ padding: '4px 8px', borderRadius: 6, background: 'rgba(255,201,40,0.14)', color: 'var(--yellow)' }}>
                    {selectedWarranty.computedStatus === 'COMPLETED_OBSERVATION' ? 'COMPLETED' : 'MUNICIPAL REVIEW'}
                  </span>
                </div>
              </div>

              {/* Original Work Order, Complaint, Costs & Photos */}
              <div style={{ background: '#171034', borderRadius: 14, padding: 16 }}>
                <p style={{ fontSize: '0.72rem', fontWeight: 800, color: 'var(--text-muted)', textTransform: 'uppercase', marginBottom: 10 }}>Work Order & Repair Details</p>
                <p style={{ fontSize: '0.82rem', color: 'var(--text)', marginBottom: 10, fontStyle: 'italic' }}>&ldquo;{selectedWarranty.detail.complaintDescription}&rdquo;</p>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, fontSize: '0.78rem', marginBottom: 12 }}>
                  <div><span style={{ color: 'var(--text-subtle)', display: 'block' }}>Approved Intervention</span><strong>{selectedWarranty.detail.plannedIntervention}</strong></div>
                  <div><span style={{ color: 'var(--text-subtle)', display: 'block' }}>Actual Repair Cost</span><strong style={{ color: 'var(--cyan)' }}>{formatINR(selectedWarranty.detail.actualCost)}</strong></div>
                  <div><span style={{ color: 'var(--text-subtle)', display: 'block' }}>Municipal Verification</span><strong>{selectedWarranty.detail.verification?.decision || '—'} ({selectedWarranty.detail.verification?.integrityScore ?? '—'}/100)</strong></div>
                  <div><span style={{ color: 'var(--text-subtle)', display: 'block' }}>Municipal Review Status</span><strong style={{ color: 'var(--yellow)' }}>{selectedWarranty.reviewStatus}</strong></div>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                  <div>
                    <p style={{ fontSize: '0.66rem', color: 'var(--text-subtle)', marginBottom: 4 }}>BEFORE REPAIR</p>
                    {selectedWarranty.detail.beforePhotoUrl ? <img src={selectedWarranty.detail.beforePhotoUrl} alt="Before" style={{ width: '100%', height: 120, objectFit: 'cover', borderRadius: 8 }} /> : <span style={{ fontSize: '0.75rem', color: 'var(--text-subtle)' }}>No photo</span>}
                  </div>
                  <div>
                    <p style={{ fontSize: '0.66rem', color: 'var(--text-subtle)', marginBottom: 4 }}>AFTER REPAIR</p>
                    {selectedWarranty.detail.afterPhotoUrl ? <img src={selectedWarranty.detail.afterPhotoUrl} alt="After" style={{ width: '100%', height: 120, objectFit: 'cover', borderRadius: 8 }} /> : <span style={{ fontSize: '0.75rem', color: 'var(--text-subtle)' }}>No photo</span>}
                  </div>
                </div>
              </div>

              {/* Community Feedback */}
              <div style={{ background: '#171034', borderRadius: 14, padding: 16 }}>
                <p style={{ fontSize: '0.72rem', fontWeight: 800, color: 'var(--cyan)', textTransform: 'uppercase', marginBottom: 8 }}>
                  Community Feedback ({selectedWarranty.detail.feedbacks?.length || 0})
                </p>
                {selectedWarranty.detail.feedbacks?.length > 0 ? (
                  selectedWarranty.detail.feedbacks.map((fb: any) => (
                    <div key={fb.id} style={{ padding: 8, borderRadius: 8, background: 'rgba(13,20,37,0.75)', marginBottom: 6, fontSize: '0.76rem' }}>
                      <strong style={{ color: fb.feedbackType === 'NEGATIVE' ? 'var(--pink)' : 'var(--green)' }}>{fb.feedbackType}</strong>: {fb.description || '—'} ({formatDateIN(fb.createdAt)})
                    </div>
                  ))
                ) : (
                  <p style={{ fontSize: '0.78rem', color: 'var(--text-subtle)' }}>No community feedback recorded yet.</p>
                )}
              </div>

              {/* Contractor Permitted Actions */}
              <div style={{ background: '#171034', borderRadius: 14, padding: 16, border: '1px solid rgba(255,201,40,0.22)' }}>
                <p style={{ fontSize: '0.74rem', fontWeight: 800, color: 'var(--yellow)', textTransform: 'uppercase', marginBottom: 10, display: 'flex', alignItems: 'center', gap: 6 }}>
                  <MessageSquare size={14} /> Contractor Response & Evidence Actions
                </p>

                {selectedWarranty.acknowledgedAt ? (
                  <p style={{ fontSize: '0.76rem', color: 'var(--green)', marginBottom: 10 }}>
                    <CheckCircle2 size={13} style={{ display: 'inline', marginRight: 5 }} />
                    Acknowledged on {formatDateIN(selectedWarranty.acknowledgedAt)}
                  </p>
                ) : (
                  <button
                    type="button"
                    disabled={submittingAction}
                    onClick={() => handleAcknowledge(selectedWarranty.id)}
                    style={{ marginBottom: 12, padding: '7px 14px', borderRadius: 8, background: 'rgba(53,217,197,0.12)', border: '1px solid rgba(53,217,197,0.35)', color: 'var(--cyan)', fontSize: '0.76rem', fontWeight: 700, cursor: 'pointer' }}
                  >
                    Acknowledge Warranty Notification
                  </button>
                )}

                {selectedWarranty.contractorExplanation && (
                  <div style={{ marginBottom: 12, padding: 10, borderRadius: 8, background: 'rgba(53,208,127,0.08)', border: '1px solid rgba(53,208,127,0.25)', fontSize: '0.78rem' }}>
                    <strong style={{ color: 'var(--green)', display: 'block', marginBottom: 2 }}>Submitted Contractor Explanation:</strong>
                    <span style={{ color: 'var(--text)' }}>{selectedWarranty.contractorExplanation}</span>
                  </div>
                )}

                <form onSubmit={handleSubmitExplanation} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  <textarea
                    rows={3}
                    value={explanationText}
                    onChange={e => setExplanationText(e.target.value)}
                    placeholder="Submit technical explanation or site inspection notes for municipal review..."
                    className="form-input"
                    style={{ resize: 'none', fontSize: '0.8rem' }}
                  />

                  {/* Additional evidence upload when requested or under review */}
                  {(selectedWarranty.workOrderStatus === 'EVIDENCE_REQUIRED' || selectedWarranty.computedStatus === 'WARRANTY_FAILURE' || selectedWarranty.isPendingReview) && (
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, padding: 10, borderRadius: 8, background: 'rgba(13,20,37,0.75)' }}>
                      <label style={{ fontSize: '0.74rem', color: 'var(--cyan)', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                        <UploadCloud size={14} /> {evidenceFile ? evidenceFile.name : 'Upload Photo (optional)'}
                        <input type="file" accept="image/*" className="hidden" onChange={e => setEvidenceFile(e.target.files?.[0] || null)} />
                      </label>
                      <label style={{ fontSize: '0.74rem', color: 'var(--yellow)', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                        <UploadCloud size={14} /> {evidenceReceipt ? evidenceReceipt.name : 'Upload Receipt (optional)'}
                        <input type="file" accept="image/*,.pdf" className="hidden" onChange={e => setEvidenceReceipt(e.target.files?.[0] || null)} />
                      </label>
                    </div>
                  )}

                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                    <button type="submit" disabled={submittingAction || !explanationText.trim()} className="btn-primary" style={{ padding: '8px 16px', fontSize: '0.78rem' }}>
                      Submit Explanation for Municipal Review
                    </button>
                    {(selectedWarranty.workOrderStatus === 'EVIDENCE_REQUIRED' || selectedWarranty.computedStatus === 'WARRANTY_FAILURE') && (
                      <button type="button" onClick={handleUploadAdditionalEvidence} disabled={submittingAction} className="btn-secondary" style={{ padding: '8px 14px', fontSize: '0.78rem', borderColor: 'rgba(255,201,40,0.4)', color: 'var(--yellow)' }}>
                        Upload Additional Evidence
                      </button>
                    )}
                  </div>
                </form>

                <p style={{ fontSize: '0.7rem', color: 'var(--text-subtle)', marginTop: 10 }}>
                  <ShieldCheck size={12} style={{ display: 'inline', marginRight: 4, color: 'var(--purple)' }} />
                  Contractors cannot independently close or resolve warranty failures. The municipality retains final authority.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
