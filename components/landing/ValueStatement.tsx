"use client";

const cards = [
  {
    id: "predict",
    label: "PREDICT",
    heading: "Smart Before the Shovel",
    body: "Use asset history, past repair patterns and AI analysis to support better repair decisions — before work even begins.",
    icon: "🔮",
    accent: "var(--purple)",
    bg: "rgba(138,111,245,0.08)",
    border: "rgba(138,111,245,0.2)",
    glow: "rgba(138,111,245,0.15)",
  },
  {
    id: "prove",
    label: "PROVE",
    heading: "Evidence, Not Assurances",
    body: "Verify that the claimed repair matches photographic evidence and GPS data. No more rubber-stamped closures.",
    icon: "🔍",
    accent: "var(--cyan)",
    bg: "rgba(53,217,197,0.08)",
    border: "rgba(53,217,197,0.2)",
    glow: "rgba(53,217,197,0.15)",
  },
  {
    id: "improve",
    label: "IMPROVE",
    heading: "Learning Infrastructure",
    body: "Learn from durability, recurrence rates and repair outcomes. Every fixed pothole makes the next decision smarter.",
    icon: "📈",
    accent: "var(--green)",
    bg: "rgba(53,208,127,0.08)",
    border: "rgba(53,208,127,0.2)",
    glow: "rgba(53,208,127,0.15)",
  },
];

export default function ValueStatement() {
  return (
    <section
      id="value"
      style={{
        padding: "100px 24px",
        position: "relative",
        background: "linear-gradient(180deg, var(--bg-base) 0%, rgba(33,25,71,0.3) 50%, var(--bg-base) 100%)",
      }}
    >
      <div style={{ maxWidth: 1100, margin: "0 auto" }}>
        {/* Big quote */}
        <div style={{ textAlign: "center", marginBottom: 64 }}>
          <p
            style={{
              fontSize: "clamp(1.6rem, 4vw, 2.8rem)",
              fontWeight: 900,
              color: "var(--text)",
              letterSpacing: "-0.02em",
              lineHeight: 1.2,
              marginBottom: 20,
            }}
          >
            "A complaint is not an outcome."
          </p>
          <p
            style={{
              fontSize: "clamp(0.95rem, 2vw, 1.15rem)",
              color: "var(--text-muted)",
              maxWidth: 620,
              margin: "0 auto",
              lineHeight: 1.7,
            }}
          >
            CivicProof connects reporting, repair decisions, evidence verification
            and post-repair outcomes into one continuous lifecycle.
          </p>
        </div>

        {/* Three cards */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
            gap: 24,
          }}
        >
          {cards.map((card, idx) => (
            <div
              key={card.id}
              id={card.id}
              className="glass-card glass-card-hover animate-fade-in-up"
              style={{
                padding: "36px 32px",
                animationDelay: `${idx * 0.15}s`,
                position: "relative",
                overflow: "hidden",
              }}
            >
              {/* Top accent line */}
              <div
                style={{
                  position: "absolute",
                  top: 0,
                  left: 0,
                  right: 0,
                  height: 3,
                  background: `linear-gradient(90deg, ${card.accent}, transparent)`,
                  borderRadius: "16px 16px 0 0",
                }}
              />

              {/* Icon */}
              <div
                style={{
                  width: 64,
                  height: 64,
                  borderRadius: 16,
                  background: card.bg,
                  border: `1px solid ${card.border}`,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: "1.8rem",
                  marginBottom: 24,
                  boxShadow: `0 0 24px ${card.glow}`,
                }}
              >
                {card.icon}
              </div>

              {/* Label */}
              <p
                style={{
                  fontSize: "0.72rem",
                  fontWeight: 800,
                  letterSpacing: "0.14em",
                  color: card.accent,
                  marginBottom: 10,
                  textTransform: "uppercase",
                }}
              >
                {card.label}
              </p>

              {/* Heading */}
              <h3
                style={{
                  fontSize: "1.25rem",
                  fontWeight: 800,
                  color: "var(--text)",
                  marginBottom: 14,
                  letterSpacing: "-0.01em",
                }}
              >
                {card.heading}
              </h3>

              {/* Body */}
              <p style={{ color: "var(--text-muted)", lineHeight: 1.7, fontSize: "0.9rem" }}>
                {card.body}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
