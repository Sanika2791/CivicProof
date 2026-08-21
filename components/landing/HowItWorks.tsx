"use client";

const stages = [
  {
    num: "01",
    label: "REPORT",
    title: "Citizen Submits",
    desc: "Photo + description + live GPS location of the civic issue.",
    icon: "📸",
    color: "var(--cyan)",
    bg: "rgba(53,217,197,0.1)",
    border: "rgba(53,217,197,0.25)",
  },
  {
    num: "02",
    label: "UNDERSTAND",
    title: "AI Classifies",
    desc: "AI classifies the issue and checks complete asset repair history.",
    icon: "🧠",
    color: "var(--purple)",
    bg: "rgba(138,111,245,0.1)",
    border: "rgba(138,111,245,0.25)",
  },
  {
    num: "03",
    label: "DECIDE",
    title: "Municipality Acts",
    desc: "Reviews repair intelligence, selects intervention and assigns work.",
    icon: "🏛️",
    color: "var(--yellow)",
    bg: "rgba(255,201,40,0.1)",
    border: "rgba(255,201,40,0.25)",
  },
  {
    num: "04",
    label: "PROVE",
    title: "Evidence Submitted",
    desc: "Contractor submits geotagged photos and actual expenditure.",
    icon: "🔍",
    color: "var(--pink)",
    bg: "rgba(255,79,163,0.1)",
    border: "rgba(255,79,163,0.25)",
  },
  {
    num: "05",
    label: "LEARN",
    title: "Outcomes Tracked",
    desc: "CivicProof monitors durability, detects recurrence and updates asset intelligence.",
    icon: "📈",
    color: "var(--green)",
    bg: "rgba(53,208,127,0.1)",
    border: "rgba(53,208,127,0.25)",
  },
];

export default function HowItWorks() {
  return (
    <section
      id="how-it-works"
      style={{ padding: "100px 24px", position: "relative" }}
    >
      <div style={{ maxWidth: 1100, margin: "0 auto" }}>
        {/* Header */}
        <div style={{ textAlign: "center", marginBottom: 64 }}>
          <div className="section-label" style={{ marginBottom: 20, display: "inline-flex" }}>
            How It Works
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
            Five stages. One continuous lifecycle.
          </h2>
          <p style={{ color: "var(--text-muted)", fontSize: "1rem", maxWidth: 500, margin: "0 auto" }}>
            Every civic complaint flows through an intelligent, evidence-backed process.
          </p>
        </div>

        {/* Desktop horizontal flow */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(5, 1fr)",
            gap: 0,
            position: "relative",
          }}
          className="hidden-mobile"
        >
          {/* Connector line */}
          <div
            style={{
              position: "absolute",
              top: 52,
              left: "10%",
              right: "10%",
              height: 2,
              background:
                "linear-gradient(90deg, var(--cyan), var(--purple), var(--yellow), var(--pink), var(--green))",
              opacity: 0.3,
              zIndex: 0,
            }}
          />

          {stages.map((stage, idx) => (
            <div
              key={stage.num}
              className="animate-fade-in-up"
              style={{
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                gap: 16,
                padding: "0 16px",
                animationDelay: `${idx * 0.1}s`,
                position: "relative",
                zIndex: 1,
              }}
            >
              {/* Icon bubble */}
              <div
                style={{
                  width: 104,
                  height: 104,
                  borderRadius: 24,
                  background: stage.bg,
                  border: `2px solid ${stage.border}`,
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 4,
                  boxShadow: `0 0 28px ${stage.bg}`,
                  transition: "transform 0.25s ease, box-shadow 0.25s ease",
                  cursor: "default",
                }}
                onMouseEnter={(e) => {
                  (e.currentTarget as HTMLElement).style.transform = "translateY(-6px)";
                  (e.currentTarget as HTMLElement).style.boxShadow = `0 12px 32px ${stage.bg}`;
                }}
                onMouseLeave={(e) => {
                  (e.currentTarget as HTMLElement).style.transform = "translateY(0)";
                  (e.currentTarget as HTMLElement).style.boxShadow = `0 0 28px ${stage.bg}`;
                }}
              >
                <span style={{ fontSize: "2rem" }}>{stage.icon}</span>
                <span
                  style={{
                    fontSize: "0.65rem",
                    fontWeight: 800,
                    color: stage.color,
                    letterSpacing: "0.1em",
                    textTransform: "uppercase",
                  }}
                >
                  {stage.label}
                </span>
              </div>

              {/* Stage number */}
              <div
                style={{
                  fontSize: "0.7rem",
                  fontWeight: 800,
                  color: "var(--text-subtle)",
                  letterSpacing: "0.1em",
                }}
              >
                {stage.num}
              </div>

              {/* Content */}
              <div style={{ textAlign: "center" }}>
                <h3
                  style={{
                    fontSize: "0.95rem",
                    fontWeight: 700,
                    color: "var(--text)",
                    marginBottom: 8,
                  }}
                >
                  {stage.title}
                </h3>
                <p
                  style={{
                    fontSize: "0.8rem",
                    color: "var(--text-muted)",
                    lineHeight: 1.6,
                  }}
                >
                  {stage.desc}
                </p>
              </div>
            </div>
          ))}
        </div>

        {/* Mobile vertical list */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: 16,
          }}
          className="md:hidden"
        >
          {stages.map((stage, idx) => (
            <div
              key={stage.num}
              className="glass-card animate-fade-in-up"
              style={{
                padding: "20px",
                display: "flex",
                gap: 16,
                alignItems: "flex-start",
                animationDelay: `${idx * 0.08}s`,
              }}
            >
              <div
                style={{
                  width: 56,
                  height: 56,
                  borderRadius: 14,
                  background: stage.bg,
                  border: `1px solid ${stage.border}`,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: "1.5rem",
                  flexShrink: 0,
                }}
              >
                {stage.icon}
              </div>
              <div>
                <p style={{ fontSize: "0.7rem", fontWeight: 800, color: stage.color, letterSpacing: "0.1em", marginBottom: 4 }}>
                  {stage.num} {stage.label}
                </p>
                <h3 style={{ fontWeight: 700, color: "var(--text)", marginBottom: 6 }}>{stage.title}</h3>
                <p style={{ fontSize: "0.85rem", color: "var(--text-muted)", lineHeight: 1.6 }}>{stage.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
