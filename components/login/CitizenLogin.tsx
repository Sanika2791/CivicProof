"use client";

import { useState } from "react";
import OTPVerification from "./OTPVerification";

export default function CitizenLogin() {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [errors, setErrors] = useState<{ name?: string; phone?: string }>({});
  const [otpSent, setOtpSent] = useState(false);
  const [loading, setLoading] = useState(false);

  const validate = () => {
    const e: { name?: string; phone?: string } = {};
    if (!name.trim()) e.name = "Full name is required.";
    if (!/^\d{10}$/.test(phone)) e.phone = "Enter a valid 10-digit mobile number.";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSendOTP = async () => {
    if (!validate()) return;
    setLoading(true);
    await new Promise((r) => setTimeout(r, 900));
    setLoading(false);
    setOtpSent(true);
  };

  if (otpSent) {
    return (
      <OTPVerification
        name={name.trim()}
        phone={phone}
        onSuccess={() => {}}
        onChangeNumber={() => {
          setOtpSent(false);
          setPhone("");
        }}
      />
    );
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      {/* Name */}
      <div>
        <label
          htmlFor="citizen-name"
          style={{
            display: "block",
            fontSize: "0.82rem",
            fontWeight: 600,
            color: "var(--text-muted)",
            marginBottom: 8,
          }}
        >
          Full Name
        </label>
        <input
          id="citizen-name"
          type="text"
          placeholder="Enter your full name"
          value={name}
          onChange={(e) => {
            setName(e.target.value);
            if (errors.name) setErrors((prev) => ({ ...prev, name: undefined }));
          }}
          className={`form-input ${errors.name ? "error" : ""}`}
          autoComplete="name"
        />
        {errors.name && (
          <p style={{ color: "var(--danger)", fontSize: "0.78rem", marginTop: 6 }}>
            {errors.name}
          </p>
        )}
      </div>

      {/* Phone */}
      <div>
        <label
          htmlFor="citizen-phone"
          style={{
            display: "block",
            fontSize: "0.82rem",
            fontWeight: 600,
            color: "var(--text-muted)",
            marginBottom: 8,
          }}
        >
          Mobile Number
        </label>
        <div style={{ position: "relative" }}>
          <div
            style={{
              position: "absolute",
              left: 14,
              top: "50%",
              transform: "translateY(-50%)",
              fontSize: "0.85rem",
              color: "var(--text-muted)",
              fontWeight: 600,
              pointerEvents: "none",
              userSelect: "none",
            }}
          >
            +91
          </div>
          <input
            id="citizen-phone"
            type="tel"
            placeholder="Enter 10-digit mobile number"
            value={phone}
            onChange={(e) => {
              const val = e.target.value.replace(/\D/g, "").slice(0, 10);
              setPhone(val);
              if (errors.phone) setErrors((prev) => ({ ...prev, phone: undefined }));
            }}
            className={`form-input ${errors.phone ? "error" : ""}`}
            style={{ paddingLeft: 52 }}
            inputMode="numeric"
            autoComplete="tel"
            maxLength={10}
          />
        </div>
        {errors.phone && (
          <p style={{ color: "var(--danger)", fontSize: "0.78rem", marginTop: 6 }}>
            {errors.phone}
          </p>
        )}
      </div>

      {/* Send OTP */}
      <button
        id="send-otp-btn"
        onClick={handleSendOTP}
        disabled={loading}
        className="btn-primary"
        style={{
          width: "100%",
          justifyContent: "center",
          fontSize: "0.95rem",
          padding: "13px",
          opacity: loading ? 0.8 : 1,
          marginTop: 4,
        }}
      >
        {loading ? (
          <span style={{ display: "flex", gap: 8, alignItems: "center" }}>
            <span
              style={{
                display: "inline-block",
                width: 16,
                height: 16,
                border: "2px solid rgba(0,0,0,0.3)",
                borderTopColor: "#0D0820",
                borderRadius: "50%",
                animation: "rotateSlow 0.8s linear infinite",
              }}
            />
            Sending OTP…
          </span>
        ) : (
          "Send OTP →"
        )}
      </button>

      <p
        style={{
          fontSize: "0.75rem",
          color: "var(--text-subtle)",
          textAlign: "center",
          lineHeight: 1.5,
        }}
      >
        A 6-digit OTP will be sent to your registered mobile number.
      </p>
    </div>
  );
}
