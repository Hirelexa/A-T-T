import { DashboardShell } from "../components/DashboardShell"

export default function NetworkPage() {
  return (
    <DashboardShell>
      <main style={{ flex: 1, minWidth: 0, padding: "24px 40px", background: "#F7F8FA" }}>
        <div style={{ maxWidth: 1200, margin: "0 auto" }}>
          <h1 style={{ fontFamily: "inherit", fontSize: "1.5rem", fontWeight: 400, color: "#4B5563", marginBottom: 24 }}>
            artchitectours Partner Hub
          </h1>

          <div style={{ background: "#fff", border: "1px solid #E5E7EB", borderRadius: 8, boxShadow: "0 1px 4px rgba(0,0,0,0.06)", padding: "80px 24px", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", textAlign: "center" }}>
            <h2 style={{ fontFamily: "inherit", fontSize: "1.5rem", fontWeight: 700, color: "#4B5563", marginBottom: 24 }}>
              Account verification required
            </h2>

            <div style={{ marginBottom: 24 }}>
              <svg width="100" height="90" viewBox="0 0 24 24" fill="none" stroke="#D1D5DB" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round">
                <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/>
                <line x1="12" x2="12" y1="9" y2="13" stroke="#F97316" strokeWidth="2" />
                <line x1="12" x2="12.01" y1="17" y2="17" stroke="#F97316" strokeWidth="2" />
              </svg>
            </div>

            <p style={{ fontFamily: "inherit", fontSize: "0.82rem", color: "#4B5563", maxWidth: 320, marginBottom: 32, lineHeight: 1.6 }}>
              Verify to level 2 to see partners and be listed on the artchitectours Partner Hub.
            </p>

            <button
              onClick={() => alert("Verification process started — check your email.")}
              style={{ height: 44, padding: "0 24px", borderRadius: 6, background: "#22C55E", color: "#fff", fontFamily: "inherit", fontSize: "0.9rem", fontWeight: 600, border: "none", cursor: "pointer" }}
            >
              Start your verification
            </button>
          </div>
        </div>
      </main>
    </DashboardShell>
  )
}
