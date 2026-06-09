import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useAuth } from "@/lib/auth-store";

export const Route = createFileRoute("/signup")({
  head: () => ({
    meta: [
      { title: "Sign Up — artchitectours" },
      { name: "description", content: "Create your artchitectours account." },
    ],
  }),
  component: SignUpPage,
});

/* ── exact visual port of Project A's SignUpPage.jsx ── */

function SignUpPage() {
  const [mode, setMode] = useState<"signup" | "login">("signup");
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [submitted, setSubmitted] = useState(false);
  const { setUser } = useAuth();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
    // Store user in auth-store so RequireAuth passes on /dashboard
    setUser({ email: form.email, name: form.name || undefined });
    setTimeout(() => {
      window.location.href = "/dashboard";
    }, 1800);
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      style={{
        display: "flex",
        flexDirection: "column",
        minHeight: "100vh",
        background: "#f0f2fa",
        fontFamily: "'Space Mono', 'Courier New', monospace",
      }}
    >
      {/* Ticker — identical to Project A */}
      <div
        style={{
          borderBottom: "1.5px solid #C0CAEE",
          borderTop: "1.5px solid #C0CAEE",
          overflow: "hidden",
          background: "#2346C8",
          padding: "7px 0",
          flexShrink: 0,
        }}
      >
        <div
          className="ticker-inner"
          style={{ color: "#fff", fontSize: "0.68rem", fontWeight: 700, letterSpacing: "0.08em" }}
        >
          {["a", "b", "c"].map((k) => (
            <span key={k} style={{ paddingRight: "4rem" }}>
              TRAVEL AGENCY EXPERT IN ARTCHITECTURAL TRIPS · CURATED BY ARCHITECTS ·
              ARCHITECTURAL, URBANISM AND DESIGN FOCUS · TRAVEL : LIVE THE ARCHITECTURE ·{" "}
            </span>
          ))}
        </div>
      </div>

      <div style={{ flex: 1, display: "flex" }}>
        {/* Left: architecture image — identical to Project A */}
        <div style={{ flex: "0 0 55%", position: "relative", overflow: "hidden" }}>
          <img
            src="https://images.unsplash.com/photo-1487958449943-2429e8be8625?w=900&q=80"
            alt="Architecture"
            style={{ width: "100%", height: "100%", objectFit: "cover" }}
          />
          <div
            style={{
              position: "absolute",
              inset: 0,
              background: "rgba(35, 70, 200, 0.25)",
              display: "flex",
              flexDirection: "column",
              justifyContent: "flex-end",
              padding: "40px",
            }}
          >
            <div
              style={{
                color: "#fff",
                fontFamily: "inherit",
                fontWeight: 700,
                fontSize: "1.5rem",
                letterSpacing: "0.06em",
                lineHeight: 1.3,
                textShadow: "0 1px 8px rgba(0,0,0,0.3)",
              }}
            >
              LIVE THE
              <br />
              ARCHITECTURE
            </div>
            <div
              style={{
                color: "rgba(255,255,255,0.85)",
                fontSize: "0.7rem",
                letterSpacing: "0.1em",
                marginTop: "10px",
                fontFamily: "inherit",
              }}
            >
              CURATED TRIPS · EXPERT ARCHITECTS · UNIQUE EXPERIENCES
            </div>
          </div>
        </div>

        {/* Right: form — identical to Project A */}
        <div
          style={{
            flex: 1,
            background: "#fff",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            padding: "48px 40px",
            borderLeft: "1.5px solid #C0CAEE",
          }}
        >
          {/* Logo */}
          <div style={{ marginBottom: "36px", textAlign: "center" }}>
            <div
              style={{
                width: 64,
                height: 64,
                background: "#1a1a1a",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                margin: "0 auto 12px",
              }}
            >
              <span
                style={{
                  color: "#fff",
                  fontWeight: 700,
                  fontSize: "2rem",
                  fontFamily: "inherit",
                }}
              >
                a
              </span>
            </div>
            <div
              style={{
                color: "#2346C8",
                fontWeight: 700,
                fontSize: "0.85rem",
                letterSpacing: "0.06em",
                fontFamily: "inherit",
              }}
            >
              artchitectours
            </div>
          </div>

          {/* Mode toggle */}
          <div
            style={{
              display: "flex",
              gap: "0",
              marginBottom: "32px",
              border: "1.5px solid #C0CAEE",
              borderRadius: "999px",
              overflow: "hidden",
            }}
          >
            {(["signup", "login"] as const).map((m) => (
              <button
                key={m}
                onClick={() => setMode(m)}
                style={{
                  padding: "8px 28px",
                  fontFamily: "inherit",
                  fontSize: "0.65rem",
                  fontWeight: 700,
                  letterSpacing: "0.1em",
                  textTransform: "uppercase",
                  border: "none",
                  cursor: "pointer",
                  background: mode === m ? "#2346C8" : "#fff",
                  color: mode === m ? "#fff" : "#2346C8",
                  transition: "background 0.2s",
                }}
              >
                {m === "signup" ? "SIGN UP" : "LOG IN"}
              </button>
            ))}
          </div>

          {/* Success state — identical to Project A */}
          <AnimatePresence mode="wait">
            {submitted ? (
              <motion.div
                key="success"
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                style={{
                  textAlign: "center",
                  color: "#2346C8",
                  fontFamily: "inherit",
                  fontSize: "0.8rem",
                  fontWeight: 700,
                  letterSpacing: "0.08em",
                }}
              >
                <div style={{ fontSize: "2rem", marginBottom: "12px" }}>✓</div>
                WELCOME TO ARTCHITECTOURS
                <div
                  style={{
                    fontSize: "0.65rem",
                    color: "#8899CC",
                    marginTop: "8px",
                    fontWeight: 400,
                  }}
                >
                  Redirecting...
                </div>
              </motion.div>
            ) : (
              <motion.form
                key="form"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                onSubmit={handleSubmit}
                style={{
                  width: "100%",
                  maxWidth: "320px",
                  display: "flex",
                  flexDirection: "column",
                  gap: "16px",
                }}
              >
                {mode === "signup" && (
                  <div>
                    <label style={labelStyle}>FULL NAME</label>
                    <input
                      type="text"
                      required
                      value={form.name}
                      onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                      style={inputStyle}
                      placeholder="Your name"
                    />
                  </div>
                )}
                <div>
                  <label style={labelStyle}>EMAIL</label>
                  <input
                    type="email"
                    required
                    value={form.email}
                    onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                    style={inputStyle}
                    placeholder="your@email.com"
                  />
                </div>
                <div>
                  <label style={labelStyle}>PASSWORD</label>
                  <input
                    type="password"
                    required
                    value={form.password}
                    onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))}
                    style={inputStyle}
                    placeholder="••••••••"
                  />
                </div>
                <div style={{ display: "flex", gap: "12px", marginTop: "8px" }}>
                  <button
                    type="submit"
                    className="pill-btn"
                    style={{ flex: 1, textAlign: "center", padding: "10px 0", fontSize: "0.72rem" }}
                  >
                    {mode === "signup" ? "CREATE ACCOUNT" : "LOG IN"}
                  </button>
                  <Link
                    to="/"
                    style={{
                      flex: 1,
                      textAlign: "center",
                      padding: "10px 0",
                      fontSize: "0.72rem",
                      background: "transparent",
                      border: "1.5px solid #C0CAEE",
                      borderRadius: "999px",
                      color: "#2346C8",
                      fontFamily: "inherit",
                      fontWeight: 700,
                      letterSpacing: "0.08em",
                      cursor: "pointer",
                      textTransform: "uppercase",
                      textDecoration: "none",
                      display: "inline-flex",
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    BACK
                  </Link>
                </div>
              </motion.form>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Footer — identical to Project A */}
      <footer
        style={{
          background: "#2346C8",
          padding: "18px 24px",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          flexShrink: 0,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
          <div
            style={{
              width: 52,
              height: 52,
              background: "#fff",
              border: "2px solid #fff",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <span
              style={{
                fontFamily: "inherit",
                fontWeight: 700,
                fontSize: "1.8rem",
                color: "#1a1a1a",
                lineHeight: 1,
              }}
            >
              a
            </span>
          </div>
          <span
            style={{
              color: "#fff",
              fontWeight: 700,
              fontSize: "1rem",
              letterSpacing: "0.02em",
              fontFamily: "inherit",
            }}
          >
            artchitectours
          </span>
        </div>
        <span
          style={{
            color: "#fff",
            fontSize: "0.68rem",
            letterSpacing: "0.06em",
            fontFamily: "inherit",
          }}
        >
          © Artchitectours. All rights reserved
        </span>
      </footer>
    </motion.div>
  );
}

/* exact copies of Project A's style constants */
const labelStyle: React.CSSProperties = {
  display: "block",
  fontSize: "0.6rem",
  fontWeight: 700,
  letterSpacing: "0.12em",
  color: "#2346C8",
  marginBottom: "6px",
  fontFamily: "inherit",
  textTransform: "uppercase",
};

const inputStyle: React.CSSProperties = {
  width: "100%",
  padding: "10px 14px",
  border: "1.5px solid #C0CAEE",
  background: "#f8f9fd",
  fontFamily: "inherit",
  fontSize: "0.75rem",
  color: "#2346C8",
  outline: "none",
  borderRadius: "2px",
  letterSpacing: "0.04em",
};
