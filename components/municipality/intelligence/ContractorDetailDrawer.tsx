"use client"

import { X, ShieldAlert, CheckCircle2, AlertTriangle } from 'lucide-react'
import { formatDateIN, formatINR } from './types'

export default function ContractorDetailDrawer({ contractor, onClose }: { contractor: any | null; onClose: () => void }) {
  if (!contractor) return null
  const pm = contractor.periodMetrics || {}
  const base = contractor.profileBaseline || {}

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
          maxWidth: 740,
          height: '100%',
          background: '#0D1425',
          borderLeft: '1px solid rgba(255,201,40,0.3)',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
        }}
      >
        <div style={{ padding: '22px 26px', background: 'linear-gradient(135deg, rgba(255,201,40,0.1), rgba(138,111,245,0.08))', borderBottom: '1px solid rgba(255,255,255,0.06)', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <div>
            <p style={{ fontSize: '0.7rem', fontWeight: 700, color: 'var(--yellow)', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
              Contractor Performance Profile
            </p>
            <h2 style={{ fontSize: '1.3rem', fontWeight: 900, color: 'var(--text)', marginTop: 4 }}>{contractor.orgName}</h2>
            <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', fontFamily: 'monospace' }}>
              {contractor.contractorId} • Status: {contractor.currentStatus} • Score: {contractor.performanceScore}/100
            </p>
          </div>
          <button type="button" onClick={onClose} style={{ padding: 8, borderRadius: 10, border: '1px solid rgba(255,255,255,0.1)', background: 'rgba(255,255,255,0.04)', color: 'var(--text-muted)', cursor: 'pointer' }}>
            <X size={18} />
          </button>
        </div>

        <div style={{ flex: 1, overflowY: 'auto', padding: '22px 26px', display: 'flex', flexDirection: 'column', gap: 18 }}>
          {/* Governance notice */}
          <div style={{ padding: '10px 14px', borderRadius: 10, background: 'rgba(138,111,245,0.08)', border: '1px solid rgba(138,111,245,0.25)', fontSize: '0.78rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 8 }}>
            <ShieldAlert size={16} style={{ color: 'var(--purple)', flexShrink: 0 }} />
            <span>
              Fairness & Human Oversight: Performance metrics are contextualized by repair category and risk complexity ({pm.avgComplexityRisk != null ? `avg risk ${pm.avgComplexityRisk}/100` : 'no period complexity score'}). Contractual penalties or suspensions remain strictly under municipal officer authority.
            </span>
          </div>

          {/* Period Financials & Quality */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(145px, 1fr))', gap: 10 }}>
            {[
              { label: 'Period Assigned WOs', value: pm.assignedWorkOrders ?? 0, color: 'var(--text)' },
              { label: 'Period Approved Spend', value: formatINR(pm.totalApproved), color: 'var(--cyan)' },
              { label: 'Period Actual Spend', value: formatINR(pm.totalActual), color: 'var(--yellow)' },
              { label: 'Avg Cost / Repair', value: formatINR(pm.avgCostPerRepair), color: 'var(--purple)' },
              { label: 'Evidence Compliance', value: pm.evidenceCompliancePct != null ? `${pm.evidenceCompliancePct}%` : base.evidenceCompliance || '—', color: 'var(--green)' },
              { label: 'Warranty Failures', value: pm.warrantyFailures ?? 0, color: (pm.warrantyFailures || 0) > 0 ? 'var(--pink)' : 'var(--green)' },
            ].map(m => (
              <div key={m.label} style={{ background: '#171034', borderRadius: 10, padding: 12, border: '1px solid rgba(255,255,255,0.06)' }}>
                <p style={{ fontSize: '0.66rem', color: 'var(--text-subtle)', textTransform: 'uppercase' }}>{m.label}</p>
                <p style={{ fontSize: '1.1rem', fontWeight: 900, color: m.color, marginTop: 4 }}>{m.value}</p>
              </div>
            ))}
          </div>

          {/* Categories & Ward distribution */}
          <div style={{ background: '#171034', borderRadius: 12, padding: 16, border: '1px solid rgba(255,255,255,0.06)', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <div>
              <p style={{ fontSize: '0.7rem', color: 'var(--text-subtle)', textTransform: 'uppercase', marginBottom: 6 }}>Issue Categories Handled (Period)</p>
              <p style={{ fontSize: '0.82rem', color: 'var(--text)' }}>{pm.categoriesHandled?.join(', ') || 'None in selected period'}</p>
            </div>
            <div>
              <p style={{ fontSize: '0.7rem', color: 'var(--text-subtle)', textTransform: 'uppercase', marginBottom: 6 }}>Ward Distribution (Period)</p>
              <p style={{ fontSize: '0.82rem', color: 'var(--text)' }}>
                {pm.wardDistribution?.length > 0 ? pm.wardDistribution.map((w: any) => `${w.ward} (${w.count})`).join(', ') : 'None in selected period'}
              </p>
            </div>
          </div>

          {/* Historical Baseline */}
          <div style={{ background: '#171034', borderRadius: 12, padding: 16, border: '1px solid rgba(255,255,255,0.06)' }}>
            <p style={{ fontSize: '0.7rem', color: 'var(--cyan)', textTransform: 'uppercase', fontWeight: 800, marginBottom: 10 }}>Historical Contractor Baseline</p>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 10, fontSize: '0.78rem' }}>
              <div><span style={{ color: 'var(--text-subtle)', display: 'block' }}>Jobs Completed</span><strong>{base.jobsCompleted}</strong></div>
              <div><span style={{ color: 'var(--text-subtle)', display: 'block' }}>Durable Repairs</span><strong>{base.durableRepairs}</strong></div>
              <div><span style={{ color: 'var(--text-subtle)', display: 'block' }}>Repeat Failures</span><strong style={{ color: 'var(--pink)' }}>{base.repeatFailures}</strong></div>
              <div><span style={{ color: 'var(--text-subtle)', display: 'block' }}>Durability (Act/Exp)</span><strong>{base.actualAvgDurability}d / {base.expectedAvgDurability}d</strong></div>
            </div>
          </div>

          {/* Work Order History */}
          <div style={{ background: '#171034', borderRadius: 12, padding: 16, border: '1px solid rgba(255,255,255,0.06)' }}>
            <h3 style={{ fontSize: '0.74rem', fontWeight: 800, color: 'var(--yellow)', textTransform: 'uppercase', marginBottom: 12 }}>
              Work Order History ({contractor.workOrders?.length || 0})
            </h3>
            {contractor.workOrders?.length > 0 ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {contractor.workOrders.map((w: any) => (
                  <div key={w.id} style={{ padding: 12, borderRadius: 10, background: 'rgba(13,20,37,0.75)', border: '1px solid rgba(255,255,255,0.06)' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                      <strong style={{ fontFamily: 'monospace', color: 'var(--yellow)', fontSize: '0.84rem' }}>{w.workOrderNumber} ({w.assetId})</strong>
                      <span style={{ fontSize: '0.74rem', fontWeight: 700, color: w.verificationDecision === 'APPROVE' ? 'var(--green)' : w.status === 'WARRANTY_FAILURE' ? 'var(--pink)' : 'var(--cyan)' }}>
                        {w.status}
                      </span>
                    </div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                      <span>{w.issueType} • {w.ward}</span>
                      <span>Approved: {formatINR(w.approvedCost)}</span>
                      <span>Actual: {formatINR(w.actualCost)}</span>
                      <span>Receipts: {w.receiptCount}</span>
                      <span>GPS: {w.hasGps ? <CheckCircle2 size={11} style={{ display: 'inline', color: 'var(--green)' }} /> : <AlertTriangle size={11} style={{ display: 'inline', color: 'var(--yellow)' }} />}</span>
                      <span>Due: {formatDateIN(w.deadline)}</span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p style={{ fontSize: '0.8rem', color: 'var(--text-subtle)' }}>No work orders in the selected period.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
