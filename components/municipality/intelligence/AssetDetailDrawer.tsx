"use client"

import { X, AlertTriangle, CheckCircle2, Clock, MapPin, Wrench } from 'lucide-react'
import { formatDateIN, formatINR } from './types'

export default function AssetDetailDrawer({ asset, onClose }: { asset: any | null; onClose: () => void }) {
  if (!asset) return null

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 260,
        display: 'flex',
        justifyContent: 'flex-end',
        background: 'rgba(5, 3, 18, 0.75)',
        backdropFilter: 'blur(8px)',
      }}
      onClick={onClose}
    >
      <div
        onClick={e => e.stopPropagation()}
        style={{
          width: '100%',
          maxWidth: 780,
          height: '100%',
          background: '#0D1425',
          borderLeft: '1px solid rgba(53,217,197,0.3)',
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            padding: '22px 26px',
            background: 'linear-gradient(135deg, rgba(53,217,197,0.12), rgba(138,111,245,0.08))',
            borderBottom: '1px solid rgba(255,255,255,0.06)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
          }}
        >
          <div>
            <p style={{ fontSize: '0.7rem', fontWeight: 700, color: 'var(--cyan)', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
              Persistent Infrastructure Asset Memory
            </p>
            <h2 style={{ fontSize: '1.3rem', fontWeight: 900, fontFamily: 'monospace', color: 'var(--text)', marginTop: 4 }}>
              {asset.assetId} <span style={{ fontFamily: 'inherit', fontSize: '0.9rem', fontWeight: 600, color: 'var(--text-muted)' }}>({asset.type})</span>
            </h2>
            <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginTop: 4 }}>
              <MapPin size={13} style={{ display: 'inline', color: 'var(--purple)' }} /> {asset.location} • {asset.ward}
              {asset.latitude != null && asset.longitude != null && (
                <span style={{ fontFamily: 'monospace', marginLeft: 8, color: 'var(--cyan)' }}>
                  ({asset.latitude.toFixed(4)}, {asset.longitude.toFixed(4)})
                </span>
              )}
            </p>
          </div>
          <button type="button" onClick={onClose} style={{ padding: 8, borderRadius: 10, border: '1px solid rgba(255,255,255,0.1)', background: 'rgba(255,255,255,0.04)', color: 'var(--text-muted)', cursor: 'pointer' }}>
            <X size={18} />
          </button>
        </div>

        <div style={{ flex: 1, overflowY: 'auto', padding: '22px 26px', display: 'flex', flexDirection: 'column', gap: 18 }}>
          {/* Summary metrics */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: 10 }}>
            {[
              { label: 'Total Complaints', value: asset.totalComplaints, color: 'var(--text)' },
              { label: 'Repair Jobs', value: asset.totalRepairJobs, color: 'var(--cyan)' },
              { label: 'Confirmed Failures', value: asset.confirmedRecurrences, color: 'var(--pink)' },
              { label: 'Possible Recurrence', value: asset.possibleRecurrences, color: 'var(--yellow)' },
              { label: 'Avg Durability', value: asset.avgDurabilityDays ? `${asset.avgDurabilityDays}d` : '—', color: asset.avgDurabilityDays > 0 && asset.avgDurabilityDays < 30 ? 'var(--pink)' : 'var(--green)' },
              { label: 'Cumulative Spend', value: formatINR(asset.allTimeSpend), color: 'var(--yellow)' },
            ].map(m => (
              <div key={m.label} style={{ background: '#171034', borderRadius: 10, padding: 12, border: '1px solid rgba(255,255,255,0.06)' }}>
                <p style={{ fontSize: '0.66rem', color: 'var(--text-subtle)', textTransform: 'uppercase' }}>{m.label}</p>
                <p style={{ fontSize: '1.15rem', fontWeight: 900, color: m.color, marginTop: 4 }}>{m.value}</p>
              </div>
            ))}
          </div>

          {/* Contractors & Methods */}
          <div style={{ background: '#171034', borderRadius: 12, padding: 16, border: '1px solid rgba(255,255,255,0.06)', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <div>
              <p style={{ fontSize: '0.68rem', color: 'var(--text-subtle)', textTransform: 'uppercase', marginBottom: 6 }}>Contractors Involved</p>
              <p style={{ fontSize: '0.82rem', color: 'var(--text)' }}>{asset.previousContractors?.join(', ') || 'None recorded'}</p>
            </div>
            <div>
              <p style={{ fontSize: '0.68rem', color: 'var(--text-subtle)', textTransform: 'uppercase', marginBottom: 6 }}>Previous Repair Methods</p>
              <p style={{ fontSize: '0.82rem', color: 'var(--text)' }}>{asset.previousRepairMethods?.join(', ') || 'None recorded'}</p>
            </div>
          </div>

          {/* Repair Jobs & Before/After Photos */}
          <div style={{ background: '#171034', borderRadius: 12, padding: 16, border: '1px solid rgba(255,255,255,0.06)' }}>
            <h3 style={{ fontSize: '0.74rem', fontWeight: 800, color: 'var(--cyan)', textTransform: 'uppercase', marginBottom: 12 }}>
              <Wrench size={13} style={{ display: 'inline' }} /> Associated Repair Work Orders ({asset.workOrders?.length || 0})
            </h3>
            {asset.workOrders?.length > 0 ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {asset.workOrders.map((wo: any) => (
                  <div key={wo.id} style={{ padding: 12, borderRadius: 10, background: 'rgba(13,20,37,0.75)', border: '1px solid rgba(255,255,255,0.06)' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                      <strong style={{ fontFamily: 'monospace', color: 'var(--yellow)', fontSize: '0.84rem' }}>{wo.workOrderNumber}</strong>
                      <span style={{ fontSize: '0.74rem', fontWeight: 700, color: wo.verifiedDecision === 'APPROVE' ? 'var(--green)' : 'var(--cyan)' }}>{wo.status}</span>
                    </div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                      <span>Contractor: {wo.contractorName}</span>
                      <span>Approved: {formatINR(wo.approvedCost)}</span>
                      <span>Actual: {formatINR(wo.actualCost)}</span>
                      <span>Date: {formatDateIN(wo.createdAt)}</span>
                    </div>
                    {wo.repairPhotoUrl && (
                      <div style={{ marginTop: 8 }}>
                        <img src={wo.repairPhotoUrl} alt="Repair" style={{ width: 120, height: 76, objectFit: 'cover', borderRadius: 8, border: '1px solid rgba(53,217,197,0.25)' }} />
                      </div>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <p style={{ fontSize: '0.8rem', color: 'var(--text-subtle)' }}>No work orders recorded on this asset.</p>
            )}
          </div>

          {/* Durability Timeline */}
          <div style={{ background: '#171034', borderRadius: 12, padding: 16, border: '1px solid rgba(255,255,255,0.06)' }}>
            <h3 style={{ fontSize: '0.74rem', fontWeight: 800, color: 'var(--purple)', textTransform: 'uppercase', marginBottom: 12 }}>
              Repair Durability & Recurrence Timeline
            </h3>
            {asset.outcomes?.length > 0 ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {asset.outcomes.map((o: any) => (
                  <div key={o.id} style={{ padding: 12, borderRadius: 10, background: 'rgba(13,20,37,0.75)', border: `1px solid ${o.warrantyFailure ? 'rgba(255,79,163,0.3)' : 'rgba(53,208,127,0.2)'}` }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <strong style={{ fontSize: '0.84rem', color: 'var(--text)' }}>{o.interventionType || 'Repair Outcome'}</strong>
                      <span style={{ fontSize: '0.72rem', fontWeight: 800, color: o.outcomeStatus === 'FAILURE' ? 'var(--pink)' : o.outcomeStatus === 'SUCCESS' ? 'var(--green)' : 'var(--yellow)' }}>
                        {o.outcomeStatus === 'FAILURE' ? (
                          <><AlertTriangle size={12} style={{ display: 'inline' }} /> WARRANTY FAILURE</>
                        ) : o.outcomeStatus === 'SUCCESS' ? (
                          <><CheckCircle2 size={12} style={{ display: 'inline' }} /> NO RECURRENCE IN OBSERVED PERIOD</>
                        ) : (
                          <><Clock size={12} style={{ display: 'inline' }} /> ACTIVE OBSERVATION</>
                        )}
                      </span>
                    </div>
                    <div style={{ display: 'flex', gap: 16, fontSize: '0.76rem', color: 'var(--text-muted)', marginTop: 6 }}>
                      <span>Date: {formatDateIN(o.repairVerifiedAt || o.createdAt)}</span>
                      <span>Cost: {formatINR(o.actualCost ?? o.approvedCost)}</span>
                      <span>Durability: {o.actualDurability != null ? `${o.actualDurability}d (exp ${o.predictedDurability || 45}d)` : 'Observing'}</span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p style={{ fontSize: '0.8rem', color: 'var(--text-subtle)' }}>No outcome durability history recorded yet.</p>
            )}
          </div>

          {/* Historical Complaints */}
          <div style={{ background: '#171034', borderRadius: 12, padding: 16, border: '1px solid rgba(255,255,255,0.06)' }}>
            <h3 style={{ fontSize: '0.74rem', fontWeight: 800, color: 'var(--yellow)', textTransform: 'uppercase', marginBottom: 12 }}>
              Linked Citizen Complaints ({asset.complaints?.length || 0})
            </h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {(asset.complaints || []).map((c: any) => (
                <div key={c.id} style={{ padding: 10, borderRadius: 8, background: 'rgba(13,20,37,0.7)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.78rem' }}>
                  <div>
                    <strong style={{ color: 'var(--cyan)', fontFamily: 'monospace' }}>{c.complaintNumber}</strong>
                    <span style={{ color: 'var(--text)', marginLeft: 8 }}>{c.issueType}</span>
                    <p style={{ color: 'var(--text-subtle)', fontSize: '0.74rem', marginTop: 2 }}>{c.description}</p>
                  </div>
                  <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', flexShrink: 0 }}>{formatDateIN(c.createdAt)}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
