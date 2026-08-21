"use client";

import Link from "next/link";

interface LogoProps {
  size?: "sm" | "md" | "lg";
  showTagline?: boolean;
}

export default function Logo({ size = "md", showTagline = false }: LogoProps) {
  const sizes = {
    sm: { icon: 28, text: "text-lg", tag: "text-xs" },
    md: { icon: 36, text: "text-xl", tag: "text-xs" },
    lg: { icon: 44, text: "text-2xl", tag: "text-sm" },
  };
  const s = sizes[size];

  return (
    <Link href="/" className="flex items-center gap-3 group" style={{ textDecoration: "none" }}>
      {/* Shield-Check SVG Logo */}
      <svg
        width={s.icon}
        height={s.icon}
        viewBox="0 0 44 44"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="flex-shrink-0 transition-transform group-hover:scale-105"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="shieldGrad" x1="0" y1="0" x2="44" y2="44" gradientUnits="userSpaceOnUse">
            <stop stopColor="#35D9C5" />
            <stop offset="1" stopColor="#8A6FF5" />
          </linearGradient>
          <linearGradient id="checkGrad" x1="12" y1="20" x2="32" y2="30" gradientUnits="userSpaceOnUse">
            <stop stopColor="#0D0820" />
            <stop offset="1" stopColor="#1a0f40" />
          </linearGradient>
          <filter id="glow" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="1.5" result="blur" />
            <feComposite in="SourceGraphic" in2="blur" operator="over" />
          </filter>
        </defs>
        {/* Shield body */}
        <path
          d="M22 3L5 10V22c0 10 7.5 17.5 17 20 9.5-2.5 17-10 17-20V10L22 3z"
          fill="url(#shieldGrad)"
          opacity="0.95"
        />
        {/* Inner shield darker */}
        <path
          d="M22 7L8 13V22c0 8.5 6 14.5 14 17 8-2.5 14-8.5 14-17V13L22 7z"
          fill="rgba(13,8,32,0.3)"
        />
        {/* Checkmark */}
        <path
          d="M14 22l5.5 5.5L30 18"
          stroke="url(#checkGrad)"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
          filter="url(#glow)"
        />
        <path
          d="M14 22l5.5 5.5L30 18"
          stroke="white"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          opacity="0.95"
        />
        {/* Small dot for data motif */}
        <circle cx="22" cy="13" r="2" fill="rgba(255,255,255,0.5)" />
      </svg>

      <div className="flex flex-col leading-none">
        <span
          className={`${s.text} font-extrabold tracking-tight text-gradient-cyan`}
          style={{ letterSpacing: "-0.02em" }}
        >
          CivicProof
        </span>
        {showTagline && (
          <span className={`${s.tag} mt-0.5`} style={{ color: "var(--text-muted)" }}>
            Predict. Prove. Improve.
          </span>
        )}
      </div>
    </Link>
  );
}
