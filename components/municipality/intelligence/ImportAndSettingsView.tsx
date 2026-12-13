"use client"

import { useEffect, useState } from 'react'
import { CheckCircle2, FileSpreadsheet, History, Loader2, Upload, AlertTriangle } from 'lucide-react'
import { formatDateIN, formatINR } from './types'

const TARGET_FIELDS = [
  { key: 'workOrderNumber', label: 'Work Order ID *' },
  { key: 'complaintNumber', label: 'Complaint ID' },
  { key: 'assetId', label: 'Asset ID *' },
  { key: 'issueCategory', label: 'Issue Category *' },
  { key: 'ward', label: 'Ward' },
  { key: 'location', label: 'Location *' },
  { key: 'contractorCode', label: 'Contractor ID (e.g. CONT001)' },
  { key: 'approvedCost', label: 'Approved Cost (INR) *' },
  { key: 'actualCost', label: 'Actual Cost (INR)' },
  { key: 'workStartDate', label: 'Work Start Date (YYYY-MM-DD) *' },
  { key: 'completionDate', label: 'Completion Date (YYYY-MM-DD)' },
  { key: 'status', label: 'Status (ASSIGNED / SUBMITTED / VERIFIED)' },
  { key: 'repairScope', label: 'Repair Scope / Notes' },
]

function parseCsvLine(line: string): string[] {
  const result: string[] = []
  let current = ''
  let inQuotes = false
  for (let i = 0; i < line.length; i++) {
    const ch = line[i]
    if (ch === '"' && inQuotes && line[i + 1] === '"') {
      current += '"'
      i++
    } else if (ch === '"') {
      inQuotes = !inQuotes
    } else if (ch === ',' && !inQuotes) {
      result.push(current.trim())
      current = ''
    } else {
      current += ch
    }
  }
  result.push(current.trim())
  return result
}

export default function ImportAndSettingsView({ onDataMutated }: { onDataMutated: () => void }) {
  const [csvHeaders, setCsvHeaders] = useState<string[]>([])
  const [csvRows, setCsvRows] = useState<string[][]>([])
  const [fileName, setFileName] = useState('')
  const [mapping, setMapping] = useState<Record<string, string>>({})
  const [importing, setImporting] = useState(false)
  const [importResult, setImportResult] = useState<any>(null)

  const [batches, setBatches] = useState<any[]>([])
  const [auditLogs, setAuditLogs] = useState<any[]>([])
  const [wards, setWards] = useState<any[]>([])
  const [loadingMeta, setLoadingMeta] = useState(true)

  const [wardName, setWardName] = useState('')
  const [wardZone, setWardZone] = useState('')
  const [wardBudget, setWardBudget] = useState('')
  const [savingWard, setSavingWard] = useState(false)

  const loadMeta = async () => {
    setLoadingMeta(true)
    try {
      const [impRes, audRes] = await Promise.all([
        fetch('/api/municipality/import'),
        fetch('/api/municipality/audit-logs'),
      ])
      if (impRes.ok) {
        const j = await impRes.json()
        setBatches(j.batches || [])
      }
      if (audRes.ok) {
        const j = await audRes.json()
        setAuditLogs(j.logs || [])
        setWards(j.wards || [])
      }
    } finally {
      setLoadingMeta(false)
    }
  }

  useEffect(() => {
    loadMeta()
  }, [])

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setFileName(file.name)
    setImportResult(null)
    const reader = new FileReader()
    reader.onload = () => {
      const text = String(reader.result || '').trim()
      const lines = text.split(/\r?\n/).filter(l => l.trim().length > 0)
      if (lines.length < 2) {
        alert('CSV must contain a header row and at least one data row.')
        return
      }
      const headers = parseCsvLine(lines[0])
      const rows = lines.slice(1).map(parseCsvLine)
      setCsvHeaders(headers)
      setCsvRows(rows)

      // Auto-map headers by similarity
      const auto: Record<string, string> = {}
      for (const f of TARGET_FIELDS) {
        const match = headers.find(
          h =>
            h.toLowerCase().replace(/[^a-z0-9]/g, '') === f.key.toLowerCase() ||
            h.toLowerCase().includes(f.key.toLowerCase().replace(/([A-Z])/g, ' $1').trim().toLowerCase())
        )
        if (match) auto[f.key] = match
      }
      setMapping(auto)
    }
    reader.readAsText(file)
  }

  const handleRunImport = async () => {
    if (csvRows.length === 0) return
    setImporting(true)
    setImportResult(null)
    try {
      const mappedRows = csvRows.map(cols => {
        const obj: Record<string, string> = {}
        for (const f of TARGET_FIELDS) {
          const headerName = mapping[f.key]
          if (headerName) {
            const idx = csvHeaders.indexOf(headerName)
            if (idx >= 0) obj[f.key] = cols[idx] ?? ''
          }
        }
        return obj
      })

      const res = await fetch('/api/municipality/import', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fileName, fieldMapping: mapping, rows: mappedRows }),
      })
      const json = await res.json()
      setImportResult(json)
      await loadMeta()
      onDataMutated()
    } finally {
      setImporting(false)
    }
  }

  const handleSaveWardBudget = async (e: React.FormEvent) => {
    e.preventDefault()
    setSavingWard(true)
    try {
      const res = await fetch('/api/municipality/audit-logs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: wardName, zone: wardZone, annualBudget: wardBudget }),
      })
      if (res.ok) {
        setWardName('')
        setWardZone('')
        setWardBudget('')
        await loadMeta()
      }
    } finally {
      setSavingWard(false)
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
      {/* Historical CSV Import Wizard (9D) */}
      <div style={{ background: '#0D1425', border: '1px solid rgba(53,217,197,0.22)', borderRadius: 16, padding: 20 }}>
        <h3 style={{ fontSize: '0.96rem', fontWeight: 800, color: 'var(--text)', display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
          <FileSpreadsheet size={17} style={{ color: 'var(--cyan)' }} /> Historical Municipal Records CSV Import
        </h3>
        <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: 14 }}>
          Import historical work orders from external municipal systems with column mapping, date/amount validation, duplicate work-order detection, and import audit logging.
        </p>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'center', marginBottom: 16 }}>
          <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, padding: '9px 16px', borderRadius: 10, background: 'rgba(53,217,197,0.12)', border: '1px solid rgba(53,217,197,0.35)', color: 'var(--cyan)', fontSize: '0.82rem', fontWeight: 700, cursor: 'pointer' }}>
            <Upload size={15} /> Choose CSV File
            <input type="file" accept=".csv,text/csv" className="hidden" onChange={handleFileSelect} />
          </label>
          {fileName && (
            <span style={{ fontSize: '0.8rem', color: 'var(--text)' }}>
              Loaded <strong>{fileName}</strong> ({csvRows.length} rows)
            </span>
          )}
        </div>

        {csvHeaders.length > 0 && (
          <div style={{ padding: 16, borderRadius: 12, background: '#171034', border: '1px solid rgba(255,255,255,0.08)', marginBottom: 14 }}>
            <p style={{ fontSize: '0.76rem', fontWeight: 800, color: 'var(--purple)', textTransform: 'uppercase', marginBottom: 12 }}>
              Field Mapping Interface
            </p>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 10 }}>
              {TARGET_FIELDS.map(f => (
                <div key={f.key}>
                  <label style={{ display: 'block', fontSize: '0.7rem', color: 'var(--text-muted)', marginBottom: 4 }}>{f.label}</label>
                  <select
                    className="form-select"
                    style={{ padding: '7px 32px 7px 10px', fontSize: '0.78rem' }}
                    value={mapping[f.key] || ''}
                    onChange={e => setMapping(prev => ({ ...prev, [f.key]: e.target.value }))}
                  >
                    <option value="">-- Ignore --</option>
                    {csvHeaders.map(h => (
                      <option key={h} value={h}>{h}</option>
                    ))}
                  </select>
                </div>
              ))}
            </div>
            <div style={{ marginTop: 16, display: 'flex', justifyContent: 'flex-end' }}>
              <button type="button" disabled={importing} onClick={handleRunImport} className="btn-primary" style={{ padding: '10px 18px', fontSize: '0.82rem' }}>
                {importing ? <Loader2 size={15} style={{ animation: 'spin 1s linear infinite' }} /> : null}
                Validate & Import {csvRows.length} Rows
              </button>
            </div>
          </div>
        )}

        {importResult && (
          <div style={{ padding: 14, borderRadius: 12, background: importResult.error ? 'rgba(255,92,108,0.1)' : 'rgba(53,208,127,0.08)', border: `1px solid ${importResult.error ? 'rgba(255,92,108,0.3)' : 'rgba(53,208,127,0.3)'}`, fontSize: '0.8rem' }}>
            {importResult.error ? (
              <span style={{ color: 'var(--danger)' }}>{importResult.error}</span>
            ) : (
              <div>
                <p style={{ fontWeight: 800, color: 'var(--green)', display: 'flex', alignItems: 'center', gap: 6 }}>
                  <CheckCircle2 size={15} /> Import Complete: {importResult.batch?.importedCount} imported • {importResult.batch?.skippedDuplicateCount} duplicates skipped • {importResult.batch?.errorCount} errors
                </p>
                {importResult.errors?.length > 0 && (
                  <div style={{ marginTop: 8, maxHeight: 140, overflowY: 'auto', color: 'var(--yellow)', fontSize: '0.75rem' }}>
                    {importResult.errors.map((err: any, i: number) => (
                      <div key={i}><AlertTriangle size={12} style={{ display: 'inline' }} /> Row {err.row} ({err.workOrderNumber || '—'}): {err.message}</div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* Import History */}
        {batches.length > 0 && (
          <div style={{ marginTop: 16 }}>
            <p style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-subtle)', textTransform: 'uppercase', marginBottom: 8 }}>Recent Import Batches</p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {batches.slice(0, 5).map(b => (
                <div key={b.id} style={{ padding: '8px 12px', borderRadius: 8, background: 'rgba(255,255,255,0.03)', fontSize: '0.76rem', display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
                  <span><strong>{b.fileName}</strong> by {b.importedBy}</span>
                  <span style={{ color: 'var(--text-muted)' }}>
                    {b.importedCount}/{b.totalRows} imported • {b.skippedDuplicateCount} dupes • {b.errorCount} errors • {formatDateIN(b.createdAt)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Ward Annual Budget Allocation Manager */}
      <div style={{ background: '#0D1425', border: '1px solid rgba(255,255,255,0.07)', borderRadius: 16, padding: 20 }}>
        <h3 style={{ fontSize: '0.92rem', fontWeight: 800, color: 'var(--text)', marginBottom: 12 }}>Ward Budget Allocations</h3>
        <form onSubmit={handleSaveWardBudget} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 10, marginBottom: 14 }}>
          <input type="text" required value={wardName} onChange={e => setWardName(e.target.value)} placeholder="Ward Name (e.g. Ward 12)" className="form-input" style={{ padding: '9px 12px', fontSize: '0.82rem' }} />
          <input type="text" value={wardZone} onChange={e => setWardZone(e.target.value)} placeholder="Zone (optional)" className="form-input" style={{ padding: '9px 12px', fontSize: '0.82rem' }} />
          <input type="number" min="0" value={wardBudget} onChange={e => setWardBudget(e.target.value)} placeholder="Annual Budget (₹)" className="form-input" style={{ padding: '9px 12px', fontSize: '0.82rem' }} />
          <button type="submit" disabled={savingWard} className="btn-primary" style={{ justifyContent: 'center', padding: '9px 14px', fontSize: '0.82rem' }}>
            {savingWard ? 'Saving...' : 'Save Ward Budget'}
          </button>
        </form>
        {wards.length > 0 && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {wards.map(w => (
              <span key={w.id} style={{ padding: '6px 12px', borderRadius: 8, background: '#171034', border: '1px solid rgba(255,255,255,0.08)', fontSize: '0.78rem' }}>
                <strong>{w.name}</strong> {w.annualBudget != null ? `• ${formatINR(w.annualBudget)}` : ''}
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Municipal Audit Log */}
      <div style={{ background: '#0D1425', border: '1px solid rgba(255,255,255,0.07)', borderRadius: 16, overflow: 'hidden' }}>
        <div style={{ padding: '16px 20px', borderBottom: '1px solid rgba(255,255,255,0.06)', display: 'flex', alignItems: 'center', gap: 8 }}>
          <History size={16} style={{ color: 'var(--purple)' }} />
          <h3 style={{ fontSize: '0.92rem', fontWeight: 800, color: 'var(--text)' }}>Municipal Governance & Decision Audit Log ({auditLogs.length})</h3>
        </div>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.78rem' }}>
            <thead>
              <tr style={{ background: 'rgba(23,16,52,0.85)' }}>
                {['Timestamp', 'Actor', 'Action', 'Entity', 'Details'].map(h => (
                  <th key={h} style={{ padding: '10px 14px', textAlign: 'left', fontSize: '0.67rem', fontWeight: 800, color: 'var(--text-subtle)', textTransform: 'uppercase', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {loadingMeta ? (
                <tr><td colSpan={5} style={{ padding: 28, textAlign: 'center', color: 'var(--text-muted)' }}>Loading audit logs...</td></tr>
              ) : auditLogs.length === 0 ? (
                <tr><td colSpan={5} style={{ padding: 28, textAlign: 'center', color: 'var(--text-subtle)' }}>No audit entries recorded yet.</td></tr>
              ) : auditLogs.slice(0, 30).map(log => (
                <tr key={log.id} style={{ borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
                  <td style={{ padding: '10px 14px', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>{new Date(log.createdAt).toLocaleString('en-IN')}</td>
                  <td style={{ padding: '10px 14px', fontFamily: 'monospace', color: 'var(--cyan)' }}>{log.actorId} ({log.actorRole})</td>
                  <td style={{ padding: '10px 14px', fontWeight: 700, color: 'var(--yellow)' }}>{log.action}</td>
                  <td style={{ padding: '10px 14px', color: 'var(--text)' }}>{log.entityType}</td>
                  <td style={{ padding: '10px 14px', color: 'var(--text-muted)', maxWidth: 340, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{log.details || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
