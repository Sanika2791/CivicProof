"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import Logo from "@/components/ui/Logo";

interface NavbarProps {
  onDemoGuideOpen?: () => void;
}

const navLinks = [
  { label: "How It Works", href: "/#how-it-works" },
  { label: "Why CivicProof", href: "/#why-civicproof" },
  { label: "Impact", href: "/#impact" },
];

export default function Navbar({ onDemoGuideOpen }: NavbarProps) {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const handleNavClick = (href: string) => {
    setMobileOpen(false);
    if (href.startsWith("/#")) {
      const id = href.replace("/#", "");
      const el = document.getElementById(id);
      if (el) el.scrollIntoView({ behavior: "smooth" });
    }
  };

  return (
    <nav
      className="navbar"
      style={{
        background: scrolled
          ? "rgba(18, 11, 45, 0.97)"
          : "rgba(18, 11, 45, 0.85)",
        boxShadow: scrolled ? "0 4px 24px rgba(0,0,0,0.3)" : "none",
      }}
    >
      <div
        style={{
          maxWidth: 1200,
          margin: "0 auto",
          padding: "0 24px",
          height: 68,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 24,
        }}
      >
        {/* Logo */}
        <Logo size="md" />

        {/* Desktop Nav Links */}
        <div className="hidden md:flex items-center gap-1 flex-1 justify-center">
          {navLinks.map((link) => (
            <button
              key={link.label}
              onClick={() => handleNavClick(link.href)}
              className="btn-ghost"
              style={{ fontSize: "0.875rem" }}
            >
              {link.label}
            </button>
          ))}
        </div>

        {/* Desktop Right Actions */}
        <div className="hidden md:flex items-center gap-3">
          <button
            onClick={onDemoGuideOpen}
            className="btn-ghost"
            style={{
              fontSize: "0.8rem",
              color: "var(--cyan)",
              border: "1px solid rgba(53,217,197,0.2)",
              borderRadius: 8,
              padding: "6px 14px",
            }}
          >
            🎬 Demo Guide
          </button>
          <Link href="/login" className="btn-primary" style={{ fontSize: "0.875rem", padding: "9px 22px" }}>
            Login
          </Link>
        </div>

        {/* Mobile hamburger */}
        <button
          className="md:hidden flex flex-col gap-1.5 p-2"
          onClick={() => setMobileOpen(!mobileOpen)}
          aria-label="Toggle menu"
          style={{ background: "none", border: "none", cursor: "pointer" }}
        >
          {[0, 1, 2].map((i) => (
            <span
              key={i}
              style={{
                display: "block",
                width: 22,
                height: 2,
                background: "var(--text)",
                borderRadius: 2,
                transition: "all 0.3s",
                transformOrigin: "center",
                transform:
                  mobileOpen
                    ? i === 0
                      ? "rotate(45deg) translate(3px, 3px)"
                      : i === 1
                      ? "scaleX(0)"
                      : "rotate(-45deg) translate(3px, -3px)"
                    : "none",
              }}
            />
          ))}
        </button>
      </div>

      {/* Mobile Menu */}
      {mobileOpen && (
        <div
          style={{
            borderTop: "1px solid var(--border)",
            padding: "16px 24px",
            display: "flex",
            flexDirection: "column",
            gap: 8,
            background: "rgba(18, 11, 45, 0.97)",
          }}
        >
          {navLinks.map((link) => (
            <button
              key={link.label}
              onClick={() => handleNavClick(link.href)}
              style={{
                background: "none",
                border: "none",
                color: "var(--text-muted)",
                fontSize: "0.9rem",
                padding: "10px 0",
                textAlign: "left",
                cursor: "pointer",
                borderBottom: "1px solid var(--border-card)",
              }}
            >
              {link.label}
            </button>
          ))}
          <div style={{ display: "flex", gap: 12, marginTop: 12 }}>
            <button
              onClick={() => { setMobileOpen(false); onDemoGuideOpen?.(); }}
              className="btn-secondary"
              style={{ flex: 1, justifyContent: "center" }}
            >
              🎬 Demo
            </button>
            <Link href="/login" className="btn-primary" style={{ flex: 1, justifyContent: "center" }}>
              Login
            </Link>
          </div>
        </div>
      )}
    </nav>
  );
}
