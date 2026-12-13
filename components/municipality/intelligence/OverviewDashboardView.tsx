"use client"

import { useEffect, useState } from 'react'
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  CheckCircle2,
  ClipboardList,
  Clock,
  FileWarning,
  IndianRupee,
  RefreshCw,
  ShieldCheck,
  Wrench,
} from 'lucide-react'
import {
  buildFilterQueryString,
  FilterOptionsMeta,
  formatINR,
  GlobalFilterState,
} from './types'
import {
  DonutDistributionChart,
  GroupedBarChart,
  HorizontalBarList,
  MultiLineTrendChart,
} from './Charts'

interface OverviewDashboardViewProps {
  filters: GlobalFilterState
  onUpdateFilters: (next: GlobalFilterState) => void
  onNavigateTab: (tab: string) => void
  onOptionsLoaded?: (meta: FilterOptionsMeta) => void
}

function DeltaBadge({ deltaPct, direction }: { deltaPct: number | null; direction: string }) {
  if (deltaPct === null || direction === 'none') {
    return <span style={{ fontSize: '0.68rem', color: 'var(--text-subtle)' }}>No prior period baseline</span>
  }
  const color = direction === 'up' ? 'var(--cyan)' : direction === 'down' ? 'var(--pink)' : 'var(--text-muted)'
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3, fontSize: '0.7rem', fontWeight: 700, color }}>
      {direction === 'up' ? <ArrowUpRight size={12} /> : direction === 'down' ? <ArrowDownRight size={12} /> : null}
      {deltaPct > 0 ? '+' : ''}{deltaPct}% vs prior period
    </span>
  )
}

export default function OverviewDashboardView({
  filters,
  onUpdateFilters,
  onNavigateTab,
  onOptionsLoaded,
}: OverviewDashboardViewProps) {
  const [data, setData] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    setLoading(true)
    setError(null)
    const qs = buildFilterQueryString(filters)
    fetch(`/api/municipality/overview?${qs}`)
      .then(async res => {
        if (!res.ok) {
          const j = await res.json().catch(() => ({}))
          throw new Error(j.error || `HTTP ${res.status}`)
        }
        return res.json()
      })
      .then(json => {
        if (!active) return
        setData(json)
        if (json.filterOptions && onOptionsLoaded) onOptionsLoaded(json.filterOptions)
      })
      .catch(err => {
        if (!active) return
        setError(err.message || 'Failed to load overview metrics')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [filters])

  if (loading) {
    return (
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 14 }}>
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} style={{ height: 118, borderRadius: 14, background: 'rgba(13,20,37,0.75)', border: '1px solid rgba(255,255,255,0.06)', animation: 'pulseGlow 2s infinite' }} />
        ))}
      </div>
    )
  }

  if (error) {
    return (
      <div style={{ padding: 24, borderRadius: 14, background: 'rgba(255,92,108,0.1)', border: '1px solid rgba(255,92,108,0.3)', color: 'var(--danger)' }}>
        {error}
      </div>
    )
  }

  if (!data) return null
  const k = data.kpis
  const f = data.financialKpis
  const charts = data.charts

  const perfCards = [
    { label: 'Total Complaints Received', metric: k.totalComplaints, desc: 'Citizen reports created in period', color: 'var(--cyan)', icon: <ClipboardList size={16} /> },
    { label: 'Repair Work Orders Created', metric: k.totalWorkOrders, desc: 'Dispatched to contractors', color: 'var(--purple)', icon: <Wrench size={16} /> },
    { label: 'Completed Repair Jobs', metric: k.completedRepairs, desc: 'With contractor evidence submitted', color: 'var(--yellow)', icon: <CheckCircle2 size={16} /> },
    { label: 'Municipally Verified Repairs', metric: k.verifiedRepairs, desc: 'Approved by municipal audit', color: 'var(--green)', icon: <ShieldCheck size={16} /> },
    { label: 'Repairs Under Verification', metric: k.underVerification, desc: 'Awaiting municipal audit decision', color: 'var(--cyan)', icon: <Clock size={16} /> },
    { label: 'Recurring Infrastructure Failures', metric: k.recurringFailures, desc: 'Reopened / warranty failures', color: 'var(--pink)', icon: <RefreshCw size={16} /> },
    { label: 'Pending Work Orders', metric: k.pendingWorkOrders, desc: 'Assigned / in-progress / awaiting proof', color: 'var(--yellow)', icon: <FileWarning size={16} /> },
    { label: 'Overdue Work Orders', metric: k.overdueWorkOrders, desc: 'Past work-order deadline', color: 'var(--danger)', icon: <AlertTriangle size={16} /> },
  ]

  const finCards = [
    { label: 'Total Approved Repair Budget', val: formatINR(f.approvedBudget.value), metric: f.approvedBudget, desc: 'Sum of approved work-order ceilings', color: 'var(--text)' },
    { label: 'Total Actual Repair Expenditure', val: formatINR(f.actualExpenditure.value), metric: f.actualExpenditure, desc: 'Contractor-submitted actuals', color: 'var(--yellow)' },
    { label: 'Verified Repair Expenditure', val: formatINR(f.verifiedExpenditure.value), metric: f.verifiedExpenditure, desc: 'Municipally verified spend only', color: 'var(--green)' },
    { label: 'Remaining Approved Budget', val: formatINR(f.remainingBudget.value), metric: f.remainingBudget, desc: 'Approved minus submitted actuals', color: 'var(--cyan)' },
    { label: 'Avg Cost per Completed Repair', val: formatINR(f.avgCostPerRepair.value), metric: f.avgCostPerRepair, desc: 'Verified spend / verified jobs', color: 'var(--purple)' },
    { label: 'Avg Cost per Unique Asset', val: formatINR(f.avgCostPerAsset.value), metric: f.avgCostPerAsset, desc: `Across ${f.avgCostPerAsset.uniqueAssets || 0} verified asset(s)`, color: 'var(--pink)' },
  ]

  const hasAnyPeriodData =
    k.totalComplaints.value > 0 ||
    k.totalWorkOrders.value > 0 ||
    k.completedRepairs.value > 0 ||
    k.verifiedRepairs.value > 0

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      {/* Positioning banner */}
      <div
        style={{
          padding: '16px 20px',
          borderRadius: 14,
          background: 'linear-gradient(135deg, rgba(138,111,245,0.12) 0%, rgba(53,217,197,0.08) 100%)',
          border: '1px solid rgba(138,111,245,0.28)',
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 12,
        }}
      >
        <div>
          <p style={{ fontSize: '0.72rem', fontWeight: 800, color: 'var(--cyan)', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
            From Complaint Management to Municipal Intelligence
          </p>
          <p style={{ fontSize: '0.84rem', color: 'var(--text-muted)', marginTop: 2 }}>
            Active Window: <strong style={{ color: 'var(--text)' }}>{data.period.label}</strong> • Tracking where public funds went, which repairs lasted, and what needs priority action.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigateTab('ai')}
          className="btn-primary"
          style={{ padding: '9px 16px', fontSize: '0.8rem' }}
        >
          Ask CivicProof AI →
        </button>
      </div>

      {!hasAnyPeriodData && (
        <div style={{ padding: '18px 20px', borderRadius: 12, background: 'rgba(255,201,40,0.08)', border: '1px solid rgba(255,201,40,0.28)', color: 'var(--yellow)', fontSize: '0.84rem' }}>
          No records available for the selected filters ({data.period.label}).
          {data.dataCoverage?.earliestDate && (
            <span style={{ color: 'var(--text-muted)', marginLeft: 8 }}>
              Available database records span {new Date(data.dataCoverage.earliestDate).toLocaleDateString('en-IN')} to {new Date(data.dataCoverage.latestDate).toLocaleDateString('en-IN')}. Try selecting &ldquo;Last 6 Months&rdquo; or &ldquo;Last 1 Year&rdquo;.
            </span>
          )}
        </div>
      )}

      {/* Row 1: Municipal Performance KPI Cards */}
      <div>
        <h2 style={{ fontSize: '0.76rem', fontWeight: 800, color: 'var(--text-subtle)', textTransform: 'uppercase', letterSpacing: '0.09em', marginBottom: 12 }}>
          Municipal Performance Metrics
        </h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 14 }}>
          {perfCards.map(c => (
            <div
              key={c.label}
              style={{
                background: '#0D1425',
                border: '1px solid rgba(255,255,255,0.07)',
                borderRadius: 14,
                padding: '16px 18px',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                gap: 8,
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: '0.73rem', fontWeight: 700, color: 'var(--text-muted)' }}>{c.label}</span>
                <span style={{ color: c.color }}>{c.icon}</span>
              </div>
              <p style={{ fontSize: '1.85rem', fontWeight: 900, color: c.color, lineHeight: 1.1 }}>{c.metric.value}</p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                <span style={{ fontSize: '0.71rem', color: 'var(--text-subtle)' }}>{c.desc}</span>
                <DeltaBadge deltaPct={c.metric.deltaPct} direction={c.metric.direction} />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Row 2: Financial KPI Cards */}
      <div>
        <h2 style={{ fontSize: '0.76rem', fontWeight: 800, color: 'var(--cyan)', textTransform: 'uppercase', letterSpacing: '0.09em', marginBottom: 12 }}>
          Public Expenditure & Financial KPIs (INR ₹)
        </h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 14 }}>
          {finCards.map(c => (
            <div
              key={c.label}
              onClick={() => onNavigateTab('financial')}
              style={{
                background: '#0D1425',
                border: '1px solid rgba(53,217,197,0.15)',
                borderRadius: 14,
                padding: '16px 18px',
                cursor: 'pointer',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                gap: 8,
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: '0.73rem', fontWeight: 700, color: 'var(--text-muted)' }}>{c.label}</span>
                <IndianRupee size={15} style={{ color: c.color }} />
              </div>
              <p style={{ fontSize: '1.65rem', fontWeight: 900, color: c.color, lineHeight: 1.1 }}>{c.val}</p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                <span style={{ fontSize: '0.71rem', color: 'var(--text-subtle)' }}>{c.desc}</span>
                <DeltaBadge deltaPct={c.metric.deltaPct} direction={c.metric.direction} />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Charts Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(420px, 1fr))', gap: 20 }}>
        {/* 1. Monthly Complaint and Repair Trend */}
        <div style={{ background: '#0D1425', border: '1px solid rgba(255,255,255,0.07)', borderRadius: 16, padding: 20 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
            <h3 style={{ fontSize: '0.92rem', fontWeight: 800, color: 'var(--text)' }}>Monthly Complaint & Repair Trend</h3>
            <span style={{ fontSize: '0.7rem', color: 'var(--text-subtle)' }}>Click point → Works Register</span>
          </div>
          <MultiLineTrendChart
            data={charts.monthlyTrends}
            xKey="label"
            series={[
              { key: 'complaints', label: 'Complaints Received', color: '#8A6FF5' },
              { key: 'workOrders', label: 'Work Orders Created', color: '#FFC928' },
              { key: 'completed', label: 'Repairs Completed', color: '#35D9C5' },
              { key: 'verified', label: 'Repairs Verified', color: '#35D07F' },
            ]}
            onPointClick={() => onNavigateTab('register')}
          />
        </div>

        {/* 2. Monthly Expenditure Trend */}
        <div style={{ background: '#0D1425', border: '1px solid rgba(255,255,255,0.07)', borderRadius: 16, padding: 20 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
            <h3 style={{ fontSize: '0.92rem', fontWeight: 800, color: 'var(--text)' }}>Monthly Expenditure Trend (₹)</h3>
            <span style={{ fontSize: '0.7rem', color: 'var(--text-subtle)' }}>Click bar → Financial Analytics</span>
          </div>
          <GroupedBarChart
            data={charts.monthlyTrends}
            xKey="label"
            valuePrefix="₹"
            series={[
              { key: 'approvedSpend', label: 'Approved Budget', color: '#8A6FF5' },
              { key: 'actualSpend', label: 'Submitted Actual', color: '#FFC928' },
              { key: 'verifiedSpend', label: 'Verified Expenditure', color: '#35D07F' },
            ]}
            onBarClick={() => onNavigateTab('financial')}
          />
        </div>

        {/* 3. Issue Category Distribution */}
        <div style={{ background: '#0D1425', border: '1px solid rgba(255,255,255,0.07)', borderRadius: 16, padding: 20 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
            <h3 style={{ fontSize: '0.92rem', fontWeight: 800, color: 'var(--text)' }}>Issue Category Distribution</h3>
            <span style={{ fontSize: '0.7rem', color: 'var(--text-subtle)' }}>Click category to filter & view</span>
          </div>
          <HorizontalBarList
            items={charts.categoryDistribution}
            labelKey="category"
            valueKey="count"
            color="var(--cyan)"
            onItemClick={item => {
              onUpdateFilters({ ...filters, category: item.category })
              onNavigateTab('register')
            }}
          />
        </div>

        {/* 4. Ward-wise Repair Distribution */}
        <div style={{ background: '#0D1425', border: '1px solid rgba(255,255,255,0.07)', borderRadius: 16, padding: 20 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
            <h3 style={{ fontSize: '0.92rem', fontWeight: 800, color: 'var(--text)' }}>Ward-wise Repair & Recurrence Distribution</h3>
            <span style={{ fontSize: '0.7rem', color: 'var(--text-subtle)' }}>Click ward to filter</span>
          </div>
          <GroupedBarChart
            data={charts.wardDistribution}
            xKey="ward"
            series={[
              { key: 'completed', label: 'Completed WOs', color: '#35D9C5' },
              { key: 'verified', label: 'Verified Repairs', color: '#35D07F' },
              { key: 'recurrences', label: 'Recurrences', color: '#FF4FA3' },
            ]}
            onBarClick={row => {
              onUpdateFilters({ ...filters, ward: row.ward })
              onNavigateTab('register')
            }}
          />
        </div>

        {/* 5. Repair Status Distribution */}
        <div style={{ background: '#0D1425', border: '1px solid rgba(255,255,255,0.07)', borderRadius: 16, padding: 20, gridColumn: '1 / -1' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
            <h3 style={{ fontSize: '0.92rem', fontWeight: 800, color: 'var(--text)' }}>Repair Workflow Status Distribution</h3>
            <span style={{ fontSize: '0.7rem', color: 'var(--text-subtle)' }}>Click any status to inspect matching work orders</span>
          </div>
          <DonutDistributionChart
            items={charts.statusDistribution}
            labelKey="label"
            valueKey="count"
            onSliceClick={item => {
              onUpdateFilters({ ...filters, status: item.status })
              onNavigateTab('register')
            }}
          />
        </div>
      </div>
    </div>
  )
}
