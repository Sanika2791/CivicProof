"use client";

import { useState } from "react";

const DEMO_ORG = "ABC Infrastructure Pvt. Ltd.";
const DEMO_CONTRACTOR_ID = "CONT001";
const DEMO_PASSWORD = "Civic@123";

export default function ContractorLogin() {
  const [org, setOrg] = useState("");
  const [contractorId, setContractorId] = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!org.trim() || !contractorId.trim() || !password) {
      setError("All fields are required.");
      return;
    }
    setLoading(true);
    await new Promise((r) => setTimeout(r, 900));
    setLoading(false);
    if (
      org.trim().toLowerCase() === DEMO_ORG.toLowerCase() &&
      contractorId.trim().toUpperCase() === DEMO_CONTRACTOR_ID &&
      password === DEMO_PASSWORD
    ) {
      await fetch('/api/auth/session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role: 'CONTRACTOR', contractorId: contractorId.trim().toUpperCase() }),
      }).catch(console.error);
      setSuccess(true);
    } else {
      setError(
        `Invalid credentials. Use: Org = "${DEMO_ORG}", ID = ${DEMO_CONTRACTOR_ID}, Password = ${DEMO_PASSWORD}`
      );
    }
  };

  if (success) {
    return (
      <div className="animate-success-pop" style={{ textAlign: "center", padding: "24px 0" }}>
        <div
          style={{
            width: 72,
            height: 72,
            borderRadius: "50%",
            background: "rgba(255,201,40,0.12)",
            border: "2px solid rgba(255,201,40,0.4)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: "2rem",
            margin: "0 auto 20px",
            boxShadow: "0 0 32px rgba(255,201,40,0.2)",
          }}
        >
          🔧
        </div>
        <div
          className="success-badge"
          style={{
            margin: "0 auto 20px",
            display: "inline-flex",
            borderColor: "rgba(255,201,40,0.3)",
            background: "rgba(255,201,40,0.1)",
            color: "var(--yellow)",
          }}
        >
          ✓ Contractor verified.
        </div>
        <p style={{ color: "var(--text-muted)", fontSize: "0.85rem", marginBottom: 28 }}>
          Welcome, {DEMO_CONTRACTOR_ID} — {DEMO_ORG}
        </p>
        <a
          href="/contractor"
          className="btn-primary"
          style={{
            display: "inline-flex",
            width: "100%",
            justifyContent: "center",
            fontSize: "1rem",
            padding: "14px",
            background: "linear-gradient(135deg, var(--yellow), var(--pink))",
          }}
        >
          Enter Contractor Portal →
        </a>
      </div>
    );
  }

  return (
    <form onSubmit={handleLogin} style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      {/* Demo hint */}
      <div
        style={{
          padding: "10px 14px",
          background: "rgba(255,201,40,0.07)",
          border: "1px solid rgba(255,201,40,0.2)",
          borderRadius: 8,
          fontSize: "0.78rem",
          color: "var(--text-muted)",
        }}
      >
        Demo: <strong style={{ color: "var(--yellow)" }}>ABC Infrastructure Pvt. Ltd.</strong> / <strong style={{ color: "var(--yellow)" }}>CONT001</strong> / <strong style={{ color: "var(--yellow)" }}>Civic@123</strong>
      </div>

      {/* Organization Name */}
      <div>
        <label
          htmlFor="contractor-org"
          style={{ display: "block", fontSize: "0.82rem", fontWeight: 600, color: "var(--text-muted)", marginBottom: 8 }}
        >
          Organization Name
        </label>
        <input
          id="contractor-org"
          type="text"
          placeholder="Enter organization name"
          value={org}
          onChange={(e) => { setOrg(e.target.value); setError(""); }}
          className={`form-input ${error ? "error" : ""}`}
          autoComplete="organization"
        />
      </div>

      {/* Contractor ID */}
      <div>
        <label
          htmlFor="contractor-id"
          style={{ display: "block", fontSize: "0.82rem", fontWeight: 600, color: "var(--text-muted)", marginBottom: 8 }}
        >
          Contractor ID
        </label>
        <input
          id="contractor-id"
          type="text"
          placeholder="Enter contractor ID"
          value={contractorId}
          onChange={(e) => { setContractorId(e.target.value); setError(""); }}
          className={`form-input ${error ? "error" : ""}`}
          autoComplete="username"
        />
      </div>

      {/* Password */}
      <div>
        <label
          htmlFor="contractor-password"
          style={{ display: "block", fontSize: "0.82rem", fontWeight: 600, color: "var(--text-muted)", marginBottom: 8 }}
        >
          Password
        </label>
        <div style={{ position: "relative" }}>
          <input
            id="contractor-password"
            type={showPw ? "text" : "password"}
            placeholder="Enter password"
            value={password}
            onChange={(e) => { setPassword(e.target.value); setError(""); }}
            className={`form-input ${error ? "error" : ""}`}
            style={{ paddingRight: 48 }}
            autoComplete="current-password"
          />
          <button
            type="button"
            onClick={() => setShowPw(!showPw)}
            style={{
              position: "absolute",
              right: 12,
              top: "50%",
              transform: "translateY(-50%)",
              background: "none",
              border: "none",
              cursor: "pointer",
              fontSize: "1rem",
              color: "var(--text-subtle)",
            }}
            aria-label={showPw ? "Hide password" : "Show password"}
          >
            {showPw ? "🙈" : "👁️"}
          </button>
        </div>
      </div>

      {/* Error */}
      {error && (
        <p className="animate-fade-in" style={{ color: "var(--danger)", fontSize: "0.82rem", lineHeight: 1.5 }}>
          {error}
        </p>
      )}

      {/* Submit */}
      <button
        id="contractor-login-btn"
        type="submit"
        disabled={loading}
        className="btn-primary"
        style={{
          width: "100%",
          justifyContent: "center",
          fontSize: "0.95rem",
          padding: "13px",
          opacity: loading ? 0.8 : 1,
          marginTop: 4,
          background: "linear-gradient(135deg, var(--yellow), var(--pink))",
          color: "#0D0820",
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
            Verifying…
          </span>
        ) : (
          "Login to Contractor Portal →"
        )}
      </button>
    </form>
  );
}
