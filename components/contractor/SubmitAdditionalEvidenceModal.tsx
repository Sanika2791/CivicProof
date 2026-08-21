"use client"

import { useState, useRef } from 'react'
import { X, Camera, MapPin, UploadCloud, Loader2, FileText, AlertCircle } from 'lucide-react'

interface SubmitAdditionalEvidenceModalProps {
  isOpen: boolean
  onClose: () => void
  workOrder: any
  onSuccess: () => void
}

export default function SubmitAdditionalEvidenceModal({ isOpen, onClose, workOrder, onSuccess }: SubmitAdditionalEvidenceModalProps) {
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [explanation, setExplanation] = useState('')
  const [location, setLocation] = useState<{lat: number, lng: number} | null>(null)
  
  const [photo, setPhoto] = useState<File | null>(null)
  const [photoPreview, setPhotoPreview] = useState<string | null>(null)
  const [receipts, setReceipts] = useState<File[]>([])
  
  const fileInputRef = useRef<HTMLInputElement>(null)
  const receiptInputRef = useRef<HTMLInputElement>(null)

  if (!isOpen || !workOrder) return null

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
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setLocation({
            lat: position.coords.latitude,
            lng: position.coords.longitude
          })
        },
        () => alert("Could not get GPS.")
      )
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!photo && !location && !explanation.trim() && receipts.length === 0) {
      alert("Please provide at least one form of new evidence or an explanation.")
      return
    }

    setIsSubmitting(true)
    
    try {
      let photoUrl = ''
      if (photo) {
        const photoData = new FormData()
        photoData.append('file', photo)
        const photoRes = await fetch('/api/upload', { method: 'POST', body: photoData })
        const photoUpload = await photoRes.json()
        photoUrl = photoUpload.url
      }
      
      const receiptUrls = []
      for (const receipt of receipts) {
        const receiptData = new FormData()
        receiptData.append('file', receipt)
        const receiptRes = await fetch('/api/upload', { method: 'POST', body: receiptData })
        const receiptUpload = await receiptRes.json()
        if (receiptUpload.url) receiptUrls.push(receiptUpload.url)
      }
      
      const response = await fetch(`/api/work-orders/${workOrder.id}/submit-additional-evidence`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          photoUrl,
          latitude: location?.lat,
          longitude: location?.lng,
          explanation,
          receipts: receiptUrls
        })
      })
      
      if (response.ok) {
        onSuccess()
        onClose()
      } else {
        throw new Error('Failed to submit')
      }
    } catch (error) {
      console.error(error)
      alert("Error submitting evidence.")
    } finally {
      setIsSubmitting(false)
    }
  }

  // To find the reason, we'd ideally fetch the verification result that triggered this,
  // but for the demo we'll just show a generic message or pull from notifications if we had it.
  // Assuming workOrder.complaint has a reason field or we just show a generic prompt.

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
        border: '1px solid rgba(255,201,40,0.4)',
        borderRadius: 20,
        boxShadow: '0 0 60px rgba(255,201,40,0.1), 0 32px 64px rgba(0,0,0,0.5)',
        overflow: 'hidden',
        display: 'flex', flexDirection: 'column',
        maxHeight: 'calc(100vh - 48px)'
      }}>
        
        {/* Header */}
        <div style={{
          padding: '24px 28px 20px',
          background: 'linear-gradient(135deg, rgba(255,201,40,0.15) 0%, rgba(255,79,163,0.05) 100%)',
          borderBottom: '1px solid rgba(255,255,255,0.05)',
          display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexShrink: 0
        }}>
          <div>
            <div style={{ width: 36, height: 3, background: 'linear-gradient(90deg, var(--yellow), var(--pink))', borderRadius: 2, marginBottom: 12 }} />
            <h2 style={{ fontSize: '1.25rem', fontWeight: 900, color: 'var(--text)', letterSpacing: '-0.02em', marginBottom: 4 }}>Submit Additional Evidence</h2>
            <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>Work Order: <span style={{ fontFamily: 'monospace', color: 'var(--yellow)', fontWeight: 700 }}>{workOrder.workOrderNumber}</span></p>
          </div>
          <button onClick={onClose} style={{ marginTop: 2, padding: 8, borderRadius: 10, border: '1px solid rgba(255,255,255,0.08)', background: 'rgba(255,255,255,0.03)', color: 'var(--text-muted)', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <X size={18} />
          </button>
        </div>

        {/* Body */}
        <div style={{ padding: '24px 28px', overflowY: 'auto', flex: 1 }}>
          <div style={{ background: 'rgba(255,201,40,0.1)', border: '1px solid rgba(255,201,40,0.3)', padding: 16, borderRadius: 12, marginBottom: 24, display: 'flex', gap: 12 }}>
             <AlertCircle style={{ color: 'var(--yellow)', flexShrink: 0 }} size={20} />
             <div>
               <p style={{ fontWeight: 800, color: 'var(--yellow)', fontSize: '0.85rem', marginBottom: 4 }}>Evidence Required</p>
               <p style={{ fontSize: '0.8rem', color: 'var(--text)' }}>The municipality requested additional evidence before verifying this repair. Please upload new photos, receipts, or provide clarification below.</p>
             </div>
          </div>

          <form id="evidence-form" onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
              
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24 }}>
              {/* Photo Evidence */}
              <div>
                <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 700, color: 'var(--cyan)', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 12 }}>1. New Repair Photo</label>
                <div 
                  onClick={() => fileInputRef.current?.click()}
                  style={{
                    border: `2px dashed ${photoPreview ? 'rgba(53,217,197,0.5)' : 'rgba(255,255,255,0.1)'}`,
                    borderRadius: 12, cursor: 'pointer', overflow: 'hidden', transition: 'border-color 0.2s',
                    background: 'rgba(13,8,32,0.4)', position: 'relative', height: 160,
                    display: 'flex', alignItems: 'center', justifyContent: 'center'
                  }}
                >
                  {photoPreview ? (
                    <img src={photoPreview} alt="Preview" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }} />
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', color: 'var(--text-subtle)' }}>
                      <Camera size={24} style={{ marginBottom: 8, opacity: 0.7 }} />
                      <span style={{ fontSize: '0.8rem' }}>Upload new photo</span>
                    </div>
                  )}
                  <input type="file" accept="image/*" capture="environment" className="hidden" ref={fileInputRef} onChange={handlePhotoChange} />
                </div>
              </div>

              {/* GPS Location */}
              <div>
                <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 700, color: 'var(--purple)', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 12 }}>2. New Location GPS</label>
                <div style={{
                  background: 'rgba(13,8,32,0.4)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 12,
                  height: 160, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: 16, textAlign: 'center'
                }}>
                  {location ? (
                    <div style={{ color: 'var(--cyan)' }}>
                      <MapPin size={32} style={{ margin: '0 auto 8px' }} />
                      <p style={{ fontSize: '0.65rem', color: 'var(--text-subtle)', marginTop: 8 }}>Captured at {new Date().toLocaleTimeString()}</p>
                    </div>
                  ) : (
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
                  )}
                </div>
              </div>
            </div>

            {/* Receipts */}
            <div>
              <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 700, color: 'var(--pink)', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 12 }}>3. Additional Receipts</label>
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
                  {receipts.length === 0 && <span style={{ fontSize: '0.8rem', color: 'var(--text-subtle)' }}>No receipts selected</span>}
                </div>
              </div>
            </div>

            {/* Explanation */}
            <div>
              <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 12 }}>4. Explanation / Clarification</label>
              <textarea 
                rows={3}
                className="form-input"
                value={explanation}
                onChange={(e) => setExplanation(e.target.value)}
                placeholder="Provide details to address the municipality's concerns..."
                style={{ resize: 'none' }}
              ></textarea>
            </div>

          </form>
        </div>

        {/* Footer */}
        <div style={{ padding: '16px 28px', borderTop: '1px solid rgba(255,255,255,0.05)', background: 'rgba(13,8,32,0.3)', display: 'flex', justifyContent: 'flex-end', gap: 12, flexShrink: 0 }}>
          <button type="button" onClick={onClose} className="btn-ghost">Cancel</button>
          <button form="evidence-form" type="submit" disabled={isSubmitting} className="btn-primary" style={{ background: 'var(--yellow)', color: '#000' }}>
            {isSubmitting ? <Loader2 size={16} className="animate-spin" style={{ marginRight: 8 }} /> : null}
            Resubmit for Audit
          </button>
        </div>

      </div>
    </div>
  )
}
