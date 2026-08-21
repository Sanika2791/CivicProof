"use client";

import { useState } from "react";
import Logo from "@/components/ui/Logo";
import CitizenLogin from "@/components/login/CitizenLogin";
import MunicipalityLogin from "@/components/login/MunicipalityLogin";
import ContractorLogin from "@/components/login/ContractorLogin";
import DemoGuide, { DemoGuideButton } from "@/components/shared/DemoGuide";
import Link from "next/link";

type Role = "citizen" | "municipality" | "contractor";

const roles: { value: Role; label: string; icon: string; desc: string; color: string }[] = [
  {
    value: "citizen",
    label: "Citizen",
    icon: "👤",
    desc: "Report issues, track repairs",
    color: "var(--cyan)",
  },
  {
    value: "municipality",
    label: "Municipality",
    icon: "🏛️",
    desc: "Manage assets, verify repairs",
    color: "var(--purple)",
  },
  {
    value: "contractor",
    label: "Contractor",
    icon: "🔧",
    desc: "Submit evidence, track work",
    color: "var(--yellow)",
  },
];

const roleConfig: Record<Role, { title: string; subtitle: string; accentColor: string; borderColor: string; bgColor: string }> = {
  citizen: {
    title: "Citizen Login",
    subtitle: "Your reports drive civic accountability.",
    accentColor: "var(--cyan)",
    borderColor: "rgba(53,217,197,0.25)",
    bgColor: "rgba(53,217,197,0.05)",
  },
  municipality: {
    title: "Municipality Login",
    subtitle: "Smarter decisions. Evidence-backed outcomes.",
    accentColor: "var(--purple)",
    borderColor: "rgba(138,111,245,0.25)",
    bgColor: "rgba(138,111,245,0.05)",
  },
  contractor: {
    title: "Contractor Login",
    subtitle: "Prove your quality. Build your reputation.",
    accentColor: "var(--yellow)",
    borderColor: "rgba(255,201,40,0.25)",
    bgColor: "rgba(255,201,40,0.05)",
  },
};

export default function LoginPage() {
  const [role, setRole] = useState<Role>("citizen");
  const [demoOpen, setDemoOpen] = useState(false);
  const config = roleConfig[role];

  return (
    <>
      <DemoGuideButton onClick={() => setDemoOpen(true)} />
      <DemoGuide isOpen={demoOpen} onClose={() => setDemoOpen(false)} />

      <div
        style={{
          minHeight: "100vh",
          display: "flex",
          position: "relative",
          overflow: "hidden",
          background: "var(--bg-base)",
        }}
      >
        {/* ── LEFT PANEL ── */}
        <div
          style={{
            flex: "0 0 45%",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            padding: "64px 48px",
            position: "relative",
            background: "linear-gradient(160deg, rgba(33,25,71,0.9) 0%, rgba(18,11,45,0.95) 100%)",
            borderRight: "1px solid rgba(138,111,245,0.1)",
          }}
          className="hidden md:flex"
        >
          {/* Background decoration */}
          <div
            style={{
              position: "absolute",
              top: "10%",
              left: "-20%",
              width: 500,
              height: 500,
              background: "radial-gradient(circle, rgba(138,111,245,0.12) 0%, transparent 60%)",
              pointerEvents: "none",
            }}
          />
          <div
            style={{
              position: "absolute",
              bottom: "10%",
              right: "-10%",
              width: 300,
              height: 300,
              background: "radial-gradient(circle, rgba(53,217,197,0.08) 0%, transparent 60%)",
              pointerEvents: "none",
            }}
          />

          {/* Grid lines background */}
          <div
            style={{
              position: "absolute",
              inset: 0,
              backgroundImage: `
                linear-gradient(rgba(138,111,245,0.04) 1px, transparent 1px),
                linear-gradient(90deg, rgba(138,111,245,0.04) 1px, transparent 1px)
              `,
              backgroundSize: "40px 40px",
              pointerEvents: "none",
            }}
          />

          <div style={{ position: "relative", zIndex: 1, maxWidth: 400, width: "100%" }}>
            {/* Logo */}
            <div style={{ marginBottom: 48 }}>
              <Logo size="lg" showTagline />
            </div>

            {/* Shield SVG visualization */}
            <div
              className="animate-float"
              style={{
                display: "flex",
                justifyContent: "center",
                marginBottom: 48,
              }}
            >
              <div style={{ position: "relative" }}>
                {/* Outer glow ring */}
                <div
                  style={{
                    position: "absolute",
                    inset: -20,
                    borderRadius: "50%",
                    background: "radial-gradient(circle, rgba(53,217,197,0.15) 0%, transparent 70%)",
                    animation: "pulseGlow 3s ease-in-out infinite",
                  }}
                />
                <svg width="160" height="160" viewBox="0 0 160 160" fill="none">
                  <defs>
                    <linearGradient id="bigShield" x1="0" y1="0" x2="160" y2="160" gradientUnits="userSpaceOnUse">
                      <stop stopColor="#35D9C5" />
                      <stop offset="1" stopColor="#8A6FF5" />
                    </linearGradient>
                    <filter id="bigGlow">
                      <feGaussianBlur stdDeviation="4" result="blur" />
                      <feComposite in="SourceGraphic" in2="blur" operator="over" />
                    </filter>
                  </defs>
                  {/* Shield */}
                  <path
                    d="M80 12L20 38V80c0 38 28 62 60 70 32-8 60-32 60-70V38L80 12z"
                    fill="url(#bigShield)"
                    opacity="0.9"
                  />
                  <path
                    d="M80 22L30 44V80c0 32 22 54 50 62 28-8 50-30 50-62V44L80 22z"
                    fill="rgba(13,8,32,0.4)"
                  />
                  {/* Check */}
                  <path
                    d="M52 82l18 18 38-36"
                    stroke="white"
                    strokeWidth="6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    opacity="0.95"
                    filter="url(#bigGlow)"
                  />
                  {/* Dots */}
                  <circle cx="80" cy="48" r="5" fill="rgba(255,255,255,0.4)" />
                  <circle cx="60" cy="118" r="3" fill="rgba(53,217,197,0.5)" />
                  <circle cx="100" cy="118" r="3" fill="rgba(138,111,245,0.5)" />
                </svg>
              </div>
            </div>

            {/* Taglines */}
            <div style={{ textAlign: "center", marginBottom: 40 }}>
              <h2
                style={{
                  fontSize: "1.6rem",
                  fontWeight: 800,
                  color: "var(--text)",
                  letterSpacing: "-0.02em",
                  marginBottom: 12,
                  lineHeight: 1.2,
                }}
              >
                Trust requires evidence.
              </h2>
              <p
                style={{
                  color: "var(--text-muted)",
                  fontSize: "0.95rem",
                  lineHeight: 1.7,
                  marginBottom: 20,
                }}
              >
                Report. Repair. Verify. Learn.
              </p>
              <p
                style={{
                  color: "var(--text-subtle)",
                  fontSize: "0.85rem",
                  lineHeight: 1.6,
                }}
              >
                "Turning civic complaints into durable,{" "}
                <br />
                evidence-backed infrastructure outcomes."
              </p>
            </div>

            {/* Mini lifecycle indicators */}
            <div
              style={{
                display: "flex",
                justifyContent: "center",
                gap: 8,
                flexWrap: "wrap",
              }}
            >
              {[
                { label: "Predict", color: "var(--purple)" },
                { label: "→", color: "var(--text-subtle)" },
                { label: "Prove", color: "var(--cyan)" },
                { label: "→", color: "var(--text-subtle)" },
                { label: "Improve", color: "var(--green)" },
              ].map((item, idx) => (
                <span
                  key={idx}
                  style={{
                    fontSize: "0.85rem",
                    fontWeight: item.label === "→" ? 400 : 700,
                    color: item.color,
                  }}
                >
                  {item.label}
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* ── RIGHT PANEL ── */}
        <div
          style={{
            flex: 1,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            padding: "80px 32px 48px",
            position: "relative",
            minHeight: "100vh",
          }}
        >
          {/* Ambient orb */}
          <div
            style={{
              position: "absolute",
              top: "20%",
              right: "10%",
              width: 300,
              height: 300,
              background: `radial-gradient(circle, ${config.bgColor} 0%, transparent 60%)`,
              pointerEvents: "none",
              transition: "background 0.5s ease",
            }}
          />

          {/* Mobile logo */}
          <div style={{ position: "absolute", top: 24, left: 24 }} className="md:hidden">
            <Logo size="sm" />
          </div>

          {/* Back link */}
          <div
            style={{
              position: "absolute",
              top: 24,
              right: 24,
            }}
          >
            <Link href="/" className="btn-ghost" style={{ fontSize: "0.82rem", gap: 4 }}>
              ← Back to Home
            </Link>
          </div>

          {/* Login card */}
          <div
            style={{
              width: "100%",
              maxWidth: 460,
              position: "relative",
              zIndex: 1,
            }}
          >
            {/* Card */}
            <div
              className="glass-card animate-fade-in-up"
              style={{
                padding: "40px 36px",
                border: `1px solid ${config.borderColor}`,
                boxShadow: `0 0 40px ${config.bgColor}`,
                transition: "border-color 0.4s ease, box-shadow 0.4s ease",
              }}
            >
              {/* Title */}
              <div style={{ marginBottom: 28 }}>
                <h1
                  style={{
                    fontSize: "1.6rem",
                    fontWeight: 900,
                    color: "var(--text)",
                    marginBottom: 6,
                    letterSpacing: "-0.02em",
                  }}
                >
                  Welcome to CivicProof
                </h1>
                <p style={{ color: "var(--text-muted)", fontSize: "0.875rem" }}>
                  Choose your role to continue.
                </p>
              </div>

              {/* Role Selector */}
              <div style={{ marginBottom: 28 }}>
                <label
                  htmlFor="role-select"
                  style={{
                    display: "block",
                    fontSize: "0.82rem",
                    fontWeight: 600,
                    color: "var(--text-muted)",
                    marginBottom: 10,
                  }}
                >
                  Login as
                </label>

                {/* Role tabs */}
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(3, 1fr)",
                    gap: 8,
                    marginBottom: 16,
                  }}
                  role="tablist"
                  aria-label="Select role"
                >
                  {roles.map((r) => (
                    <button
                      key={r.value}
                      role="tab"
                      aria-selected={role === r.value}
                      id={`role-tab-${r.value}`}
                      onClick={() => setRole(r.value)}
                      style={{
                        padding: "12px 8px",
                        borderRadius: 10,
                        border: `1.5px solid ${role === r.value ? r.color : "var(--border-card)"}`,
                        background:
                          role === r.value
                            ? `${r.color}12`
                            : "rgba(255,255,255,0.03)",
                        cursor: "pointer",
                        display: "flex",
                        flexDirection: "column",
                        alignItems: "center",
                        gap: 6,
                        transition: "all 0.2s ease",
                      }}
                    >
                      <span style={{ fontSize: "1.3rem" }}>{r.icon}</span>
                      <span
                        style={{
                          fontSize: "0.78rem",
                          fontWeight: 700,
                          color: role === r.value ? r.color : "var(--text-muted)",
                          transition: "color 0.2s",
                        }}
                      >
                        {r.label}
                      </span>
                    </button>
                  ))}
                </div>

                {/* Role subtitle */}
                <p
                  className="animate-fade-in"
                  key={role}
                  style={{
                    fontSize: "0.82rem",
                    color: config.accentColor,
                    fontWeight: 600,
                    display: "flex",
                    alignItems: "center",
                    gap: 7,
                  }}
                >
                  <span
                    style={{
                      width: 6,
                      height: 6,
                      borderRadius: "50%",
                      background: config.accentColor,
                      display: "inline-block",
                    }}
                  />
                  {config.subtitle}
                </p>
              </div>

              {/* Divider */}
              <div
                style={{
                  height: 1,
                  background: `linear-gradient(90deg, ${config.accentColor}40, transparent)`,
                  marginBottom: 28,
                }}
              />

              {/* Dynamic form */}
              <div
                className="animate-fade-in"
                key={`form-${role}`}
              >
                <h2
                  style={{
                    fontSize: "1rem",
                    fontWeight: 800,
                    color: "var(--text)",
                    marginBottom: 20,
                    display: "flex",
                    alignItems: "center",
                    gap: 8,
                  }}
                >
                  <span>{roles.find((r) => r.value === role)?.icon}</span>
                  {config.title}
                </h2>

                {role === "citizen" && <CitizenLogin />}
                {role === "municipality" && <MunicipalityLogin />}
                {role === "contractor" && <ContractorLogin />}
              </div>
            </div>

            {/* Bottom note */}
            <p
              style={{
                textAlign: "center",
                color: "var(--text-subtle)",
                fontSize: "0.78rem",
                marginTop: 20,
                lineHeight: 1.5,
              }}
            >
              This is a prototype demo. All credentials are simulated.
              <br />
              No real personal data is collected.
            </p>
          </div>
        </div>
      </div>
    </>
  );
}
