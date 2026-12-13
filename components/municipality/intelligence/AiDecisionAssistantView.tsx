"use client"

import { useEffect, useState } from 'react'
import { AlertTriangle, CheckCircle2, Edit3, Eye, Loader2, Send, ShieldCheck, Sparkles, XCircle } from 'lucide-react'
import { buildFilterQueryString, formatDateIN, GlobalFilterState } from './types'

const SAMPLE_QUESTIONS = [
  'How much did we spend on pothole repairs in the last six months?',
  'Which ward has the highest recurring road damage?',
  'Show all assets that have undergone more than two repairs this year.',
  'Which contractors have the highest durable repair rates?',
  'Which work orders exceeded their approved budget?',
  'Which assets have consumed the most money but have repeatedly failed?',
  'Which road locations should we prioritise for inspection?',
  'Compare repair expenditure between the last year and the previous year.',
  'Which repair interventions have shown the best durability?',
  'How much expenditure was allocated to each ward?',
  'Which assets have active warranty failures?',
  'Which contractor has the highest cost variance for comparable repair jobs?',
]

export default function AiDecisionAssistantView({
  filters,
  onNavigateTab,
  onOpenAssetByCode,
}: {
  filters: GlobalFilterState
  onNavigateTab: (tab: string) => void
  onOpenAssetByCode?: (assetId: string) => void
}) {
  const [question, setQuestion] = useState('')
  const [querying, setQuerying] = useState(false)
  const [history, setHistory] = useState<any[]>([])

  const [recs, setRecs] = useState<any[]>([])
  const [geminiAvailable, setGeminiAvailable] = useState<boolean>(false)
  const [loadingRecs, setLoadingRecs] = useState(true)

  const [expandedEvidenceId, setExpandedEvidenceId] = useState<string | null>(null)
  const [decisionTarget, setDecisionTarget] = useState<{ rec: any; mode: 'ACCEPTED' | 'MODIFIED' | 'REJECTED' } | null>(null)
  const [decisionReason, setDecisionReason] = useState('')
  const [modifiedAction, setModifiedAction] = useState('')
  const [submittingDecision, setSubmittingDecision] = useState(false)

  const fetchRecs = async () => {
    setLoadingRecs(true)
    try {
      const qs = buildFilterQueryString(filters)
      const res = await fetch(`/api/municipality/ai/recommendations?${qs}`)
      if (res.ok) {
        const json = await res.json()
        setGeminiAvailable(Boolean(json.geminiAvailable))
        setRecs(Array.isArray(json.recommendations) ? json.recommendations : [])
      }
    } catch (e) {
      console.error(e)
    } finally {
      setLoadingRecs(false)
    }
  }

  useEffect(() => {
    fetchRecs()
  }, [filters])

  const handleAsk = async (qText?: string) => {
    const q = (qText ?? question).trim()
    if (!q || querying) return
    setQuerying(true)
    if (!qText) setQuestion('')
    try {
      const res = await fetch('/api/municipality/ai/query', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: q, filters }),
      })
      const json = await res.json()
      setHistory(prev => [json, ...prev])
    } catch (e) {
      console.error(e)
    } finally {
      setQuerying(false)
    }
  }

  const handleConfirmDecision = async () => {
    if (!decisionTarget) return
    setSubmittingDecision(true)
    try {
      const res = await fetch('/api/municipality/ai/recommendations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: decisionTarget.rec.id,
          decision: decisionTarget.mode,
          reason: decisionReason,
          modifiedAction: decisionTarget.mode === 'MODIFIED' ? modifiedAction : undefined,
        }),
      })
      if (res.ok) {
        setDecisionTarget(null)
        setDecisionReason('')
        setModifiedAction('')
        await fetchRecs()
      } else {
        const err = await res.json().catch(() => ({}))
        alert(err.error || 'Failed to record decision')
      }
    } finally {
      setSubmittingDecision(false)
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
      {/* Human Oversight & Gemini Availability Status */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 14 }}>
        <div style={{ padding: '14px 18px', borderRadius: 12, background: 'rgba(53,217,197,0.08)', border: '1px solid rgba(53,217,197,0.28)', fontSize: '0.8rem', color: 'var(--text-muted)', display: 'flex', gap: 10, alignItems: 'flex-start' }}>
          <ShieldCheck size={18} style={{ color: 'var(--cyan)', flexShrink: 0, marginTop: 2 }} />
          <div>
            <strong style={{ color: 'var(--cyan)', display: 'block', marginBottom: 2 }}>Municipal Human Oversight</strong>
            CivicProof AI is a decision-support tool. Municipal authorities retain full final control over prioritisation, intervention selection, budget allocation, contractor assignment, work-order approval, verification, and contractual actions.
          </div>
        </div>

        <div
          style={{
            padding: '14px 18px',
            borderRadius: 12,
            background: geminiAvailable ? 'rgba(53,208,127,0.08)' : 'rgba(255,201,40,0.08)',
            border: `1px solid ${geminiAvailable ? 'rgba(53,208,127,0.3)' : 'rgba(255,201,40,0.3)'}`,
            fontSize: '0.8rem',
            color: 'var(--text-muted)',
            display: 'flex',
            gap: 10,
            alignItems: 'flex-start',
          }}
        >
          <AlertTriangle size={18} style={{ color: geminiAvailable ? 'var(--green)' : 'var(--yellow)', flexShrink: 0, marginTop: 2 }} />
          <div>
            <strong style={{ color: geminiAvailable ? 'var(--green)' : 'var(--yellow)', display: 'block', marginBottom: 2 }}>
              {geminiAvailable ? 'Gemini Narrative Engine Connected' : 'Gemini LLM Narrative Service Unavailable'}
            </strong>
            {geminiAvailable
              ? 'Natural-language explanations are synthesized using Gemini grounded strictly on deterministic database queries.'
              : 'GEMINI_API_KEY is not configured. Narrative LLM synthesis is unavailable; all queries below execute directly against verified database analytics without fabricating responses.'}
          </div>
        </div>
      </div>

      {/* Natural Language Query Panel (8A & 8B) */}
      <div style={{ background: '#0D1425', border: '1px solid rgba(138,111,245,0.28)', borderRadius: 16, padding: 20 }}>
        <h3 style={{ fontSize: '0.96rem', fontWeight: 800, color: 'var(--text)', display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
          <Sparkles size={17} style={{ color: 'var(--purple)' }} /> Natural-Language Municipal Data Query
        </h3>
        <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: 14 }}>
          Queries execute validated, read-only database analytics using your active global filters. Citizen PII is never exposed.
        </p>

        <form
          onSubmit={e => {
            e.preventDefault()
            handleAsk()
          }}
          style={{ display: 'flex', gap: 10, marginBottom: 14 }}
        >
          <input
            type="text"
            value={question}
            onChange={e => setQuestion(e.target.value)}
            placeholder="Ask about expenditure, chronic assets, ward recurrences, over-budget work orders, or contractor durability..."
            className="form-input"
            style={{ flex: 1 }}
          />
          <button type="submit" disabled={querying} className="btn-primary" style={{ padding: '10px 18px' }}>
            {querying ? <Loader2 size={16} style={{ animation: 'spin 1s linear infinite' }} /> : <Send size={15} />}
            Ask AI
          </button>
        </form>

        {/* 12 Quick Prompt Pills */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: history.length > 0 ? 18 : 0 }}>
          {SAMPLE_QUESTIONS.map(q => (
            <button
              key={q}
              type="button"
              onClick={() => handleAsk(q)}
              style={{
                padding: '5px 10px',
                borderRadius: 8,
                fontSize: '0.72rem',
                background: 'rgba(138,111,245,0.08)',
                border: '1px solid rgba(138,111,245,0.22)',
                color: 'var(--text-muted)',
                cursor: 'pointer',
                textAlign: 'left',
              }}
            >
              {q}
            </button>
          ))}
        </div>

        {/* Structured AI Responses (8B Format) */}
        {history.length > 0 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {history.map((ans, idx) => (
              <div key={idx} style={{ background: '#171034', border: '1px solid rgba(53,217,197,0.25)', borderRadius: 14, padding: 18 }}>
                <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 10 }}>
                  <p style={{ fontSize: '0.84rem', fontWeight: 800, color: 'var(--cyan)' }}>Q: {ans.question}</p>
                  <span style={{ fontSize: '0.68rem', fontWeight: 700, padding: '3px 8px', borderRadius: 6, background: ans.geminiAvailable ? 'rgba(53,208,127,0.12)' : 'rgba(255,201,40,0.12)', color: ans.geminiAvailable ? 'var(--green)' : 'var(--yellow)' }}>
                    {ans.answerMode === 'GEMINI_GROUNDED' ? 'Gemini + Verified DB' : 'Deterministic Verified DB'}
                  </span>
                </div>

                <p style={{ fontSize: '0.9rem', fontWeight: 700, color: 'var(--text)', lineHeight: 1.5, marginBottom: 10 }}>{ans.directAnswer}</p>

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, fontSize: '0.74rem', color: 'var(--text-subtle)', marginBottom: 12 }}>
                  <span>Period: <strong style={{ color: 'var(--text-muted)' }}>{ans.relevantPeriod}</strong></span>
                  <span>Scope: <strong style={{ color: 'var(--text-muted)' }}>{ans.relevantScope}</strong></span>
                </div>

                {ans.supportingData?.length > 0 && (
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: 8, marginBottom: 12 }}>
                    {ans.supportingData.map((d: any, i: number) => (
                      <div key={i} style={{ padding: '8px 10px', borderRadius: 8, background: 'rgba(13,20,37,0.75)', border: '1px solid rgba(255,255,255,0.06)', fontSize: '0.76rem' }}>
                        <span style={{ color: 'var(--text-subtle)', display: 'block', fontSize: '0.68rem' }}>{d.label}</span>
                        <strong style={{ color: 'var(--text)' }}>{d.value}</strong>
                      </div>
                    ))}
                  </div>
                )}

                <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: 8 }}>{ans.explanation}</p>
                <p style={{ fontSize: '0.8rem', color: 'var(--green)', fontWeight: 600, marginBottom: ans.recordLinks?.length ? 10 : 0 }}>
                  Suggested Action: {ans.suggestedAction}
                </p>

                {ans.recordLinks?.length > 0 && (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 8 }}>
                    {ans.recordLinks.map((lnk: any, i: number) => (
                      <button
                        key={i}
                        type="button"
                        onClick={() => {
                          if (lnk.type === 'Asset' && onOpenAssetByCode) onOpenAssetByCode(lnk.id)
                          else if (lnk.type === 'WorkOrder') onNavigateTab('register')
                          else if (lnk.type === 'Contractor') onNavigateTab('contractors')
                        }}
                        style={{ padding: '4px 9px', borderRadius: 6, background: 'rgba(53,217,197,0.1)', border: '1px solid rgba(53,217,197,0.3)', color: 'var(--cyan)', fontSize: '0.72rem', fontWeight: 700, cursor: 'pointer' }}
                      >
                        {lnk.type}: {lnk.label} →
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 8D. AI Decision Support Recommendation Cards */}
      <div>
        <h3 style={{ fontSize: '0.96rem', fontWeight: 800, color: 'var(--text)', marginBottom: 12 }}>
          AI Decision Intelligence Recommendation Cards ({recs.length})
        </h3>
        {loadingRecs ? (
          <div style={{ padding: 40, textAlign: 'center', color: 'var(--text-muted)' }}>
            <Loader2 size={18} style={{ display: 'inline', animation: 'spin 1s linear infinite', marginRight: 8 }} />
            Evaluating Budget, Repair, Priority, Maintenance, Contractor & Ward signals...
          </div>
        ) : recs.length === 0 ? (
          <div style={{ padding: 32, textAlign: 'center', color: 'var(--text-subtle)', background: '#0D1425', borderRadius: 14 }}>
            No records available for the selected filters.
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))', gap: 16 }}>
            {recs.map(rec => {
              const pColor = rec.priority === 'CRITICAL' ? 'var(--pink)' : rec.priority === 'HIGH' ? 'var(--yellow)' : 'var(--cyan)'
              return (
                <div key={rec.id} style={{ background: '#0D1425', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 16, padding: 18, display: 'flex', flexDirection: 'column', gap: 10 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                    <span style={{ padding: '3px 9px', borderRadius: 100, fontSize: '0.68rem', fontWeight: 800, background: 'rgba(138,111,245,0.14)', color: 'var(--purple)' }}>
                      {rec.category} INTELLIGENCE
                    </span>
                    <span style={{ padding: '3px 9px', borderRadius: 100, fontSize: '0.68rem', fontWeight: 800, background: 'rgba(255,255,255,0.05)', color: pColor }}>
                      {rec.priority} PRIORITY
                    </span>
                  </div>

                  <h4 style={{ fontSize: '0.95rem', fontWeight: 800, color: 'var(--text)' }}>{rec.title}</h4>
                  <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', lineHeight: 1.5 }}>{rec.identifiedProblem}</p>

                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, fontSize: '0.73rem', color: 'var(--text-subtle)' }}>
                    {rec.assetId && <span>Asset: <strong style={{ color: 'var(--cyan)' }}>{rec.assetId}</strong></span>}
                    {rec.ward && <span>Ward: <strong style={{ color: 'var(--text)' }}>{rec.ward}</strong></span>}
                    <span>Confidence: <strong style={{ color: 'var(--cyan)' }}>{rec.confidence}%</strong></span>
                    <span>Generated: <strong style={{ color: 'var(--text-muted)' }}>{formatDateIN(rec.createdAt)}</strong></span>
                  </div>

                  {rec.financialImplication && (
                    <div style={{ padding: '8px 10px', borderRadius: 8, background: 'rgba(255,201,40,0.07)', border: '1px solid rgba(255,201,40,0.2)', fontSize: '0.76rem', color: 'var(--yellow)' }}>
                      Financial Implication: {rec.financialImplication}
                    </div>
                  )}

                  <div style={{ padding: '8px 10px', borderRadius: 8, background: 'rgba(53,217,197,0.06)', borderLeft: '3px solid var(--cyan)', fontSize: '0.78rem', color: 'var(--text)' }}>
                    <strong>Suggested Next Action:</strong> {rec.modifiedAction || rec.suggestedAction}
                  </div>

                  <p style={{ fontSize: '0.68rem', color: 'var(--text-subtle)' }}>Coverage: {rec.dataCoverage}</p>

                  {expandedEvidenceId === rec.id && (
                    <div style={{ padding: 10, borderRadius: 8, background: '#171034', border: '1px solid rgba(255,255,255,0.08)', fontSize: '0.75rem' }}>
                      <p style={{ fontWeight: 700, color: 'var(--cyan)', marginBottom: 6 }}>Supporting Database Records:</p>
                      {(rec.supportingEvidence || []).map((ev: any, i: number) => (
                        <div key={i} style={{ display: 'flex', justifyContent: 'space-between', gap: 8, padding: '3px 0', borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
                          <span style={{ color: 'var(--text-muted)' }}>{ev.label}</span>
                          <strong style={{ color: 'var(--text)' }}>{ev.value}</strong>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Status or Decision Buttons */}
                  {rec.status !== 'PENDING' ? (
                    <div style={{ marginTop: 'auto', padding: '8px 12px', borderRadius: 8, background: 'rgba(53,208,127,0.08)', border: '1px solid rgba(53,208,127,0.25)', fontSize: '0.75rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ color: rec.status === 'REJECTED' ? 'var(--pink)' : 'var(--green)', fontWeight: 800 }}>
                        {rec.status} by {rec.decisionBy || 'MUNI001'}
                      </span>
                      <button type="button" onClick={() => setExpandedEvidenceId(expandedEvidenceId === rec.id ? null : rec.id)} style={{ background: 'none', border: 'none', color: 'var(--cyan)', fontSize: '0.72rem', fontWeight: 700, cursor: 'pointer' }}>
                        {expandedEvidenceId === rec.id ? 'Hide Evidence' : 'View Evidence'}
                      </button>
                    </div>
                  ) : (
                    <div style={{ marginTop: 'auto', display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                      <button type="button" onClick={() => setExpandedEvidenceId(expandedEvidenceId === rec.id ? null : rec.id)} style={{ padding: '6px 10px', borderRadius: 8, background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.1)', color: 'var(--text-muted)', fontSize: '0.72rem', fontWeight: 700, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                        <Eye size={12} /> View Evidence
                      </button>
                      <button type="button" onClick={() => setDecisionTarget({ rec, mode: 'ACCEPTED' })} style={{ padding: '6px 10px', borderRadius: 8, background: 'rgba(53,208,127,0.14)', border: '1px solid rgba(53,208,127,0.35)', color: 'var(--green)', fontSize: '0.72rem', fontWeight: 700, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                        <CheckCircle2 size={12} /> Accept
                      </button>
                      <button type="button" onClick={() => { setModifiedAction(rec.suggestedAction); setDecisionTarget({ rec, mode: 'MODIFIED' }) }} style={{ padding: '6px 10px', borderRadius: 8, background: 'rgba(255,201,40,0.12)', border: '1px solid rgba(255,201,40,0.35)', color: 'var(--yellow)', fontSize: '0.72rem', fontWeight: 700, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                        <Edit3 size={12} /> Modify
                      </button>
                      <button type="button" onClick={() => setDecisionTarget({ rec, mode: 'REJECTED' })} style={{ padding: '6px 10px', borderRadius: 8, background: 'rgba(255,79,163,0.12)', border: '1px solid rgba(255,79,163,0.35)', color: 'var(--pink)', fontSize: '0.72rem', fontWeight: 700, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                        <XCircle size={12} /> Reject
                      </button>
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </div>

      {/* Decision Modal */}
      {decisionTarget && (
        <div className="modal-overlay" onClick={() => setDecisionTarget(null)}>
          <div className="modal-box" onClick={e => e.stopPropagation()} style={{ maxWidth: 500 }}>
            <h3 style={{ fontSize: '1.05rem', fontWeight: 800, color: 'var(--text)', marginBottom: 8 }}>
              Record Municipal Decision: {decisionTarget.mode}
            </h3>
            <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: 14 }}>
              {decisionTarget.rec.title}. Note: Recording this decision logs your governance choice without automatically creating or approving a work order.
            </p>
            {decisionTarget.mode === 'MODIFIED' && (
              <div style={{ marginBottom: 12 }}>
                <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: 6 }}>Modified Action</label>
                <textarea rows={2} className="form-input" value={modifiedAction} onChange={e => setModifiedAction(e.target.value)} />
              </div>
            )}
            <div style={{ marginBottom: 16 }}>
              <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: 6 }}>Reason / Officer Notes (Optional)</label>
              <textarea rows={2} className="form-input" value={decisionReason} onChange={e => setDecisionReason(e.target.value)} placeholder="Add audit rationale..." />
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <button type="button" onClick={() => setDecisionTarget(null)} className="btn-ghost">Cancel</button>
              <button type="button" disabled={submittingDecision} onClick={handleConfirmDecision} className="btn-primary">
                {submittingDecision ? 'Saving...' : 'Confirm Decision'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
