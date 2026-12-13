"use client"

import { useState } from 'react'
import { MapPin, ZoomIn, ZoomOut, RotateCcw } from 'lucide-react'
import { formatINR } from './types'

interface Hotspot {
  id: string
  assetId: string
  location: string
  ward: string
  latitude: number
  longitude: number
  category: string
  complaintCount: number
  repairCount: number
  verifiedCount: number
  cumulativeExpenditure: number
  status: string
  requiresInspection: boolean
  confirmedRecurrences: number
  possibleRecurrences: number
}

type MapLayer = 'ALL' | 'HOTSPOTS' | 'REPEATED' | 'VERIFIED' | 'HIGH_SPEND' | 'INSPECTION'

export default function InfrastructureHotspotMap({
  hotspots,
  assetsMissingGps,
  onSelectAsset,
}: {
  hotspots: Hotspot[]
  assetsMissingGps: number
  onSelectAsset: (assetDbId: string) => void
}) {
  const [layer, setLayer] = useState<MapLayer>('ALL')
  const [zoom, setZoom] = useState(1)
  const [hovered, setHovered] = useState<Hotspot | null>(null)

  const filtered = hotspots.filter(h => {
    if (layer === 'HOTSPOTS') return h.complaintCount >= 1
    if (layer === 'REPEATED') return h.repairCount >= 2 || h.confirmedRecurrences > 0
    if (layer === 'VERIFIED') return h.verifiedCount > 0
    if (layer === 'HIGH_SPEND') return h.cumulativeExpenditure >= 50000
    if (layer === 'INSPECTION') return h.requiresInspection
    return true
  })

  const lats = filtered.map(h => h.latitude)
  const lngs = filtered.map(h => h.longitude)
  const minLat = lats.length > 0 ? Math.min(...lats) : 15
  const maxLat = lats.length > 0 ? Math.max(...lats) : 20
  const minLng = lngs.length > 0 ? Math.min(...lngs) : 72
  const maxLng = lngs.length > 0 ? Math.max(...lngs) : 75

  const latSpan = Math.max(0.01, maxLat - minLat)
  const lngSpan = Math.max(0.01, maxLng - minLng)

  const W = 760
  const H = 310
  const pad = 44

  const project = (lat: number, lng: number) => {
    const nx = (lng - minLng) / lngSpan
    const ny = 1 - (lat - minLat) / latSpan
    const cx = pad + nx * (W - pad * 2)
    const cy = pad + ny * (H - pad * 2)
    // Apply zoom centered
    return {
      x: W / 2 + (cx - W / 2) * zoom,
      y: H / 2 + (cy - H / 2) * zoom,
    }
  }

  const getColor = (h: Hotspot) => {
    if (h.status === 'CHRONIC_FAILURE' || h.confirmedRecurrences > 0) return '#FF4FA3'
    if (h.requiresInspection) return '#FFC928'
    if (h.verifiedCount > 0) return '#35D07F'
    return '#35D9C5'
  }

  return (
    <div style={{ background: '#0D1425', border: '1px solid rgba(53,217,197,0.2)', borderRadius: 16, padding: 20 }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 10, marginBottom: 14 }}>
        <div>
          <h3 style={{ fontSize: '0.92rem', fontWeight: 800, color: 'var(--text)', display: 'flex', alignItems: 'center', gap: 8 }}>
            <MapPin size={16} style={{ color: 'var(--cyan)' }} /> Infrastructure GPS Hotspot Map
          </h3>
          <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
            Plotting {filtered.length} GPS-tagged asset location(s) ({assetsMissingGps} asset(s) lack stored GPS coordinates). Click any pin to open Asset Memory.
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <button type="button" onClick={() => setZoom(z => Math.min(2.5, Number((z + 0.3).toFixed(1))))} title="Zoom in" style={{ padding: 6, borderRadius: 8, background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.1)', color: 'var(--text-muted)', cursor: 'pointer' }}>
            <ZoomIn size={15} />
          </button>
          <button type="button" onClick={() => setZoom(z => Math.max(0.7, Number((z - 0.3).toFixed(1))))} title="Zoom out" style={{ padding: 6, borderRadius: 8, background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.1)', color: 'var(--text-muted)', cursor: 'pointer' }}>
            <ZoomOut size={15} />
          </button>
          <button type="button" onClick={() => setZoom(1)} title="Reset zoom" style={{ padding: 6, borderRadius: 8, background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.1)', color: 'var(--text-muted)', cursor: 'pointer' }}>
            <RotateCcw size={15} />
          </button>
        </div>
      </div>

      {/* Layer pills */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 14 }}>
        {[
          { id: 'ALL', label: 'All GPS Assets' },
          { id: 'HOTSPOTS', label: 'Complaint Hotspots' },
          { id: 'REPEATED', label: 'Repeated Repairs' },
          { id: 'VERIFIED', label: 'Verified Repairs' },
          { id: 'HIGH_SPEND', label: 'High-Expenditure (≥₹50K)' },
          { id: 'INSPECTION', label: 'Inspection Required' },
        ].map(l => (
          <button
            key={l.id}
            type="button"
            onClick={() => setLayer(l.id as MapLayer)}
            style={{
              padding: '5px 11px',
              borderRadius: 8,
              fontSize: '0.74rem',
              fontWeight: 700,
              cursor: 'pointer',
              border: layer === l.id ? '1px solid var(--cyan)' : '1px solid rgba(255,255,255,0.08)',
              background: layer === l.id ? 'rgba(53,217,197,0.14)' : 'rgba(255,255,255,0.03)',
              color: layer === l.id ? 'var(--cyan)' : 'var(--text-muted)',
            }}
          >
            {l.label}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div style={{ height: 240, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-subtle)', border: '1px dashed rgba(255,255,255,0.08)', borderRadius: 12 }}>
          No records available for the selected filters.
        </div>
      ) : (
        <div style={{ position: 'relative', borderRadius: 12, overflow: 'hidden', background: 'radial-gradient(circle at 50% 50%, #171034 0%, #090D1A 100%)', border: '1px solid rgba(138,111,245,0.18)' }}>
          <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 310, display: 'block' }}>
            {/* Coordinate grid */}
            {[0.2, 0.4, 0.6, 0.8].map(f => (
              <g key={f}>
                <line x1={0} y1={H * f} x2={W} y2={H * f} stroke="rgba(138,111,245,0.08)" />
                <line x1={W * f} y1={0} x2={W * f} y2={H} stroke="rgba(138,111,245,0.08)" />
              </g>
            ))}

            {filtered.map(h => {
              const { x, y } = project(h.latitude, h.longitude)
              const color = getColor(h)
              const radius = Math.min(18, 7 + h.complaintCount * 2 + h.repairCount)
              return (
                <g
                  key={h.id}
                  style={{ cursor: 'pointer' }}
                  onMouseEnter={() => setHovered(h)}
                  onMouseLeave={() => setHovered(null)}
                  onClick={() => onSelectAsset(h.id)}
                >
                  <circle cx={x} cy={y} r={radius + 6} fill={color} opacity={0.14} />
                  <circle cx={x} cy={y} r={radius} fill={color} opacity={0.85} stroke="#0D1425" strokeWidth={2} />
                  <text x={x} y={y - radius - 5} textAnchor="middle" fill="#F7F7FB" fontSize="10" fontWeight="700">
                    {h.assetId}
                  </text>
                </g>
              )
            })}
          </svg>

          {hovered && (
            <div style={{ position: 'absolute', bottom: 12, left: 12, background: '#171034', border: '1px solid rgba(53,217,197,0.4)', borderRadius: 10, padding: '10px 14px', fontSize: '0.78rem', maxWidth: 320, pointerEvents: 'none', boxShadow: '0 8px 24px rgba(0,0,0,0.5)' }}>
              <p style={{ fontFamily: 'monospace', fontWeight: 800, color: 'var(--cyan)' }}>{hovered.assetId}</p>
              <p style={{ color: 'var(--text)', fontWeight: 600 }}>{hovered.location} ({hovered.ward})</p>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.73rem', marginTop: 4 }}>
                Complaints: {hovered.complaintCount} • Repairs: {hovered.repairCount} • Spend: {formatINR(hovered.cumulativeExpenditure)}
              </p>
              <p style={{ color: 'var(--text-subtle)', fontSize: '0.7rem', fontFamily: 'monospace', marginTop: 2 }}>
                GPS: {hovered.latitude.toFixed(5)}, {hovered.longitude.toFixed(5)}
              </p>
            </div>
          )}
        </div>
      )}

      {/* Legend */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16, marginTop: 12, fontSize: '0.74rem', color: 'var(--text-muted)' }}>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}><span style={{ width: 10, height: 10, borderRadius: '50%', background: '#FF4FA3' }} /> Chronic Failure / Confirmed Recurrence</span>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}><span style={{ width: 10, height: 10, borderRadius: '50%', background: '#FFC928' }} /> Inspection Required</span>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}><span style={{ width: 10, height: 10, borderRadius: '50%', background: '#35D07F' }} /> Verified Repairs</span>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}><span style={{ width: 10, height: 10, borderRadius: '50%', background: '#35D9C5' }} /> Monitored Asset</span>
      </div>
    </div>
  )
}
