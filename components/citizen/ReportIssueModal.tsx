"use client"

import { useState, useRef } from 'react'
import { Camera, MapPin, X, Loader2, CheckCircle2 } from 'lucide-react'

interface ReportIssueModalProps {
  isOpen: boolean
  onClose: () => void
  onSuccess: () => void
}

const ISSUE_TYPES = ['Pothole', 'Road Damage', 'Drainage', 'Garbage', 'Streetlight', 'Water Leakage', 'Other']

export default function ReportIssueModal({ isOpen, onClose, onSuccess }: ReportIssueModalProps) {
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [loadingText, setLoadingText] = useState('')
  const [submitted, setSubmitted] = useState(false)

  const [issueType, setIssueType] = useState('Pothole')
  const [description, setDescription] = useState('')
  const [address, setAddress] = useState('')
  const [location, setLocation] = useState<{ lat: number; lng: number } | null>(null)
  const [photo, setPhoto] = useState<File | null>(null)
  const [photoPreview, setPhotoPreview] = useState<string | null>(null)

  const fileInputRef = useRef<HTMLInputElement>(null)

  if (!isOpen) return null

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0]
      setPhoto(file)
      setPhotoPreview(URL.createObjectURL(file))
    }
  }

  const handleGetLocation = () => {
    if (!navigator.geolocation) { alert('Geolocation not supported'); return }
    setLoadingText('Capturing GPS…')
    setIsSubmitting(true)
    navigator.geolocation.getCurrentPosition(
      pos => {
        setLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude })
        setAddress(`GPS: ${pos.coords.latitude.toFixed(5)}, ${pos.coords.longitude.toFixed(5)}`)
        setIsSubmitting(false)
        setLoadingText('')
      },
      () => { setIsSubmitting(false); setLoadingText(''); alert('Could not get location.') }
    )
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSubmitting(true)
    try {
      let photoUrl = ''
      if (photo) {
        setLoadingText('Uploading photo…')
        const fd = new FormData(); fd.append('file', photo)
        const r = await fetch('/api/upload', { method: 'POST', body: fd })
        const d = await r.json()
        if (d.url) photoUrl = d.url
      }
      setLoadingText('Registering complaint…')
      const res = await fetch('/api/complaints', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          issueType, description, photoUrl,
          latitude: location?.lat ?? 19.076,
          longitude: location?.lng ?? 72.8777,
          address: address || 'Location not provided',
          citizenId: 'cm00000000000000000000000'
        })
      })
      if (!res.ok) throw new Error('Submit failed')
      setLoadingText('Done!')
      setSubmitted(true)
      setTimeout(() => { onSuccess(); handleClose() }, 1400)
    } catch {
      alert('Error submitting complaint.')
      setIsSubmitting(false)
    }
  }

  const handleClose = () => {
    setIsSubmitting(false); setSubmitted(false); setLoadingText('')
    setIssueType('Pothole'); setDescription(''); setAddress(''); setLocation(null)
    setPhoto(null); setPhotoPreview(null)
    onClose()
  }

  // ─── OVERLAY ───────────────────────────────────────────────────────────────
  return (
    <div style={{
      position: 'fixed', inset: 0, zIndex: 200,
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      background: 'rgba(0,0,0,0.72)', backdropFilter: 'blur(12px)',
      animation: 'fadeIn 0.2s ease'
    }}>
      {/* Card */}
      <div className="animate-fade-in-up" style={{
        width: '100%', maxWidth: 520,
        margin: 16,
        background: 'var(--bg-surface)',
        border: '1px solid rgba(53,217,197,0.2)',
        borderRadius: 20,
        boxShadow: '0 0 60px rgba(53,217,197,0.08), 0 32px 64px rgba(0,0,0,0.5)',
        overflow: 'hidden',
        display: 'flex', flexDirection: 'column',
        maxHeight: 'calc(100vh - 48px)'
      }}>
        {/* Header */}
        <div style={{
          padding: '24px 28px 20px',
          background: 'linear-gradient(135deg, rgba(53,217,197,0.07) 0%, rgba(138,111,245,0.04) 100%)',
          borderBottom: '1px solid rgba(255,255,255,0.05)',
          display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexShrink: 0
        }}>
          <div>
            {/* Accent line */}
            <div style={{ width: 36, height: 3, background: 'linear-gradient(90deg, var(--cyan), var(--purple))', borderRadius: 2, marginBottom: 12 }} />
            <h2 style={{ fontSize: '1.25rem', fontWeight: 900, color: 'var(--text)', letterSpacing: '-0.02em', marginBottom: 4 }}>Report a Civic Issue</h2>
            <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>Help us identify and resolve infrastructure problems.</p>
          </div>
          <button onClick={handleClose} style={{ marginTop: 2, padding: 8, borderRadius: 10, border: '1px solid rgba(255,255,255,0.08)', background: 'rgba(255,255,255,0.03)', color: 'var(--text-muted)', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', transition: 'all 0.15s' }}
            onMouseEnter={e => (e.currentTarget.style.background = 'rgba(255,255,255,0.08)')}
            onMouseLeave={e => (e.currentTarget.style.background = 'rgba(255,255,255,0.03)')}>
            <X size={18} />
          </button>
        </div>

        {/* Body */}
        <div style={{ overflowY: 'auto', flex: 1, padding: '24px 28px' }}>
          {submitted ? (
            <div className="animate-success-pop" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: 200, textAlign: 'center', gap: 16 }}>
              <div style={{ width: 64, height: 64, borderRadius: '50%', background: 'rgba(53,217,197,0.12)', border: '1px solid rgba(53,217,197,0.3)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <CheckCircle2 size={32} style={{ color: 'var(--cyan)' }} />
              </div>
              <div>
                <p style={{ fontWeight: 800, fontSize: '1.1rem', color: 'var(--text)', marginBottom: 6 }}>Complaint Submitted!</p>
                <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Your report has been registered successfully.</p>
              </div>
            </div>
          ) : isSubmitting && loadingText !== '' ? (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: 200, gap: 16 }}>
              <Loader2 size={36} style={{ color: 'var(--cyan)', animation: 'spin 1s linear infinite' }} />
              <p style={{ fontWeight: 600, color: 'var(--text-muted)', fontSize: '0.9rem' }}>{loadingText}</p>
            </div>
          ) : (
            <form id="report-form" onSubmit={handleSubmit}>
              {/* Gradient line separator */}
              <div style={{ height: 1, background: 'linear-gradient(90deg, rgba(53,217,197,0.4), transparent)', marginBottom: 24 }} />

              {/* Step 1: Issue Type */}
              <div style={{ marginBottom: 20 }}>
                <label style={{ display: 'block', fontSize: '0.72rem', fontWeight: 700, color: 'var(--cyan)', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 8 }}>1. Issue Type</label>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 8 }}>
                  {ISSUE_TYPES.map(t => (
                    <button type="button" key={t} onClick={() => setIssueType(t)} style={{
                      padding: '8px 4px', borderRadius: 8, fontSize: '0.72rem', fontWeight: 700, cursor: 'pointer', transition: 'all 0.15s',
                      border: issueType === t ? '1.5px solid var(--cyan)' : '1.5px solid rgba(255,255,255,0.08)',
                      background: issueType === t ? 'rgba(53,217,197,0.1)' : 'rgba(255,255,255,0.03)',
                      color: issueType === t ? 'var(--cyan)' : 'var(--text-muted)',
                    }}>
                      {t}
                    </button>
                  ))}
                </div>
              </div>

              {/* Step 2: Photo */}
              <div style={{ marginBottom: 20 }}>
                <label style={{ display: 'block', fontSize: '0.72rem', fontWeight: 700, color: 'var(--purple)', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 8 }}>2. Photo Evidence</label>
                <div
                  onClick={() => fileInputRef.current?.click()}
                  style={{
                    border: `2px dashed ${photoPreview ? 'rgba(53,217,197,0.5)' : 'rgba(255,255,255,0.1)'}`,
                    borderRadius: 12, cursor: 'pointer', overflow: 'hidden', transition: 'border-color 0.2s',
                    background: 'rgba(13,8,32,0.4)', position: 'relative', height: photoPreview ? 'auto' : 88,
                    display: 'flex', alignItems: 'center', justifyContent: 'center'
                  }}
                  onMouseEnter={e => (e.currentTarget.style.borderColor = 'rgba(53,217,197,0.4)')}
                  onMouseLeave={e => (e.currentTarget.style.borderColor = photoPreview ? 'rgba(53,217,197,0.5)' : 'rgba(255,255,255,0.1)')}
                >
                  {photoPreview
                    ? <img src={photoPreview} alt="Preview" style={{ width: '100%', maxHeight: 180, objectFit: 'cover', display: 'block' }} />
                    : <div style={{ textAlign: 'center', color: 'var(--text-subtle)' }}>
                        <Camera size={22} style={{ margin: '0 auto 6px', display: 'block', opacity: 0.7 }} />
                        <p style={{ fontSize: '0.8rem' }}>Tap to capture or upload photo</p>
                      </div>
                  }
                  <input type="file" accept="image/*" capture="environment" className="hidden" ref={fileInputRef} onChange={handleFileChange} />
                </div>
              </div>

              {/* Step 3: Location */}
              <div style={{ marginBottom: 20 }}>
                <label style={{ display: 'block', fontSize: '0.72rem', fontWeight: 700, color: 'var(--yellow)', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 8 }}>3. Location</label>
                <button type="button" onClick={handleGetLocation} style={{
                  width: '100%', padding: '10px 16px', borderRadius: 10, marginBottom: 10,
                  border: `1px solid ${location ? 'rgba(53,217,197,0.4)' : 'rgba(53,217,197,0.2)'}`,
                  background: location ? 'rgba(53,217,197,0.08)' : 'rgba(53,217,197,0.04)',
                  color: location ? 'var(--cyan)' : 'var(--text-muted)',
                  fontWeight: 700, fontSize: '0.85rem', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, transition: 'all 0.15s'
                }}>
                  <MapPin size={16} />
                  {location ? `GPS Captured ✓` : 'Use My Current Location'}
                </button>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 10 }}>
                  <div style={{ flex: 1, height: 1, background: 'rgba(255,255,255,0.06)' }} />
                  <span style={{ fontSize: '0.7rem', color: 'var(--text-subtle)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.08em' }}>or enter manually</span>
                  <div style={{ flex: 1, height: 1, background: 'rgba(255,255,255,0.06)' }} />
                </div>
                <input
                  type="text" placeholder="Enter street address or landmark"
                  className="form-input" value={address} onChange={e => setAddress(e.target.value)} required
                  style={{ fontSize: '0.875rem', padding: '10px 14px' }}
                />
              </div>

              {/* Step 4: Description */}
              <div style={{ marginBottom: 8 }}>
                <label style={{ display: 'block', fontSize: '0.72rem', fontWeight: 700, color: 'var(--pink)', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 8 }}>4. Description</label>
                <textarea
                  rows={3} placeholder="Briefly describe the problem…"
                  className="form-input" value={description} onChange={e => setDescription(e.target.value)} required
                  style={{ resize: 'none', fontSize: '0.875rem', lineHeight: 1.6 }}
                />
              </div>
            </form>
          )}
        </div>

        {/* Footer */}
        {!submitted && !isSubmitting && (
          <div style={{ padding: '16px 28px', borderTop: '1px solid rgba(255,255,255,0.05)', background: 'rgba(13,8,32,0.3)', display: 'flex', justifyContent: 'flex-end', gap: 10, flexShrink: 0 }}>
            <button onClick={handleClose} className="btn-ghost" style={{ fontSize: '0.875rem' }}>Cancel</button>
            <button form="report-form" type="submit" className="btn-primary" style={{ fontSize: '0.875rem', padding: '10px 24px' }}>
              Submit Complaint
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
