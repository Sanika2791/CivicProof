"use client"

import { useEffect, useState } from 'react'
import { AlertTriangle, Eye, Loader2 } from 'lucide-react'
import { buildFilterQueryString, formatINR, GlobalFilterState } from './types'
import InfrastructureHotspotMap from './InfrastructureHotspotMap'
import AssetDetailDrawer from './AssetDetailDrawer'

export default function AssetIntelligenceView({
  filters,
  initialAssetDbId,
  onClearInitialAsset,
}: {
  filters: GlobalFilterState
  initialAssetDbId?: string | null
  onClearInitialAsset?: () => void
}) {
  const [data, setData] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [selectedAsset, setSelectedAsset] = useState<any>(null)

  useEffect(() => {
    let active = true
    setLoading(true)
    const qs = buildFilterQueryString(filters)
    fetch(`/api/municipality/assets?${qs}`)
      .then(r => r.json())
      .then(json => {
        if (!active) return
        setData(json)
        if (initialAssetDbId && Array.isArray(json.assets)) {
          const found = json.assets.find((a: any) => a.id === initialAssetDbId)
          if (found) setSelectedAsset(found)
          onClearInitialAsset?.()
        }
      })
      .catch(console.error)
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [filters, initialAssetDbId])

  if (loading) {
    return (
      <div style={{ padding: 64, textAlign: 'center', color: 'var(--text-muted)' }}>
        <Loader2 size={22} style={{ display: 'inline', animation: 'spin 1s linear infinite', marginRight: 8 }} />
        Loading Infrastructure Health & Asset Memory...
      </div>
    )
  }

  if (!data?.summary) return null
  const s = data.summary
  const chronic = data.chronicAssets || []
  const assets = data.assets || []

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
      {/* 6A. Asset Performance Dashboard KPIs */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: 14 }}>
        {[
          { label: 'Total Registered Assets', value: s.totalRegisteredAssets, color: 'var(--cyan)' },
          { label: 'Assets Requiring Inspection', value: s.assetsRequiringInspection, color: 'var(--yellow)' },
          { label: 'Assets with Repeated Repairs', value: s.assetsWithRepeatedRepairs, color: 'var(--purple)' },
          { label: 'Active Warranties', value: s.assetsWithActiveWarranties, color: 'var(--green)' },
          { label: 'Confirmed / Possible Recurrence', value: `${s.assetsWithConfirmedRecurrence} / ${s.assetsWithPossibleRecurrence}`, color: 'var(--pink)' },
          { label: 'Cumulative Asset Expenditure', value: formatINR(s.totalAssetExpenditure), color: 'var(--yellow)' },
        ].map(c => (
          <div key={c.label} style={{ background: '#0D1425', border: '1px solid rgba(255,255,255,0.07)', borderRadius: 14, padding: '16px 18px' }}>
            <p style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-muted)', marginBottom: 6 }}>{c.label}</p>
            <p style={{ fontSize: '1.6rem', fontWeight: 900, color: c.color }}>{c.value}</p>
          </div>
        ))}
      </div>

      {/* 6C. Infrastructure Hotspot Map */}
      <InfrastructureHotspotMap
        hotspots={data.hotspots || []}
        assetsMissingGps={data.assetsMissingGps || 0}
        onSelectAsset={id => {
          const found = assets.find((a: any) => a.id === id)
          if (found) setSelectedAsset(found)
        }}
      />

      {/* 6B. Chronic Failure Assets Table */}
      <div style={{ background: '#0D1425', border: '1px solid rgba(255,79,163,0.28)', borderRadius: 16, overflow: 'hidden' }}>
        <div style={{ padding: '16px 20px', borderBottom: '1px solid rgba(255,255,255,0.06)', background: 'rgba(255,79,163,0.05)', display: 'flex', alignItems: 'center', gap: 8 }}>
          <AlertTriangle size={16} style={{ color: 'var(--pink)' }} />
          <h3 style={{ fontSize: '0.92rem', fontWeight: 800, color: 'var(--pink)' }}>Chronic Failure & High-Attention Assets ({chronic.length})</h3>
        </div>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.8rem' }}>
            <thead>
              <tr style={{ background: 'rgba(23,16,52,0.85)' }}>
                {['Asset ID', 'Location', 'Ward', 'Repair Count', 'Recurrences (Conf / Poss)', 'Cumulative Spending', 'Avg Durability', 'Risk Status', 'Action'].map(h => (
                  <th key={h} style={{ padding: '11px 14px', textAlign: 'left', fontSize: '0.68rem', fontWeight: 800, color: 'var(--text-subtle)', textTransform: 'uppercase', borderBottom: '1px solid rgba(255,255,255,0.06)', whiteSpace: 'nowrap' }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {chronic.length === 0 ? (
                <tr><td colSpan={9} style={{ padding: 36, textAlign: 'center', color: 'var(--text-subtle)' }}>No records available for the selected filters.</td></tr>
              ) : chronic.map((a: any) => (
                <tr key={a.id} style={{ borderBottom: '1px solid rgba(255,255,255,0.04)', cursor: 'pointer' }} onClick={() => setSelectedAsset(a)}>
                  <td style={{ padding: '12px 14px', fontFamily: 'monospace', fontWeight: 800, color: 'var(--cyan)' }}>{a.assetId}</td>
                  <td style={{ padding: '12px 14px', color: 'var(--text)' }}>{a.location}</td>
                  <td style={{ padding: '12px 14px', color: 'var(--text-muted)' }}>{a.ward}</td>
                  <td style={{ padding: '12px 14px', fontWeight: 700 }}>{a.totalRepairJobs}</td>
                  <td style={{ padding: '12px 14px', fontWeight: 800, color: a.confirmedRecurrences > 0 ? 'var(--pink)' : 'var(--text-muted)' }}>
                    {a.confirmedRecurrences} / {a.possibleRecurrences}
                  </td>
                  <td style={{ padding: '12px 14px', fontWeight: 700, color: 'var(--yellow)' }}>{formatINR(a.allTimeSpend)}</td>
                  <td style={{ padding: '12px 14px', fontWeight: 700, color: a.avgDurabilityDays > 0 && a.avgDurabilityDays < 30 ? 'var(--pink)' : 'var(--green)' }}>
                    {a.avgDurabilityDays ? `${a.avgDurabilityDays} days` : '—'}
                  </td>
                  <td style={{ padding: '12px 14px' }}>
                    <span style={{ padding: '3px 9px', borderRadius: 100, fontSize: '0.68rem', fontWeight: 800, background: a.status === 'CHRONIC_FAILURE' ? 'rgba(255,79,163,0.16)' : 'rgba(255,201,40,0.16)', color: a.status === 'CHRONIC_FAILURE' ? 'var(--pink)' : 'var(--yellow)' }}>
                      {a.status.replace(/_/g, ' ')}
                    </span>
                  </td>
                  <td style={{ padding: '12px 14px' }}>
                    <button type="button" onClick={e => { e.stopPropagation(); setSelectedAsset(a) }} style={{ display: 'inline-flex', alignItems: 'center', gap: 5, padding: '5px 10px', borderRadius: 7, background: 'rgba(53,217,197,0.12)', border: '1px solid rgba(53,217,197,0.35)', color: 'var(--cyan)', fontSize: '0.74rem', fontWeight: 700, cursor: 'pointer' }}>
                      <Eye size={13} /> Detail
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* All Registered Assets Registry */}
      <div style={{ background: '#0D1425', border: '1px solid rgba(255,255,255,0.07)', borderRadius: 16, overflow: 'hidden' }}>
        <div style={{ padding: '16px 20px', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
          <h3 style={{ fontSize: '0.92rem', fontWeight: 800, color: 'var(--text)' }}>Complete Persistent Asset Registry ({assets.length})</h3>
        </div>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.8rem' }}>
            <thead>
              <tr style={{ background: 'rgba(23,16,52,0.85)' }}>
                {['Asset ID', 'Category', 'Ward & Location', 'Complaints', 'Work Orders', 'Contractors', 'Spend', 'Latest Outcome', 'Action'].map(h => (
                  <th key={h} style={{ padding: '11px 14px', textAlign: 'left', fontSize: '0.68rem', fontWeight: 800, color: 'var(--text-subtle)', textTransform: 'uppercase', borderBottom: '1px solid rgba(255,255,255,0.06)', whiteSpace: 'nowrap' }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {assets.length === 0 ? (
                <tr><td colSpan={9} style={{ padding: 36, textAlign: 'center', color: 'var(--text-subtle)' }}>No records available for the selected filters.</td></tr>
              ) : assets.map((a: any) => (
                <tr key={a.id} style={{ borderBottom: '1px solid rgba(255,255,255,0.04)', cursor: 'pointer' }} onClick={() => setSelectedAsset(a)}>
                  <td style={{ padding: '12px 14px', fontFamily: 'monospace', fontWeight: 800, color: 'var(--cyan)' }}>{a.assetId}</td>
                  <td style={{ padding: '12px 14px', color: 'var(--text)' }}>{a.issueCategory}</td>
                  <td style={{ padding: '12px 14px', color: 'var(--text-muted)' }}>{a.ward} — {a.location}</td>
                  <td style={{ padding: '12px 14px', fontWeight: 700 }}>{a.totalComplaints}</td>
                  <td style={{ padding: '12px 14px', fontWeight: 700 }}>{a.uniqueWorkOrders}</td>
                  <td style={{ padding: '12px 14px', color: 'var(--text-muted)', maxWidth: 160, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{a.previousContractors?.join(', ') || '—'}</td>
                  <td style={{ padding: '12px 14px', fontWeight: 700, color: 'var(--yellow)' }}>{formatINR(a.allTimeSpend)}</td>
                  <td style={{ padding: '12px 14px', fontSize: '0.74rem', color: 'var(--text-muted)' }}>{a.latestRepairOutcome}</td>
                  <td style={{ padding: '12px 14px' }}>
                    <button type="button" onClick={e => { e.stopPropagation(); setSelectedAsset(a) }} style={{ padding: '5px 10px', borderRadius: 7, background: 'rgba(138,111,245,0.14)', border: '1px solid rgba(138,111,245,0.35)', color: 'var(--purple)', fontSize: '0.74rem', fontWeight: 700, cursor: 'pointer' }}>
                      Memory
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <AssetDetailDrawer asset={selectedAsset} onClose={() => setSelectedAsset(null)} />
    </div>
  )
}
