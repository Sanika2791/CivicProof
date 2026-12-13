"use client"

import { X, MapPin, ShieldCheck, Clock, FileText, AlertTriangle, CheckCircle2, Camera, Receipt, History } from 'lucide-react'
import { formatDateIN, formatINR } from './types'

interface WorkOrderDossierDrawerProps {
  row: any | null
  onClose: () => void
  onOpenAsset?: (assetDbId: string) => void
}

export default function WorkOrderDossierDrawer({ row, onClose, onOpenAsset }: WorkOrderDossierDrawerProps) {
  if (!row) return null
  const d = row.dossier || {}
  const bd = d.costBreakdown

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 250,
        display: 'flex',
        justifyContent: 'flex-end',
        background: 'rgba(5, 3, 18, 0.72)',
        backdropFilter: 'blur(8px)',
      }}
      onClick={onClose}
    >
      <div
        onClick={e => e.stopPropagation()}
        style={{
          width: '100%',
          maxWidth: 780,
          height: '100%',
          background: '#0D1425',
          borderLeft: '1px solid rgba(53, 217, 197, 0.25)',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          boxShadow: '-24px 0 64px rgba(0,0,0,0.6)',
        }}
      >
        {/* Header */}
        <div
          style={{
            padding: '22px 26px',
            background: 'linear-gradient(135deg, rgba(138,111,245,0.12), rgba(53,217,197,0.06))',
            borderBottom: '1px solid rgba(255,255,255,0.06)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            flexShrink: 0,
          }}
        >
          <div>
            <p style={{ fontSize: '0.7rem', fontWeight: 700, color: 'var(--cyan)', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 4 }}>
              Complete Work Order Audit Dossier
            </p>
            <h2 style={{ fontSize: '1.3rem', fontWeight: 900, color: 'var(--text)' }}>
              {row.workOrderNumber} <span style={{ color: 'var(--text-subtle)', fontWeight: 500, fontSize: '0.95rem' }}>• {row.complaintNumber}</span>
            </h2>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginTop: 8, fontSize: '0.78rem', color: 'var(--text-muted)' }}>
              <span><MapPin size={12} style={{ display: 'inline', color: 'var(--purple)' }} /> {row.location} ({row.ward})</span>
              {row.assetId !== '—' && (
                <button
                  type="button"
                  onClick={() => row.assetDbId && onOpenAsset?.(row.assetDbId)}
                  style={{
                    background: 'rgba(53,217,197,0.1)',
                    border: '1px solid rgba(53,217,197,0.3)',
                    color: 'var(--cyan)',
                    padding: '2px 8px',
                    borderRadius: 6,
                    fontFamily: 'monospace',
                    fontSize: '0.74rem',
                    fontWeight: 700,
                    cursor: row.assetDbId && onOpenAsset ? 'pointer' : 'default',
                  }}
                >
                  Asset: {row.assetId}
                </button>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close work order dossier"
            style={{ padding: 8, borderRadius: 10, border: '1px solid rgba(255,255,255,0.1)', background: 'rgba(255,255,255,0.04)', color: 'var(--text-muted)', cursor: 'pointer' }}
          >
            <X size={18} />
          </button>
        </div>

        {/* Scrollable Content */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '24px 26px', display: 'flex', flexDirection: 'column', gap: 20 }}>
          {/* 1-5: Original Citizen Complaint & AI Classification / Severity */}
          <section style={{ background: '#171034', border: '1px solid rgba(255,255,255,0.07)', borderRadius: 14, padding: 18 }}>
            <h3 style={{ fontSize: '0.72rem', fontWeight: 800, color: 'var(--purple)', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 12 }}>
              1. Original Citizen Complaint & AI Risk Assessment
            </h3>
            <p style={{ fontSize: '0.88rem', color: 'var(--text)', lineHeight: 1.6, marginBottom: 12, fontStyle: 'italic' }}>
              &ldquo;{d.complaintDescription || 'No description recorded.'}&rdquo;
            </p>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 10, fontSize: '0.78rem' }}>
              <div style={{ background: 'rgba(13,20,37,0.7)', padding: 10, borderRadius: 8 }}>
                <span style={{ color: 'var(--text-subtle)', display: 'block', fontSize: '0.68rem' }}>AI Classification</span>
                <strong style={{ color: 'var(--text)' }}>{d.aiIssueType || row.issueType}</strong>
              </div>
              <div style={{ background: 'rgba(13,20,37,0.7)', padding: 10, borderRadius: 8 }}>
                <span style={{ color: 'var(--text-subtle)', display: 'block', fontSize: '0.68rem' }}>Severity & Risk Score</span>
                <strong style={{ color: (d.riskScore || 0) > 75 ? 'var(--pink)' : 'var(--yellow)' }}>
                  {d.riskLevel || 'Unscored'} {d.riskScore != null ? `(${d.riskScore}/100)` : ''}
                </strong>
              </div>
              <div style={{ background: 'rgba(13,20,37,0.7)', padding: 10, borderRadius: 8 }}>
                <span style={{ color: 'var(--text-subtle)', display: 'block', fontSize: '0.68rem' }}>Complaint GPS</span>
                <strong style={{ color: 'var(--cyan)', fontFamily: 'monospace' }}>
                  {d.complaintLat != null && d.complaintLng != null ? `${d.complaintLat.toFixed(5)}, ${d.complaintLng.toFixed(5)}` : 'Not captured'}
                </strong>
              </div>
              <div style={{ background: 'rgba(13,20,37,0.7)', padding: 10, borderRadius: 8 }}>
                <span style={{ color: 'var(--text-subtle)', display: 'block', fontSize: '0.68rem' }}>Reported On</span>
                <strong style={{ color: 'var(--text)' }}>{formatDateIN(d.complaintCreatedAt)}</strong>
              </div>
            </div>
            {d.riskExplanation && (
              <p style={{ marginTop: 10, fontSize: '0.78rem', color: 'var(--text-muted)', background: 'rgba(255,255,255,0.03)', padding: 10, borderRadius: 8 }}>
                {d.riskExplanation}
              </p>
            )}
          </section>

          {/* 6-10: Asset Summary, Department, Contractor & Financials */}
          <section style={{ background: '#171034', border: '1px solid rgba(255,255,255,0.07)', borderRadius: 14, padding: 18 }}>
            <h3 style={{ fontSize: '0.72rem', fontWeight: 800, color: 'var(--cyan)', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 12 }}>
              2. Assignment, Budget & Expenditure
            </h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 10, fontSize: '0.8rem', marginBottom: 12 }}>
              <div><span style={{ color: 'var(--text-subtle)', fontSize: '0.7rem', display: 'block' }}>Department</span><strong>{row.departmentName}</strong></div>
              <div><span style={{ color: 'var(--text-subtle)', fontSize: '0.7rem', display: 'block' }}>Assigned Contractor</span><strong>{row.contractorName}</strong></div>
              <div><span style={{ color: 'var(--text-subtle)', fontSize: '0.7rem', display: 'block' }}>Approved Budget</span><strong style={{ color: 'var(--text)' }}>{formatINR(row.approvedCost)}</strong></div>
              <div>
                <span style={{ color: 'var(--text-subtle)', fontSize: '0.7rem', display: 'block' }}>Actual Expenditure</span>
                <strong style={{ color: row.costDiff && row.costDiff > 0 ? 'var(--pink)' : 'var(--cyan)' }}>
                  {formatINR(row.actualCost)} {row.costVariancePct !== null ? `(${row.costVariancePct > 0 ? '+' : ''}${row.costVariancePct}%)` : ''}
                </strong>
              </div>
              <div><span style={{ color: 'var(--text-subtle)', fontSize: '0.7rem', display: 'block' }}>Planned Intervention</span><strong>{d.plannedIntervention || d.repairScope || '—'}</strong></div>
              <div><span style={{ color: 'var(--text-subtle)', fontSize: '0.7rem', display: 'block' }}>Submission Timestamp</span><strong>{d.submittedAt ? new Date(d.submittedAt).toLocaleString('en-IN') : 'Pending'}</strong></div>
            </div>

            {bd && (
              <div style={{ padding: 12, borderRadius: 10, background: 'rgba(13,20,37,0.75)', border: '1px solid rgba(255,255,255,0.06)' }}>
                <p style={{ fontSize: '0.7rem', fontWeight: 700, color: 'var(--yellow)', textTransform: 'uppercase', marginBottom: 8 }}>Cost Breakdown</p>
                {bd.hasItemized ? (
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8, fontSize: '0.78rem' }}>
                    <span>Material: <strong>{formatINR(bd.materialCost)}</strong></span>
                    <span>Labour: <strong>{formatINR(bd.labourCost)}</strong></span>
                    <span>Equipment: <strong>{formatINR(bd.equipmentCost)}</strong></span>
                    <span>Transport: <strong>{formatINR(bd.transportationCost)}</strong></span>
                    <span>Other: <strong>{formatINR(bd.otherExpenses)}</strong></span>
                    <span>Total: <strong style={{ color: 'var(--cyan)' }}>{formatINR(bd.totalActualCost)}</strong></span>
                  </div>
                ) : (
                  <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                    Itemized Material / Labour / Equipment breakdown not recorded. Total submitted actual cost: <strong style={{ color: 'var(--cyan)' }}>{formatINR(bd.totalActualCost)}</strong>.
                  </p>
                )}
              </div>
            )}

            {d.assetSummary && (
              <div style={{ marginTop: 12, padding: 10, borderRadius: 10, background: 'rgba(53,217,197,0.06)', border: '1px solid rgba(53,217,197,0.2)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.78rem' }}>
                <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <History size={14} style={{ color: 'var(--cyan)' }} />
                  Asset Memory ({d.assetSummary.assetId}): {d.assetSummary.historyCount} repairs, {d.assetSummary.failureCount} failures, {formatINR(d.assetSummary.totalSpend)} total spend
                </span>
                {onOpenAsset && (
                  <button type="button" onClick={() => onOpenAsset(d.assetSummary.id)} style={{ background: 'none', border: 'none', color: 'var(--cyan)', fontWeight: 700, cursor: 'pointer' }}>
                    Open Asset →
                  </button>
                )}
              </div>
            )}
          </section>

          {/* 11-14: Before & After Photos, Repair GPS & Receipts */}
          <section style={{ background: '#171034', border: '1px solid rgba(255,255,255,0.07)', borderRadius: 14, padding: 18 }}>
            <h3 style={{ fontSize: '0.72rem', fontWeight: 800, color: 'var(--yellow)', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 12 }}>
              3. Visual Evidence, Repair GPS & Uploaded Receipts
            </h3>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 12 }}>
              <div>
                <p style={{ fontSize: '0.68rem', color: 'var(--text-subtle)', marginBottom: 6 }}>BEFORE (COMPLAINT PHOTO)</p>
                <div style={{ height: 150, borderRadius: 10, overflow: 'hidden', background: '#0D1425', border: '1px solid rgba(255,255,255,0.08)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  {d.complaintPhotoUrl ? <img src={d.complaintPhotoUrl} alt="Before" style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : <span style={{ color: 'var(--text-subtle)', fontSize: '0.8rem' }}><Camera size={14} style={{ display: 'inline' }} /> No complaint photo</span>}
                </div>
              </div>
              <div>
                <p style={{ fontSize: '0.68rem', color: 'var(--text-subtle)', marginBottom: 6 }}>AFTER (CONTRACTOR REPAIR)</p>
                <div style={{ height: 150, borderRadius: 10, overflow: 'hidden', background: '#0D1425', border: '1px solid rgba(53,217,197,0.25)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  {d.repairPhotoUrl ? <img src={d.repairPhotoUrl} alt="After" style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : <span style={{ color: 'var(--text-subtle)', fontSize: '0.8rem' }}><Camera size={14} style={{ display: 'inline' }} /> Pending repair photo</span>}
                </div>
              </div>
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 14, fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: 10 }}>
              <span>Repair GPS: <strong style={{ color: 'var(--cyan)', fontFamily: 'monospace' }}>{d.repairLat != null && d.repairLng != null ? `${d.repairLat.toFixed(5)}, ${d.repairLng.toFixed(5)}` : 'Not recorded'}</strong></span>
              {d.actualInterventionDescription && <span>Actual Work: <strong style={{ color: 'var(--text)' }}>{d.actualInterventionDescription}</strong></span>}
            </div>
            <div>
              <p style={{ fontSize: '0.7rem', color: 'var(--text-subtle)', marginBottom: 6 }}>Uploaded Receipts ({d.receipts?.length || 0})</p>
              {d.receipts && d.receipts.length > 0 ? (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                  {d.receipts.map((r: any, idx: number) => (
                    <a
                      key={r.id}
                      href={r.fileUrl}
                      target="_blank"
                      rel="noreferrer"
                      style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '6px 10px', borderRadius: 8, background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.1)', color: 'var(--cyan)', fontSize: '0.76rem', textDecoration: 'none' }}
                    >
                      <Receipt size={13} /> Receipt #{idx + 1}
                    </a>
                  ))}
                </div>
              ) : (
                <span style={{ fontSize: '0.78rem', color: 'var(--text-subtle)' }}>No receipts uploaded.</span>
              )}
            </div>
          </section>

          {/* 15-18: Verification Result, Integrity Score, Warranty, Recurrence */}
          <section style={{ background: '#171034', border: '1px solid rgba(255,255,255,0.07)', borderRadius: 14, padding: 18 }}>
            <h3 style={{ fontSize: '0.72rem', fontWeight: 800, color: 'var(--green)', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 12 }}>
              4. Municipal Verification, Integrity Score, Warranty & Recurrence
            </h3>
            {d.verification ? (
              <div style={{ marginBottom: 14, padding: 12, borderRadius: 10, background: 'rgba(53,208,127,0.06)', border: '1px solid rgba(53,208,127,0.22)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                  <span style={{ fontWeight: 800, color: d.verification.decision === 'APPROVE' ? 'var(--green)' : 'var(--pink)', display: 'flex', alignItems: 'center', gap: 6 }}>
                    <ShieldCheck size={15} /> Decision: {d.verification.decision}
                  </span>
                  <span style={{ fontSize: '1rem', fontWeight: 900, color: 'var(--cyan)' }}>
                    Integrity: {d.verification.integrityScore}/100
                  </span>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8, fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                  <span>Visual: <strong>{d.verification.visualScore}%</strong></span>
                  <span>GPS: <strong>{d.verification.gpsScore}%</strong></span>
                  <span>Timestamp: <strong>{d.verification.timestampScore}%</strong></span>
                  <span>Evidence: <strong>{d.verification.evidenceScore}%</strong></span>
                  <span>Cost: <strong>{d.verification.costScore}%</strong></span>
                  <span>Verified: <strong>{formatDateIN(d.verification.verifiedAt)}</strong></span>
                </div>
                {d.verification.reason && <p style={{ fontSize: '0.78rem', color: 'var(--text)', marginTop: 8 }}>Note: {d.verification.reason}</p>}
              </div>
            ) : (
              <p style={{ fontSize: '0.8rem', color: 'var(--text-subtle)', marginBottom: 12 }}>Not yet verified by municipal officer.</p>
            )}

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <div style={{ padding: 10, borderRadius: 10, background: 'rgba(13,20,37,0.7)', border: '1px solid rgba(255,255,255,0.06)' }}>
                <p style={{ fontSize: '0.68rem', color: 'var(--text-subtle)', marginBottom: 4 }}>CIVIC WARRANTY</p>
                {d.warranty ? (
                  <>
                    <p style={{ fontSize: '0.8rem', fontWeight: 700, color: d.warranty.status === 'FAILED' ? 'var(--pink)' : 'var(--green)' }}>
                      {d.warranty.status} ({formatDateIN(d.warranty.startDate)} → {formatDateIN(d.warranty.endDate)})
                    </p>
                    {d.warranty.contractorExplanation && (
                      <p style={{ fontSize: '0.75rem', color: 'var(--yellow)', marginTop: 6 }}>
                        Contractor Explanation: &ldquo;{d.warranty.contractorExplanation}&rdquo;
                      </p>
                    )}
                  </>
                ) : (
                  <p style={{ fontSize: '0.8rem', color: 'var(--text-subtle)' }}>No warranty activated</p>
                )}
              </div>
              <div style={{ padding: 10, borderRadius: 10, background: 'rgba(13,20,37,0.7)', border: '1px solid rgba(255,255,255,0.06)' }}>
                <p style={{ fontSize: '0.68rem', color: 'var(--text-subtle)', marginBottom: 4 }}>RECURRENCE HISTORY</p>
                {d.recurrences && d.recurrences.length > 0 ? (
                  d.recurrences.map((r: any) => (
                    <p key={r.id} style={{ fontSize: '0.78rem', color: r.status === 'CONFIRMED' ? 'var(--pink)' : 'var(--yellow)', fontWeight: 700 }}>
                      <AlertTriangle size={12} style={{ display: 'inline' }} /> {r.status} ({Math.round(r.similarityScore)}% match, {r.distanceMeters}m)
                    </p>
                  ))
                ) : (
                  <p style={{ fontSize: '0.8rem', color: 'var(--text-subtle)' }}>No recurrence recorded during observed period</p>
                )}
              </div>
            </div>
          </section>

          {/* 19: Complete Status Timeline */}
          <section style={{ background: '#171034', border: '1px solid rgba(255,255,255,0.07)', borderRadius: 14, padding: 18 }}>
            <h3 style={{ fontSize: '0.72rem', fontWeight: 800, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 12 }}>
              5. Complete Status & Audit Timeline
            </h3>
            {d.timeline && d.timeline.length > 0 ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {d.timeline.map((ev: any) => (
                  <div key={ev.id} style={{ display: 'flex', gap: 10, alignItems: 'flex-start', paddingBottom: 8, borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
                    <CheckCircle2 size={14} style={{ color: 'var(--cyan)', marginTop: 3, flexShrink: 0 }} />
                    <div>
                      <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                        <span style={{ fontSize: '0.76rem', fontWeight: 800, color: 'var(--text)' }}>{ev.status}</span>
                        <span style={{ fontSize: '0.7rem', color: 'var(--text-subtle)' }}>{new Date(ev.createdAt).toLocaleString('en-IN')}</span>
                      </div>
                      {ev.note && <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: 2 }}>{ev.note}</p>}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p style={{ fontSize: '0.8rem', color: 'var(--text-subtle)' }}>
                <Clock size={13} style={{ display: 'inline' }} /> Created {formatDateIN(row.workStartDate)}.
              </p>
            )}
          </section>
        </div>
      </div>
    </div>
  )
}
