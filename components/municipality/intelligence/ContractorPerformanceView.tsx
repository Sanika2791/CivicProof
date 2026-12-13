"use client"

import { useEffect, useState } from 'react'
import { Loader2, ShieldAlert, Eye } from 'lucide-react'
import { buildFilterQueryString, GlobalFilterState } from './types'
import ContractorDetailDrawer from './ContractorDetailDrawer'

export default function ContractorPerformanceView({ filters }: { filters: GlobalFilterState }) {
  const [data, setData] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [selectedContractor, setSelectedContractor] = useState<any>(null)

  useEffect(() => {
    let active = true
    setLoading(true)
    const qs = buildFilterQueryString(filters)
    fetch(`/api/municipality/contractors?${qs}`)
      .then(r => r.json())
      .then(json => {
        if (active) setData(json)
      })
      .catch(console.error)
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [filters])

  if (loading) {
    return (
      <div style={{ padding: 64, textAlign: 'center', color: 'var(--text-muted)' }}>
        <Loader2 size={22} style={{ display: 'inline', animation: 'spin 1s linear infinite', marginRight: 8 }} />
        Loading Contractor Performance & Accountability...
      </div>
    )
  }

  if (!data?.summary) return null
  const s = data.summary
  const list = data.contractors || []

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
      {/* Human Oversight & Fairness Notice */}
      <div style={{ padding: '12px 16px', borderRadius: 12, background: 'rgba(138,111,245,0.08)', border: '1px solid rgba(138,111,245,0.25)', display: 'flex', alignItems: 'center', gap: 10, fontSize: '0.8rem', color: 'var(--text-muted)' }}>
        <ShieldAlert size={17} style={{ color: 'var(--purple)', flexShrink: 0 }} />
        <span>
          Contractor evaluation incorporates work categories and complexity risk context. AI never automatically blacklists, suspends, or penalises contractors — all contractual decisions remain strictly under municipal authority.
        </span>
      </div>

      {/* 7A. Contractor KPI Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 14 }}>
        {[
          { label: 'Registered Contractors', value: s.registeredContractors, color: 'var(--text)' },
          { label: 'Active Contractors', value: s.activeContractors, color: 'var(--cyan)' },
          { label: 'Assigned Work Orders', value: s.totalAssignedWorkOrders, color: 'var(--purple)' },
          { label: 'Completed Work Orders', value: s.completedWorkOrders, color: 'var(--yellow)' },
          { label: 'Overdue Work Orders', value: s.overdueWorkOrders, color: s.overdueWorkOrders > 0 ? 'var(--pink)' : 'var(--green)' },
          { label: 'Warranty Failures', value: s.warrantyFailures, color: s.warrantyFailures > 0 ? 'var(--pink)' : 'var(--green)' },
          { label: 'Verified Durable Repairs', value: s.verifiedDurableRepairs, color: 'var(--green)' },
        ].map(c => (
          <div key={c.label} style={{ background: '#0D1425', border: '1px solid rgba(255,255,255,0.07)', borderRadius: 14, padding: '16px 18px' }}>
            <p style={{ fontSize: '0.7rem', fontWeight: 700, color: 'var(--text-muted)', marginBottom: 6 }}>{c.label}</p>
            <p style={{ fontSize: '1.6rem', fontWeight: 900, color: c.color }}>{c.value}</p>
          </div>
        ))}
      </div>

      {/* 7B. Contractor Comparison Table */}
      <div style={{ background: '#0D1425', border: '1px solid rgba(255,255,255,0.07)', borderRadius: 16, overflow: 'hidden' }}>
        <div style={{ padding: '16px 20px', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
          <h3 style={{ fontSize: '0.92rem', fontWeight: 800, color: 'var(--text)' }}>Contractor Accountability & Performance Matrix (Period + Baseline)</h3>
        </div>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.8rem' }}>
            <thead>
              <tr style={{ background: 'rgba(23,16,52,0.85)' }}>
                {[
                  'Contractor Name',
                  'Assigned WOs',
                  'Completed Jobs',
                  'On-Time Rate',
                  'Verified Rate',
                  'Durable Rate',
                  'Recurrence Rate',
                  'Avg Cost Variance',
                  'Evidence Compliance',
                  'Status',
                  'Detail',
                ].map(h => (
                  <th key={h} style={{ padding: '11px 12px', textAlign: 'left', fontSize: '0.67rem', fontWeight: 800, color: 'var(--text-subtle)', textTransform: 'uppercase', borderBottom: '1px solid rgba(255,255,255,0.06)', whiteSpace: 'nowrap' }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {list.map((c: any) => {
                const pm = c.periodMetrics
                const base = c.profileBaseline
                return (
                  <tr
                    key={c.id}
                    onClick={() => setSelectedContractor(c)}
                    style={{ borderBottom: '1px solid rgba(255,255,255,0.04)', cursor: 'pointer' }}
                    onMouseEnter={e => (e.currentTarget.style.background = 'rgba(255,201,40,0.04)')}
                    onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}
                  >
                    <td style={{ padding: '12px' }}>
                      <div style={{ fontWeight: 800, color: 'var(--text)' }}>{c.orgName}</div>
                      <div style={{ fontSize: '0.7rem', color: 'var(--text-subtle)', fontFamily: 'monospace' }}>
                        {c.contractorId} • Baseline: {base.jobsCompleted} jobs {pm.avgComplexityRisk != null ? `• Avg Risk ${pm.avgComplexityRisk}/100` : ''}
                      </div>
                    </td>
                    <td style={{ padding: '12px', fontWeight: 700 }}>{pm.assignedWorkOrders}</td>
                    <td style={{ padding: '12px', fontWeight: 700 }}>{pm.completedJobs}</td>
                    <td style={{ padding: '12px', fontWeight: 700, color: 'var(--cyan)' }}>{pm.onTimeRate !== null ? `${pm.onTimeRate}%` : '—'}</td>
                    <td style={{ padding: '12px', fontWeight: 700, color: 'var(--green)' }}>{pm.verifiedRate !== null ? `${pm.verifiedRate}%` : '—'}</td>
                    <td style={{ padding: '12px', fontWeight: 700, color: 'var(--purple)' }}>
                      {pm.durableRate !== null ? `${pm.durableRate}%` : pm.activeWarranties > 0 ? 'Observing' : '—'}
                    </td>
                    <td style={{ padding: '12px', fontWeight: 700, color: (pm.recurrenceRate || 0) > 0 ? 'var(--pink)' : 'var(--text-muted)' }}>
                      {pm.recurrenceRate !== null ? `${pm.recurrenceRate}%` : '—'}
                    </td>
                    <td style={{ padding: '12px', fontWeight: 700, color: (pm.avgCostVariancePct || 0) > 0 ? 'var(--pink)' : 'var(--cyan)' }}>
                      {pm.avgCostVariancePct !== null ? `${pm.avgCostVariancePct > 0 ? '+' : ''}${pm.avgCostVariancePct}%` : base.avgCostVariance || '—'}
                    </td>
                    <td style={{ padding: '12px', fontWeight: 700 }}>
                      {pm.evidenceCompliancePct !== null ? `${pm.evidenceCompliancePct}%` : base.evidenceCompliance || '—'}
                    </td>
                    <td style={{ padding: '12px' }}>
                      <span
                        style={{
                          padding: '3px 9px',
                          borderRadius: 100,
                          fontSize: '0.68rem',
                          fontWeight: 800,
                          background: c.currentStatus === 'GOOD' ? 'rgba(53,208,127,0.14)' : c.currentStatus === 'WATCH' ? 'rgba(255,201,40,0.14)' : 'rgba(255,79,163,0.16)',
                          color: c.currentStatus === 'GOOD' ? 'var(--green)' : c.currentStatus === 'WATCH' ? 'var(--yellow)' : 'var(--pink)',
                        }}
                      >
                        {c.currentStatus}
                      </span>
                    </td>
                    <td style={{ padding: '12px' }}>
                      <button type="button" onClick={e => { e.stopPropagation(); setSelectedContractor(c) }} style={{ display: 'inline-flex', alignItems: 'center', gap: 4, padding: '5px 10px', borderRadius: 7, background: 'rgba(255,201,40,0.12)', border: '1px solid rgba(255,201,40,0.35)', color: 'var(--yellow)', fontSize: '0.73rem', fontWeight: 700, cursor: 'pointer' }}>
                        <Eye size={13} /> Profile
                      </button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>

      <ContractorDetailDrawer contractor={selectedContractor} onClose={() => setSelectedContractor(null)} />
    </div>
  )
}
