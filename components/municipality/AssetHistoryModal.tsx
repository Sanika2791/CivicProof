"use client"

import { useState, useEffect } from 'react'
import { X, Clock, TrendingDown, CheckCircle2, AlertTriangle, Loader2, History } from 'lucide-react'

interface AssetHistoryModalProps {
  isOpen: boolean
  onClose: () => void
  asset: any
}

export default function AssetHistoryModal({ isOpen, onClose, asset }: AssetHistoryModalProps) {
  const [fullAsset, setFullAsset] = useState<any>(null)
  const [isLoading, setIsLoading] = useState(false)

  useEffect(() => {
    if (isOpen && asset?.id) {
      setIsLoading(true)
      fetch(`/api/assets/${asset.id}`)
        .then(r => r.json())
        .then(data => setFullAsset(data))
        .catch(console.error)
        .finally(() => setIsLoading(false))
    }
  }, [isOpen, asset])

  if (!isOpen || !asset) return null

  const outcomes = fullAsset?.outcomes || []
  const isChronic = (asset.status === 'CHRONIC_FAILURE') || (asset.failureCount >= 2 && asset.avgDurabilityDays > 0 && asset.avgDurabilityDays < 30)

  return (
    <div style={{
      position: 'fixed', inset: 0, zIndex: 300,
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      background: 'rgba(0,0,0,0.8)', backdropFilter: 'blur(12px)',
      padding: 24
    }}>
      <div className="animate-fade-in-up" style={{
        width: '100%', maxWidth: 800,
        background: 'var(--bg-surface)',
        border: '1px solid rgba(53,217,197,0.2)',
        borderRadius: 20,
        boxShadow: '0 0 60px rgba(53,217,197,0.08), 0 32px 64px rgba(0,0,0,0.6)',
        overflow: 'hidden',
        display: 'flex', flexDirection: 'column',
        maxHeight: 'calc(100vh - 48px)'
      }}>
        {/* Header */}
        <div style={{
          padding: '24px 28px 20px',
          background: 'linear-gradient(135deg, rgba(53,217,197,0.08) 0%, rgba(138,111,245,0.04) 100%)',
          borderBottom: '1px solid rgba(255,255,255,0.05)',
          display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexShrink: 0
        }}>
          <div>
            <div style={{ width: 36, height: 3, background: 'linear-gradient(90deg, var(--cyan), var(--purple))', borderRadius: 2, marginBottom: 12 }} />
            <h2 style={{ fontSize: '1.2rem', fontWeight: 900, color: 'var(--text)', letterSpacing: '-0.02em', marginBottom: 4 }}>
              Asset History: <span style={{ color: 'var(--cyan)', fontFamily: 'monospace' }}>{asset.assetId}</span>
            </h2>
            <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>{asset.location}</p>
          </div>
          <button onClick={onClose} style={{ padding: 8, borderRadius: 10, border: '1px solid rgba(255,255,255,0.08)', background: 'rgba(255,255,255,0.03)', color: 'var(--text-muted)', cursor: 'pointer' }}>
            <X size={18} />
          </button>
        </div>

        {/* Asset Stats */}
        <div style={{ padding: '20px 28px', borderBottom: '1px solid rgba(255,255,255,0.05)', background: 'rgba(13,8,32,0.3)', flexShrink: 0 }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 12 }}>
            {[
              { label: 'Type', value: asset.type, color: 'var(--text)' },
              { label: 'Total Repairs', value: asset.historyCount, color: 'var(--cyan)' },
              { label: 'Warranty Failures', value: asset.failureCount, color: 'var(--pink)' },
              { label: 'Avg Durability', value: `${asset.avgDurabilityDays || '—'} days`, color: asset.avgDurabilityDays < 30 ? 'var(--pink)' : 'var(--green)' },
              { label: 'Total Spend', value: `₹${(asset.totalSpend || 0).toLocaleString()}`, color: 'var(--yellow)' },
            ].map(s => (
              <div key={s.label} style={{ background: 'rgba(13,8,32,0.5)', borderRadius: 10, padding: '12px 14px', border: '1px solid rgba(255,255,255,0.06)' }}>
                <p style={{ fontSize: '0.65rem', color: 'var(--text-subtle)', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 4 }}>{s.label}</p>
                <p style={{ fontSize: '1rem', fontWeight: 800, color: s.color }}>{s.value}</p>
              </div>
            ))}
          </div>

          {isChronic && (
            <div style={{ marginTop: 14, padding: '12px 16px', background: 'rgba(255,79,163,0.08)', border: '1px solid rgba(255,79,163,0.3)', borderRadius: 10, display: 'flex', alignItems: 'center', gap: 10 }}>
              <AlertTriangle size={16} style={{ color: 'var(--pink)', flexShrink: 0 }} />
              <div>
                <p style={{ fontWeight: 800, color: 'var(--pink)', fontSize: '0.85rem' }}>CHRONIC FAILURE ASSET</p>
                <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: 2 }}>
                  Historical evidence suggests repeating the same intervention may have low durability. A different approach or field inspection should be considered.
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Timeline */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '28px' }}>
          <h3 style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--cyan)', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 20, display: 'flex', alignItems: 'center', gap: 8 }}>
            <History size={14} /> Repair Timeline
          </h3>

          {isLoading ? (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 48, color: 'var(--text-muted)' }}>
              <Loader2 size={20} style={{ animation: 'spin 1s linear infinite', marginRight: 10 }} /> Loading history...
            </div>
          ) : outcomes.length === 0 ? (
            <div style={{ textAlign: 'center', padding: 48, color: 'var(--text-subtle)', fontSize: '0.9rem' }}>
              No repair history recorded yet for this asset.
            </div>
          ) : (
            <div style={{ position: 'relative' }}>
              {/* Timeline line */}
              <div style={{ position: 'absolute', left: 15, top: 0, bottom: 0, width: 2, background: 'rgba(255,255,255,0.05)' }} />

              {outcomes.map((outcome: any, idx: number) => (
                <div key={outcome.id} style={{ display: 'flex', gap: 20, marginBottom: 24, position: 'relative' }}>
                  {/* Timeline dot */}
                  <div style={{ flexShrink: 0, width: 32, height: 32, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1,
                    background: outcome.outcomeStatus === 'FAILURE' ? 'rgba(255,79,163,0.2)' : outcome.outcomeStatus === 'SUCCESS' ? 'rgba(53,208,127,0.2)' : 'rgba(255,201,40,0.2)',
                    border: `2px solid ${outcome.outcomeStatus === 'FAILURE' ? 'var(--pink)' : outcome.outcomeStatus === 'SUCCESS' ? 'var(--green)' : 'var(--yellow)'}`
                  }}>
                    {outcome.outcomeStatus === 'FAILURE'
                      ? <AlertTriangle size={14} style={{ color: 'var(--pink)' }} />
                      : outcome.outcomeStatus === 'SUCCESS'
                      ? <CheckCircle2 size={14} style={{ color: 'var(--green)' }} />
                      : <Clock size={14} style={{ color: 'var(--yellow)' }} />
                    }
                  </div>

                  {/* Entry card */}
                  <div style={{ flex: 1, background: 'rgba(13,8,32,0.4)', border: `1px solid ${outcome.outcomeStatus === 'FAILURE' ? 'rgba(255,79,163,0.2)' : outcome.outcomeStatus === 'SUCCESS' ? 'rgba(53,208,127,0.2)' : 'rgba(255,201,40,0.15)'}`, borderRadius: 12, padding: '16px 20px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 10 }}>
                      <div>
                        <p style={{ fontSize: '0.7rem', color: 'var(--text-subtle)', marginBottom: 4 }}>
                          {outcome.createdAt ? new Date(outcome.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : 'Date unknown'}
                        </p>
                        <p style={{ fontWeight: 800, color: 'var(--text)', fontSize: '0.95rem' }}>
                          {outcome.interventionType || 'Repair'}
                        </p>
                      </div>
                      <span style={{
                        padding: '4px 10px', borderRadius: 100, fontSize: '0.68rem', fontWeight: 800,
                        background: outcome.outcomeStatus === 'FAILURE' ? 'rgba(255,79,163,0.15)' : outcome.outcomeStatus === 'SUCCESS' ? 'rgba(53,208,127,0.15)' : 'rgba(255,201,40,0.15)',
                        color: outcome.outcomeStatus === 'FAILURE' ? 'var(--pink)' : outcome.outcomeStatus === 'SUCCESS' ? 'var(--green)' : 'var(--yellow)'
                      }}>
                        {outcome.outcomeStatus === 'FAILURE' ? 'WARRANTY FAILURE' : outcome.outcomeStatus === 'SUCCESS' ? 'DURABLE SUCCESS' : 'PENDING'}
                      </span>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10 }}>
                      <div>
                        <p style={{ fontSize: '0.65rem', color: 'var(--text-subtle)', marginBottom: 2 }}>Cost</p>
                        <p style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--cyan)' }}>
                          ₹{(outcome.approvedCost || 0).toLocaleString()}
                        </p>
                      </div>
                      <div>
                        <p style={{ fontSize: '0.65rem', color: 'var(--text-subtle)', marginBottom: 2 }}>Expected Durability</p>
                        <p style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--text-muted)' }}>
                          {outcome.predictedDurability ? `${outcome.predictedDurability} days` : '—'}
                        </p>
                      </div>
                      <div>
                        <p style={{ fontSize: '0.65rem', color: 'var(--text-subtle)', marginBottom: 2 }}>Actual Durability</p>
                        <p style={{ fontSize: '0.85rem', fontWeight: 700, color: outcome.actualDurability && outcome.predictedDurability && outcome.actualDurability < outcome.predictedDurability * 0.8 ? 'var(--pink)' : 'var(--green)' }}>
                          {outcome.actualDurability ? `${outcome.actualDurability} days` : '—'}
                        </p>
                      </div>
                    </div>

                    {outcome.durabilityStatus && outcome.actualDurability && (
                      <div style={{ marginTop: 10, display: 'flex', alignItems: 'center', gap: 6 }}>
                        <TrendingDown size={12} style={{ color: outcome.durabilityStatus === 'BELOW_EXPECTATION' ? 'var(--pink)' : 'var(--green)' }} />
                        <span style={{ fontSize: '0.72rem', color: outcome.durabilityStatus === 'BELOW_EXPECTATION' ? 'var(--pink)' : outcome.durabilityStatus === 'ABOVE_EXPECTATION' ? 'var(--green)' : 'var(--text-muted)', fontWeight: 700 }}>
                          {outcome.durabilityStatus === 'BELOW_EXPECTATION' ? '🔴 BELOW EXPECTATION' : outcome.durabilityStatus === 'ABOVE_EXPECTATION' ? '🟢 ABOVE EXPECTATION' : '🟡 MET EXPECTATION'}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
