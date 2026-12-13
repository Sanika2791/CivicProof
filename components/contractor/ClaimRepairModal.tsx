"use client"

import { useState, useRef } from 'react'
import { X, Camera, MapPin, UploadCloud, Loader2, FileText } from 'lucide-react'

interface ClaimRepairModalProps {
  isOpen: boolean
  onClose: () => void
  workOrder: any
  onSuccess: () => void
}

export default function ClaimRepairModal({ isOpen, onClose, workOrder, onSuccess }: ClaimRepairModalProps) {
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [loadingText, setLoadingText] = useState('')
  
  const [actualCost, setActualCost] = useState('')
  const [showBreakdown, setShowBreakdown] = useState(false)
  const [materialCost, setMaterialCost] = useState('')
  const [labourCost, setLabourCost] = useState('')
  const [equipmentCost, setEquipmentCost] = useState('')
  const [transportationCost, setTransportationCost] = useState('')
  const [otherExpenses, setOtherExpenses] = useState('')
  const [completionNote, setCompletionNote] = useState('')
  const [actualInterventionDescription, setActualInterventionDescription] = useState('')
  const [location, setLocation] = useState<{lat: number, lng: number} | null>(null)
  const [address, setAddress] = useState('')
  
  const [photo, setPhoto] = useState<File | null>(null)
  const [photoPreview, setPhotoPreview] = useState<string | null>(null)
  const [receipts, setReceipts] = useState<File[]>([])
  
  const fileInputRef = useRef<HTMLInputElement>(null)
  const receiptInputRef = useRef<HTMLInputElement>(null)

  if (!isOpen || !workOrder) return null

  const approvedCost = workOrder.approvedCost || 0
  const actualCostNum = parseFloat(actualCost) || 0
  const variance = actualCostNum - approvedCost
  const variancePercent = approvedCost > 0 ? (variance / approvedCost) * 100 : 0
  const isOverBudget = variance > 0

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0]
      setPhoto(file)
      setPhotoPreview(URL.createObjectURL(file))
    }
  }

  const handleReceiptsChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      setReceipts(prev => [...prev, ...Array.from(e.target.files!)])
    }
  }

  const handleGetLocation = () => {
    if (navigator.geolocation) {
      setLoadingText('Capturing GPS...')
      setIsSubmitting(true)
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setLocation({
            lat: position.coords.latitude,
            lng: position.coords.longitude
          })
          setAddress(`GPS captured: ${position.coords.latitude.toFixed(4)}, ${position.coords.longitude.toFixed(4)}`)
          setIsSubmitting(false)
        },
        (error) => {
          console.error("Error", error)
          setIsSubmitting(false)
          alert("Could not get GPS.")
        }
      )
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!photo || receipts.length === 0 || !location) {
      alert("Please provide a repair photo, at least one receipt, and capture GPS location.")
      return
    }

    setIsSubmitting(true)
    
    try {
      setLoadingText('Uploading evidence...')
      
      // Upload Repair Photo
      const photoData = new FormData()
      photoData.append('file', photo)
      const photoRes = await fetch('/api/upload', { method: 'POST', body: photoData })
      const photoUpload = await photoRes.json()
      
      // Upload Receipts
      const receiptUrls = []
      for (const receipt of receipts) {
        const receiptData = new FormData()
        receiptData.append('file', receipt)
        const receiptRes = await fetch('/api/upload', { method: 'POST', body: receiptData })
        const receiptUpload = await receiptRes.json()
        if (receiptUpload.url) receiptUrls.push(receiptUpload.url)
      }
      
      setLoadingText('Submitting for audit...')
      const response = await fetch(`/api/work-orders/${workOrder.id}/claim-repair`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          actualCost,
          materialCost: showBreakdown ? materialCost : undefined,
          labourCost: showBreakdown ? labourCost : undefined,
          equipmentCost: showBreakdown ? equipmentCost : undefined,
          transportationCost: showBreakdown ? transportationCost : undefined,
          otherExpenses: showBreakdown ? otherExpenses : undefined,
          repairPhotoUrl: photoUpload.url,
          latitude: location.lat,
          longitude: location.lng,
          completionNote,
          actualInterventionDescription,
          receipts: receiptUrls
        })
      })
      
      if (response.ok) {
        setLoadingText('Submitted successfully')
        setTimeout(() => {
          setIsSubmitting(false)
          onSuccess()
          onClose()
        }, 1000)
      } else {
        throw new Error('Failed to submit')
      }
    } catch (error) {
      console.error(error)
      alert("Error submitting repair claim.")
      setIsSubmitting(false)
    }
  }

  return (
    <div style={{
      position: 'fixed', inset: 0, zIndex: 200,
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      background: 'rgba(0,0,0,0.72)', backdropFilter: 'blur(12px)',
      animation: 'fadeIn 0.2s ease', padding: 16
    }}>
      <div className="animate-fade-in-up" style={{
        width: '100%', maxWidth: 700,
        background: 'var(--bg-surface)',
        border: '1px solid rgba(255,201,40,0.25)',
        borderRadius: 20,
        boxShadow: '0 0 60px rgba(255,201,40,0.08), 0 32px 64px rgba(0,0,0,0.5)',
        overflow: 'hidden',
        display: 'flex', flexDirection: 'column',
        maxHeight: 'calc(100vh - 48px)'
      }}>
        
        {/* Header */}
        <div style={{
          padding: '24px 28px 20px',
          background: 'linear-gradient(135deg, rgba(255,201,40,0.08) 0%, rgba(255,79,163,0.04) 100%)',
          borderBottom: '1px solid rgba(255,255,255,0.05)',
          display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexShrink: 0
        }}>
          <div>
            <div style={{ width: 36, height: 3, background: 'linear-gradient(90deg, var(--yellow), var(--pink))', borderRadius: 2, marginBottom: 12 }} />
            <h2 style={{ fontSize: '1.25rem', fontWeight: 900, color: 'var(--text)', letterSpacing: '-0.02em', marginBottom: 4 }}>Submit Repair Completion</h2>
            <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>Work Order: <span style={{ fontFamily: 'monospace', color: 'var(--yellow)', fontWeight: 700 }}>{workOrder.workOrderNumber}</span></p>
          </div>
          <button onClick={onClose} style={{ marginTop: 2, padding: 8, borderRadius: 10, border: '1px solid rgba(255,255,255,0.08)', background: 'rgba(255,255,255,0.03)', color: 'var(--text-muted)', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', transition: 'all 0.15s' }}
            onMouseEnter={e => (e.currentTarget.style.background = 'rgba(255,255,255,0.08)')}
            onMouseLeave={e => (e.currentTarget.style.background = 'rgba(255,255,255,0.03)')}>
            <X size={18} />
          </button>
        </div>

        {/* Body */}
        <div style={{ padding: '24px 28px', overflowY: 'auto', flex: 1 }}>
          {isSubmitting ? (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100%', minHeight: 300, gap: 16 }}>
              <Loader2 size={40} style={{ color: 'var(--yellow)', animation: 'spin 1s linear infinite' }} />
              <p style={{ fontWeight: 600, color: 'var(--text-muted)' }}>{loadingText}</p>
            </div>
          ) : (
            <form id="claim-form" onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
              
              {/* Planned Intervention Banner */}
              {workOrder.plannedIntervention && (
                <div style={{ marginBottom: 4, padding: '12px 16px', background: 'rgba(138,111,245,0.08)', border: '1px solid rgba(138,111,245,0.3)', borderRadius: 12 }}>
                  <p style={{ fontSize: '0.65rem', color: 'var(--purple)', textTransform: 'uppercase', letterSpacing: '0.08em', fontWeight: 700, marginBottom: 4 }}>Planned Intervention</p>
                  <p style={{ fontSize: '0.9rem', fontWeight: 800, color: 'var(--text)' }}>{workOrder.plannedIntervention}</p>
                  <p style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: 4 }}>This is the approved intervention scope. Describe your actual completed work below.</p>
                </div>
              )}

              {/* Context Summary */}
              <div style={{ background: 'rgba(13,8,32,0.4)', border: '1px solid rgba(255,255,255,0.08)', padding: 16, borderRadius: 12, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, fontSize: '0.85rem' }}>
                <div>
                  <span style={{ display: 'block', color: 'var(--text-subtle)', fontSize: '0.72rem', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 4 }}>Issue Type</span>
                  <span style={{ color: 'var(--text)', fontWeight: 800 }}>{workOrder.complaint?.issueType}</span>
                </div>
                <div>
                  <span style={{ display: 'block', color: 'var(--text-subtle)', fontSize: '0.72rem', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 4 }}>Location</span>
                  <span style={{ color: 'var(--text)' }}>{workOrder.complaint?.address}</span>
                </div>
                <div>
                  <span style={{ display: 'block', color: 'var(--text-subtle)', fontSize: '0.72rem', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 4 }}>Repair Scope</span>
                  <span style={{ color: 'var(--text)' }}>{workOrder.repairScope}</span>
                </div>
                <div>
                  <span style={{ display: 'block', color: 'var(--text-subtle)', fontSize: '0.72rem', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 4 }}>Deadline</span>
                  <span style={{ color: 'var(--pink)', fontWeight: 700 }}>{new Date(workOrder.deadline).toLocaleDateString()}</span>
                </div>
              </div>

              {/* Cost Input */}
              <div>
                <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 700, color: 'var(--yellow)', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 12 }}>1. Actual Repair Cost</label>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                  <div style={{ position: 'relative' }}>
                    <span style={{ position: 'absolute', left: 16, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-subtle)', fontSize: '1rem', fontWeight: 700 }}>₹</span>
                    <input 
                      type="number"
                      required min="0"
                      className="form-input"
                      value={actualCost}
                      onChange={(e) => setActualCost(e.target.value)}
                      placeholder="Enter actual cost"
                      style={{ paddingLeft: 32 }}
                    />
                  </div>
                  
                  {/* Variance Display */}
                  <div style={{ 
                    padding: 12, borderRadius: 10, display: 'flex', flexDirection: 'column', justifyContent: 'center',
                    background: actualCost ? (isOverBudget ? 'rgba(255,79,163,0.08)' : 'rgba(53,217,197,0.08)') : 'rgba(255,255,255,0.03)',
                    border: `1px solid ${actualCost ? (isOverBudget ? 'rgba(255,79,163,0.25)' : 'rgba(53,217,197,0.25)') : 'rgba(255,255,255,0.08)'}`
                  }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem' }}>
                      <span style={{ color: 'var(--text-subtle)' }}>Approved: ₹{approvedCost}</span>
                      {actualCost && (
                        <span style={{ fontWeight: 800, color: isOverBudget ? 'var(--pink)' : 'var(--cyan)' }}>
                          {variance > 0 ? '+' : ''}₹{variance.toLocaleString()} ({variance > 0 ? '+' : ''}{variancePercent.toFixed(1)}%)
                        </span>
                      )}
                    </div>
                    {isOverBudget && (
                      <p style={{ fontSize: '0.7rem', color: 'var(--pink)', marginTop: 4, fontWeight: 600 }}>Cost variance detected. Will be flagged in audit.</p>
                    )}
                  </div>
                </div>
                <div style={{ marginTop: 10 }}>
                  <button
                    type="button"
                    onClick={() => setShowBreakdown(!showBreakdown)}
                    style={{ background: 'none', border: 'none', color: 'var(--cyan)', fontSize: '0.76rem', fontWeight: 700, cursor: 'pointer', padding: 0 }}
                  >
                    {showBreakdown ? '▾ Hide optional itemized cost breakdown' : '▸ Add optional itemized cost breakdown (Material / Labour / Equipment / Transport)'}
                  </button>
                  {showBreakdown && (
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10, marginTop: 10, padding: 12, background: 'rgba(13,8,32,0.4)', borderRadius: 10, border: '1px solid rgba(255,255,255,0.06)' }}>
                      {[
                        { label: 'Material (₹)', val: materialCost, set: setMaterialCost },
                        { label: 'Labour (₹)', val: labourCost, set: setLabourCost },
                        { label: 'Equipment (₹)', val: equipmentCost, set: setEquipmentCost },
                        { label: 'Transport (₹)', val: transportationCost, set: setTransportationCost },
                        { label: 'Other (₹)', val: otherExpenses, set: setOtherExpenses },
                      ].map(f => (
                        <div key={f.label}>
                          <label style={{ display: 'block', fontSize: '0.68rem', color: 'var(--text-subtle)', marginBottom: 4 }}>{f.label}</label>
                          <input type="number" min="0" className="form-input" style={{ padding: '8px 10px', fontSize: '0.8rem' }} value={f.val} onChange={e => f.set(e.target.value)} placeholder="0" />
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24 }}>
                {/* Photo Evidence */}
                <div>
                  <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 700, color: 'var(--cyan)', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 12 }}>2. Repair Evidence</label>
                  <div 
                    onClick={() => fileInputRef.current?.click()}
                    style={{
                      border: `2px dashed ${photoPreview ? 'rgba(53,217,197,0.5)' : 'rgba(255,255,255,0.1)'}`,
                      borderRadius: 12, cursor: 'pointer', overflow: 'hidden', transition: 'border-color 0.2s',
                      background: 'rgba(13,8,32,0.4)', position: 'relative', height: 160,
                      display: 'flex', alignItems: 'center', justifyContent: 'center'
                    }}
                    onMouseEnter={e => (e.currentTarget.style.borderColor = 'rgba(53,217,197,0.4)')}
                    onMouseLeave={e => (e.currentTarget.style.borderColor = photoPreview ? 'rgba(53,217,197,0.5)' : 'rgba(255,255,255,0.1)')}
                  >
                    {photoPreview ? (
                      <img src={photoPreview} alt="Preview" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }} />
                    ) : (
                      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', color: 'var(--text-subtle)' }}>
                        <Camera size={24} style={{ marginBottom: 8, opacity: 0.7 }} />
                        <span style={{ fontSize: '0.8rem' }}>Capture repaired area</span>
                      </div>
                    )}
                    <input type="file" accept="image/*" capture="environment" className="hidden" ref={fileInputRef} onChange={handlePhotoChange} />
                  </div>
                </div>

                {/* GPS Location */}
                <div>
                  <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 700, color: 'var(--purple)', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 12 }}>3. Location Evidence</label>
                  <div style={{
                    background: 'rgba(13,8,32,0.4)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 12,
                    height: 160, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: 16, textAlign: 'center'
                  }}>
                    {location ? (
                      <div style={{ color: 'var(--cyan)' }}>
                        <MapPin size={32} style={{ margin: '0 auto 8px' }} />
                        <p style={{ fontSize: '0.75rem', fontFamily: 'monospace' }}>{address}</p>
                        <p style={{ fontSize: '0.65rem', color: 'var(--text-subtle)', marginTop: 8 }}>Captured at {new Date().toLocaleTimeString()}</p>
                      </div>
                    ) : (
                      <>
                        <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: 16 }}>You must capture GPS coordinates at the repair site to submit.</p>
                        <button 
                          type="button"
                          onClick={handleGetLocation}
                          style={{
                            background: 'rgba(53,217,197,0.1)', color: 'var(--cyan)', border: '1px solid rgba(53,217,197,0.3)',
                            padding: '8px 16px', borderRadius: 8, fontWeight: 600, fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer'
                          }}
                        >
                          <MapPin size={16} /> Capture GPS
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </div>

              {/* Receipts */}
              <div>
                <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 700, color: 'var(--pink)', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 12 }}>4. Upload Receipts</label>
                <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                  <button 
                    type="button"
                    onClick={() => receiptInputRef.current?.click()}
                    style={{
                      background: 'rgba(13,8,32,0.6)', border: '1px solid rgba(255,255,255,0.1)', padding: '10px 16px', borderRadius: 8,
                      color: 'var(--text-muted)', fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer'
                    }}
                  >
                    <UploadCloud size={16} /> Select Files
                  </button>
                  <input type="file" accept="image/*,.pdf" multiple className="hidden" ref={receiptInputRef} onChange={handleReceiptsChange} />
                  
                  <div style={{ display: 'flex', gap: 8, overflowX: 'auto', flex: 1 }}>
                    {receipts.map((file, idx) => (
                      <div key={idx} style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 6, padding: '6px 10px', display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.75rem', color: 'var(--text)' }}>
                        <FileText size={12} style={{ color: 'var(--text-subtle)' }} />
                        <span style={{ maxWidth: 120, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{file.name}</span>
                      </div>
                    ))}
                    {receipts.length === 0 && <span style={{ fontSize: '0.8rem', color: 'var(--text-subtle)' }}>No receipts uploaded</span>}
                  </div>
                </div>
              </div>

              {/* Actual Work Completed */}
              {workOrder.plannedIntervention && (
                <div>
                  <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 700, color: 'var(--purple)', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 10 }}>5. Actual Work Completed</label>
                  <textarea
                    rows={2}
                    required
                    className="form-input"
                    value={actualInterventionDescription}
                    onChange={e => setActualInterventionDescription(e.target.value)}
                    placeholder={`Describe the actual work done (e.g. '${workOrder.plannedIntervention} completed as approved')`}
                    style={{ resize: 'none' }}
                  />
                  <p style={{ fontSize: '0.7rem', color: 'var(--text-subtle)', marginTop: 4 }}>This will be compared with the approved intervention during municipal audit.</p>
                </div>
              )}

              {/* Completion Note */}
              <div>
                <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 700, color: 'var(--green)', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 10 }}>{workOrder.plannedIntervention ? '6.' : '5.'} Completion Note</label>
                <textarea 
                  rows={2}
                  required
                  className="form-input"
                  value={completionNote}
                  onChange={(e) => setCompletionNote(e.target.value)}
                  placeholder="Describe the work completed..."
                  style={{ resize: 'none' }}
                ></textarea>
              </div>

            </form>
          )}
        </div>

        {/* Footer */}
        {!isSubmitting && (
          <div style={{ padding: '16px 28px', borderTop: '1px solid rgba(255,255,255,0.05)', background: 'rgba(13,8,32,0.3)', display: 'flex', justifyContent: 'flex-end', gap: 12, flexShrink: 0 }}>
            <button 
              type="button" 
              onClick={onClose}
              className="btn-ghost"
            >
              Cancel
            </button>
            <button 
              form="claim-form"
              type="submit"
              className="btn-primary"
              style={{ background: 'linear-gradient(135deg, var(--yellow), var(--pink))' }}
            >
              Submit for Municipal Audit
            </button>
          </div>
        )}

      </div>
    </div>
  )
}
