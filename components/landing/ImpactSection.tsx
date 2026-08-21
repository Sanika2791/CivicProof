"use client";

import Link from "next/link";

const stakeholders = [
  {
    role: "Citizens",
    icon: "👤",
    color: "var(--cyan)",
    bg: "rgba(53,217,197,0.08)",
    border: "rgba(53,217,197,0.2)",
    tagline: "Your voice. Verified.",
    points: [
      { icon: "🔍", label: "Transparency", desc: "Real-time status on every reported issue." },
      { icon: "📷", label: "Evidence", desc: "Photographic proof that repairs actually happened." },
      { icon: "🗣️", label: "Voice", desc: "Confirm or dispute resolution outcomes." },
      { icon: "🤝", label: "Trust", desc: "A system that proves it worked, not just says so." },
    ],
  },
  {
    role: "Municipalities",
    icon: "🏛️",
    color: "var(--purple)",
    bg: "rgba(138,111,245,0.08)",
    border: "rgba(138,111,245,0.2)",
    tagline: "Smarter decisions. Proven outcomes.",
    points: [
      { icon: "🧠", label: "Better Repair Decisions", desc: "Asset history drives intervention choices." },
      { icon: "🔒", label: "Evidence Verification", desc: "Never rubber-stamp a closure again." },
      { icon: "📊", label: "Asset Intelligence", desc: "Live dashboards on every infrastructure asset." },
      { icon: "📈", label: "Outcome Tracking", desc: "Know what works and what needs rethinking." },
    ],
  },
  {
    role: "Contractors",
    icon: "🔧",
    color: "var(--yellow)",
    bg: "rgba(255,201,40,0.08)",
    border: "rgba(255,201,40,0.2)",
    tagline: "Quality recognized. Fairly.",
    points: [
      { icon: "⚖️", label: "Fair Evaluation", desc: "Rated on durability, not speed alone." },
      { icon: "🪟", label: "Transparency", desc: "Clear performance record over time." },
      { icon: "🏆", label: "Recognition", desc: "Top contractors stand out automatically." },
      { icon: "📋", label: "Audit Trail", desc: "Every job documented and verifiable." },
    ],
  },
];

export default function ImpactSection() {
  return (
    <section
      id="impact"
      style={{ padding: "100px 24px", position: "relative" }}
    >
      {/* Ambient background */}
      <div
        style={{
          position: "absolute",
          top: "30%",
          right: 0,
          width: 400,
          height: 400,
          background: "radial-gradient(circle, rgba(138,111,245,0.08) 0%, transparent 60%)",
          pointerEvents: "none",
        }}
      />

      <div style={{ maxWidth: 1100, margin: "0 auto", position: "relative", zIndex: 1 }}>
        {/* Header */}
        <div style={{ textAlign: "center", marginBottom: 64 }}>
          <div className="section-label" style={{ marginBottom: 20, display: "inline-flex" }}>
            Impact
          </div>
          <h2
            style={{
              fontSize: "clamp(1.8rem, 4vw, 2.6rem)",
              fontWeight: 900,
              color: "var(--text)",
              letterSpacing: "-0.02em",
              marginBottom: 16,
            }}
          >
            Built for everyone in the civic chain.
          </h2>
          <p style={{ color: "var(--text-muted)", maxWidth: 500, margin: "0 auto", lineHeight: 1.7 }}>
            CivicProof creates value across all three stakeholders simultaneously — no trade-offs.
          </p>
        </div>

        {/* Cards */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))",
            gap: 24,
            marginBottom: 64,
          }}
        >
          {stakeholders.map((s, idx) => (
            <div
              key={s.role}
              className="glass-card glass-card-hover animate-fade-in-up"
              style={{
                padding: "36px 32px",
                border: `1px solid ${s.border}`,
                animationDelay: `${idx * 0.15}s`,
                position: "relative",
                overflow: "hidden",
              }}
            >
              {/* Header */}
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 14,
                  marginBottom: 8,
                }}
              >
                <div
                  style={{
                    width: 52,
                    height: 52,
                    borderRadius: 14,
                    background: s.bg,
                    border: `1px solid ${s.border}`,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: "1.5rem",
                  }}
                >
                  {s.icon}
                </div>
                <div>
                  <h3
                    style={{
                      fontSize: "1.15rem",
                      fontWeight: 800,
                      color: s.color,
                    }}
                  >
                    {s.role}
                  </h3>
                  <p style={{ fontSize: "0.8rem", color: "var(--text-muted)" }}>
                    {s.tagline}
                  </p>
                </div>
              </div>

              {/* Divider */}
              <div
                style={{
                  height: 1,
                  background: `linear-gradient(90deg, ${s.color}30, transparent)`,
                  margin: "20px 0",
                }}
              />

              {/* Points */}
              <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                {s.points.map((point) => (
                  <div key={point.label} style={{ display: "flex", gap: 12, alignItems: "flex-start" }}>
                    <span style={{ fontSize: "1.1rem", flexShrink: 0, marginTop: 1 }}>
                      {point.icon}
                    </span>
                    <div>
                      <span style={{ fontWeight: 700, fontSize: "0.88rem", color: "var(--text)" }}>
                        {point.label}
                      </span>
                      <span style={{ color: "var(--text-muted)", fontSize: "0.82rem" }}>
                        {" — "}{point.desc}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>

        {/* Final CTA banner */}
        <div
          style={{
            textAlign: "center",
            padding: "56px 32px",
            background: "linear-gradient(135deg, rgba(33,25,71,0.7), rgba(13,8,32,0.5))",
            border: "1px solid rgba(138,111,245,0.2)",
            borderRadius: 24,
            position: "relative",
            overflow: "hidden",
          }}
        >
          <div
            style={{
              position: "absolute",
              top: 0,
              left: 0,
              right: 0,
              height: 2,
              background: "linear-gradient(90deg, var(--cyan), var(--purple), var(--pink))",
            }}
          />
          <p
            style={{
              fontSize: "0.8rem",
              fontWeight: 700,
              color: "var(--text-subtle)",
              letterSpacing: "0.12em",
              textTransform: "uppercase",
              marginBottom: 16,
            }}
          >
            Ready to experience it?
          </p>
          <h3
            style={{
              fontSize: "clamp(1.4rem, 3vw, 2rem)",
              fontWeight: 900,
              color: "var(--text)",
              marginBottom: 12,
              letterSpacing: "-0.02em",
            }}
          >
            Turn every resolved complaint into{" "}
            <span className="text-gradient-cyan">proven evidence.</span>
          </h3>
          <p
            style={{
              color: "var(--text-muted)",
              marginBottom: 32,
              maxWidth: 460,
              margin: "0 auto 32px",
            }}
          >
            Start the demo and see the full CivicProof lifecycle in action.
          </p>
          <div style={{ display: "flex", gap: 14, justifyContent: "center", flexWrap: "wrap" }}>
            <Link href="/login" className="btn-primary" style={{ fontSize: "1rem", padding: "14px 36px" }}>
              Get Started →
            </Link>
            <button
              className="btn-secondary"
              onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
            >
              Back to Top ↑
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
