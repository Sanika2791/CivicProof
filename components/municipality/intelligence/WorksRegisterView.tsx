"use client"

import { useEffect, useState } from 'react'
import { Download, Eye, Search, ChevronLeft, ChevronRight, Loader2 } from 'lucide-react'
import { buildFilterQueryString, formatDateIN, formatINR, GlobalFilterState } from './types'
import WorkOrderDossierDrawer from './WorkOrderDossierDrawer'

export default function WorksRegisterView({
  filters,
  onOpenAssetByDbId,
}: {
  filters: GlobalFilterState
  onOpenAssetByDbId?: (assetDbId: string) => void
}) {
  const [search, setSearch] = useState('')
  const [minCost, setMinCost] = useState('')
  const [maxCost, setMaxCost] = useState('')
  const [page, setPage] = useState(1)
  const [data, setData] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [selectedRow, setSelectedRow] = useState<any>(null)

  useEffect(() => {
    setPage(1)
  }, [filters, search, minCost, maxCost])

  useEffect(() => {
    let active = true
    setLoading(true)
    const qs = buildFilterQueryString(filters, {
      search: search.trim() || undefined,
      minCost: minCost.trim() || undefined,
      maxCost: maxCost.trim() || undefined,
      page,
      pageSize: 12,
    })
    fetch(`/api/municipality/work-orders?${qs}`)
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
  }, [filters, search, minCost, maxCost, page])

  const handleExportCsv = () => {
    const qs = buildFilterQueryString(filters, {
      search: search.trim() || undefined,
      minCost: minCost.trim() || undefined,
      maxCost: maxCost.trim() || undefined,
    })
    window.location.href = `/api/municipality/export?${qs}`
  }

  const items = data?.items || []
  const pagination = data?.pagination || { total: 0, page: 1, totalPages: 1 }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      {/* Search, Cost Range & Export toolbar */}
      <div
        style={{
          background: '#0D1425',
          border: '1px solid rgba(255,255,255,0.07)',
          borderRadius: 14,
          padding: '16px 20px',
          display: 'flex',
          flexWrap: 'wrap',
          gap: 12,
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, flex: 1, minWidth: 260 }}>
          <div style={{ position: 'relative', flex: '1 1 260px' }}>
            <Search size={15} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-subtle)' }} />
            <input
              type="text"
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search Complaint ID, Work Order ID, Asset ID, Location, Contractor..."
              className="form-input"
              style={{ paddingLeft: 36, paddingTop: 9, paddingBottom: 9, fontSize: '0.82rem' }}
            />
          </div>
          <input
            type="number"
            min="0"
            value={minCost}
            onChange={e => setMinCost(e.target.value)}
            placeholder="Min Cost (₹)"
            className="form-input"
            style={{ width: 130, padding: '9px 12px', fontSize: '0.82rem' }}
          />
          <input
            type="number"
            min="0"
            value={maxCost}
            onChange={e => setMaxCost(e.target.value)}
            placeholder="Max Cost (₹)"
            className="form-input"
            style={{ width: 130, padding: '9px 12px', fontSize: '0.82rem' }}
          />
        </div>

        <button
          type="button"
          onClick={handleExportCsv}
          className="btn-secondary"
          style={{ padding: '9px 16px', fontSize: '0.8rem', borderColor: 'rgba(53,217,197,0.4)', color: 'var(--cyan)' }}
        >
          <Download size={15} /> Export Filtered CSV ({pagination.total})
        </button>
      </div>

      {/* Table */}
      <div style={{ background: '#0D1425', border: '1px solid rgba(255,255,255,0.07)', borderRadius: 16, overflow: 'hidden' }}>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.8rem' }}>
            <thead>
              <tr style={{ background: 'rgba(23,16,52,0.85)' }}>
                {[
                  'Work Order ID',
                  'Complaint ID',
                  'Asset ID',
                  'Issue Category',
                  'Ward',
                  'Location',
                  'Assigned Contractor',
                  'Approved Cost',
                  'Actual Cost',
                  'Start Date',
                  'Completion Date',
                  'Verification',
                  'Warranty',
                  'Action',
                ].map(h => (
                  <th
                    key={h}
                    style={{
                      padding: '12px 12px',
                      textAlign: 'left',
                      fontSize: '0.68rem',
                      fontWeight: 800,
                      color: 'var(--text-subtle)',
                      textTransform: 'uppercase',
                      letterSpacing: '0.06em',
                      borderBottom: '1px solid rgba(255,255,255,0.07)',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={14} style={{ padding: 48, textAlign: 'center', color: 'var(--text-muted)' }}>
                    <Loader2 size={18} style={{ display: 'inline', animation: 'spin 1s linear infinite', marginRight: 8 }} />
                    Loading Infrastructure Work Register...
                  </td>
                </tr>
              ) : items.length === 0 ? (
                <tr>
                  <td colSpan={14} style={{ padding: 48, textAlign: 'center', color: 'var(--text-subtle)' }}>
                    No records available for the selected filters.
                  </td>
                </tr>
              ) : (
                items.map((row: any) => (
                  <tr
                    key={row.id}
                    onClick={() => setSelectedRow(row)}
                    style={{ borderBottom: '1px solid rgba(255,255,255,0.04)', cursor: 'pointer', transition: 'background 0.12s' }}
                    onMouseEnter={e => (e.currentTarget.style.background = 'rgba(138,111,245,0.06)')}
                    onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}
                  >
                    <td style={{ padding: '12px', fontFamily: 'monospace', fontWeight: 800, color: 'var(--yellow)', whiteSpace: 'nowrap' }}>{row.workOrderNumber}</td>
                    <td style={{ padding: '12px', fontFamily: 'monospace', color: 'var(--cyan)', whiteSpace: 'nowrap' }}>{row.complaintNumber}</td>
                    <td style={{ padding: '12px', fontFamily: 'monospace', color: 'var(--purple)', whiteSpace: 'nowrap' }}>{row.assetId}</td>
                    <td style={{ padding: '12px', fontWeight: 600, color: 'var(--text)', whiteSpace: 'nowrap' }}>{row.category}</td>
                    <td style={{ padding: '12px', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>{row.ward}</td>
                    <td style={{ padding: '12px', color: 'var(--text-muted)', maxWidth: 160, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{row.location}</td>
                    <td style={{ padding: '12px', color: 'var(--text)', whiteSpace: 'nowrap' }}>{row.contractorName}</td>
                    <td style={{ padding: '12px', fontWeight: 700, color: 'var(--text)', whiteSpace: 'nowrap' }}>{formatINR(row.approvedCost)}</td>
                    <td style={{ padding: '12px', fontWeight: 700, color: row.costDiff && row.costDiff > 0 ? 'var(--pink)' : 'var(--cyan)', whiteSpace: 'nowrap' }}>
                      {formatINR(row.actualCost)}
                    </td>
                    <td style={{ padding: '12px', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>{formatDateIN(row.workStartDate)}</td>
                    <td style={{ padding: '12px', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>{formatDateIN(row.completionDate)}</td>
                    <td style={{ padding: '12px', whiteSpace: 'nowrap' }}>
                      <span
                        style={{
                          padding: '3px 8px',
                          borderRadius: 100,
                          fontSize: '0.68rem',
                          fontWeight: 800,
                          background: row.verificationStatus === 'VERIFIED' ? 'rgba(53,208,127,0.12)' : row.verificationStatus === 'PENDING_VERIFICATION' ? 'rgba(53,217,197,0.12)' : 'rgba(255,255,255,0.06)',
                          color: row.verificationStatus === 'VERIFIED' ? 'var(--green)' : row.verificationStatus === 'PENDING_VERIFICATION' ? 'var(--cyan)' : 'var(--text-subtle)',
                        }}
                      >
                        {row.verificationStatus.replace(/_/g, ' ')}
                      </span>
                    </td>
                    <td style={{ padding: '12px', whiteSpace: 'nowrap' }}>
                      <span
                        style={{
                          padding: '3px 8px',
                          borderRadius: 100,
                          fontSize: '0.68rem',
                          fontWeight: 800,
                          background: row.warrantyStatus === 'ACTIVE' ? 'rgba(53,217,197,0.12)' : row.warrantyStatus === 'FAILED' ? 'rgba(255,79,163,0.15)' : 'rgba(255,255,255,0.05)',
                          color: row.warrantyStatus === 'ACTIVE' ? 'var(--cyan)' : row.warrantyStatus === 'FAILED' ? 'var(--pink)' : 'var(--text-subtle)',
                        }}
                      >
                        {row.warrantyStatus}
                      </span>
                    </td>
                    <td style={{ padding: '12px', whiteSpace: 'nowrap' }}>
                      <button
                        type="button"
                        onClick={e => {
                          e.stopPropagation()
                          setSelectedRow(row)
                        }}
                        style={{ display: 'inline-flex', alignItems: 'center', gap: 4, padding: '5px 10px', borderRadius: 7, background: 'rgba(138,111,245,0.15)', border: '1px solid rgba(138,111,245,0.35)', color: 'var(--purple)', fontSize: '0.72rem', fontWeight: 700, cursor: 'pointer' }}
                      >
                        <Eye size={13} /> Dossier
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div style={{ padding: '14px 20px', borderTop: '1px solid rgba(255,255,255,0.06)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.78rem', color: 'var(--text-muted)' }}>
          <span>Showing page {pagination.page} of {pagination.totalPages} ({pagination.total} total records)</span>
          <div style={{ display: 'flex', gap: 8 }}>
            <button
              type="button"
              disabled={pagination.page <= 1}
              onClick={() => setPage(p => Math.max(1, p - 1))}
              style={{ padding: '6px 10px', borderRadius: 8, background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)', color: 'var(--text)', cursor: pagination.page <= 1 ? 'not-allowed' : 'pointer', opacity: pagination.page <= 1 ? 0.4 : 1 }}
            >
              <ChevronLeft size={14} />
            </button>
            <button
              type="button"
              disabled={pagination.page >= pagination.totalPages}
              onClick={() => setPage(p => p + 1)}
              style={{ padding: '6px 10px', borderRadius: 8, background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)', color: 'var(--text)', cursor: pagination.page >= pagination.totalPages ? 'not-allowed' : 'pointer', opacity: pagination.page >= pagination.totalPages ? 0.4 : 1 }}
            >
              <ChevronRight size={14} />
            </button>
          </div>
        </div>
      </div>

      <WorkOrderDossierDrawer
        row={selectedRow}
        onClose={() => setSelectedRow(null)}
        onOpenAsset={assetDbId => {
          setSelectedRow(null)
          onOpenAssetByDbId?.(assetDbId)
        }}
      />
    </div>
  )
}
