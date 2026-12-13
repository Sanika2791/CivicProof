"use client"

import { useEffect, useState } from 'react'
import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Info,
  Loader2,
  Search,
  ShieldCheck,
  TrendingUp,
  X,
} from 'lucide-react'
import { GroupedBarChart, MultiLineTrendChart } from '@/components/municipality/intelligence/Charts'
import { formatDateIN, formatINR } from '@/components/municipality/intelligence/types'

type RangePreset = '1m' | '6m' | '1y' | 'all' | 'custom'

const RANGE_OPTIONS: Array<{ value: RangePreset; label: string }> = [
  { value: '1m', label: 'Last 1 Month' },
  { value: '6m', label: 'Last 6 Months' },
  { value: '1y', label: 'Last 1 Year' },
  { value: 'all', label: 'All Available Records' },
  { value: 'custom', label: 'Custom Range' },
]

export default function ContractorPerformanceView() {
  const [range, setRange] = useState<RangePreset>('all')
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const [search, setSearch] = useState('')
  const [data, setData] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [showMethodology, setShowMethodology] = useState(false)
  const [showBreakdown, setShowBreakdown] = useState(true)
  const [selectedRecord, setSelectedRecord] = useState<any>(null)

  useEffect(() => {
    let active = true
    setLoading(true)
    const sp = new URLSearchParams()
    sp.set('range', range)
    if (range === 'custom') {
      if (startDate) sp.set('startDate', startDate)
      if (endDate) sp.set('endDate', endDate)
    }
    if (search.trim()) sp.set('search', search.trim())

    fetch(`/api/contractor/performance?${sp.toString()}`, { cache: 'no-store' })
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
  }, [range, startDate, endDate, search])

  if (loading && !data) {
    return (
      <div style={{ padding: 64, textAlign: 'center', color: 'var(--text-muted)' }}>
        <Loader2 size={22} style={{ display: 'inline', animation: 'spin 1s linear infinite', marginRight: 8 }} />
        Loading Contractor Performance & Accountability...
      </div>
    )
  }

  if (!data?.contractor) {
    return (
      <div style={{ padding: 32, borderRadius: 14, background: '#0D1425', color: 'var(--text-muted)' }}>
        Unable to load contractor performance metrics.
      </div>
    )
  }

  const c = data.contractor
  const k = data.kpis
  const dur = data.durabilityAnalytics
  const trends = data.trends || []
  const insights = data.insights || []
  const history = data.history || []

  const expectedBarVal = dur.actualAvgDays !== null ? dur.expectedAvgDays : dur.baselineExpectedDays
  const actualBarVal = dur.actualAvgDays !== null ? dur.actualAvgDays : dur.baselineActualDays
  const durabilityStatusLabel =
    dur.actualAvgDays === null
      ? c.baseline.actualAvgDurability >= c.baseline.expectedAvgDurability
        ? 'Baseline On Target (Period Observing)'
        : 'Baseline Below Target (Period Insufficient Data)'
      : dur.actualAvgDays >= dur.expectedAvgDays
      ? 'Meeting / Above Target'
      : 'Below Target'

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
      {/* Page Title & Time Filter */}
      <div style={{ background: '#0D1425', border: '1px solid rgba(138,111,245,0.22)', borderRadius: 16, padding: '18px 20px' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, marginBottom: 14 }}>
          <div>
            <h2 style={{ fontSize: '1.25rem', fontWeight: 900, color: 'var(--text)' }}>Contractor Performance & Accountability</h2>
            <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginTop: 2 }}>
              Understand work quality, repair durability, expenditure efficiency and performance over time.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowMethodology(v => !v)}
            style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '6px 12px', borderRadius: 8, background: 'rgba(53,217,197,0.1)', border: '1px solid rgba(53,217,197,0.3)', color: 'var(--cyan)', fontSize: '0.75rem', fontWeight: 700, cursor: 'pointer' }}
          >
            <Info size={14} /> Score Methodology & Sample Size
          </button>
        </div>

        {showMethodology && (
          <div style={{ marginBottom: 14, padding: '12px 14px', borderRadius: 10, background: '#171034', border: '1px solid rgba(53,217,197,0.25)', fontSize: '0.78rem', color: 'var(--text-muted)', lineHeight: 1.55 }}>
            <strong style={{ color: 'var(--cyan)', display: 'block', marginBottom: 4 }}>Scoring & Calculation Rules</strong>
            Overall Performance Score ({c.performanceScore}/100) reflects the contractor&apos;s stored CivicProof baseline ({c.baseline.jobsCompleted} historical jobs, {c.baseline.durableRepairs} durable, {c.baseline.repeatFailures} repeat failures). Period metrics strictly count completed Work Orders (not complaints), verified municipal approvals, and completed non-recurring warranty observations. Active 30-day warranties are excluded from durable repair counts until observation concludes.
          </div>
        )}

        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: '0.72rem', fontWeight: 700, color: 'var(--cyan)', textTransform: 'uppercase', marginRight: 4 }}>
            <Calendar size={13} /> Period:
          </span>
          {RANGE_OPTIONS.map(opt => (
            <button
              key={opt.value}
              type="button"
              onClick={() => setRange(opt.value)}
              style={{
                padding: '6px 12px',
                borderRadius: 8,
                fontSize: '0.76rem',
                fontWeight: 700,
                cursor: 'pointer',
                border: range === opt.value ? '1px solid var(--cyan)' : '1px solid rgba(255,255,255,0.08)',
                background: range === opt.value ? 'rgba(53,217,197,0.14)' : 'rgba(255,255,255,0.03)',
                color: range === opt.value ? 'var(--cyan)' : 'var(--text-muted)',
              }}
            >
              {opt.label}
            </button>
          ))}
        </div>

        {range === 'custom' && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, marginTop: 12 }}>
            <input type="date" value={startDate} onChange={e => setStartDate(e.target.value)} className="form-input" style={{ width: 'auto', padding: '6px 10px', fontSize: '0.8rem' }} />
            <input type="date" value={endDate} onChange={e => setEndDate(e.target.value)} className="form-input" style={{ width: 'auto', padding: '6px 10px', fontSize: '0.8rem' }} />
          </div>
        )}
      </div>

      {/* 4A. Performance Overview KPI Cards (8 cards) */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 14 }}>
        {[
          { label: 'Overall Performance Score', value: `${k.overallPerformanceScore}`, sub: `Baseline sample: ${c.baseline.jobsCompleted} jobs (${c.currentStatus})`, color: k.overallPerformanceScore >= 80 ? 'var(--green)' : 'var(--yellow)' },
          { label: 'Total Assigned Work Orders', value: `${k.totalAssignedWorkOrders}`, sub: 'Assigned in selected period', color: 'var(--purple)' },
          { label: 'Jobs Completed', value: `${k.jobsCompleted}`, sub: 'Completed work orders with proof', color: 'var(--cyan)' },
          { label: 'Verified Repairs', value: `${k.verifiedRepairs}`, sub: 'Approved by municipal audit', color: 'var(--green)' },
          { label: 'Durable Repairs', value: `${k.durableRepairs}`, sub: `${k.activeObservationCount} in active 30d observation`, color: 'var(--cyan)' },
          { label: 'Repeat Failures', value: `${k.repeatFailures}`, sub: `Profile baseline: ${c.baseline.repeatFailures}`, color: k.repeatFailures > 0 ? 'var(--pink)' : 'var(--green)' },
          {
            label: 'On-Time Completion Rate',
            value: k.onTimeCompletionRate !== null && k.onTimeSampleSize > 0 ? `${k.onTimeCompletionRate}%` : 'Insufficient data',
            sub: `${k.onTimeSampleSize} deadline-tracked job(s)`,
            color: 'var(--yellow)',
          },
          {
            label: 'Average Cost Variance',
            value: k.avgCostVariancePct !== null ? `${k.avgCostVariancePct > 0 ? '+' : ''}${k.avgCostVariancePct}%` : 'Insufficient data',
            sub: `${k.varianceSampleSize} cost-compared job(s)`,
            color: (k.avgCostVariancePct || 0) > 0 ? 'var(--pink)' : 'var(--green)',
          },
        ].map(card => (
          <div key={card.label} style={{ background: '#0D1425', border: '1px solid rgba(255,255,255,0.07)', borderRadius: 14, padding: '16px 18px' }}>
            <p style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-muted)', marginBottom: 6 }}>{card.label}</p>
            <p style={{ fontSize: card.value === 'Insufficient data' ? '1.15rem' : '1.75rem', fontWeight: 900, color: card.color, lineHeight: 1.2 }}>{card.value}</p>
            <p style={{ fontSize: '0.7rem', color: 'var(--text-subtle)', marginTop: 4 }}>{card.sub}</p>
          </div>
        ))}
      </div>

      {/* 4B. Actual vs Expected Repair Durability */}
      <div style={{ background: '#0D1425', border: '1px solid rgba(53,217,197,0.22)', borderRadius: 16, padding: 20 }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 10, marginBottom: 16 }}>
          <div>
            <h3 style={{ fontSize: '0.96rem', fontWeight: 800, color: 'var(--text)' }}>Actual vs Expected Repair Durability</h3>
            <p style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
              Calculated strictly from completed observation periods ({dur.observedOutcomeCount} completed observation(s); {dur.activeObservationCount} active warranty excluded).
            </p>
          </div>
          <span style={{ padding: '4px 12px', borderRadius: 100, fontSize: '0.72rem', fontWeight: 800, background: actualBarVal >= expectedBarVal ? 'rgba(53,208,127,0.14)' : 'rgba(255,79,163,0.14)', color: actualBarVal >= expectedBarVal ? 'var(--green)' : 'var(--pink)' }}>
            {durabilityStatusLabel}
          </span>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12, marginBottom: 16 }}>
          <div style={{ background: '#171034', borderRadius: 10, padding: 14 }}>
            <p style={{ fontSize: '0.68rem', color: 'var(--text-subtle)', textTransform: 'uppercase' }}>Expected Avg Durability</p>
            <p style={{ fontSize: '1.4rem', fontWeight: 900, color: 'var(--text)' }}>{expectedBarVal} days</p>
          </div>
          <div style={{ background: '#171034', borderRadius: 10, padding: 14 }}>
            <p style={{ fontSize: '0.68rem', color: 'var(--text-subtle)', textTransform: 'uppercase' }}>Actual Avg Durability</p>
            <p style={{ fontSize: '1.4rem', fontWeight: 900, color: actualBarVal >= expectedBarVal ? 'var(--green)' : 'var(--pink)' }}>
              {dur.actualAvgDays !== null ? `${dur.actualAvgDays} days` : `${c.baseline.actualAvgDurability} days (Baseline)`}
            </p>
          </div>
          <div style={{ background: '#171034', borderRadius: 10, padding: 14 }}>
            <p style={{ fontSize: '0.68rem', color: 'var(--text-subtle)', textTransform: 'uppercase' }}>Difference in Days</p>
            <p style={{ fontSize: '1.4rem', fontWeight: 900, color: dur.differenceDays >= 0 ? 'var(--green)' : 'var(--pink)' }}>
              {dur.differenceDays >= 0 ? '+' : ''}{dur.differenceDays} days
            </p>
          </div>
          <div style={{ background: '#171034', borderRadius: 10, padding: 14 }}>
            <p style={{ fontSize: '0.68rem', color: 'var(--text-subtle)', textTransform: 'uppercase' }}>Target Met % / Cost / Durable Day</p>
            <p style={{ fontSize: '1.05rem', fontWeight: 800, color: 'var(--cyan)', marginTop: 4 }}>
              {dur.pctMeetingTarget !== null ? `${dur.pctMeetingTarget}%` : 'Insufficient data'} • {k.costPerDurableDayPeriod !== null ? formatINR(k.costPerDurableDayPeriod) : c.baseline.costPerDurableDay ? `${formatINR(c.baseline.costPerDurableDay)} (Base)` : 'Insufficient data'}
            </p>
          </div>
        </div>

        {/* Visual comparison bar */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {[
            { label: 'Expected Target Durability', val: expectedBarVal, color: '#8A6FF5' },
            { label: dur.actualAvgDays !== null ? 'Actual Observed Durability' : 'Baseline Actual Durability', val: actualBarVal, color: actualBarVal >= expectedBarVal ? '#35D07F' : '#FF4FA3' },
          ].map(bar => {
            const maxD = Math.max(expectedBarVal, actualBarVal, 1)
            const w = Math.max(4, Math.round((bar.val / maxD) * 100))
            return (
              <div key={bar.label}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', marginBottom: 4 }}>
                  <span style={{ color: 'var(--text-muted)' }}>{bar.label}</span>
                  <strong style={{ color: bar.color }}>{bar.val} days</strong>
                </div>
                <div style={{ height: 10, borderRadius: 100, background: 'rgba(255,255,255,0.06)', overflow: 'hidden' }}>
                  <div style={{ width: `${w}%`, height: '100%', background: bar.color, borderRadius: 100 }} />
                </div>
              </div>
            )
          })}
        </div>
      </div>

      {/* 4C. Contractor Performance Trends (6 interactive charts) */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(400px, 1fr))', gap: 18 }}>
        <div style={{ background: '#0D1425', border: '1px solid rgba(255,255,255,0.07)', borderRadius: 16, padding: 18 }}>
          <h3 style={{ fontSize: '0.9rem', fontWeight: 800, color: 'var(--text)', marginBottom: 12 }}>Monthly Jobs Completed & Verified Repairs</h3>
          <GroupedBarChart
            data={trends}
            xKey="label"
            series={[
              { key: 'completed', label: 'Jobs Completed', color: '#FFC928' },
              { key: 'verified', label: 'Verified Repairs', color: '#35D07F' },
            ]}
          />
        </div>

        <div style={{ background: '#0D1425', border: '1px solid rgba(255,255,255,0.07)', borderRadius: 16, padding: 18 }}>
          <h3 style={{ fontSize: '0.9rem', fontWeight: 800, color: 'var(--text)', marginBottom: 12 }}>Monthly Durable Repairs & Warranty Failures</h3>
          <GroupedBarChart
            data={trends}
            xKey="label"
            series={[
              { key: 'durable', label: 'Durable Repairs', color: '#35D9C5' },
              { key: 'failures', label: 'Recurrence / Failures', color: '#FF4FA3' },
            ]}
          />
        </div>

        <div style={{ background: '#0D1425', border: '1px solid rgba(255,255,255,0.07)', borderRadius: 16, padding: 18 }}>
          <h3 style={{ fontSize: '0.9rem', fontWeight: 800, color: 'var(--text)', marginBottom: 12 }}>Cost Variance Trend (%)</h3>
          <MultiLineTrendChart
            data={trends}
            xKey="label"
            series={[{ key: 'avgCostVariancePct', label: 'Avg Cost Variance %', color: '#FFC928' }]}
          />
        </div>

        <div style={{ background: '#0D1425', border: '1px solid rgba(255,255,255,0.07)', borderRadius: 16, padding: 18 }}>
          <h3 style={{ fontSize: '0.9rem', fontWeight: 800, color: 'var(--text)', marginBottom: 12 }}>Actual vs Expected Durability Trend (Days)</h3>
          <MultiLineTrendChart
            data={trends.filter((t: any) => t.actualDurability > 0 || t.expectedDurability > 0)}
            xKey="label"
            series={[
              { key: 'expectedDurability', label: 'Expected (days)', color: '#8A6FF5' },
              { key: 'actualDurability', label: 'Actual (days)', color: '#35D9C5' },
            ]}
          />
        </div>
      </div>

      {/* 4D. Expandable Performance Breakdown */}
      <div style={{ background: '#0D1425', border: '1px solid rgba(255,255,255,0.07)', borderRadius: 16, overflow: 'hidden' }}>
        <button
          type="button"
          onClick={() => setShowBreakdown(v => !v)}
          style={{ width: '100%', padding: '16px 20px', background: 'rgba(23,16,52,0.75)', border: 'none', borderBottom: showBreakdown ? '1px solid rgba(255,255,255,0.06)' : 'none', display: 'flex', justifyContent: 'space-between', alignItems: 'center', color: 'var(--text)', cursor: 'pointer' }}
        >
          <span style={{ fontSize: '0.92rem', fontWeight: 800 }}>Performance Component Breakdown (Verified Metrics Only)</span>
          {showBreakdown ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
        </button>
        {showBreakdown && (
          <div style={{ padding: 18, display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 12 }}>
            {(data.breakdownComponents || []).map((b: any) => (
              <div key={b.component} style={{ background: '#171034', borderRadius: 12, padding: 14, border: '1px solid rgba(255,255,255,0.06)' }}>
                <p style={{ fontSize: '0.72rem', fontWeight: 800, color: 'var(--cyan)', textTransform: 'uppercase', marginBottom: 4 }}>{b.component}</p>
                <p style={{ fontSize: '1.05rem', fontWeight: 800, color: 'var(--text)', marginBottom: 4 }}>{b.value}</p>
                <p style={{ fontSize: '0.72rem', color: 'var(--text-subtle)', marginBottom: 4 }}>Baseline: {b.baseline}</p>
                <p style={{ fontSize: '0.74rem', color: 'var(--text-muted)', lineHeight: 1.45 }}>{b.explanation}</p>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 4F. Performance Insights */}
      <div style={{ background: '#0D1425', border: '1px solid rgba(255,255,255,0.07)', borderRadius: 16, padding: 20 }}>
        <h3 style={{ fontSize: '0.92rem', fontWeight: 800, color: 'var(--text)', marginBottom: 12, display: 'flex', alignItems: 'center', gap: 8 }}>
          <TrendingUp size={16} style={{ color: 'var(--purple)' }} /> Database-Driven Performance Insights
        </h3>
        {insights.length === 0 ? (
          <p style={{ fontSize: '0.82rem', color: 'var(--green)' }}>No adverse performance flags detected in the selected window.</p>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 12 }}>
            {insights.map((ins: any) => (
              <div
                key={ins.id}
                style={{
                  padding: '12px 14px',
                  borderRadius: 12,
                  background: ins.severity === 'WARNING' ? 'rgba(255,201,40,0.08)' : 'rgba(53,217,197,0.07)',
                  border: `1px solid ${ins.severity === 'WARNING' ? 'rgba(255,201,40,0.3)' : 'rgba(53,217,197,0.25)'}`,
                }}
              >
                <p style={{ fontWeight: 800, fontSize: '0.84rem', color: ins.severity === 'WARNING' ? 'var(--yellow)' : 'var(--cyan)', display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4 }}>
                  {ins.severity === 'WARNING' ? <AlertTriangle size={14} /> : <Info size={14} />}
                  {ins.title}
                </p>
                <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', lineHeight: 1.5 }}>{ins.detail}</p>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 4E. Work Order Performance History Table */}
      <div style={{ background: '#0D1425', border: '1px solid rgba(255,255,255,0.07)', borderRadius: 16, overflow: 'hidden' }}>
        <div style={{ padding: '16px 20px', borderBottom: '1px solid rgba(255,255,255,0.06)', display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
          <h3 style={{ fontSize: '0.92rem', fontWeight: 800, color: 'var(--text)' }}>Work Order Performance History ({history.length})</h3>
          <div style={{ position: 'relative' }}>
            <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-subtle)' }} />
            <input
              type="text"
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search WO, Complaint, Asset..."
              className="form-input"
              style={{ paddingLeft: 32, paddingTop: 7, paddingBottom: 7, fontSize: '0.8rem', width: 240 }}
            />
          </div>
        </div>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.8rem' }}>
            <thead>
              <tr style={{ background: 'rgba(23,16,52,0.85)' }}>
                {['Work Order ID', 'Complaint ID', 'Issue Type', 'Location / Asset ID', 'Completion Date', 'Expected Dur.', 'Actual Dur.', 'Verification', 'Warranty', 'Outcome'].map(h => (
                  <th key={h} style={{ padding: '11px 12px', textAlign: 'left', fontSize: '0.67rem', fontWeight: 800, color: 'var(--text-subtle)', textTransform: 'uppercase', borderBottom: '1px solid rgba(255,255,255,0.06)', whiteSpace: 'nowrap' }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {history.length === 0 ? (
                <tr><td colSpan={10} style={{ padding: 36, textAlign: 'center', color: 'var(--text-subtle)' }}>No work-order performance records found for the selected period.</td></tr>
              ) : history.map((row: any) => (
                <tr
                  key={row.id}
                  onClick={() => setSelectedRecord(row)}
                  style={{ borderBottom: '1px solid rgba(255,255,255,0.04)', cursor: 'pointer' }}
                  onMouseEnter={e => (e.currentTarget.style.background = 'rgba(255,201,40,0.04)')}
                  onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}
                >
                  <td style={{ padding: '12px', fontFamily: 'monospace', fontWeight: 800, color: 'var(--yellow)' }}>{row.workOrderNumber}</td>
                  <td style={{ padding: '12px', fontFamily: 'monospace', color: 'var(--cyan)' }}>{row.complaintNumber}</td>
                  <td style={{ padding: '12px', color: 'var(--text)', fontWeight: 600 }}>{row.issueType}</td>
                  <td style={{ padding: '12px', color: 'var(--text-muted)' }}>{row.assetId} • {row.location}</td>
                  <td style={{ padding: '12px', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>{formatDateIN(row.completionDate)}</td>
                  <td style={{ padding: '12px' }}>{row.expectedDurabilityDays}d</td>
                  <td style={{ padding: '12px', fontWeight: 700, color: row.actualDurabilityDays != null ? 'var(--cyan)' : 'var(--text-subtle)' }}>
                    {row.actualDurabilityDays != null ? `${row.actualDurabilityDays}d` : '—'}
                  </td>
                  <td style={{ padding: '12px' }}>{row.verificationStatus}</td>
                  <td style={{ padding: '12px' }}>{row.warrantyStatus}</td>
                  <td style={{ padding: '12px', fontWeight: 800, color: row.performanceOutcome === 'FAILURE' ? 'var(--pink)' : row.performanceOutcome === 'DURABLE_SUCCESS' ? 'var(--green)' : 'var(--cyan)' }}>
                    {row.performanceOutcome.replace(/_/g, ' ')}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Detailed Performance Record Drawer */}
      {selectedRecord && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 250, display: 'flex', justifyContent: 'flex-end', background: 'rgba(5,3,18,0.75)', backdropFilter: 'blur(8px)' }} onClick={() => setSelectedRecord(null)}>
          <div onClick={e => e.stopPropagation()} style={{ width: '100%', maxWidth: 680, height: '100%', background: '#0D1425', borderLeft: '1px solid rgba(255,201,40,0.3)', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
            <div style={{ padding: '20px 24px', borderBottom: '1px solid rgba(255,255,255,0.06)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <p style={{ fontSize: '0.68rem', color: 'var(--yellow)', fontWeight: 800, textTransform: 'uppercase' }}>Work Order Performance Record</p>
                <h3 style={{ fontSize: '1.2rem', fontWeight: 900, color: 'var(--text)' }}>{selectedRecord.workOrderNumber} • {selectedRecord.complaintNumber}</h3>
              </div>
              <button type="button" onClick={() => setSelectedRecord(null)} style={{ padding: 8, borderRadius: 8, background: 'rgba(255,255,255,0.05)', border: 'none', color: 'var(--text-muted)', cursor: 'pointer' }}><X size={18} /></button>
            </div>
            <div style={{ flex: 1, overflowY: 'auto', padding: 24, display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div style={{ background: '#171034', borderRadius: 12, padding: 16, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, fontSize: '0.8rem' }}>
                <div><span style={{ color: 'var(--text-subtle)', display: 'block', fontSize: '0.68rem' }}>Asset / Location</span><strong>{selectedRecord.assetId} • {selectedRecord.location}</strong></div>
                <div><span style={{ color: 'var(--text-subtle)', display: 'block', fontSize: '0.68rem' }}>Department</span><strong>{selectedRecord.detail.department}</strong></div>
                <div><span style={{ color: 'var(--text-subtle)', display: 'block', fontSize: '0.68rem' }}>Approved Cost</span><strong>{formatINR(selectedRecord.detail.approvedCost)}</strong></div>
                <div><span style={{ color: 'var(--text-subtle)', display: 'block', fontSize: '0.68rem' }}>Actual Expenditure</span><strong style={{ color: 'var(--cyan)' }}>{formatINR(selectedRecord.detail.actualCost)}</strong></div>
                <div><span style={{ color: 'var(--text-subtle)', display: 'block', fontSize: '0.68rem' }}>Planned Intervention</span><strong>{selectedRecord.detail.plannedIntervention}</strong></div>
                <div><span style={{ color: 'var(--text-subtle)', display: 'block', fontSize: '0.68rem' }}>Actual Work</span><strong>{selectedRecord.detail.actualIntervention}</strong></div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div style={{ background: '#171034', borderRadius: 12, padding: 12 }}>
                  <p style={{ fontSize: '0.68rem', color: 'var(--text-subtle)', marginBottom: 6 }}>BEFORE EVIDENCE</p>
                  {selectedRecord.detail.beforePhotoUrl ? <img src={selectedRecord.detail.beforePhotoUrl} alt="Before" style={{ width: '100%', height: 130, objectFit: 'cover', borderRadius: 8 }} /> : <span style={{ fontSize: '0.78rem', color: 'var(--text-subtle)' }}>No before photo</span>}
                </div>
                <div style={{ background: '#171034', borderRadius: 12, padding: 12 }}>
                  <p style={{ fontSize: '0.68rem', color: 'var(--text-subtle)', marginBottom: 6 }}>AFTER EVIDENCE</p>
                  {selectedRecord.detail.afterPhotoUrl ? <img src={selectedRecord.detail.afterPhotoUrl} alt="After" style={{ width: '100%', height: 130, objectFit: 'cover', borderRadius: 8 }} /> : <span style={{ fontSize: '0.78rem', color: 'var(--text-subtle)' }}>No after photo</span>}
                </div>
              </div>

              <div style={{ background: '#171034', borderRadius: 12, padding: 16 }}>
                <p style={{ fontSize: '0.72rem', fontWeight: 800, color: 'var(--green)', marginBottom: 6, display: 'flex', alignItems: 'center', gap: 6 }}>
                  <ShieldCheck size={14} /> Verification & Warranty Result
                </p>
                {selectedRecord.detail.verification ? (
                  <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                    Decision: <strong style={{ color: 'var(--text)' }}>{selectedRecord.detail.verification.decision}</strong> • Integrity: <strong style={{ color: 'var(--cyan)' }}>{selectedRecord.detail.verification.integrityScore}/100</strong> • Verified: {formatDateIN(selectedRecord.detail.verification.verifiedAt)}
                  </p>
                ) : (
                  <p style={{ fontSize: '0.8rem', color: 'var(--text-subtle)' }}>Pending municipal verification.</p>
                )}
                {selectedRecord.detail.warranty && (
                  <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: 6 }}>
                    Warranty ({selectedRecord.detail.warranty.status}): {formatDateIN(selectedRecord.detail.warranty.startDate)} → {formatDateIN(selectedRecord.detail.warranty.endDate)}
                  </p>
                )}
              </div>

              <div style={{ background: 'rgba(53,217,197,0.08)', border: '1px solid rgba(53,217,197,0.25)', borderRadius: 12, padding: 14, fontSize: '0.8rem', color: 'var(--text)' }}>
                <CheckCircle2 size={14} style={{ display: 'inline', color: 'var(--cyan)', marginRight: 6 }} />
                <strong>Performance Contribution:</strong> {selectedRecord.detail.contributionNote}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
