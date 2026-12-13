"use client"

import { LogOut, X } from 'lucide-react'

interface SignOutConfirmModalProps {
  isOpen: boolean
  isSigningOut: boolean
  roleLabel: string
  onCancel: () => void
  onConfirm: () => void
}

export default function SignOutConfirmModal({
  isOpen,
  isSigningOut,
  roleLabel,
  onCancel,
  onConfirm,
}: SignOutConfirmModalProps) {
  if (!isOpen) return null

  return (
    <div
      className="modal-overlay"
      role="dialog"
      aria-modal="true"
      aria-label="Sign out confirmation"
      onClick={onCancel}
    >
      <div
        className="modal-box"
        onClick={e => e.stopPropagation()}
        style={{
          maxWidth: 420,
          background: '#0D1425',
          border: '1px solid rgba(138,111,245,0.35)',
          padding: '28px 26px',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 14 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{ width: 40, height: 40, borderRadius: 10, background: 'rgba(255,79,163,0.12)', border: '1px solid rgba(255,79,163,0.3)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--pink)' }}>
              <LogOut size={18} />
            </div>
            <div>
              <h3 style={{ fontSize: '1.05rem', fontWeight: 800, color: 'var(--text)' }}>Sign Out</h3>
              <p style={{ fontSize: '0.72rem', color: 'var(--text-subtle)' }}>{roleLabel} Session</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Cancel sign out"
            style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 8, padding: 6, color: 'var(--text-muted)', cursor: 'pointer' }}
          >
            <X size={16} />
          </button>
        </div>

        <p style={{ fontSize: '0.9rem', color: 'var(--text-muted)', lineHeight: 1.55, marginBottom: 22 }}>
          Are you sure you want to sign out? Your active {roleLabel.toLowerCase()} session will be cleared securely.
        </p>

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
          <button type="button" onClick={onCancel} disabled={isSigningOut} className="btn-secondary" style={{ padding: '9px 18px', fontSize: '0.84rem' }}>
            Cancel
          </button>
          <button
            type="button"
            id="confirm-sign-out-btn"
            onClick={onConfirm}
            disabled={isSigningOut}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '9px 18px',
              borderRadius: 10,
              border: 'none',
              background: 'linear-gradient(135deg, var(--pink), var(--purple))',
              color: '#fff',
              fontWeight: 700,
              fontSize: '0.84rem',
              cursor: isSigningOut ? 'not-allowed' : 'pointer',
              opacity: isSigningOut ? 0.7 : 1,
            }}
          >
            <LogOut size={14} />
            {isSigningOut ? 'Signing Out...' : 'Sign Out'}
          </button>
        </div>
      </div>
    </div>
  )
}
