"use client";

import Link from "next/link";

const loopNodes = [
  { label: "Citizen Report", icon: "📸", color: "#35D9C5", bg: "rgba(53,217,197,0.12)" },
  { label: "Asset Memory", icon: "🗄️", color: "#8A6FF5", bg: "rgba(138,111,245,0.12)" },
  { label: "Repair Intelligence", icon: "🧠", color: "#FFC928", bg: "rgba(255,201,40,0.12)" },
  { label: "Contractor Work", icon: "🔧", color: "#FF4FA3", bg: "rgba(255,79,163,0.12)" },
  { label: "Evidence Verification", icon: "🔍", color: "#35D9C5", bg: "rgba(53,217,197,0.12)" },
  { label: "Civic Warranty", icon: "🛡️", color: "#35D07F", bg: "rgba(53,208,127,0.12)" },
  { label: "Recurrence Detection", icon: "📡", color: "#8A6FF5", bg: "rgba(138,111,245,0.12)" },
  { label: "Outcome Learning", icon: "📈", color: "#FFC928", bg: "rgba(255,201,40,0.12)" },
];

export default function HeroSection() {
  return (
    <section
      id="hero"
      style={{
        position: "relative",
        minHeight: "100vh",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        paddingTop: 100,
        paddingBottom: 80,
        overflow: "hidden",
      }}
    >
      {/* Ambient background orbs */}
      <div
        className="ambient-orb"
        style={{
          width: 600,
          height: 600,
          background: "radial-gradient(circle, rgba(138,111,245,0.15) 0%, transparent 70%)",
          top: -100,
          left: -100,
          animationDelay: "0s",
        }}
      />
      <div
        className="ambient-orb"
        style={{
          width: 500,
          height: 500,
          background: "radial-gradient(circle, rgba(53,217,197,0.1) 0%, transparent 70%)",
          bottom: 0,
          right: -80,
          animationDelay: "6s",
        }}
      />
      <div
        className="ambient-orb"
        style={{
          width: 300,
          height: 300,
          background: "radial-gradient(circle, rgba(255,79,163,0.08) 0%, transparent 70%)",
          top: "40%",
          left: "50%",
          animationDelay: "3s",
        }}
      />

      <div
        style={{
          maxWidth: 1100,
          width: "100%",
          padding: "0 24px",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 32,
          position: "relative",
          zIndex: 1,
        }}
      >
        {/* Top badge */}
        <div className="section-label animate-fade-in">
          <span style={{ width: 6, height: 6, borderRadius: "50%", background: "var(--cyan)", display: "inline-block" }} />
          AI-Powered Civic Accountability Platform
        </div>

        {/* Main heading */}
        <div
          className="animate-fade-in-up"
          style={{ textAlign: "center", animationDelay: "0.1s" }}
        >
          <h1
            style={{
              fontSize: "clamp(2.2rem, 6vw, 4.2rem)",
              fontWeight: 900,
              lineHeight: 1.1,
              letterSpacing: "-0.03em",
              color: "var(--text)",
              marginBottom: 8,
            }}
          >
            From{" "}
            <span
              style={{
                textDecoration: "line-through",
                textDecorationColor: "var(--danger)",
                opacity: 0.7,
              }}
            >
              "Resolved"
            </span>
            <br />
            to{" "}
            <span className="text-gradient-cyan">"Proven Resolved."</span>
          </h1>
        </div>

        {/* Subheading */}
        <p
          className="animate-fade-in-up delay-200"
          style={{
            fontSize: "clamp(1rem, 2.5vw, 1.2rem)",
            color: "var(--text-muted)",
            textAlign: "center",
            maxWidth: 660,
            lineHeight: 1.7,
          }}
        >
          CivicProof is an AI-powered civic outcome and accountability platform
          that helps cities{" "}
          <strong style={{ color: "var(--text)" }}>verify repairs</strong>,{" "}
          <strong style={{ color: "var(--text)" }}>monitor durability</strong>{" "}
          and{" "}
          <strong style={{ color: "var(--text)" }}>
            learn which interventions actually work.
          </strong>
        </p>

        {/* CTAs */}
        <div
          className="animate-fade-in-up delay-300"
          style={{ display: "flex", gap: 14, flexWrap: "wrap", justifyContent: "center" }}
        >
          <Link href="/login" className="btn-primary" style={{ fontSize: "1rem", padding: "14px 32px" }}>
            Get Started →
          </Link>
          <button
            className="btn-secondary"
            style={{ fontSize: "1rem", padding: "13px 28px" }}
            onClick={() => {
              document.getElementById("how-it-works")?.scrollIntoView({ behavior: "smooth" });
            }}
          >
            Explore Demo
          </button>
        </div>

        {/* Trust badges */}
        <div
          className="animate-fade-in-up delay-400"
          style={{
            display: "flex",
            gap: 20,
            flexWrap: "wrap",
            justifyContent: "center",
            marginTop: 4,
          }}
        >
          {[
            { label: "Asset Memory", icon: "🗄️" },
            { label: "Evidence Verification", icon: "🔍" },
            { label: "Civic Warranty", icon: "🛡️" },
          ].map((badge) => (
            <div
              key={badge.label}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 7,
                padding: "7px 14px",
                background: "rgba(255,255,255,0.04)",
                border: "1px solid var(--border-card)",
                borderRadius: 100,
                fontSize: "0.8rem",
                color: "var(--text-muted)",
              }}
            >
              <span>{badge.icon}</span>
              {badge.label}
            </div>
          ))}
        </div>

        {/* ── CivicProof Loop Visualization ── */}
        <div
          className="animate-fade-in-up delay-500"
          style={{
            width: "100%",
            maxWidth: 920,
            marginTop: 32,
            padding: "36px 32px",
            background: "rgba(33,25,71,0.45)",
            backdropFilter: "blur(16px)",
            border: "1px solid rgba(138,111,245,0.15)",
            borderRadius: 24,
            position: "relative",
            overflow: "hidden",
          }}
        >
          {/* Subtle inner glow */}
          <div
            style={{
              position: "absolute",
              top: 0,
              left: "50%",
              transform: "translateX(-50%)",
              width: "60%",
              height: 1,
              background: "linear-gradient(90deg, transparent, rgba(53,217,197,0.5), transparent)",
            }}
          />

          <p
            style={{
              textAlign: "center",
              fontSize: "0.75rem",
              fontWeight: 700,
              color: "var(--text-subtle)",
              letterSpacing: "0.12em",
              textTransform: "uppercase",
              marginBottom: 28,
            }}
          >
            The CivicProof Lifecycle
          </p>

          {/* Nodes row */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(4, 1fr)",
              gap: "24px 12px",
            }}
          >
            {loopNodes.map((node, idx) => (
              <div
                key={node.label}
                className="loop-node animate-fade-in-up"
                style={{ animationDelay: `${0.6 + idx * 0.08}s` }}
              >
                <div
                  className="loop-node-icon"
                  style={{
                    background: node.bg,
                    border: `1px solid ${node.color}30`,
                    boxShadow: `0 0 20px ${node.color}20`,
                  }}
                >
                  <span style={{ fontSize: "1.5rem" }}>{node.icon}</span>

                  {/* Connector arrow (except last in row and last node) */}
                  {idx % 4 !== 3 && (
                    <div
                      style={{
                        position: "absolute",
                        right: -18,
                        top: "50%",
                        transform: "translateY(-50%)",
                        color: "var(--text-subtle)",
                        fontSize: "0.7rem",
                        fontWeight: 700,
                      }}
                    >
                      →
                    </div>
                  )}
                </div>
                <span
                  style={{
                    fontSize: "0.72rem",
                    fontWeight: 600,
                    color: node.color,
                    textAlign: "center",
                    lineHeight: 1.3,
                  }}
                >
                  {node.label}
                </span>
              </div>
            ))}
          </div>

          {/* Row connector (bottom row continues from top) */}
          <div
            style={{
              display: "flex",
              justifyContent: "center",
              alignItems: "center",
              gap: 8,
              marginTop: 20,
              padding: "10px 20px",
              background: "rgba(53,217,197,0.06)",
              border: "1px solid rgba(53,217,197,0.15)",
              borderRadius: 100,
              width: "fit-content",
              margin: "20px auto 0",
            }}
          >
            <span style={{ width: 8, height: 8, borderRadius: "50%", background: "var(--cyan)", animation: "pulseGlow 2s ease-in-out infinite", display: "inline-block" }} />
            <span style={{ fontSize: "0.78rem", color: "var(--text-muted)", fontWeight: 600 }}>
              Continuous learning loop — asset gets smarter with every repair
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
