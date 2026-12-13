"use client"

import { useState } from 'react'

export interface ChartSeries {
  key: string
  label: string
  color: string
}

function EmptyChart({ message = 'No records available for the selected filters.' }: { message?: string }) {
  return (
    <div style={{ height: 210, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-subtle)', fontSize: '0.84rem', border: '1px dashed rgba(255,255,255,0.08)', borderRadius: 12 }}>
      {message}
    </div>
  )
}

export function MultiLineTrendChart({
  data,
  xKey,
  series,
  onPointClick,
}: {
  data: Array<Record<string, any>>
  xKey: string
  series: ChartSeries[]
  onPointClick?: (row: Record<string, any>) => void
}) {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null)
  if (!data || data.length === 0) return <EmptyChart />

  const w = 640
  const h = 220
  const padL = 44
  const padR = 20
  const padT = 18
  const padB = 34
  const plotW = w - padL - padR
  const plotH = h - padT - padB

  const maxVal = Math.max(
    1,
    ...data.flatMap(d => series.map(s => Number(d[s.key] || 0)))
  )

  const xPos = (i: number) => (data.length === 1 ? padL + plotW / 2 : padL + (i / (data.length - 1)) * plotW)
  const yPos = (val: number) => padT + plotH - (val / maxVal) * plotH

  return (
    <div style={{ position: 'relative' }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 14, marginBottom: 10 }}>
        {series.map(s => (
          <span key={s.key} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: '0.75rem', color: 'var(--text-muted)' }}>
            <span style={{ width: 10, height: 10, borderRadius: 3, background: s.color }} />
            {s.label}
          </span>
        ))}
      </div>

      <svg viewBox={`0 0 ${w} ${h}`} style={{ width: '100%', height: 220, overflow: 'visible' }}>
        {[0, 0.25, 0.5, 0.75, 1].map(frac => {
          const y = padT + plotH * (1 - frac)
          const tickVal = Math.round(maxVal * frac)
          return (
            <g key={frac}>
              <line x1={padL} y1={y} x2={w - padR} y2={y} stroke="rgba(255,255,255,0.06)" strokeDasharray="3 3" />
              <text x={padL - 8} y={y + 4} textAnchor="end" fill="#7B74A0" fontSize="10">
                {tickVal}
              </text>
            </g>
          )
        })}

        {series.map(s => {
          const pts = data.map((d, i) => `${xPos(i)},${yPos(Number(d[s.key] || 0))}`).join(' ')
          return (
            <g key={s.key}>
              {data.length > 1 && (
                <polyline fill="none" stroke={s.color} strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" points={pts} />
              )}
              {data.map((d, i) => (
                <circle
                  key={`${s.key}-${i}`}
                  cx={xPos(i)}
                  cy={yPos(Number(d[s.key] || 0))}
                  r={hoverIdx === i ? 5.5 : 4}
                  fill={s.color}
                  stroke="#0D1425"
                  strokeWidth="1.5"
                  style={{ cursor: onPointClick ? 'pointer' : 'default' }}
                  onMouseEnter={() => setHoverIdx(i)}
                  onMouseLeave={() => setHoverIdx(null)}
                  onClick={() => onPointClick?.(d)}
                />
              ))}
            </g>
          )
        })}

        {data.map((d, i) => (
          <text key={i} x={xPos(i)} y={h - 10} textAnchor="middle" fill="#B9B4D0" fontSize="10">
            {d[xKey]}
          </text>
        ))}
      </svg>

      {hoverIdx !== null && data[hoverIdx] && (
        <div
          style={{
            position: 'absolute',
            top: 32,
            right: 12,
            background: '#171034',
            border: '1px solid rgba(53,217,197,0.35)',
            borderRadius: 10,
            padding: '10px 12px',
            fontSize: '0.76rem',
            pointerEvents: 'none',
            boxShadow: '0 8px 24px rgba(0,0,0,0.45)',
            zIndex: 10,
          }}
        >
          <p style={{ fontWeight: 800, color: 'var(--text)', marginBottom: 4 }}>{data[hoverIdx][xKey]}</p>
          {series.map(s => (
            <div key={s.key} style={{ display: 'flex', justifyContent: 'space-between', gap: 14, color: 'var(--text-muted)' }}>
              <span style={{ color: s.color }}>{s.label}:</span>
              <strong style={{ color: 'var(--text)' }}>{data[hoverIdx][s.key] ?? 0}</strong>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

export function GroupedBarChart({
  data,
  xKey,
  series,
  valuePrefix = '',
  onBarClick,
}: {
  data: Array<Record<string, any>>
  xKey: string
  series: ChartSeries[]
  valuePrefix?: string
  onBarClick?: (row: Record<string, any>) => void
}) {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null)
  if (!data || data.length === 0) return <EmptyChart />

  const w = 640
  const h = 230
  const padL = valuePrefix ? 60 : 40
  const padR = 16
  const padT = 18
  const padB = 42
  const plotW = w - padL - padR
  const plotH = h - padT - padB

  const maxVal = Math.max(
    1,
    ...data.flatMap(d => series.map(s => Number(d[s.key] || 0)))
  )

  const groupW = plotW / data.length
  const barW = Math.max(8, Math.min(24, (groupW * 0.72) / series.length))

  const fmtTick = (v: number) => {
    if (!valuePrefix) return String(Math.round(v))
    if (v >= 100000) return `${valuePrefix}${(v / 100000).toFixed(1)}L`
    if (v >= 1000) return `${valuePrefix}${(v / 1000).toFixed(0)}K`
    return `${valuePrefix}${Math.round(v)}`
  }

  return (
    <div style={{ position: 'relative' }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 14, marginBottom: 10 }}>
        {series.map(s => (
          <span key={s.key} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: '0.75rem', color: 'var(--text-muted)' }}>
            <span style={{ width: 10, height: 10, borderRadius: 3, background: s.color }} />
            {s.label}
          </span>
        ))}
      </div>

      <svg viewBox={`0 0 ${w} ${h}`} style={{ width: '100%', height: 230 }}>
        {[0, 0.25, 0.5, 0.75, 1].map(frac => {
          const y = padT + plotH * (1 - frac)
          return (
            <g key={frac}>
              <line x1={padL} y1={y} x2={w - padR} y2={y} stroke="rgba(255,255,255,0.06)" strokeDasharray="3 3" />
              <text x={padL - 8} y={y + 4} textAnchor="end" fill="#7B74A0" fontSize="10">
                {fmtTick(maxVal * frac)}
              </text>
            </g>
          )
        })}

        {data.map((d, i) => {
          const groupStart = padL + i * groupW + (groupW - barW * series.length) / 2
          return (
            <g
              key={i}
              style={{ cursor: onBarClick ? 'pointer' : 'default' }}
              onMouseEnter={() => setHoverIdx(i)}
              onMouseLeave={() => setHoverIdx(null)}
              onClick={() => onBarClick?.(d)}
            >
              {series.map((s, si) => {
                const val = Number(d[s.key] || 0)
                const barH = (val / maxVal) * plotH
                const x = groupStart + si * barW
                const y = padT + plotH - barH
                return (
                  <rect
                    key={s.key}
                    x={x}
                    y={y}
                    width={Math.max(4, barW - 2)}
                    height={Math.max(2, barH)}
                    rx={3}
                    fill={s.color}
                    opacity={hoverIdx === null || hoverIdx === i ? 0.92 : 0.45}
                  />
                )
              })}
              <text
                x={padL + i * groupW + groupW / 2}
                y={h - 14}
                textAnchor="middle"
                fill="#B9B4D0"
                fontSize="10"
              >
                {String(d[xKey]).length > 14 ? `${String(d[xKey]).slice(0, 12)}..` : d[xKey]}
              </text>
            </g>
          )
        })}
      </svg>

      {hoverIdx !== null && data[hoverIdx] && (
        <div
          style={{
            position: 'absolute',
            top: 30,
            right: 12,
            background: '#171034',
            border: '1px solid rgba(138,111,245,0.4)',
            borderRadius: 10,
            padding: '10px 12px',
            fontSize: '0.76rem',
            pointerEvents: 'none',
            boxShadow: '0 8px 24px rgba(0,0,0,0.45)',
            zIndex: 10,
          }}
        >
          <p style={{ fontWeight: 800, color: 'var(--text)', marginBottom: 4 }}>{data[hoverIdx][xKey]}</p>
          {series.map(s => (
            <div key={s.key} style={{ display: 'flex', justifyContent: 'space-between', gap: 14, color: 'var(--text-muted)' }}>
              <span style={{ color: s.color }}>{s.label}:</span>
              <strong style={{ color: 'var(--text)' }}>
                {valuePrefix}{Number(data[hoverIdx][s.key] || 0).toLocaleString('en-IN')}
              </strong>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

export function HorizontalBarList({
  items,
  labelKey,
  valueKey,
  color = 'var(--cyan)',
  valuePrefix = '',
  onItemClick,
}: {
  items: Array<Record<string, any>>
  labelKey: string
  valueKey: string
  color?: string
  valuePrefix?: string
  onItemClick?: (item: Record<string, any>) => void
}) {
  if (!items || items.length === 0) return <EmptyChart />
  const maxVal = Math.max(1, ...items.map(i => Number(i[valueKey] || 0)))

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      {items.map((item, idx) => {
        const val = Number(item[valueKey] || 0)
        const pct = Math.max(2, Math.round((val / maxVal) * 100))
        return (
          <div
            key={idx}
            onClick={() => onItemClick?.(item)}
            style={{
              cursor: onItemClick ? 'pointer' : 'default',
              padding: '6px 8px',
              borderRadius: 8,
              transition: 'background 0.15s',
            }}
            onMouseEnter={e => { if (onItemClick) e.currentTarget.style.background = 'rgba(255,255,255,0.04)' }}
            onMouseLeave={e => { if (onItemClick) e.currentTarget.style.background = 'transparent' }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', marginBottom: 4 }}>
              <span style={{ color: 'var(--text)', fontWeight: 600 }}>{item[labelKey]}</span>
              <span style={{ color, fontWeight: 800 }}>
                {valuePrefix}{val.toLocaleString('en-IN')}
              </span>
            </div>
            <div style={{ height: 8, background: 'rgba(255,255,255,0.06)', borderRadius: 100, overflow: 'hidden' }}>
              <div style={{ width: `${pct}%`, height: '100%', background: color, borderRadius: 100 }} />
            </div>
          </div>
        )
      })}
    </div>
  )
}

export function DonutDistributionChart({
  items,
  labelKey,
  valueKey,
  colors = ['#35D9C5', '#8A6FF5', '#FFC928', '#35D07F', '#FF4FA3', '#F5A623', '#7B74A0'],
  onSliceClick,
}: {
  items: Array<Record<string, any>>
  labelKey: string
  valueKey: string
  colors?: string[]
  onSliceClick?: (item: Record<string, any>) => void
}) {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null)
  const nonZero = (items || []).filter(i => Number(i[valueKey] || 0) > 0)
  if (nonZero.length === 0) return <EmptyChart />

  const total = nonZero.reduce((s, i) => s + Number(i[valueKey] || 0), 0)
  const radius = 58
  const circumference = 2 * Math.PI * radius
  let offset = 0

  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 20 }}>
      <div style={{ position: 'relative', width: 156, height: 156, flexShrink: 0 }}>
        <svg viewBox="0 0 160 160" style={{ width: 156, height: 156, transform: 'rotate(-90deg)' }}>
          {nonZero.map((item, idx) => {
            const val = Number(item[valueKey] || 0)
            const segLen = (val / total) * circumference
            const strokeDasharray = `${segLen} ${circumference - segLen}`
            const strokeDashoffset = -offset
            offset += segLen
            const color = colors[idx % colors.length]
            return (
              <circle
                key={idx}
                cx="80"
                cy="80"
                r={radius}
                fill="transparent"
                stroke={color}
                strokeWidth={hoverIdx === idx ? 24 : 20}
                strokeDasharray={strokeDasharray}
                strokeDashoffset={strokeDashoffset}
                style={{ cursor: onSliceClick ? 'pointer' : 'default', transition: 'stroke-width 0.15s' }}
                onMouseEnter={() => setHoverIdx(idx)}
                onMouseLeave={() => setHoverIdx(null)}
                onClick={() => onSliceClick?.(item)}
              />
            )
          })}
        </svg>
        <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', pointerEvents: 'none' }}>
          <span style={{ fontSize: '1.4rem', fontWeight: 900, color: 'var(--text)' }}>
            {hoverIdx !== null ? nonZero[hoverIdx][valueKey] : total}
          </span>
          <span style={{ fontSize: '0.68rem', color: 'var(--text-subtle)', textTransform: 'uppercase' }}>
            {hoverIdx !== null ? String(nonZero[hoverIdx][labelKey]).slice(0, 12) : 'Total'}
          </span>
        </div>
      </div>

      <div style={{ flex: 1, minWidth: 180, display: 'flex', flexDirection: 'column', gap: 8 }}>
        {nonZero.map((item, idx) => {
          const val = Number(item[valueKey] || 0)
          const pct = Math.round((val / total) * 100)
          const color = colors[idx % colors.length]
          return (
            <button
              key={idx}
              type="button"
              onClick={() => onSliceClick?.(item)}
              onMouseEnter={() => setHoverIdx(idx)}
              onMouseLeave={() => setHoverIdx(null)}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 8,
                padding: '6px 10px',
                borderRadius: 8,
                border: '1px solid rgba(255,255,255,0.05)',
                background: hoverIdx === idx ? 'rgba(255,255,255,0.06)' : 'rgba(255,255,255,0.02)',
                cursor: onSliceClick ? 'pointer' : 'default',
                textAlign: 'left',
              }}
            >
              <span style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.78rem', color: 'var(--text)' }}>
                <span style={{ width: 9, height: 9, borderRadius: 2, background: color, flexShrink: 0 }} />
                {item[labelKey]}
              </span>
              <span style={{ fontSize: '0.78rem', fontWeight: 800, color }}>
                {val} ({pct}%)
              </span>
            </button>
          )
        })}
      </div>
    </div>
  )
}
