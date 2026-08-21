"use client";

import { useState, useEffect } from "react";

interface DemoGuideProps {
  isOpen: boolean;
  onClose: () => void;
}

const steps = [
  {
    num: 1,
    title: "Citizen reports an issue",
    desc: "Citizen submits a photo, description, and live GPS location of a civic problem.",
    icon: "📸",
    color: "var(--cyan)",
  },
  {
    num: 2,
    title: "Municipality reviews asset history",
    desc: "AI classifies the issue, checks the asset's repair history, and recommends the best intervention.",
    icon: "🏛️",
    color: "var(--purple)",
  },
  {
    num: 3,
    title: "Contractor completes work",
    desc: "Assigned contractor performs the repair and submits photo evidence and actual expenditure.",
    icon: "🔧",
    color: "var(--yellow)",
  },
  {
    num: 4,
    title: "Municipality verifies the repair",
    desc: "Municipality reviews contractor evidence and approves or flags the completed work.",
    icon: "✅",
    color: "var(--green)",
  },
  {
    num: 5,
    title: "Citizen confirms the outcome",
    desc: "Citizen validates that the reported issue is actually resolved in the field.",
    icon: "👤",
    color: "var(--pink)",
  },
  {
    num: 6,
    title: "CivicProof monitors recurrence",
    desc: "CivicProof watches for recurring issues, updates the asset record, and learns from the outcome.",
    icon: "🔄",
    color: "var(--cyan)",
  },
];

export default function DemoGuide({ isOpen, onClose }: DemoGuideProps) {
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div className="modal-overlay" onClick={onClose} role="dialog" aria-modal="true" aria-label="Demo Guide">
      <div
        className="modal-box"
        onClick={(e) => e.stopPropagation()}
        style={{ maxWidth: 560 }}
      >
        {/* Header */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 24 }}>
          <div>
            <div className="section-label" style={{ marginBottom: 12 }}>
              🎬 Demo Guide
            </div>
            <h2 style={{ fontSize: "1.4rem", fontWeight: 800, color: "var(--text)", lineHeight: 1.2 }}>
              CivicProof Demo Flow
            </h2>
            <p style={{ color: "var(--text-muted)", fontSize: "0.875rem", marginTop: 6 }}>
              Follow this flow to experience the complete CivicProof lifecycle.
            </p>
          </div>
          <button
            onClick={onClose}
            style={{
              background: "rgba(255,255,255,0.06)",
              border: "1px solid var(--border-card)",
              borderRadius: 8,
              width: 36,
              height: 36,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              cursor: "pointer",
              color: "var(--text-muted)",
              fontSize: "1.1rem",
              flexShrink: 0,
              transition: "all 0.2s",
            }}
            onMouseEnter={(e) => {
              (e.currentTarget as HTMLElement).style.background = "rgba(255,255,255,0.12)";
              (e.currentTarget as HTMLElement).style.color = "var(--text)";
            }}
            onMouseLeave={(e) => {
              (e.currentTarget as HTMLElement).style.background = "rgba(255,255,255,0.06)";
              (e.currentTarget as HTMLElement).style.color = "var(--text-muted)";
            }}
            aria-label="Close"
          >
            ✕
          </button>
        </div>

        {/* Steps */}
        <div style={{ display: "flex", flexDirection: "column", gap: 14, marginBottom: 24 }}>
          {steps.map((step, idx) => (
            <div
              key={step.num}
              className="animate-fade-in-up"
              style={{
                animationDelay: `${idx * 0.08}s`,
                display: "flex",
                gap: 14,
                alignItems: "flex-start",
                padding: "14px 16px",
                background: "rgba(255,255,255,0.03)",
                border: "1px solid var(--border-card)",
                borderRadius: 12,
                transition: "all 0.2s",
              }}
              onMouseEnter={(e) => {
                (e.currentTarget as HTMLElement).style.background = "rgba(255,255,255,0.06)";
                (e.currentTarget as HTMLElement).style.borderColor = "rgba(138,111,245,0.25)";
              }}
              onMouseLeave={(e) => {
                (e.currentTarget as HTMLElement).style.background = "rgba(255,255,255,0.03)";
                (e.currentTarget as HTMLElement).style.borderColor = "var(--border-card)";
              }}
            >
              {/* Step number */}
              <div
                className="step-badge"
                style={{ flexShrink: 0, marginTop: 1 }}
              >
                {step.num}
              </div>

              {/* Icon + content */}
              <div style={{ display: "flex", gap: 12, alignItems: "flex-start", flex: 1 }}>
                <span style={{ fontSize: "1.2rem", flexShrink: 0, marginTop: 1 }}>
                  {step.icon}
                </span>
                <div>
                  <p style={{ fontWeight: 700, fontSize: "0.9rem", color: step.color, marginBottom: 3 }}>
                    {step.title}
                  </p>
                  <p style={{ color: "var(--text-muted)", fontSize: "0.82rem", lineHeight: 1.5 }}>
                    {step.desc}
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Recommended path */}
        <div
          style={{
            background: "rgba(53, 217, 197, 0.07)",
            border: "1px solid rgba(53, 217, 197, 0.2)",
            borderRadius: 12,
            padding: "14px 16px",
          }}
        >
          <p style={{ color: "var(--cyan)", fontSize: "0.78rem", fontWeight: 700, marginBottom: 6, letterSpacing: "0.06em" }}>
            RECOMMENDED DEMO PATH
          </p>
          <p style={{ color: "var(--text-muted)", fontSize: "0.85rem" }}>
            Citizen → Municipality → Contractor → Verification → Recurrence
          </p>
        </div>

        {/* CTA */}
        <div style={{ marginTop: 20, display: "flex", gap: 12 }}>
          <a
            href="/login"
            className="btn-primary"
            style={{ flex: 1, justifyContent: "center", textAlign: "center" }}
            onClick={onClose}
          >
            Start Demo →
          </a>
          <button
            onClick={onClose}
            className="btn-secondary"
            style={{ flex: 1, justifyContent: "center" }}
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

/* Floating trigger button */
export function DemoGuideButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      id="demo-guide-btn"
      onClick={onClick}
      style={{
        position: "fixed",
        top: 84,
        right: 20,
        zIndex: 150,
        background: "linear-gradient(135deg, rgba(33,25,71,0.95), rgba(42,32,82,0.95))",
        border: "1px solid rgba(53,217,197,0.3)",
        borderRadius: 10,
        padding: "9px 16px",
        color: "var(--cyan)",
        fontSize: "0.82rem",
        fontWeight: 700,
        cursor: "pointer",
        backdropFilter: "blur(10px)",
        display: "flex",
        alignItems: "center",
        gap: 7,
        boxShadow: "0 4px 20px rgba(0,0,0,0.3)",
        transition: "all 0.25s ease",
        letterSpacing: "0.01em",
        whiteSpace: "nowrap",
      }}
      onMouseEnter={(e) => {
        (e.currentTarget as HTMLElement).style.borderColor = "rgba(53,217,197,0.6)";
        (e.currentTarget as HTMLElement).style.boxShadow = "0 4px 20px rgba(53,217,197,0.2)";
        (e.currentTarget as HTMLElement).style.transform = "translateY(-1px)";
      }}
      onMouseLeave={(e) => {
        (e.currentTarget as HTMLElement).style.borderColor = "rgba(53,217,197,0.3)";
        (e.currentTarget as HTMLElement).style.boxShadow = "0 4px 20px rgba(0,0,0,0.3)";
        (e.currentTarget as HTMLElement).style.transform = "translateY(0)";
      }}
      aria-label="Open Demo Guide"
    >
      🎬 Demo Guide
    </button>
  );
}
