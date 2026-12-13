"use client"

import { Calendar, RotateCcw, SlidersHorizontal, Database } from 'lucide-react'
import { DateRangePreset, DEFAULT_FILTERS, FilterOptionsMeta, formatDateIN, GlobalFilterState } from './types'

interface GlobalFilterBarProps {
  filters: GlobalFilterState
  onChange: (next: GlobalFilterState) => void
  options: FilterOptionsMeta | null
}

const DATE_PRESETS: Array<{ value: DateRangePreset; label: string }> = [
  { value: '1m', label: 'Last 1 Month' },
  { value: '6m', label: 'Last 6 Months' },
  { value: '1y', label: 'Last 1 Year' },
  { value: '5y', label: 'Last 5 Years' },
  { value: 'custom', label: 'Custom Range' },
]

export default function GlobalFilterBar({ filters, onChange, options }: GlobalFilterBarProps) {
  const hasActiveFilters =
    filters.range !== '6m' ||
    filters.ward !== 'ALL' ||
    filters.category !== 'ALL' ||
    filters.contractorId !== 'ALL' ||
    filters.status !== 'ALL'

  const coverage = options?.dataCoverage

  return (
    <div
      style={{
        background: '#0D1425',
        border: '1px solid rgba(138, 111, 245, 0.22)',
        borderRadius: 16,
        padding: '16px 20px',
        marginBottom: 24,
        boxShadow: '0 8px 32px rgba(0, 0, 0, 0.28)',
      }}
    >
      {/* Top row: Date range pills + data coverage + Reset */}
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 12, marginBottom: 14 }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: '0.72rem', fontWeight: 700, color: 'var(--cyan)', textTransform: 'uppercase', letterSpacing: '0.08em', marginRight: 4 }}>
            <Calendar size={14} /> Period:
          </span>
          {DATE_PRESETS.map(p => {
            const active = filters.range === p.value
            return (
              <button
                key={p.value}
                type="button"
                onClick={() => onChange({ ...filters, range: p.value })}
                style={{
                  padding: '6px 12px',
                  borderRadius: 8,
                  fontSize: '0.78rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                  border: active ? '1px solid rgba(53, 217, 197, 0.55)' : '1px solid rgba(255, 255, 255, 0.08)',
                  background: active ? 'rgba(53, 217, 197, 0.14)' : 'rgba(255, 255, 255, 0.03)',
                  color: active ? 'var(--cyan)' : 'var(--text-muted)',
                  transition: 'all 0.15s',
                }}
              >
                {p.label}
              </button>
            )
          })}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          {coverage?.earliestDate && (
            <span
              title="Actual database date coverage"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                fontSize: '0.72rem',
                color: 'var(--text-muted)',
                background: 'rgba(138, 111, 245, 0.08)',
                border: '1px solid rgba(138, 111, 245, 0.2)',
                padding: '5px 10px',
                borderRadius: 8,
              }}
            >
              <Database size={12} style={{ color: 'var(--purple)' }} />
              DB Coverage: {formatDateIN(coverage.earliestDate)} – {formatDateIN(coverage.latestDate)}
            </span>
          )}
          <button
            type="button"
            onClick={() => onChange({ ...DEFAULT_FILTERS })}
            disabled={!hasActiveFilters}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '6px 12px',
              borderRadius: 8,
              fontSize: '0.76rem',
              fontWeight: 700,
              cursor: hasActiveFilters ? 'pointer' : 'not-allowed',
              border: '1px solid rgba(255, 79, 163, 0.3)',
              background: hasActiveFilters ? 'rgba(255, 79, 163, 0.1)' : 'rgba(255, 255, 255, 0.02)',
              color: hasActiveFilters ? 'var(--pink)' : 'var(--text-subtle)',
              opacity: hasActiveFilters ? 1 : 0.5,
            }}
          >
            <RotateCcw size={13} /> Reset Filters
          </button>
        </div>
      </div>

      {/* Custom dates row */}
      {filters.range === 'custom' && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, marginBottom: 14, padding: '10px 12px', borderRadius: 10, background: 'rgba(18, 11, 45, 0.65)', border: '1px solid rgba(53, 217, 197, 0.2)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <label style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 600 }}>From:</label>
            <input
              type="date"
              value={filters.startDate}
              onChange={e => onChange({ ...filters, startDate: e.target.value })}
              className="form-input"
              style={{ padding: '6px 10px', fontSize: '0.8rem', width: 'auto' }}
            />
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <label style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 600 }}>To:</label>
            <input
              type="date"
              value={filters.endDate}
              onChange={e => onChange({ ...filters, endDate: e.target.value })}
              className="form-input"
              style={{ padding: '6px 10px', fontSize: '0.8rem', width: 'auto' }}
            />
          </div>
        </div>
      )}

      {/* Attribute filters row */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12 }}>
        <div>
          <label style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: '0.68rem', fontWeight: 700, color: 'var(--text-subtle)', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 5 }}>
            <SlidersHorizontal size={11} /> Ward
          </label>
          <select
            aria-label="Filter by Ward"
            className="form-select"
            style={{ padding: '8px 34px 8px 12px', fontSize: '0.82rem', background: '#171034' }}
            value={filters.ward}
            onChange={e => onChange({ ...filters, ward: e.target.value })}
          >
            <option value="ALL">All Wards</option>
            {(options?.wards || []).map(w => (
              <option key={w} value={w}>{w}</option>
            ))}
          </select>
        </div>

        <div>
          <label style={{ display: 'block', fontSize: '0.68rem', fontWeight: 700, color: 'var(--text-subtle)', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 5 }}>
            Issue Category
          </label>
          <select
            aria-label="Filter by Issue Category"
            className="form-select"
            style={{ padding: '8px 34px 8px 12px', fontSize: '0.82rem', background: '#171034' }}
            value={filters.category}
            onChange={e => onChange({ ...filters, category: e.target.value })}
          >
            <option value="ALL">All Issue Categories</option>
            {(options?.categories || []).map(c => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>

        <div>
          <label style={{ display: 'block', fontSize: '0.68rem', fontWeight: 700, color: 'var(--text-subtle)', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 5 }}>
            Contractor
          </label>
          <select
            aria-label="Filter by Contractor"
            className="form-select"
            style={{ padding: '8px 34px 8px 12px', fontSize: '0.82rem', background: '#171034' }}
            value={filters.contractorId}
            onChange={e => onChange({ ...filters, contractorId: e.target.value })}
          >
            <option value="ALL">All Contractors</option>
            {(options?.contractors || []).map(c => (
              <option key={c.id} value={c.id}>{c.orgName} ({c.contractorId})</option>
            ))}
          </select>
        </div>

        <div>
          <label style={{ display: 'block', fontSize: '0.68rem', fontWeight: 700, color: 'var(--text-subtle)', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 5 }}>
            Work Status
          </label>
          <select
            aria-label="Filter by Work Status"
            className="form-select"
            style={{ padding: '8px 34px 8px 12px', fontSize: '0.82rem', background: '#171034' }}
            value={filters.status}
            onChange={e => onChange({ ...filters, status: e.target.value })}
          >
            <option value="ALL">All Work Statuses</option>
            {(options?.statuses || []).map(s => (
              <option key={s.value} value={s.value}>{s.label}</option>
            ))}
          </select>
        </div>
      </div>
    </div>
  )
}
