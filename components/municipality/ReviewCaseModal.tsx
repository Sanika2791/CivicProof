"use client"

import { useState, useEffect } from 'react'
import { X, MapPin, BrainCircuit, Loader2, History, CheckCircle2, Sparkles, AlertTriangle, ChevronDown } from 'lucide-react'
import AssetHistoryModal from './AssetHistoryModal'

interface ReviewCaseModalProps {
  isOpen: boolean
  onClose: () => void
  complaint: any
  onSuccess: () => void
}

export default function ReviewCaseModal({ isOpen, onClose, complaint, onSuccess }: ReviewCaseModalProps) {
  const [step, setStep] = useState(1)
  const [isAnalyzing, setIsAnalyzing] = useState(false)
  const [isGeneratingRec, setIsGeneratingRec] = useState(false)
  const [analysisResult, setAnalysisResult] = useState<any>(null)
  const [recommendation, setRecommendation] = useState<any>(null)
  const [signals, setSignals] = useState<string[]>([])
  const [showHistoryModal, setShowHistoryModal] = useState(false)

  // Municipality decision state
  const [decisionMade, setDecisionMade] = useState(false)
  const [decisionAccepted, setDecisionAccepted] = useState<boolean | null>(null)
  const [plannedIntervention, setPlannedIntervention] = useState('')
  const [alternativeIntervention, setAlternativeIntervention] = useState('')
  const [alternativeReason, setAlternativeReason] = useState('')

  // Work Order Form
  const [departments, setDepartments] = useState<any[]>([])
  const [contractors, setContractors] = useState<any[]>([])
  const [selectedDept, setSelectedDept] = useState('')
  const [selectedContractor, setSelectedContractor] = useState('')
  const [approvedCost, setApprovedCost] = useState('')
  const [deadline, setDeadline] = useState('')
  const [repairScope, setRepairScope] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  useEffect(() => {
    if (isOpen && complaint) {
      setStep(complaint.status === 'REPORTED' ? 1 : 2)
      setDecisionMade(false)
      setDecisionAccepted(null)
      setPlannedIntervention('')
      setAlternativeIntervention('')
      setAlternativeReason('')

      if (complaint.riskScore) {
        setAnalysisResult({
          issue_type: complaint.issueType,
          severity: complaint.riskLevel,
          risk_score: complaint.riskScore,
          risk_explanation: complaint.riskExplanation
        })
      }

      // Load existing recommendation if any
      if (complaint.recommendation) {
        const rec = complaint.recommendation
        setRecommendation(rec)
        try { setSignals(JSON.parse(rec.supportingSignals || '[]')) } catch { setSignals([]) }
        if (rec.selectedIntervention) {
          setPlannedIntervention(rec.selectedIntervention)
          setDecisionMade(true)
          setDecisionAccepted(rec.accepted)
        }
      }

      Promise.all([
        fetch('/api/contractors').then(r => r.json()),
        fetch('/api/departments').then(r => r.json()),
      ]).then(([contData, deptData]) => {
        setContractors(Array.isArray(contData) ? contData : [])
        setDepartments(Array.isArray(deptData) ? deptData : [])
      }).catch(console.error)
    }
  }, [isOpen, complaint])

  if (!isOpen || !complaint) return null

  const handleRunAnalysis = async () => {
    setIsAnalyzing(true)
    try {
      const res = await fetch(`/api/complaints/${complaint.id}/analyze`, { method: 'POST' })
      const data = await res.json()
      setAnalysisResult({
        issue_type: data.issueType,
        severity: data.riskLevel,
        risk_score: data.riskScore,
        risk_explanation: data.riskExplanation
      })
      setStep(2)
      onSuccess()

      // Auto-generate recommendation after analysis
      generateRecommendation()
    } catch (error) {
      console.error(error)
      alert("Analysis failed")
    } finally {
      setIsAnalyzing(false)
    }
  }

  const generateRecommendation = async () => {
    setIsGeneratingRec(true)
    try {
      const res = await fetch(`/api/complaints/${complaint.id}/recommendation`, { method: 'POST' })
      const data = await res.json()
      if (data.recommendation) {
        setRecommendation(data.recommendation)
        setSignals(data.signals || [])
      }
    } catch (e) {
      console.error(e)
    } finally {
      setIsGeneratingRec(false)
    }
  }

  const handleAcceptRecommendation = async () => {
    if (!recommendation) return
    const chosen = recommendation.recommendedIntervention
    setPlannedIntervention(chosen)
    setDecisionAccepted(true)
    setDecisionMade(true)
    setRepairScope(repairScope || `Approved intervention: ${chosen}`)

    await fetch(`/api/complaints/${complaint.id}/decision`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ accepted: true, selectedIntervention: chosen, decisionReason: 'Accepted CivicProof recommendation' })
    }).catch(console.error)
  }

  const handleAlternativeDecision = async () => {
    if (!alternativeIntervention.trim()) { alert('Please specify an intervention.'); return }
    setPlannedIntervention(alternativeIntervention)
    setDecisionAccepted(false)
    setDecisionMade(true)

    await fetch(`/api/complaints/${complaint.id}/decision`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ accepted: false, selectedIntervention: alternativeIntervention, decisionReason: alternativeReason })
    }).catch(console.error)
  }

  const handleCreateWorkOrder = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSubmitting(true)
    try {
      const res = await fetch('/api/work-orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          complaintId: complaint.id,
          assetId: complaint.assetId || null,
          departmentId: selectedDept,
          contractorId: selectedContractor,
          approvedCost,
          deadline,
          repairScope,
          plannedIntervention: plannedIntervention || repairScope,
          recommendedIntervention: recommendation?.recommendedIntervention || null,
        })
      })
      if (res.ok) { onSuccess(); onClose() }
      else alert("Failed to create work order")
    } catch (error) { console.error(error) }
    finally { setIsSubmitting(false) }
  }

  const contractorPreview = contractors.find(c => c.id === selectedContractor)
  const asset = complaint.asset
  const isChronic = asset?.status === 'CHRONIC_FAILURE' || (asset?.failureCount >= 2 && asset?.avgDurabilityDays > 0 && asset?.avgDurabilityDays < 30)

  return (
    <>
      <div style={{
        position: 'fixed', inset: 0, zIndex: 200,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        background: 'rgba(0,0,0,0.72)', backdropFilter: 'blur(12px)',
        animation: 'fadeIn 0.2s ease', padding: 16
      }}>
        <div className="animate-fade-in-up" style={{
          width: '100%', maxWidth: 1060,
          background: 'var(--bg-surface)',
          border: '1px solid rgba(138,111,245,0.25)',
          borderRadius: 20,
          boxShadow: '0 0 60px rgba(138,111,245,0.1), 0 32px 64px rgba(0,0,0,0.5)',
          overflow: 'hidden',
          display: 'flex', flexDirection: 'column',
          maxHeight: 'calc(100vh - 48px)'
        }}>
          {/* Header */}
          <div style={{
            padding: '24px 28px 20px',
            background: 'linear-gradient(135deg, rgba(138,111,245,0.08) 0%, rgba(53,217,197,0.04) 100%)',
            borderBottom: '1px solid rgba(255,255,255,0.05)',
            display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexShrink: 0
          }}>
            <div>
              <div style={{ width: 36, height: 3, background: 'linear-gradient(90deg, var(--purple), var(--cyan))', borderRadius: 2, marginBottom: 12 }} />
              <h2 style={{ fontSize: '1.25rem', fontWeight: 900, color: 'var(--text)', letterSpacing: '-0.02em', marginBottom: 4 }}>
                Review Case: <span style={{ color: 'var(--cyan)' }}>{complaint.complaintNumber}</span>
              </h2>
              <div style={{ display: 'flex', gap: 6, fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}><MapPin size={14} style={{ color: 'var(--purple)' }}/> {complaint.address}</span>
              </div>
            </div>
            <button onClick={onClose} style={{ marginTop: 2, padding: 8, borderRadius: 10, border: '1px solid rgba(255,255,255,0.08)', background: 'rgba(255,255,255,0.03)', color: 'var(--text-muted)', cursor: 'pointer' }}>
              <X size={18} />
            </button>
          </div>

          <div style={{ display: 'flex', flex: 1, overflow: 'hidden' }}>
            {/* Left Panel */}
            <div style={{ flex: 1.2, borderRight: '1px solid rgba(255,255,255,0.05)', overflowY: 'auto', padding: '24px 24px' }}>
              {/* Citizen Report */}
              <div style={{ marginBottom: 20 }}>
                <h3 style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 10 }}>Citizen Report</h3>
                {complaint.photoUrl ? (
                  <img src={complaint.photoUrl} alt="Complaint" style={{ width: '100%', height: 160, objectFit: 'cover', borderRadius: 10, border: '1px solid rgba(255,255,255,0.1)', marginBottom: 10 }} />
                ) : (
                  <div style={{ width: '100%', height: 120, background: 'rgba(13,8,32,0.4)', borderRadius: 10, border: '1px dashed rgba(255,255,255,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-subtle)', marginBottom: 10 }}>
                    <span style={{ fontSize: '0.85rem' }}>📸 No photo</span>
                  </div>
                )}
                <div style={{ background: 'rgba(13,8,32,0.4)', padding: 12, borderRadius: 10, border: '1px solid rgba(255,255,255,0.08)' }}>
                  <p style={{ fontSize: '0.875rem', color: 'var(--text)', fontStyle: 'italic', lineHeight: 1.6 }}>"{complaint.description}"</p>
                </div>
              </div>

              {/* AI Analysis */}
              {step === 1 && !isAnalyzing && (
                <div style={{ background: 'rgba(138,111,245,0.08)', border: '1px solid rgba(138,111,245,0.25)', padding: 20, borderRadius: 12, textAlign: 'center' }}>
                  <BrainCircuit size={36} style={{ margin: '0 auto 12px', color: 'var(--purple)', opacity: 0.8 }} />
                  <h4 style={{ color: 'var(--text)', fontWeight: 800, marginBottom: 6 }}>Pending AI Analysis</h4>
                  <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginBottom: 14 }}>Run CivicProof AI to assess risk and generate repair intelligence.</p>
                  <button onClick={handleRunAnalysis} className="btn-primary" style={{ margin: '0 auto' }}>
                    <BrainCircuit size={16} /> Run AI Analysis
                  </button>
                </div>
              )}

              {isAnalyzing && (
                <div style={{ background: 'rgba(138,111,245,0.08)', border: '1px solid rgba(138,111,245,0.25)', padding: 28, borderRadius: 12, textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                  <Loader2 size={36} style={{ color: 'var(--purple)', animation: 'spin 1s linear infinite', marginBottom: 12 }} />
                  <h4 style={{ color: 'var(--text)', fontWeight: 800, marginBottom: 6 }}>Analyzing Image & Context</h4>
                  <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>Running CivicProof risk assessment and generating repair intelligence...</p>
                </div>
              )}

              {analysisResult && (
                <div className="animate-fade-in-up">
                  {/* Risk Card */}
                  <div style={{ background: 'rgba(13,8,32,0.4)', border: '1px solid rgba(255,255,255,0.1)', padding: 16, borderRadius: 12, marginBottom: 16 }}>
                    <h3 style={{ fontSize: '0.68rem', fontWeight: 700, color: 'var(--purple)', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 10, display: 'flex', alignItems: 'center', gap: 6 }}>
                      <BrainCircuit size={13} /> AI Risk Assessment
                    </h3>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                      <div>
                        <p style={{ fontSize: '0.65rem', color: 'var(--text-subtle)', marginBottom: 2 }}>Issue Type</p>
                        <p style={{ color: 'var(--text)', fontWeight: 800, fontSize: '0.9rem' }}>{analysisResult.issue_type}</p>
                      </div>
                      <div style={{ textAlign: 'right' }}>
                        <p style={{ fontSize: '0.65rem', color: 'var(--text-subtle)', marginBottom: 2 }}>Risk Score</p>
                        <p style={{ fontSize: '1.5rem', fontWeight: 900, color: analysisResult.risk_score > 75 ? 'var(--pink)' : analysisResult.risk_score > 40 ? 'var(--yellow)' : 'var(--cyan)' }}>
                          {analysisResult.risk_score} <span style={{ fontSize: '0.8rem', color: 'var(--text-subtle)', fontWeight: 600 }}>/ 100</span>
                        </p>
                      </div>
                    </div>
                    <p style={{ fontSize: '0.8rem', color: 'var(--text)', background: 'rgba(255,255,255,0.03)', padding: 10, borderRadius: 8, lineHeight: 1.6 }}>{analysisResult.risk_explanation}</p>
                    <div style={{ fontSize: '0.72rem', color: 'var(--cyan)', display: 'flex', alignItems: 'center', gap: 5, marginTop: 10, fontWeight: 700 }}>
                      <CheckCircle2 size={13} /> Municipal Review Required
                    </div>
                  </div>

                  {/* Asset Memory Card */}
                  <div style={{ marginBottom: 16 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                      <h3 style={{ fontSize: '0.68rem', fontWeight: 700, color: 'var(--cyan)', textTransform: 'uppercase', letterSpacing: '0.1em', display: 'flex', alignItems: 'center', gap: 6 }}>
                        <History size={13} /> Asset Memory
                      </h3>
                      {asset && (
                        <button
                          onClick={() => setShowHistoryModal(true)}
                          style={{ fontSize: '0.7rem', color: 'var(--cyan)', background: 'rgba(53,217,197,0.1)', border: '1px solid rgba(53,217,197,0.3)', padding: '4px 10px', borderRadius: 6, cursor: 'pointer', fontWeight: 700 }}
                        >
                          View History →
                        </button>
                      )}
                    </div>
                    {asset ? (
                      <div style={{ background: 'rgba(13,8,32,0.4)', border: `1px solid ${isChronic ? 'rgba(255,79,163,0.3)' : 'rgba(53,217,197,0.2)'}`, padding: 14, borderRadius: 12 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                          <div>
                            <p style={{ fontSize: '0.7rem', color: 'var(--text-subtle)', marginBottom: 2 }}>Asset ID</p>
                            <p style={{ fontFamily: 'monospace', color: 'var(--cyan)', fontWeight: 800, fontSize: '0.9rem' }}>{asset.assetId}</p>
                          </div>
                          <span style={{
                            padding: '4px 10px', borderRadius: 100, fontSize: '0.68rem', fontWeight: 800,
                            background: isChronic ? 'rgba(255,79,163,0.15)' : 'rgba(53,208,127,0.1)',
                            color: isChronic ? 'var(--pink)' : 'var(--green)'
                          }}>
                            {isChronic ? '🔴 CHRONIC FAILURE' : '🟢 NORMAL'}
                          </span>
                        </div>
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 8 }}>
                          {[
                            { label: 'Prev Repairs', value: asset.historyCount, color: 'var(--text)' },
                            { label: 'Failures', value: asset.failureCount, color: 'var(--pink)' },
                            { label: 'Avg Durability', value: `${asset.avgDurabilityDays || '—'}d`, color: asset.avgDurabilityDays > 0 && asset.avgDurabilityDays < 30 ? 'var(--pink)' : 'var(--green)' },
                            { label: 'Total Spend', value: `₹${((asset.totalSpend || 0) / 1000).toFixed(0)}K`, color: 'var(--yellow)' },
                          ].map(m => (
                            <div key={m.label} style={{ background: 'rgba(255,255,255,0.03)', borderRadius: 8, padding: '8px 10px' }}>
                              <p style={{ fontSize: '0.6rem', color: 'var(--text-subtle)', marginBottom: 2 }}>{m.label}</p>
                              <p style={{ fontSize: '0.95rem', fontWeight: 800, color: m.color }}>{m.value}</p>
                            </div>
                          ))}
                        </div>
                        {asset.lastRepairDate && (
                          <p style={{ fontSize: '0.7rem', color: 'var(--text-subtle)', marginTop: 8 }}>
                            Last repair: {Math.round((Date.now() - new Date(asset.lastRepairDate).getTime()) / 86400000)} days ago
                          </p>
                        )}
                      </div>
                    ) : (
                      <div style={{ background: 'rgba(13,8,32,0.4)', border: '1px dashed rgba(255,255,255,0.1)', padding: 14, borderRadius: 12, textAlign: 'center', fontSize: '0.82rem', color: 'var(--text-subtle)' }}>
                        🆕 New Asset — No prior history
                      </div>
                    )}
                  </div>

                  {/* Repair Intelligence Card */}
                  <div style={{ marginBottom: 4 }}>
                    <h3 style={{ fontSize: '0.68rem', fontWeight: 700, color: 'var(--purple)', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 10, display: 'flex', alignItems: 'center', gap: 6 }}>
                      <Sparkles size={13} /> CivicProof Repair Intelligence
                    </h3>
                    {isGeneratingRec ? (
                      <div style={{ background: 'rgba(138,111,245,0.06)', border: '1px solid rgba(138,111,245,0.2)', padding: 16, borderRadius: 12, display: 'flex', alignItems: 'center', gap: 10 }}>
                        <Loader2 size={16} style={{ animation: 'spin 1s linear infinite', color: 'var(--purple)' }} />
                        <span style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>Generating repair intelligence...</span>
                      </div>
                    ) : recommendation ? (
                      <div style={{ background: 'rgba(138,111,245,0.06)', border: '1px solid rgba(138,111,245,0.25)', padding: 16, borderRadius: 12 }}>
                        {recommendation.historicalPattern && (
                          <div style={{ marginBottom: 10, padding: '8px 10px', background: 'rgba(13,8,32,0.4)', borderRadius: 8 }}>
                            <p style={{ fontSize: '0.65rem', color: 'var(--text-subtle)', marginBottom: 2 }}>Historical Pattern</p>
                            <p style={{ fontSize: '0.78rem', color: 'var(--text)', fontWeight: 600 }}>{recommendation.historicalPattern}</p>
                          </div>
                        )}

                        {signals.length > 0 && (
                          <div style={{ marginBottom: 10 }}>
                            <p style={{ fontSize: '0.65rem', color: 'var(--text-subtle)', marginBottom: 6 }}>CONTEXT SIGNALS</p>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                              {signals.slice(0, 3).map((s, i) => (
                                <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                                  <div style={{ width: 4, height: 4, borderRadius: '50%', background: 'var(--cyan)', flexShrink: 0 }} />
                                  <span style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>{s}</span>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        <div style={{ marginBottom: 10, padding: '8px 10px', background: 'rgba(255,255,255,0.03)', borderRadius: 8, borderLeft: '3px solid var(--purple)' }}>
                          <p style={{ fontSize: '0.72rem', color: 'var(--text-muted)', lineHeight: 1.55 }}>{recommendation.reason?.substring(0, 180)}{recommendation.reason?.length > 180 ? '...' : ''}</p>
                        </div>

                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                          <div>
                            <p style={{ fontSize: '0.65rem', color: 'var(--text-subtle)', marginBottom: 2 }}>Suggested Intervention</p>
                            <p style={{ fontWeight: 800, color: 'var(--text)', fontSize: '0.88rem' }}>{recommendation.recommendedIntervention}</p>
                          </div>
                          <div style={{ textAlign: 'right' }}>
                            <p style={{ fontSize: '0.65rem', color: 'var(--text-subtle)', marginBottom: 2 }}>Confidence</p>
                            <p style={{ fontWeight: 900, color: 'var(--cyan)', fontSize: '1.1rem' }}>{recommendation.confidence}%</p>
                          </div>
                        </div>

                        {/* Decision buttons */}
                        {!decisionMade ? (
                          <div style={{ display: 'flex', gap: 8 }}>
                            <button
                              onClick={handleAcceptRecommendation}
                              style={{ flex: 1, padding: '8px 12px', borderRadius: 8, background: 'rgba(53,208,127,0.15)', border: '1px solid rgba(53,208,127,0.4)', color: 'var(--green)', fontWeight: 800, cursor: 'pointer', fontSize: '0.78rem' }}
                            >
                              ✅ Accept Recommendation
                            </button>
                            <button
                              onClick={() => setDecisionAccepted(false)}
                              style={{ flex: 1, padding: '8px 12px', borderRadius: 8, background: 'rgba(255,201,40,0.1)', border: '1px solid rgba(255,201,40,0.3)', color: 'var(--yellow)', fontWeight: 700, cursor: 'pointer', fontSize: '0.78rem' }}
                            >
                              Choose Alternative
                            </button>
                          </div>
                        ) : (
                          <div style={{ padding: '8px 12px', background: 'rgba(53,208,127,0.08)', border: '1px solid rgba(53,208,127,0.25)', borderRadius: 8, display: 'flex', alignItems: 'center', gap: 8 }}>
                            <CheckCircle2 size={14} style={{ color: 'var(--green)' }} />
                            <div>
                              <p style={{ fontSize: '0.72rem', color: 'var(--green)', fontWeight: 700 }}>Decision Recorded</p>
                              <p style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>Planned: {plannedIntervention}</p>
                            </div>
                          </div>
                        )}

                        {/* Alternative form */}
                        {decisionAccepted === false && !decisionMade && (
                          <div style={{ marginTop: 10, padding: 12, background: 'rgba(13,8,32,0.4)', borderRadius: 8, border: '1px solid rgba(255,201,40,0.2)' }}>
                            <p style={{ fontSize: '0.72rem', color: 'var(--yellow)', fontWeight: 700, marginBottom: 8 }}>Choose Alternative Intervention</p>
                            <select
                              value={alternativeIntervention}
                              onChange={e => setAlternativeIntervention(e.target.value)}
                              className="form-select"
                              style={{ marginBottom: 8, fontSize: '0.8rem' }}
                            >
                              <option value="">Select intervention...</option>
                              <option value="Surface Patch Repair">Surface Patch Repair</option>
                              <option value="Deep Patching">Deep Patching</option>
                              <option value="Full Road Resurfacing">Full Road Resurfacing</option>
                              <option value="Drainage Inspection + Structural Resurfacing">Drainage Inspection + Structural Resurfacing</option>
                              <option value="Structural Review + Engineering Assessment">Structural Review + Engineering Assessment</option>
                              <option value="Standard Repair">Standard Repair</option>
                            </select>
                            <textarea
                              rows={2}
                              className="form-input"
                              placeholder="Reason for choosing alternative (e.g. emergency temporary repair required)..."
                              value={alternativeReason}
                              onChange={e => setAlternativeReason(e.target.value)}
                              style={{ resize: 'none', marginBottom: 8, fontSize: '0.78rem' }}
                            />
                            <button
                              onClick={handleAlternativeDecision}
                              style={{ width: '100%', padding: '8px', borderRadius: 8, background: 'var(--yellow)', color: '#0D0820', border: 'none', fontWeight: 800, cursor: 'pointer', fontSize: '0.78rem' }}
                            >
                              Confirm Alternative
                            </button>
                          </div>
                        )}
                      </div>
                    ) : (
                      <div style={{ background: 'rgba(138,111,245,0.06)', border: '1px dashed rgba(138,111,245,0.2)', padding: 14, borderRadius: 12, textAlign: 'center' }}>
                        <button onClick={generateRecommendation} style={{ fontSize: '0.8rem', color: 'var(--purple)', background: 'transparent', border: 'none', cursor: 'pointer', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 6, margin: '0 auto' }}>
                          <Sparkles size={14} /> Generate Repair Intelligence
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Right Panel: Work Order Form */}
            <div style={{ flex: 1, padding: '24px 24px', overflowY: 'auto', background: 'rgba(13,8,32,0.2)', opacity: step < 2 ? 0.3 : 1, pointerEvents: step < 2 ? 'none' : 'auto', transition: 'opacity 0.3s' }}>
              <h3 style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 18 }}>Assign Work Order</h3>

              {plannedIntervention && (
                <div style={{ marginBottom: 16, padding: '10px 14px', background: 'rgba(53,208,127,0.08)', border: '1px solid rgba(53,208,127,0.25)', borderRadius: 10 }}>
                  <p style={{ fontSize: '0.65rem', color: 'var(--green)', textTransform: 'uppercase', letterSpacing: '0.06em', fontWeight: 700, marginBottom: 2 }}>Planned Intervention</p>
                  <p style={{ fontSize: '0.85rem', fontWeight: 800, color: 'var(--text)' }}>{plannedIntervention}</p>
                </div>
              )}

              <form id="wo-form" onSubmit={handleCreateWorkOrder} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: 'var(--text-muted)', marginBottom: 6 }}>Department</label>
                  <select className="form-select" value={selectedDept} onChange={e => setSelectedDept(e.target.value)} required>
                    <option value="">Select Department...</option>
                    {departments.map(d => (<option key={d.id} value={d.id}>{d.name}</option>))}
                  </select>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: 'var(--text-muted)', marginBottom: 6 }}>Contractor</label>
                  <select className="form-select" value={selectedContractor} onChange={e => setSelectedContractor(e.target.value)} required>
                    <option value="">Select Contractor...</option>
                    {contractors.map(c => (<option key={c.id} value={c.id}>{c.orgName}</option>))}
                  </select>
                </div>

                {contractorPreview && (
                  <div className="animate-fade-in" style={{ background: 'rgba(255,201,40,0.06)', border: '1px solid rgba(255,201,40,0.25)', padding: 14, borderRadius: 10 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                      <span style={{ color: 'var(--text)', fontWeight: 800, fontSize: '0.88rem' }}>{contractorPreview.orgName}</span>
                      <span style={{ padding: '3px 8px', borderRadius: 6, fontSize: '0.65rem', fontWeight: 800, background: contractorPreview.currentStatus === 'WATCH' ? 'rgba(255,201,40,0.15)' : 'rgba(53,208,127,0.15)', color: contractorPreview.currentStatus === 'WATCH' ? 'var(--yellow)' : 'var(--green)' }}>
                        {contractorPreview.currentStatus}
                      </span>
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, fontSize: '0.78rem' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between' }}><span style={{ color: 'var(--text-subtle)' }}>Score:</span> <span style={{ color: 'var(--text)', fontWeight: 700 }}>{contractorPreview.performanceScore}</span></div>
                      <div style={{ display: 'flex', justifyContent: 'space-between' }}><span style={{ color: 'var(--text-subtle)' }}>Jobs:</span> <span style={{ color: 'var(--text)', fontWeight: 700 }}>{contractorPreview.jobsCompleted}</span></div>
                      <div style={{ display: 'flex', justifyContent: 'space-between' }}><span style={{ color: 'var(--text-subtle)' }}>Failures:</span> <span style={{ color: 'var(--pink)', fontWeight: 700 }}>{contractorPreview.repeatFailures}</span></div>
                      <div style={{ display: 'flex', justifyContent: 'space-between' }}><span style={{ color: 'var(--text-subtle)' }}>Variance:</span> <span style={{ color: 'var(--cyan)', fontWeight: 700 }}>{contractorPreview.avgCostVariance}</span></div>
                    </div>
                  </div>
                )}

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: 'var(--text-muted)', marginBottom: 6 }}>Approved Cost (₹)</label>
                    <input type="number" required className="form-input" value={approvedCost} onChange={e => setApprovedCost(e.target.value)} placeholder="e.g. 140000" />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: 'var(--text-muted)', marginBottom: 6 }}>Deadline</label>
                    <input type="date" required className="form-input" value={deadline} onChange={e => setDeadline(e.target.value)} />
                  </div>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: 'var(--text-muted)', marginBottom: 6 }}>Repair Scope / Instructions</label>
                  <textarea rows={3} required className="form-input" value={repairScope} onChange={e => setRepairScope(e.target.value)} placeholder="E.g., Drainage inspection + structural resurfacing. Clear blocked drains before commencing surface work." style={{ resize: 'none' }} />
                </div>
              </form>
            </div>
          </div>

          {/* Footer */}
          <div style={{ padding: '16px 28px', borderTop: '1px solid rgba(255,255,255,0.05)', background: 'rgba(13,8,32,0.3)', display: 'flex', justifyContent: 'flex-end', gap: 12, flexShrink: 0 }}>
            <button type="button" onClick={onClose} className="btn-ghost">Cancel</button>
            <button
              form="wo-form"
              type="submit"
              disabled={step < 2 || isSubmitting}
              className="btn-primary"
              style={{ opacity: (step < 2 || isSubmitting) ? 0.5 : 1, cursor: (step < 2 || isSubmitting) ? 'not-allowed' : 'pointer' }}
            >
              {isSubmitting ? <Loader2 size={16} style={{ animation: 'spin 1s linear infinite', marginRight: 6 }} /> : null}
              Create & Assign Work Order
            </button>
          </div>
        </div>
      </div>

      <AssetHistoryModal
        isOpen={showHistoryModal}
        onClose={() => setShowHistoryModal(false)}
        asset={asset}
      />
    </>
  )
}
