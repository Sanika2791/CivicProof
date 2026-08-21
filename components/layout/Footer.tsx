"use client";

import Logo from "@/components/ui/Logo";
import Link from "next/link";

const footerLinks = [
  { label: "About", href: "#" },
  { label: "How It Works", href: "/#how-it-works" },
  { label: "Impact", href: "/#impact" },
  { label: "Login", href: "/login" },
];

export default function Footer() {
  return (
    <footer
      style={{
        background: "rgba(13, 8, 32, 0.9)",
        borderTop: "1px solid var(--border-card)",
        padding: "48px 24px 32px",
      }}
    >
      <div style={{ maxWidth: 1100, margin: "0 auto" }}>
        {/* Top row */}
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            justifyContent: "space-between",
            alignItems: "flex-start",
            gap: 32,
            marginBottom: 40,
          }}
        >
          {/* Brand */}
          <div style={{ maxWidth: 320 }}>
            <Logo size="md" />
            <p
              style={{
                color: "var(--text-muted)",
                fontSize: "0.875rem",
                marginTop: 12,
                lineHeight: 1.7,
              }}
            >
              From "Resolved" to "Proven Resolved." AI-powered civic outcome and
              accountability for modern municipalities.
            </p>
            <p
              style={{
                color: "var(--text-subtle)",
                fontSize: "0.8rem",
                marginTop: 10,
                fontWeight: 600,
                letterSpacing: "0.08em",
              }}
            >
              PREDICT. PROVE. IMPROVE.
            </p>
          </div>

          {/* Links */}
          <div style={{ display: "flex", gap: 48, flexWrap: "wrap" }}>
            <div>
              <p
                style={{
                  color: "var(--cyan)",
                  fontSize: "0.75rem",
                  fontWeight: 700,
                  letterSpacing: "0.1em",
                  textTransform: "uppercase",
                  marginBottom: 16,
                }}
              >
                Platform
              </p>
              <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                {footerLinks.map((link) => (
                  <Link
                    key={link.label}
                    href={link.href}
                    style={{
                      color: "var(--text-muted)",
                      textDecoration: "none",
                      fontSize: "0.875rem",
                      transition: "color 0.2s",
                    }}
                    onMouseEnter={(e) =>
                      ((e.target as HTMLElement).style.color = "var(--text)")
                    }
                    onMouseLeave={(e) =>
                      ((e.target as HTMLElement).style.color = "var(--text-muted)")
                    }
                  >
                    {link.label}
                  </Link>
                ))}
              </div>
            </div>

            <div>
              <p
                style={{
                  color: "var(--purple)",
                  fontSize: "0.75rem",
                  fontWeight: 700,
                  letterSpacing: "0.1em",
                  textTransform: "uppercase",
                  marginBottom: 16,
                }}
              >
                Roles
              </p>
              <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                {["Citizen", "Municipality", "Contractor"].map((role) => (
                  <Link
                    key={role}
                    href="/login"
                    style={{
                      color: "var(--text-muted)",
                      textDecoration: "none",
                      fontSize: "0.875rem",
                      transition: "color 0.2s",
                    }}
                    onMouseEnter={(e) =>
                      ((e.target as HTMLElement).style.color = "var(--text)")
                    }
                    onMouseLeave={(e) =>
                      ((e.target as HTMLElement).style.color = "var(--text-muted)")
                    }
                  >
                    {role}
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Divider */}
        <div
          style={{
            height: 1,
            background:
              "linear-gradient(90deg, transparent, var(--border-card), transparent)",
            marginBottom: 24,
          }}
        />

        {/* Bottom row */}
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 12,
          }}
        >
          <p style={{ color: "var(--text-subtle)", fontSize: "0.8rem" }}>
            © 2025 CivicProof. Built for smarter civic infrastructure.
          </p>
          <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
            <span
              style={{
                width: 6,
                height: 6,
                borderRadius: "50%",
                background: "var(--green)",
                display: "inline-block",
                animation: "pulseGlow 2s ease-in-out infinite",
              }}
            />
            <span style={{ color: "var(--text-subtle)", fontSize: "0.8rem" }}>
              Trust requires evidence.
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
}
