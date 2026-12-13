"use client"

import { X, MapPin, CheckCircle2, CheckCircle, ShieldAlert, AlertTriangle } from 'lucide-react'

interface TrackDetailsModalProps {
  isOpen: boolean
  onClose: () => void
  complaint: any
}

export default function TrackDetailsModal({ isOpen, onClose, complaint }: TrackDetailsModalProps) {
  if (!isOpen || !complaint) return null

  // Define the workflow stages
  const stages = [
    { id: 'REPORTED', label: 'Reported' },
    { id: 'ANALYZED', label: 'Under Analysis' },
    { id: 'ASSIGNED', label: 'Assigned' },
    { id: 'WORK_ORDER_CREATED', label: 'Work Order Created' },
    { id: 'IN_PROGRESS', label: 'In Progress' },
    { id: 'SUBMITTED_FOR_AUDIT', label: 'Submitted for Audit' },
    { id: 'PROVISIONALLY_RESOLVED', label: 'Repair Verified' }
  ]

  // Map backend statuses to timeline index
  const statusToIndex: Record<string, number> = {
    'REPORTED': 0,
    'PENDING_AI_ANALYSIS': 1,
    'ANALYZED': 1,
    'ASSIGNED': 2,
    'WORK_ORDER_CREATED': 3,
    'IN_PROGRESS': 4,
    'SUBMITTED_FOR_AUDIT': 5,
    'EVIDENCE_REQUESTED': 5,
    'PROVISIONALLY_RESOLVED': 6,
    'RESOLVED': 6,
    'REOPENED': complaint.workOrders?.length > 0 && complaint.workOrders[0]?.status === 'WARRANTY_FAILURE' ? 6 : 5 // If warranty failed, show at end
  }

  const currentIndex = statusToIndex[complaint.status] || 0
  
  const isWarrantyFailure = complaint.status === 'REOPENED' && complaint.workOrders?.[0]?.status === 'WARRANTY_FAILURE'
  const isVerified = currentIndex >= 6

  return (
    <div style={{
      position: 'fixed', inset: 0, zIndex: 200,
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      background: 'rgba(0,0,0,0.72)', backdropFilter: 'blur(12px)',
      animation: 'fadeIn 0.2s ease', padding: 16
    }}>
      <div className="animate-fade-in-up" style={{
        width: '100%', maxWidth: 520,
        background: 'var(--bg-surface)',
        border: '1px solid rgba(53,217,197,0.25)',
        borderRadius: 20,
        boxShadow: '0 0 60px rgba(53,217,197,0.08), 0 32px 64px rgba(0,0,0,0.5)',
        overflow: 'hidden',
        display: 'flex', flexDirection: 'column',
        maxHeight: 'calc(100vh - 48px)'
      }}>
        
        {/* Header */}
        <div style={{
          padding: '24px 28px 20px',
          background: 'linear-gradient(135deg, rgba(53,217,197,0.08) 0%, rgba(138,111,245,0.04) 100%)',
          borderBottom: '1px solid rgba(255,255,255,0.05)',
          display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexShrink: 0
        }}>
          <div>
            <div style={{ width: 36, height: 3, background: 'linear-gradient(90deg, var(--cyan), var(--purple))', borderRadius: 2, marginBottom: 12 }} />
            <h2 style={{ fontSize: '1.25rem', fontWeight: 900, color: 'var(--text)', letterSpacing: '-0.02em', marginBottom: 4 }}>Track Details</h2>
            <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>Ref: <span style={{ fontFamily: 'monospace', color: 'var(--cyan)', fontWeight: 700 }}>{complaint.complaintNumber}</span></p>
          </div>
          <button onClick={onClose} style={{ marginTop: 2, padding: 8, borderRadius: 10, border: '1px solid rgba(255,255,255,0.08)', background: 'rgba(255,255,255,0.03)', color: 'var(--text-muted)', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', transition: 'all 0.15s' }}
            onMouseEnter={e => (e.currentTarget.style.background = 'rgba(255,255,255,0.08)')}
            onMouseLeave={e => (e.currentTarget.style.background = 'rgba(255,255,255,0.03)')}>
            <X size={18} />
          </button>
        </div>

        {/* Body */}
        <div style={{ padding: '24px 28px', overflowY: 'auto', flex: 1 }}>
          
          {/* Issue Info */}
          <div style={{ display: 'flex', gap: 16, marginBottom: 32, background: 'rgba(13,8,32,0.4)', padding: 16, borderRadius: 12, border: '1px solid rgba(255,255,255,0.08)' }}>
            {complaint.photoUrl ? (
              <img src={complaint.photoUrl} alt="Issue" style={{ width: 80, height: 80, objectFit: 'cover', borderRadius: 8, border: '1px solid rgba(255,255,255,0.1)' }} />
            ) : (
              <div style={{ width: 80, height: 80, background: 'rgba(255,255,255,0.03)', borderRadius: 8, border: '1px dashed rgba(255,255,255,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <span style={{ fontSize: '1.5rem' }}>📸</span>
              </div>
            )}
            <div style={{ flex: 1 }}>
              <h3 style={{ fontSize: '1rem', fontWeight: 800, color: 'var(--text)', marginBottom: 4 }}>{complaint.issueType}</h3>
              <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: 8, display: 'flex', alignItems: 'flex-start', gap: 4 }}>
                <MapPin size={12} style={{ marginTop: 2, flexShrink: 0, color: 'var(--pink)' }} />
                <span>{complaint.address || 'Location provided'}</span>
              </p>
              <p style={{ fontSize: '0.82rem', color: 'var(--text-subtle)', lineHeight: 1.5, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{complaint.description}</p>
            </div>
          </div>

          {/* Timeline */}
          <div>
            <h4 style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--cyan)', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 20 }}>Progress Tracking</h4>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 0, position: 'relative' }}>
              
              {/* Vertical line connecting dots */}
              <div style={{ position: 'absolute', left: 11, top: 12, bottom: 12, width: 2, background: 'linear-gradient(to bottom, rgba(53,217,197,0.3) 0%, rgba(255,255,255,0.05) 100%)', zIndex: 0 }} />

              {stages.map((stage, idx) => {
                const isCompleted = idx < currentIndex
                const isCurrent = idx === currentIndex
                const isFuture = idx > currentIndex

                return (
                  <div key={stage.id} style={{ display: 'flex', alignItems: 'center', gap: 16, padding: '12px 0', position: 'relative', zIndex: 1 }}>
                    {/* Marker */}
                    <div style={{
                      width: 24, height: 24, borderRadius: '50%', flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center',
                      background: isCompleted ? 'var(--cyan)' : isCurrent ? 'var(--bg-base)' : 'var(--bg-base)',
                      border: `2px solid ${isCompleted ? 'var(--cyan)' : isCurrent ? 'var(--cyan)' : 'rgba(255,255,255,0.1)'}`,
                      boxShadow: isCurrent ? '0 0 12px rgba(53,217,197,0.4)' : 'none'
                    }}>
                      {isCompleted && <CheckCircle2 size={14} style={{ color: 'var(--bg-base)' }} />}
                      {isCurrent && <div style={{ width: 8, height: 8, background: 'var(--cyan)', borderRadius: '50%', animation: 'pulse 2s infinite' }} />}
                    </div>
                    
                    {/* Label */}
                    <div>
                      <h5 style={{
                        fontSize: '0.85rem', fontWeight: isCurrent ? 800 : isCompleted ? 600 : 500,
                        color: isCurrent ? 'var(--cyan)' : isCompleted ? 'var(--text)' : 'var(--text-subtle)'
                      }}>
                        {stage.label}
                      </h5>
                    </div>
                  </div>
                )
              })}

            </div>
            
            {currentIndex === 5 && complaint.status !== 'REOPENED' && complaint.status !== 'EVIDENCE_REQUESTED' && (
              <div className="animate-fade-in-up" style={{ marginTop: 24, padding: 16, background: 'rgba(53,217,197,0.08)', border: '1px solid rgba(53,217,197,0.3)', borderRadius: 12, display: 'flex', alignItems: 'flex-start', gap: 12 }}>
                <CheckCircle style={{ color: 'var(--cyan)', flexShrink: 0, marginTop: 2 }} size={18} />
                <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                  <strong style={{ color: 'var(--text)', display: 'block', marginBottom: 4 }}>Repair Evidence Submitted</strong>
                  The contractor has submitted repair evidence. The municipality is currently auditing the repair before final verification.
                </p>
              </div>
            )}

            {complaint.status === 'EVIDENCE_REQUESTED' && (
              <div className="animate-fade-in-up" style={{ marginTop: 24, padding: 16, background: 'rgba(255,201,40,0.08)', border: '1px solid rgba(255,201,40,0.3)', borderRadius: 12, display: 'flex', alignItems: 'flex-start', gap: 12 }}>
                <ShieldAlert style={{ color: 'var(--yellow)', flexShrink: 0, marginTop: 2 }} size={18} />
                <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                  <strong style={{ color: 'var(--text)', display: 'block', marginBottom: 4 }}>Verification Paused</strong>
                  The municipality has requested additional evidence from the contractor before this repair can be verified.
                </p>
              </div>
            )}

            {isVerified && complaint.workOrders?.[0]?.repairEvidence && !isWarrantyFailure && (
              <div className="animate-fade-in-up" style={{ marginTop: 24 }}>
                <h4 style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--green)', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 12 }}>Repair Evidence</h4>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 16 }}>
                  <div>
                    <p style={{ fontSize: '0.65rem', color: 'var(--text-subtle)', marginBottom: 4, fontWeight: 700 }}>BEFORE</p>
                    <div style={{ height: 120, borderRadius: 8, overflow: 'hidden', border: '1px solid rgba(255,255,255,0.1)', background: 'rgba(13,8,32,0.4)' }}>
                      {complaint.photoUrl ? <img src={complaint.photoUrl} alt="Before" style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : null}
                    </div>
                  </div>
                  <div>
                    <p style={{ fontSize: '0.65rem', color: 'var(--text-subtle)', marginBottom: 4, fontWeight: 700 }}>AFTER</p>
                    <div style={{ height: 120, borderRadius: 8, overflow: 'hidden', border: '1px solid rgba(53,208,127,0.3)', background: 'rgba(13,8,32,0.4)' }}>
                      <img src={complaint.workOrders[0].repairEvidence.repairPhotoUrl} alt="After" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    </div>
                  </div>
                </div>
                
                <div style={{ padding: 16, background: 'rgba(53,208,127,0.05)', border: '1px solid rgba(53,208,127,0.2)', borderRadius: 12, display: 'flex', alignItems: 'center', gap: 16 }}>
                  <div style={{ flex: 1 }}>
                    <h5 style={{ fontWeight: 800, color: 'var(--green)', fontSize: '0.85rem', marginBottom: 4, display: 'flex', alignItems: 'center', gap: 6 }}><CheckCircle2 size={16}/> Municipal Verification</h5>
                    <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                      Resolution Integrity: <span style={{ color: 'var(--text)', fontWeight: 700 }}>{complaint.verification?.integrityScore ?? complaint.workOrders?.[0]?.verification?.integrityScore ?? '—'}/100</span>
                    </p>
                  </div>
                </div>

                {(() => {
                  const war = complaint.warranty
                  const startMs = war ? new Date(war.startDate).getTime() : Date.now()
                  const endMs = war ? new Date(war.endDate).getTime() : Date.now() + 30 * 86400000
                  const totalDays = Math.max(1, Math.round((endMs - startMs) / 86400000))
                  const elapsed = Math.max(1, Math.min(totalDays, Math.floor((Date.now() - startMs) / 86400000) + 1))
                  const remaining = Math.max(0, Math.ceil((endMs - Date.now()) / 86400000))
                  const pct = Math.min(100, Math.max(3, Math.round((elapsed / totalDays) * 100)))
                  return (
                    <div style={{ marginTop: 24, padding: 16, background: 'rgba(138,111,245,0.08)', border: '1px solid rgba(138,111,245,0.3)', borderRadius: 12 }}>
                      <h4 style={{ fontSize: '0.75rem', fontWeight: 800, color: 'var(--purple)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 8 }}>Civic Warranty {war?.status || 'Active'}</h4>
                      <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: 12 }}>This repair is under a {totalDays}-day warranty and being monitored for recurrence.</p>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.7rem', color: 'var(--text-subtle)', marginBottom: 6 }}>
                        <span>Day {elapsed}</span>
                        <span>{remaining} days remaining</span>
                      </div>
                      <div style={{ height: 4, background: 'rgba(255,255,255,0.1)', borderRadius: 2 }}>
                        <div style={{ width: `${pct}%`, height: '100%', background: 'linear-gradient(90deg, var(--purple), var(--cyan))', borderRadius: 2 }} />
                      </div>
                    </div>
                  )
                })()}
              </div>
            )}

            {isWarrantyFailure && (
              <div className="animate-fade-in-up" style={{ marginTop: 24, padding: 16, background: 'rgba(255,79,163,0.08)', border: '1px solid rgba(255,79,163,0.3)', borderRadius: 12, display: 'flex', alignItems: 'flex-start', gap: 12 }}>
                <AlertTriangle style={{ color: 'var(--pink)', flexShrink: 0, marginTop: 2 }} size={24} />
                <div>
                  <strong style={{ color: 'var(--pink)', display: 'block', marginBottom: 4, fontSize: '0.85rem', fontWeight: 800 }}>WARRANTY FAILURE DETECTED</strong>
                  <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                    This issue appears to have recurred during the active warranty period. The original complaint has been reopened for municipal review.
                  </p>
                </div>
              </div>
            )}

          </div>

        </div>

      </div>
    </div>
  )
}
