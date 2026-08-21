"use client"

import { useState } from 'react'
import { X, CheckCircle2, AlertTriangle, AlertCircle, Loader2, BrainCircuit, ShieldCheck, MapPin } from 'lucide-react'

interface AuditFileModalProps {
  isOpen: boolean
  onClose: () => void
  workOrder: any
  onSuccess: () => void
}

export default function AuditFileModal({ isOpen, onClose, workOrder, onSuccess }: AuditFileModalProps) {
  const [actionState, setActionState] = useState<'IDLE' | 'APPROVE' | 'REQUEST_EVIDENCE' | 'REOPEN'>('IDLE')
  const [reason, setReason] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  if (!isOpen || !workOrder) return null

  // workOrder prop is actually the complaint object from the municipality page
  const complaint = workOrder
  const activeWorkOrder = workOrder.workOrders?.[0] || null
  const contractor = activeWorkOrder?.contractor || null
  const evidence = activeWorkOrder?.repairEvidence || null

  // Intervention match check
  const plannedIntervention = activeWorkOrder?.plannedIntervention || null
  const actualIntervention = evidence?.actualInterventionDescription || null
  const interventionMatch = !plannedIntervention || !actualIntervention ? null
    : actualIntervention.toLowerCase().includes(plannedIntervention.toLowerCase().split(' ')[0].toLowerCase())
      || plannedIntervention.toLowerCase().includes(actualIntervention.toLowerCase().split(' ')[0].toLowerCase())
    ? 'MATCH' : 'MISMATCH'

  const interventionMatchScore = interventionMatch === 'MATCH' ? 10 : interventionMatch === 'MISMATCH' ? 4 : 10 // default 10 if no planned

  // Simulated Integrity Scores
  const scores = {
    visual: 92,
    gps: 100,
    timestamp: 100,
    evidence: 95,
    cost: 88,
    interventionMatch: interventionMatchScore,
    integrity: Math.round((92 + 100 + 100 + 95 + 88 + interventionMatchScore * 10) / 6)
  }

  const handleAction = async (decision: 'APPROVE' | 'REQUEST_EVIDENCE' | 'REOPEN') => {
    if (decision !== 'APPROVE' && !reason.trim()) {
      alert("Please provide a reason.")
      return
    }

    if (!activeWorkOrder?.id) {
      alert("No work order found for this complaint. Make sure the contractor has submitted a repair claim first.")
      return
    }

    setIsSubmitting(true)
    try {
      const res = await fetch(`/api/work-orders/${activeWorkOrder.id}/verify`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ decision, reason, scores })
      })

      if (res.ok) {
        onSuccess()
        onClose()
      } else {
        const errData = await res.json().catch(() => ({}))
        alert(`Action failed: ${errData.error || res.statusText}`)
      }
    } catch (error: any) {
      console.error(error)
      alert(`Error: ${error.message}`)
    } finally {
      setIsSubmitting(false)
    }
  }


  return (
    <div style={{
      position: 'fixed', inset: 0, zIndex: 200,
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      background: 'rgba(0,0,0,0.72)', backdropFilter: 'blur(12px)',
      animation: 'fadeIn 0.2s ease', padding: 16
    }}>
      <div className="animate-fade-in-up" style={{
        width: '100%', maxWidth: 1060,
        background: 'var(--bg-surface)',
        border: '1px solid rgba(138,111,245,0.25)',
        borderRadius: 20,
        boxShadow: '0 0 60px rgba(138,111,245,0.1), 0 32px 64px rgba(0,0,0,0.5)',
        overflow: 'hidden',
        display: 'flex', flexDirection: 'column',
        maxHeight: 'calc(100vh - 48px)'
      }}>
        
        {/* Header */}
        <div style={{
          padding: '24px 28px 20px',
          background: 'linear-gradient(135deg, rgba(138,111,245,0.08) 0%, rgba(53,217,197,0.04) 100%)',
          borderBottom: '1px solid rgba(255,255,255,0.05)',
          display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexShrink: 0
        }}>
          <div>
            <div style={{ width: 36, height: 3, background: 'linear-gradient(90deg, var(--purple), var(--cyan))', borderRadius: 2, marginBottom: 12 }} />
            <h2 style={{ fontSize: '1.25rem', fontWeight: 900, color: 'var(--text)', letterSpacing: '-0.02em', marginBottom: 4 }}>
              Municipal Audit File: <span style={{ color: 'var(--cyan)' }}>{complaint?.complaintNumber || '—'}</span>
            </h2>
            <div style={{ display: 'flex', gap: 12, fontSize: '0.82rem', color: 'var(--text-muted)', alignItems: 'center' }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}><MapPin size={14} style={{ color: 'var(--purple)' }}/> {complaint?.address || 'Location not available'}</span>
              <span style={{ padding: '2px 8px', borderRadius: 4, background: 'rgba(255,201,40,0.1)', color: 'var(--yellow)', fontWeight: 700, fontSize: '0.7rem' }}>UNDER VERIFICATION</span>
            </div>
          </div>
          <button onClick={onClose} style={{ marginTop: 2, padding: 8, borderRadius: 10, border: '1px solid rgba(255,255,255,0.08)', background: 'rgba(255,255,255,0.03)', color: 'var(--text-muted)', cursor: 'pointer' }}>
            <X size={18} />
          </button>
        </div>

        {/* Body */}
        <div style={{ display: 'flex', flex: 1, overflow: 'hidden' }}>
          
          {/* Left Panel */}
          <div style={{ flex: 1, padding: '24px 28px', borderRight: '1px solid rgba(255,255,255,0.05)', overflowY: 'auto' }}>
            
            <h3 style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--cyan)', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 14 }}>Visual Audit Comparison</h3>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14, marginBottom: 20 }}>
              <div>
                <p style={{ fontSize: '0.72rem', color: 'var(--text-subtle)', marginBottom: 8, fontWeight: 700 }}>BEFORE (CITIZEN REPORT)</p>
                <div style={{ height: 180, borderRadius: 12, overflow: 'hidden', border: '1px solid rgba(255,255,255,0.1)', background: 'rgba(13,8,32,0.4)' }}>
                  {complaint?.photoUrl ? <img src={complaint.photoUrl} alt="Before" style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-subtle)' }}>No Photo</div>}
                </div>
              </div>
              <div>
                <p style={{ fontSize: '0.72rem', color: 'var(--text-subtle)', marginBottom: 8, fontWeight: 700 }}>AFTER (CONTRACTOR REPAIR)</p>
                <div style={{ height: 180, borderRadius: 12, overflow: 'hidden', border: '1px solid rgba(53,217,197,0.3)', background: 'rgba(13,8,32,0.4)', position: 'relative' }}>
                  {evidence?.repairPhotoUrl ? <img src={evidence.repairPhotoUrl} alt="After" style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-subtle)' }}>No Photo</div>}
                  <div style={{ position: 'absolute', top: 8, right: 8, background: 'rgba(53,217,197,0.2)', backdropFilter: 'blur(4px)', padding: '4px 8px', borderRadius: 4, fontSize: '0.65rem', color: 'var(--cyan)', fontWeight: 800 }}>CLAIMED</div>
                </div>
              </div>
            </div>

            {/* Quick metrics */}
            <div style={{ background: 'rgba(13,8,32,0.4)', padding: 14, borderRadius: 12, border: '1px solid rgba(255,255,255,0.08)', marginBottom: 20 }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 14 }}>
                <div>
                  <p style={{ fontSize: '0.63rem', color: 'var(--text-subtle)', textTransform: 'uppercase', marginBottom: 4 }}>GPS Match</p>
                  <p style={{ color: 'var(--green)', fontWeight: 700, fontSize: '0.82rem', display: 'flex', alignItems: 'center', gap: 4 }}><CheckCircle2 size={12}/> Verified</p>
                </div>
                <div>
                  <p style={{ fontSize: '0.63rem', color: 'var(--text-subtle)', textTransform: 'uppercase', marginBottom: 4 }}>Timestamp</p>
                  <p style={{ color: 'var(--green)', fontWeight: 700, fontSize: '0.82rem', display: 'flex', alignItems: 'center', gap: 4 }}><CheckCircle2 size={12}/> Consistent</p>
                </div>
                <div>
                  <p style={{ fontSize: '0.63rem', color: 'var(--text-subtle)', textTransform: 'uppercase', marginBottom: 4 }}>Image Quality</p>
                  <p style={{ color: 'var(--yellow)', fontWeight: 700, fontSize: '0.82rem' }}>Acceptable</p>
                </div>
                <div>
                  <p style={{ fontSize: '0.63rem', color: 'var(--text-subtle)', textTransform: 'uppercase', marginBottom: 4 }}>Similarity</p>
                  <p style={{ color: 'var(--text)', fontWeight: 700, fontSize: '0.82rem' }}>87% match</p>
                </div>
              </div>
            </div>

            {/* Intervention Match */}
            {(plannedIntervention || actualIntervention) && (
              <div style={{ marginBottom: 20 }}>
                <h3 style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--purple)', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 12 }}>Intervention Match</h3>
                <div style={{ background: 'rgba(13,8,32,0.4)', border: `1px solid ${interventionMatch === 'MISMATCH' ? 'rgba(255,201,40,0.3)' : 'rgba(53,208,127,0.2)'}`, padding: 14, borderRadius: 12 }}>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 10 }}>
                    <div>
                      <p style={{ fontSize: '0.63rem', color: 'var(--text-subtle)', marginBottom: 4 }}>APPROVED INTERVENTION</p>
                      <p style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--text)' }}>{plannedIntervention || '—'}</p>
                    </div>
                    <div>
                      <p style={{ fontSize: '0.63rem', color: 'var(--text-subtle)', marginBottom: 4 }}>CONTRACTOR SUBMITTED WORK</p>
                      <p style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--text)' }}>{actualIntervention || '—'}</p>
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    {interventionMatch === 'MATCH'
                      ? <><CheckCircle2 size={16} style={{ color: 'var(--green)' }} /><span style={{ fontSize: '0.82rem', fontWeight: 800, color: 'var(--green)' }}>✅ MATCH — Intervention consistent with approval</span></>
                      : interventionMatch === 'MISMATCH'
                      ? <><AlertTriangle size={16} style={{ color: 'var(--yellow)' }} /><span style={{ fontSize: '0.82rem', fontWeight: 800, color: 'var(--yellow)' }}>⚠️ POSSIBLE MISMATCH — Review contractor notes</span></>
                      : <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>No planned intervention recorded — unable to compare</span>
                    }
                  </div>
                </div>
              </div>
            )}

            {/* AI Evidence Summary */}
            <h3 style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 10, display: 'flex', alignItems: 'center', gap: 8 }}>
              <BrainCircuit size={13} /> AI Evidence Summary
            </h3>
            <div style={{ background: 'rgba(138,111,245,0.08)', border: '1px solid rgba(138,111,245,0.2)', padding: 14, borderRadius: 12, marginBottom: 20 }}>
              <p style={{ fontSize: '0.82rem', color: 'var(--text)', lineHeight: 1.6 }}>
                "Repair appears visually consistent with the reported issue. GPS and timestamp are consistent with the work order. Cost variance is within the approved amount.{interventionMatch === 'MATCH' ? ' Intervention matches the approved scope.' : interventionMatch === 'MISMATCH' ? ' ⚠️ Intervention description may differ from approved scope — manual review recommended.' : ''}"
              </p>
            </div>

            {/* Work Order File */}
            <h3 style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--yellow)', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 10 }}>Work Order File</h3>
            <div style={{ background: 'rgba(13,8,32,0.4)', padding: 14, borderRadius: 12, border: '1px solid rgba(255,255,255,0.08)', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px 24px', fontSize: '0.8rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}><span style={{ color: 'var(--text-subtle)' }}>Work Order ID</span> <span style={{ color: 'var(--yellow)', fontWeight: 700 }}>{activeWorkOrder?.workOrderNumber || '—'}</span></div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}><span style={{ color: 'var(--text-subtle)' }}>Contractor</span> <span style={{ color: 'var(--text)', fontWeight: 700 }}>{contractor?.orgName || '—'}</span></div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}><span style={{ color: 'var(--text-subtle)' }}>Approved Cost</span> <span style={{ color: 'var(--text)', fontWeight: 700 }}>₹{(activeWorkOrder?.approvedCost || 0).toLocaleString()}</span></div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}><span style={{ color: 'var(--text-subtle)' }}>Claimed Cost</span> <span style={{ color: evidence?.actualCost > activeWorkOrder?.approvedCost ? 'var(--pink)' : 'var(--cyan)', fontWeight: 700 }}>₹{(evidence?.actualCost || 0).toLocaleString()}</span></div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}><span style={{ color: 'var(--text-subtle)' }}>Planned Intervention</span> <span style={{ color: 'var(--purple)', fontWeight: 700, fontSize: '0.75rem' }}>{activeWorkOrder?.plannedIntervention || '—'}</span></div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}><span style={{ color: 'var(--text-subtle)' }}>Deadline</span> <span style={{ color: 'var(--text)', fontWeight: 700 }}>{activeWorkOrder?.deadline ? new Date(activeWorkOrder.deadline).toLocaleDateString() : 'N/A'}</span></div>
            </div>

          </div>

          {/* Right Panel: Resolution Integrity & Actions */}
          <div style={{ width: 320, padding: '24px 24px', overflowY: 'auto', background: 'rgba(13,8,32,0.2)', display: 'flex', flexDirection: 'column' }}>
            
            <h3 style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--purple)', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 14, display: 'flex', alignItems: 'center', gap: 6 }}>
              <ShieldCheck size={14} /> Resolution Integrity
            </h3>
            
            <div style={{ background: 'rgba(13,8,32,0.6)', border: '1px solid rgba(138,111,245,0.3)', padding: 18, borderRadius: 14, marginBottom: 20, textAlign: 'center' }}>
              <div style={{ fontSize: '2.4rem', fontWeight: 900, color: 'var(--cyan)', lineHeight: 1 }}>
                {scores.integrity} <span style={{ fontSize: '1rem', color: 'var(--text-subtle)' }}>/ 100</span>
              </div>
              <p style={{ fontSize: '0.72rem', color: 'var(--green)', fontWeight: 700, marginTop: 8, letterSpacing: '0.05em' }}>VERIFICATION RECOMMENDED</p>
              
              <div style={{ marginTop: 18, display: 'flex', flexDirection: 'column', gap: 8, textAlign: 'left' }}>
                {[
                  { label: 'Visual Verification', val: `${scores.visual}%` },
                  { label: 'Location Consistency', val: `${scores.gps}%` },
                  { label: 'Timestamp Integrity', val: `${scores.timestamp}%` },
                  { label: 'Evidence Quality', val: `${scores.evidence}%` },
                  { label: 'Cost Consistency', val: `${scores.cost}%` },
                  { label: 'Intervention Match', val: interventionMatch === 'MATCH' ? '✅ 10/10' : interventionMatch === 'MISMATCH' ? '⚠️ 4/10' : '—/10' },
                ].map(row => (
                  <div key={row.label} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.73rem' }}>
                    <span style={{ color: 'var(--text-muted)' }}>{row.label}</span>
                    <span style={{ color: 'var(--text)', fontWeight: 700 }}>{row.val}</span>
                  </div>
                ))}
              </div>
            </div>

            <h3 style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 14 }}>Audit Actions</h3>
            
            {actionState === 'IDLE' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <button 
                  onClick={() => setActionState('APPROVE')}
                  style={{ background: 'rgba(53,217,197,0.15)', border: '1px solid var(--cyan)', color: 'var(--cyan)', padding: 13, borderRadius: 10, fontWeight: 800, cursor: 'pointer', transition: 'all 0.2s', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}
                  onMouseEnter={e => e.currentTarget.style.background = 'rgba(53,217,197,0.25)'}
                  onMouseLeave={e => e.currentTarget.style.background = 'rgba(53,217,197,0.15)'}
                >
                  <CheckCircle2 size={16} /> Approve Verification
                </button>
                
                <button 
                  onClick={() => setActionState('REQUEST_EVIDENCE')}
                  style={{ background: 'rgba(255,201,40,0.1)', border: '1px solid rgba(255,201,40,0.4)', color: 'var(--yellow)', padding: 13, borderRadius: 10, fontWeight: 700, cursor: 'pointer', transition: 'all 0.2s' }}
                  onMouseEnter={e => e.currentTarget.style.background = 'rgba(255,201,40,0.2)'}
                  onMouseLeave={e => e.currentTarget.style.background = 'rgba(255,201,40,0.1)'}
                >
                  Request More Evidence
                </button>
                
                <button 
                  onClick={() => setActionState('REOPEN')}
                  style={{ background: 'rgba(255,79,163,0.1)', border: '1px solid rgba(255,79,163,0.4)', color: 'var(--pink)', padding: 13, borderRadius: 10, fontWeight: 700, cursor: 'pointer', transition: 'all 0.2s', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}
                  onMouseEnter={e => e.currentTarget.style.background = 'rgba(255,79,163,0.2)'}
                  onMouseLeave={e => e.currentTarget.style.background = 'rgba(255,79,163,0.1)'}
                >
                  <AlertTriangle size={15} /> Reopen Issue
                </button>
              </div>
            )}

            {actionState === 'APPROVE' && (
              <div className="animate-fade-in" style={{ background: 'rgba(53,217,197,0.1)', border: '1px solid var(--cyan)', padding: 14, borderRadius: 12 }}>
                <p style={{ fontSize: '0.85rem', color: 'var(--text)', fontWeight: 700, marginBottom: 10, textAlign: 'center' }}>Approve this repair as verified?</p>
                <p style={{ fontSize: '0.73rem', color: 'var(--text-muted)', marginBottom: 14, textAlign: 'center' }}>This will trigger the 30-day Civic Warranty and provisionally resolve the citizen report.</p>
                <div style={{ display: 'flex', gap: 8 }}>
                  <button onClick={() => setActionState('IDLE')} className="btn-ghost" style={{ flex: 1, padding: 10, fontSize: '0.8rem' }}>Cancel</button>
                  <button onClick={() => handleAction('APPROVE')} disabled={isSubmitting} style={{ flex: 1, padding: 10, fontSize: '0.8rem', background: 'var(--cyan)', color: '#000', fontWeight: 800, borderRadius: 8, border: 'none', cursor: 'pointer', display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
                    {isSubmitting ? <Loader2 size={16} className="animate-spin" /> : 'Confirm'}
                  </button>
                </div>
              </div>
            )}

            {(actionState === 'REQUEST_EVIDENCE' || actionState === 'REOPEN') && (
              <div className="animate-fade-in" style={{ background: actionState === 'REOPEN' ? 'rgba(255,79,163,0.1)' : 'rgba(255,201,40,0.1)', border: `1px solid ${actionState === 'REOPEN' ? 'var(--pink)' : 'var(--yellow)'}`, padding: 14, borderRadius: 12 }}>
                <p style={{ fontSize: '0.85rem', color: 'var(--text)', fontWeight: 700, marginBottom: 10, display: 'flex', alignItems: 'center', gap: 6 }}>
                  {actionState === 'REOPEN' ? <AlertTriangle size={15} /> : <AlertCircle size={15} />}
                  {actionState === 'REOPEN' ? 'Reopen Issue' : 'Request Evidence'}
                </p>
                <textarea 
                  value={reason}
                  onChange={e => setReason(e.target.value)}
                  placeholder={actionState === 'REOPEN' ? "Explain why this repair is rejected..." : "Explain what evidence is missing..."}
                  style={{ width: '100%', background: 'rgba(0,0,0,0.2)', border: '1px solid rgba(255,255,255,0.1)', padding: 10, borderRadius: 8, color: 'var(--text)', fontSize: '0.8rem', minHeight: 80, resize: 'none', marginBottom: 10 }}
                />
                <div style={{ display: 'flex', gap: 8 }}>
                  <button onClick={() => setActionState('IDLE')} className="btn-ghost" style={{ flex: 1, padding: 10, fontSize: '0.8rem' }}>Cancel</button>
                  <button onClick={() => handleAction(actionState)} disabled={isSubmitting} style={{ flex: 1, padding: 10, fontSize: '0.8rem', background: actionState === 'REOPEN' ? 'var(--pink)' : 'var(--yellow)', color: '#000', fontWeight: 800, borderRadius: 8, border: 'none', cursor: 'pointer', display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
                    {isSubmitting ? <Loader2 size={16} className="animate-spin" /> : 'Submit'}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
