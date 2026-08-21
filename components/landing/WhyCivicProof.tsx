"use client";

const conventionalSteps = [
  "Report",
  "Assign",
  "Repair",
  "Mark Resolved",
];

const civicProofSteps = [
  { label: "Report", color: "var(--cyan)" },
  { label: "Remember", color: "var(--purple)" },
  { label: "Recommend", color: "var(--yellow)" },
  { label: "Repair", color: "var(--pink)" },
  { label: "Verify", color: "var(--cyan)" },
  { label: "Warranty", color: "var(--green)" },
  { label: "Learn", color: "var(--purple)" },
];

export default function WhyCivicProof() {
  return (
    <section
      id="why-civicproof"
      style={{
        padding: "100px 24px",
        background: "rgba(13,8,32,0.5)",
        position: "relative",
        overflow: "hidden",
      }}
    >
      {/* Background decoration */}
      <div
        style={{
          position: "absolute",
          top: "50%",
          left: "50%",
          transform: "translate(-50%, -50%)",
          width: 800,
          height: 800,
          background: "radial-gradient(circle, rgba(138,111,245,0.06) 0%, transparent 60%)",
          pointerEvents: "none",
        }}
      />

      <div style={{ maxWidth: 1100, margin: "0 auto", position: "relative", zIndex: 1 }}>
        {/* Header */}
        <div style={{ textAlign: "center", marginBottom: 64 }}>
          <div className="section-label" style={{ marginBottom: 20, display: "inline-flex" }}>
            Why CivicProof
          </div>
          <h2
            style={{
              fontSize: "clamp(1.8rem, 4vw, 2.6rem)",
              fontWeight: 900,
              color: "var(--text)",
              letterSpacing: "-0.02em",
              lineHeight: 1.2,
            }}
          >
            Others manage complaints.
            <br />
            <span className="text-gradient-cyan">CivicProof learns from repairs.</span>
          </h2>
        </div>

        {/* Comparison block */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))",
            gap: 24,
            marginBottom: 64,
          }}
        >
          {/* Conventional */}
          <div
            className="glass-card"
            style={{
              padding: "36px 32px",
              borderColor: "rgba(255,92,108,0.15)",
              opacity: 0.75,
            }}
          >
            <div
              style={{
                display: "inline-flex",
                padding: "5px 14px",
                background: "rgba(255,92,108,0.1)",
                border: "1px solid rgba(255,92,108,0.25)",
                borderRadius: 100,
                fontSize: "0.72rem",
                fontWeight: 700,
                color: "var(--danger)",
                letterSpacing: "0.08em",
                marginBottom: 24,
                textTransform: "uppercase",
              }}
            >
              ✕ Conventional Workflow
            </div>
            <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
              {conventionalSteps.map((step, idx) => (
                <div key={step} style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <div
                    style={{
                      padding: "8px 16px",
                      background: "rgba(255,255,255,0.04)",
                      border: "1px solid rgba(255,255,255,0.08)",
                      borderRadius: 8,
                      fontSize: "0.85rem",
                      color: "var(--text-subtle)",
                      fontWeight: 500,
                    }}
                  >
                    {step}
                  </div>
                  {idx < conventionalSteps.length - 1 && (
                    <span style={{ color: "var(--text-subtle)", fontSize: "0.8rem" }}>→</span>
                  )}
                </div>
              ))}
            </div>
            <p
              style={{
                color: "var(--danger)",
                fontSize: "0.82rem",
                marginTop: 20,
                display: "flex",
                gap: 8,
                alignItems: "flex-start",
              }}
            >
              <span>⚠️</span>
              <span>No asset memory. No evidence. No learning. Complaints recur.</span>
            </p>
          </div>

          {/* CivicProof */}
          <div
            className="glass-card"
            style={{
              padding: "36px 32px",
              border: "1px solid rgba(53,217,197,0.25)",
              boxShadow: "0 0 40px rgba(53,217,197,0.08)",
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
                background: "linear-gradient(90deg, var(--cyan), var(--purple))",
              }}
            />
            <div
              style={{
                display: "inline-flex",
                padding: "5px 14px",
                background: "rgba(53,217,197,0.1)",
                border: "1px solid rgba(53,217,197,0.3)",
                borderRadius: 100,
                fontSize: "0.72rem",
                fontWeight: 700,
                color: "var(--cyan)",
                letterSpacing: "0.08em",
                marginBottom: 24,
                textTransform: "uppercase",
              }}
            >
              ✓ CivicProof
            </div>
            <div
              style={{
                display: "flex",
                gap: 8,
                alignItems: "center",
                flexWrap: "wrap",
              }}
            >
              {civicProofSteps.map((step, idx) => (
                <div key={step.label} style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <div
                    style={{
                      padding: "8px 14px",
                      background: `${step.color}15`,
                      border: `1px solid ${step.color}30`,
                      borderRadius: 8,
                      fontSize: "0.82rem",
                      color: step.color,
                      fontWeight: 600,
                      whiteSpace: "nowrap",
                    }}
                  >
                    {step.label}
                  </div>
                  {idx < civicProofSteps.length - 1 && (
                    <span style={{ color: "var(--text-subtle)", fontSize: "0.8rem" }}>→</span>
                  )}
                </div>
              ))}
            </div>
            <p
              style={{
                color: "var(--green)",
                fontSize: "0.82rem",
                marginTop: 20,
                display: "flex",
                gap: 8,
                alignItems: "flex-start",
              }}
            >
              <span>✅</span>
              <span>Asset memory builds up. Evidence proven. System learns. Recurrence drops.</span>
            </p>
          </div>
        </div>

        {/* Key differentiators */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
            gap: 16,
          }}
        >
          {[
            {
              icon: "🗄️",
              title: "Asset Memory",
              desc: "Every asset builds a complete repair history over time.",
              color: "var(--purple)",
            },
            {
              icon: "🛡️",
              title: "Civic Warranty",
              desc: "Repairs placed under a durability warranty with monitoring.",
              color: "var(--cyan)",
            },
            {
              icon: "📡",
              title: "Recurrence Detection",
              desc: "Automatic alerts when the same issue reappears.",
              color: "var(--pink)",
            },
            {
              icon: "🤝",
              title: "Fair Contractor Scoring",
              desc: "Contractors rated on durability, not just completion speed.",
              color: "var(--green)",
            },
          ].map((item, idx) => (
            <div
              key={item.title}
              className="glass-card glass-card-hover animate-fade-in-up"
              style={{
                padding: "24px",
                animationDelay: `${idx * 0.1}s`,
              }}
            >
              <span style={{ fontSize: "1.6rem", display: "block", marginBottom: 12 }}>
                {item.icon}
              </span>
              <h4
                style={{
                  fontWeight: 700,
                  fontSize: "0.95rem",
                  color: item.color,
                  marginBottom: 8,
                }}
              >
                {item.title}
              </h4>
              <p style={{ fontSize: "0.82rem", color: "var(--text-muted)", lineHeight: 1.6 }}>
                {item.desc}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
