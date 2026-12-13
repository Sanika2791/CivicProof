"use client"

import { useEffect, useState } from 'react'
import { AlertTriangle, CheckCircle2, Info, Loader2, ShieldAlert } from 'lucide-react'
import { buildFilterQueryString, formatINR, GlobalFilterState } from './types'
import { GroupedBarChart, HorizontalBarList } from './Charts'

export default function FinancialAnalyticsView({ filters }: { filters: GlobalFilterState }) {
  const [data, setData] = useState<any>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true
    setLoading(true)
    const qs = buildFilterQueryString(filters)
    fetch(`/api/municipality/financial?${qs}`)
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
        Calculating Municipal Expenditure Intelligence...
      </div>
    )
  }

  if (!data?.summary) return null
  const s = data.summary
  const b = data.breakdowns || {}
  const alerts = data.alerts || []
  const comparisons = data.workOrderComparisons || []

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
      {/* Section 5A + 5B + 5C + 5D Summary Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 14 }}>
        {[
          { label: 'Total Approved Budget', value: formatINR(s.totalApprovedBudget), sub: 'Approved work-order ceilings', color: 'var(--text)' },
          { label: 'Submitted Actual Spend', value: formatINR(s.totalSubmittedExpenditure), sub: `${s.completedRepairJobs} submitted jobs`, color: 'var(--yellow)' },
          { label: 'Verified Actual Expenditure', value: formatINR(s.verifiedActualExpenditure), sub: `${s.verifiedRepairJobs} verified jobs (${s.budgetUtilisationPct ?? 0}% utilised)`, color: 'var(--green)' },
          { label: 'Unverified Submitted Spend', value: formatINR(s.unverifiedSubmittedExpenditure), sub: 'Never treated as verified automatically', color: 'var(--pink)' },
          { label: 'Outstanding Commitments', value: formatINR(s.outstandingCommitments), sub: 'Approved on unverified WOs', color: 'var(--purple)' },
          { label: 'Remaining Approved Budget', value: formatINR(s.remainingBudget), sub: 'Approved minus submitted actuals', color: 'var(--cyan)' },
          { label: 'Avg Cost per Verified Repair', value: formatINR(s.avgCostPerRepairJob), sub: 'Verified spend / verified jobs', color: 'var(--cyan)' },
          { label: 'Avg Cost per Unique Asset', value: formatINR(s.avgCostPerUniqueAsset), sub: `${s.uniqueAssetsCount} unique asset(s) verified`, color: 'var(--purple)' },
        ].map(c => (
          <div key={c.label} style={{ background: '#0D1425', border: '1px solid rgba(255,255,255,0.07)', borderRadius: 14, padding: '16px 18px' }}>
            <p style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-muted)', marginBottom: 6 }}>{c.label}</p>
            <p style={{ fontSize: '1.55rem', fontWeight: 900, color: c.color }}>{c.value}</p>
            <p style={{ fontSize: '0.7rem', color: 'var(--text-subtle)', marginTop: 4 }}>{c.sub}</p>
          </div>
        ))}
      </div>

      {/* Cost per Durable Repair highlight (5D) */}
      <div
        style={{
          background: '#0D1425',
          border: '1px solid rgba(53,217,197,0.22)',
          borderRadius: 14,
          padding: '16px 20px',
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 12,
        }}
      >
        <div>
          <p style={{ fontSize: '0.72rem', fontWeight: 800, color: 'var(--cyan)', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
            Cost per Durable Repair Outcome
          </p>
          <p style={{ fontSize: '1.4rem', fontWeight: 900, color: 'var(--text)', marginTop: 4 }}>
            {s.costPerDurableRepair !== null ? formatINR(s.costPerDurableRepair) : 'Pending Completed Warranty Windows'}
          </p>
          <p style={{ fontSize: '0.76rem', color: 'var(--text-muted)', marginTop: 2 }}>
            Eligible completed observation outcomes: <strong>{s.durableRepairCount}</strong> • Active observation warranties excluded: <strong>{s.activeObservationCount}</strong> (repairs under active warranty are not prematurely classified as durable).
          </p>
        </div>
        <span style={{ padding: '6px 12px', borderRadius: 8, background: 'rgba(53,217,197,0.1)', border: '1px solid rgba(53,217,197,0.25)', color: 'var(--cyan)', fontSize: '0.75rem', fontWeight: 700 }}>
          Committed Utilisation: {s.committedUtilisationPct ?? 0}%
        </span>
      </div>

      {/* Breakdown Charts (5F) */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(420px, 1fr))', gap: 20 }}>
        <div style={{ background: '#0D1425', border: '1px solid rgba(255,255,255,0.07)', borderRadius: 16, padding: 20 }}>
          <h3 style={{ fontSize: '0.9rem', fontWeight: 800, color: 'var(--text)', marginBottom: 14 }}>1. Expenditure by Ward (₹)</h3>
          <GroupedBarChart
            data={b.byWard || []}
            xKey="ward"
            valuePrefix="₹"
            series={[
              { key: 'approved', label: 'Approved', color: '#8A6FF5' },
              { key: 'submitted', label: 'Submitted', color: '#FFC928' },
              { key: 'verified', label: 'Verified', color: '#35D07F' },
            ]}
          />
        </div>

        <div style={{ background: '#0D1425', border: '1px solid rgba(255,255,255,0.07)', borderRadius: 16, padding: 20 }}>
          <h3 style={{ fontSize: '0.9rem', fontWeight: 800, color: 'var(--text)', marginBottom: 14 }}>2. Expenditure by Issue Category (₹)</h3>
          <GroupedBarChart
            data={b.byCategory || []}
            xKey="category"
            valuePrefix="₹"
            series={[
              { key: 'approved', label: 'Approved', color: '#8A6FF5' },
              { key: 'submitted', label: 'Submitted', color: '#FFC928' },
              { key: 'verified', label: 'Verified', color: '#35D07F' },
            ]}
          />
        </div>

        <div style={{ background: '#0D1425', border: '1px solid rgba(255,255,255,0.07)', borderRadius: 16, padding: 20 }}>
          <h3 style={{ fontSize: '0.9rem', fontWeight: 800, color: 'var(--text)', marginBottom: 14 }}>3. Expenditure by Contractor (₹)</h3>
          <GroupedBarChart
            data={b.byContractor || []}
            xKey="contractorName"
            valuePrefix="₹"
            series={[
              { key: 'approved', label: 'Approved', color: '#8A6FF5' },
              { key: 'submitted', label: 'Submitted', color: '#FFC928' },
              { key: 'verified', label: 'Verified', color: '#35D07F' },
            ]}
          />
        </div>

        <div style={{ background: '#0D1425', border: '1px solid rgba(255,255,255,0.07)', borderRadius: 16, padding: 20 }}>
          <h3 style={{ fontSize: '0.9rem', fontWeight: 800, color: 'var(--text)', marginBottom: 14 }}>4. Monthly Expenditure (Approved vs Submitted vs Verified)</h3>
          <GroupedBarChart
            data={b.monthly || []}
            xKey="label"
            valuePrefix="₹"
            series={[
              { key: 'approved', label: 'Approved', color: '#8A6FF5' },
              { key: 'submitted', label: 'Submitted', color: '#FFC928' },
              { key: 'verified', label: 'Verified', color: '#35D07F' },
            ]}
          />
        </div>

        <div style={{ background: '#0D1425', border: '1px solid rgba(255,255,255,0.07)', borderRadius: 16, padding: 20 }}>
          <h3 style={{ fontSize: '0.9rem', fontWeight: 800, color: 'var(--text)', marginBottom: 14 }}>5. Top 10 Highest-Spending Assets</h3>
          <HorizontalBarList items={b.top10Assets || []} labelKey="assetId" valueKey="totalSpend" valuePrefix="₹" color="var(--pink)" />
        </div>

        <div style={{ background: '#0D1425', border: '1px solid rgba(255,255,255,0.07)', borderRadius: 16, padding: 20 }}>
          <h3 style={{ fontSize: '0.9rem', fontWeight: 800, color: 'var(--text)', marginBottom: 14 }}>6. Top 10 Highest-Cost Repair Jobs</h3>
          <HorizontalBarList
            items={(b.top10Jobs || []).map((j: any) => ({
              label: `${j.workOrderNumber} (${j.assetId})`,
              cost: j.submittedActualCost ?? j.approvedCost,
            }))}
            labelKey="label"
            valueKey="cost"
            valuePrefix="₹"
            color="var(--yellow)"
          />
        </div>
      </div>

      {/* Approved vs Actual Cost Comparison & Itemized Breakdown Table (5E & 5G) */}
      <div style={{ background: '#0D1425', border: '1px solid rgba(255,255,255,0.07)', borderRadius: 16, overflow: 'hidden' }}>
        <div style={{ padding: '16px 20px', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
          <h3 style={{ fontSize: '0.92rem', fontWeight: 800, color: 'var(--text)' }}>Approved vs Actual Cost & Itemized Breakdown per Work Order</h3>
        </div>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.8rem' }}>
            <thead>
              <tr style={{ background: 'rgba(23,16,52,0.85)' }}>
                {['Work Order', 'Asset / Ward', 'Contractor', 'Approved', 'Submitted Actual', 'Verified Actual', 'Cost Diff', 'Variance %', 'Itemized Breakdown'].map(h => (
                  <th key={h} style={{ padding: '11px 12px', textAlign: 'left', fontSize: '0.68rem', fontWeight: 800, color: 'var(--text-subtle)', textTransform: 'uppercase', borderBottom: '1px solid rgba(255,255,255,0.06)', whiteSpace: 'nowrap' }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {comparisons.length === 0 ? (
                <tr><td colSpan={9} style={{ padding: 40, textAlign: 'center', color: 'var(--text-subtle)' }}>No records available for the selected filters.</td></tr>
              ) : comparisons.map((row: any) => (
                <tr key={row.id} style={{ borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
                  <td style={{ padding: '11px 12px', fontFamily: 'monospace', fontWeight: 800, color: 'var(--yellow)' }}>{row.workOrderNumber}</td>
                  <td style={{ padding: '11px 12px', color: 'var(--text-muted)' }}>{row.assetId} • {row.ward}</td>
                  <td style={{ padding: '11px 12px', color: 'var(--text)' }}>{row.contractorName}</td>
                  <td style={{ padding: '11px 12px', fontWeight: 700 }}>{formatINR(row.approvedCost)}</td>
                  <td style={{ padding: '11px 12px', fontWeight: 700, color: 'var(--cyan)' }}>{formatINR(row.submittedActualCost)}</td>
                  <td style={{ padding: '11px 12px', fontWeight: 700, color: 'var(--green)' }}>{formatINR(row.verifiedActualCost)}</td>
                  <td style={{ padding: '11px 12px', fontWeight: 700, color: (row.costDifference || 0) > 0 ? 'var(--pink)' : 'var(--text-muted)' }}>
                    {row.costDifference !== null ? `${row.costDifference > 0 ? '+' : ''}${formatINR(row.costDifference)}` : '—'}
                  </td>
                  <td style={{ padding: '11px 12px', fontWeight: 800, color: (row.costVariancePct || 0) > 0 ? 'var(--pink)' : 'var(--green)' }}>
                    {row.costVariancePct !== null ? `${row.costVariancePct > 0 ? '+' : ''}${row.costVariancePct}%` : '—'}
                  </td>
                  <td style={{ padding: '11px 12px', fontSize: '0.73rem', color: 'var(--text-muted)' }}>
                    {row.breakdown?.hasItemized
                      ? `Mat ${formatINR(row.breakdown.materialCost)} • Lab ${formatINR(row.breakdown.labourCost)} • Eq ${formatINR(row.breakdown.equipmentCost)} • Tr ${formatINR(row.breakdown.transportationCost)}`
                      : 'Single total submitted (no breakdown)'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Financial Alerts (5H) */}
      <div style={{ background: '#0D1425', border: '1px solid rgba(255,201,40,0.25)', borderRadius: 16, padding: 20 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
          <h3 style={{ fontSize: '0.92rem', fontWeight: 800, color: 'var(--yellow)', display: 'flex', alignItems: 'center', gap: 8 }}>
            <ShieldAlert size={16} /> Financial Review Alerts ({alerts.length})
          </h3>
          <span style={{ fontSize: '0.72rem', color: 'var(--text-subtle)' }}>
            For municipal review only — not automatic findings of misconduct
          </span>
        </div>
        {alerts.length === 0 ? (
          <p style={{ fontSize: '0.82rem', color: 'var(--green)', display: 'flex', alignItems: 'center', gap: 6 }}>
            <CheckCircle2 size={15} /> No financial review alerts triggered for the selected filters.
          </p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {alerts.map((a: any) => (
              <div
                key={a.id}
                style={{
                  padding: '10px 14px',
                  borderRadius: 10,
                  background: a.severity === 'HIGH' ? 'rgba(255,79,163,0.08)' : a.severity === 'MEDIUM' ? 'rgba(255,201,40,0.08)' : 'rgba(53,217,197,0.06)',
                  border: `1px solid ${a.severity === 'HIGH' ? 'rgba(255,79,163,0.28)' : a.severity === 'MEDIUM' ? 'rgba(255,201,40,0.28)' : 'rgba(53,217,197,0.2)'}`,
                  display: 'flex',
                  alignItems: 'center',
                  gap: 10,
                  fontSize: '0.8rem',
                }}
              >
                {a.severity === 'INFO' ? <Info size={15} style={{ color: 'var(--cyan)', flexShrink: 0 }} /> : <AlertTriangle size={15} style={{ color: a.severity === 'HIGH' ? 'var(--pink)' : 'var(--yellow)', flexShrink: 0 }} />}
                <span style={{ color: 'var(--text)' }}>{a.message}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
