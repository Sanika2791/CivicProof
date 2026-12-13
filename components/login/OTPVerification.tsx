"use client";

import { useState, useRef, KeyboardEvent, ClipboardEvent } from "react";

interface OTPVerificationProps {
  name?: string;
  phone: string;
  onSuccess: () => void;
  onChangeNumber: () => void;
}

const DEMO_OTP = "123456";

export default function OTPVerification({
  name,
  phone,
  onSuccess,
  onChangeNumber,
}: OTPVerificationProps) {
  const [otp, setOtp] = useState<string[]>(Array(6).fill(""));
  const [error, setError] = useState("");
  const [verified, setVerified] = useState(false);
  const [loading, setLoading] = useState(false);
  const refs = useRef<(HTMLInputElement | null)[]>([]);

  const handleChange = (idx: number, val: string) => {
    if (!/^\d*$/.test(val)) return;
    const newOtp = [...otp];
    newOtp[idx] = val.slice(-1);
    setOtp(newOtp);
    setError("");
    if (val && idx < 5) refs.current[idx + 1]?.focus();
  };

  const handleKeyDown = (idx: number, e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Backspace" && !otp[idx] && idx > 0) {
      refs.current[idx - 1]?.focus();
    }
  };

  const handlePaste = (e: ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6);
    const newOtp = [...otp];
    pasted.split("").forEach((char, i) => {
      if (i < 6) newOtp[i] = char;
    });
    setOtp(newOtp);
    if (pasted.length < 6) refs.current[pasted.length]?.focus();
    else refs.current[5]?.focus();
  };

  const handleVerify = async () => {
    const entered = otp.join("");
    if (entered.length < 6) {
      setError("Please enter all 6 digits.");
      return;
    }
    setLoading(true);
    await new Promise((r) => setTimeout(r, 800));
    setLoading(false);
    if (entered === DEMO_OTP) {
      await fetch('/api/auth/session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role: 'CITIZEN', name, phone }),
      }).catch(console.error);
      setVerified(true);
      setError("");
    } else {
      setError("Incorrect OTP. Use the demo OTP: 123456");
      setOtp(Array(6).fill(""));
      refs.current[0]?.focus();
    }
  };

  const maskedPhone = `+91 ${phone.slice(0, 5).replace(/./g, "X")} ${phone.slice(5)}`;

  if (verified) {
    return (
      <div
        className="animate-success-pop"
        style={{ textAlign: "center", padding: "24px 0" }}
      >
        {/* Success icon */}
        <div
          style={{
            width: 72,
            height: 72,
            borderRadius: "50%",
            background: "rgba(53,208,127,0.12)",
            border: "2px solid rgba(53,208,127,0.4)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: "2rem",
            margin: "0 auto 20px",
            boxShadow: "0 0 32px rgba(53,208,127,0.2)",
          }}
        >
          ✅
        </div>
        <div className="success-badge" style={{ margin: "0 auto 20px", display: "inline-flex" }}>
          ✓ Mobile number verified.
        </div>
        <p style={{ color: "var(--text-muted)", fontSize: "0.85rem", marginBottom: 28 }}>
          Welcome to CivicProof, citizen.
        </p>
        <a
          href="/citizen"
          className="btn-primary"
          style={{ display: "inline-flex", width: "100%", justifyContent: "center", fontSize: "1rem", padding: "14px" }}
        >
          Enter Citizen Portal →
        </a>
      </div>
    );
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      {/* OTP sent notice */}
      <div
        style={{
          padding: "12px 16px",
          background: "rgba(53,217,197,0.07)",
          border: "1px solid rgba(53,217,197,0.2)",
          borderRadius: 10,
          fontSize: "0.85rem",
          color: "var(--cyan)",
          textAlign: "center",
        }}
      >
        OTP sent to <strong>{maskedPhone}</strong>
        <br />
        <span style={{ color: "var(--text-subtle)", fontSize: "0.78rem" }}>
          (Demo OTP: <strong style={{ color: "var(--text-muted)" }}>123456</strong>)
        </span>
      </div>

      {/* OTP inputs */}
      <div>
        <label
          style={{
            fontSize: "0.8rem",
            fontWeight: 600,
            color: "var(--text-muted)",
            marginBottom: 12,
            display: "block",
            textAlign: "center",
          }}
        >
          Enter 6-digit OTP
        </label>
        <div className="otp-inputs">
          {otp.map((digit, idx) => (
            <input
              key={idx}
              ref={(el) => { refs.current[idx] = el; }}
              type="text"
              inputMode="numeric"
              maxLength={1}
              value={digit}
              onChange={(e) => handleChange(idx, e.target.value)}
              onKeyDown={(e) => handleKeyDown(idx, e)}
              onPaste={idx === 0 ? handlePaste : undefined}
              className={`otp-input ${digit ? "filled" : ""} ${error ? "error" : ""}`}
              aria-label={`OTP digit ${idx + 1}`}
              id={`otp-digit-${idx + 1}`}
            />
          ))}
        </div>
      </div>

      {/* Error */}
      {error && (
        <p
          className="animate-fade-in"
          style={{ color: "var(--danger)", fontSize: "0.82rem", textAlign: "center" }}
        >
          {error}
        </p>
      )}

      {/* Verify button */}
      <button
        onClick={handleVerify}
        disabled={loading}
        className="btn-primary"
        style={{
          width: "100%",
          justifyContent: "center",
          fontSize: "0.95rem",
          padding: "13px",
          opacity: loading ? 0.8 : 1,
        }}
        id="verify-otp-btn"
      >
        {loading ? (
          <span style={{ display: "flex", gap: 8, alignItems: "center" }}>
            <span style={{ display: "inline-block", width: 16, height: 16, border: "2px solid rgba(0,0,0,0.3)", borderTopColor: "#0D0820", borderRadius: "50%", animation: "rotateSlow 0.8s linear infinite" }} />
            Verifying…
          </span>
        ) : (
          "Verify & Continue →"
        )}
      </button>

      {/* Change number */}
      <button
        onClick={onChangeNumber}
        className="btn-ghost"
        style={{ width: "100%", justifyContent: "center", color: "var(--text-muted)" }}
        id="change-number-btn"
      >
        ← Change number
      </button>
    </div>
  );
}
