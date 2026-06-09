import { useState } from "react"
import { DashboardShell } from "../components/DashboardShell"

const CATEGORIES = [
  { id: "profile",          label: "Profile" },
  { id: "partner-hub",      label: "Partner Hub" },
  { id: "trust",            label: "Trust & Verification" },
  { id: "reviews",          label: "Reviews" },
  { id: "references",       label: "References" },
  { id: "team",             label: "Team Members" },
  { id: "payment-settings", label: "Payment Settings" },
  { id: "discounts",        label: "Discounts" },
  { id: "notifications",    label: "Notification Settings" },
  { id: "crm-email",        label: "CRM Email Settings" },
  { id: "widgets",          label: "Website Widgets" },
]

const s = {
  sidebarBtn: (active) => ({
    width: "100%", display: "flex", alignItems: "center", justifyContent: "space-between", padding: "10px 12px", borderRadius: 8, fontFamily: "inherit", fontSize: "0.78rem", fontWeight: active ? 600 : 500, color: active ? "#111827" : "#4B5563", background: "transparent", border: "none", cursor: "pointer", textAlign: "left",
  }),
  card: { background: "#fff", border: "1px solid #E5E7EB", borderRadius: 4, boxShadow: "0 1px 4px rgba(0,0,0,0.05)", padding: 24, marginBottom: 24 },
  label: { width: 160, fontSize: "0.78rem", fontWeight: 500, color: "#4B5563", fontFamily: "inherit", flexShrink: 0 },
  input: { width: "100%", height: 40, padding: "0 12px", border: "1px solid #E5E7EB", borderRadius: 4, fontSize: "0.78rem", fontFamily: "inherit", outline: "none", boxSizing: "border-box" },
  outlineBtn: { height: 36, padding: "0 16px", border: "1.5px solid #0EA5B7", borderRadius: 4, background: "transparent", color: "#0EA5B7", fontFamily: "inherit", fontSize: "0.78rem", fontWeight: 600, cursor: "pointer" },
  row: { display: "flex", flexWrap: "wrap", alignItems: "flex-start", gap: 16, marginBottom: 24 },
}

function ProfileContent({ stored }) {
  const [accountType, setAccountType] = useState("personal")
  const [tripBrochure, setTripBrochure] = useState(true)
  const [paymentLink, setPaymentLink] = useState(true)

  const displayName = stored?.name?.trim() || stored?.email?.split("@")[0] || "Guest"
  const initial = displayName[0]?.toUpperCase() || "U"

  return (
    <div style={{ maxWidth: 900, margin: "0 auto" }}>
      <h1 style={{ fontFamily: "inherit", fontSize: "1.5rem", fontWeight: 400, color: "#4B5563", marginBottom: 24 }}>Profile</h1>

      {/* Verification alert */}
      <div style={{ ...s.card, display: "flex", flexWrap: "wrap", alignItems: "flex-start", justifyContent: "space-between", gap: 12 }}>
        <div style={{ display: "flex", alignItems: "flex-start", gap: 10 }}>
          <span style={{ fontSize: "1.1rem", marginTop: 1, flexShrink: 0 }}>⚠️</span>
          <p style={{ margin: 0, fontSize: "0.78rem", color: "#4B5563", fontFamily: "inherit", lineHeight: 1.6 }}>
            <strong style={{ color: "#111827" }}>Your account is not verified.</strong> To keep your account safe, we need to verify and approve your account before you can accept payments.
          </p>
        </div>
        <button style={s.outlineBtn}>Start your verification</button>
      </div>

      {/* Login and security */}
      <div style={s.card}>
        <h2 style={{ fontFamily: "inherit", fontSize: "1.1rem", fontWeight: 400, color: "#1F2937", marginBottom: 24 }}>Login and security</h2>
        <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
          {/* Email */}
          <div style={s.row}>
            <div style={s.label}>Email</div>
            <div style={{ flex: 1 }}>
              <div style={{ height: 40, padding: "0 12px", display: "flex", alignItems: "center", background: "#F9FAFB", border: "1px solid #E5E7EB", borderRadius: 4, fontSize: "0.78rem", color: "#4B5563", fontFamily: "inherit" }}>
                {stored?.email || "—"}
              </div>
              <button style={{ ...s.outlineBtn, border: "none", background: "none", padding: 0, marginTop: 6, color: "#0EA5B7", cursor: "pointer" }}>Change Email</button>
            </div>
          </div>
          {/* Password */}
          <div style={{ ...s.row, alignItems: "center" }}>
            <div style={s.label}>Password</div>
            <button style={s.outlineBtn}>Change Password</button>
          </div>
          {/* 2FA */}
          <div style={s.row}>
            <div style={s.label}>Two-Factor Authentication</div>
            <div style={{ flex: 1, display: "flex", flexWrap: "wrap", alignItems: "flex-start", justifyContent: "space-between", gap: 12 }}>
              <div>
                <div style={{ fontFamily: "inherit", fontSize: "0.78rem", color: "#111827", marginBottom: 4 }}>Authenticator app</div>
                <div style={{ fontFamily: "inherit", fontSize: "0.78rem", color: "#6B7280" }}>Use a temporary code from your authenticator app.</div>
              </div>
              <button style={s.outlineBtn}>Enable</button>
            </div>
          </div>
        </div>
      </div>

      {/* General Settings */}
      <div style={s.card}>
        <h2 style={{ fontFamily: "inherit", fontSize: "1.1rem", fontWeight: 400, color: "#1F2937", marginBottom: 24 }}>General Settings</h2>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 32 }}>
          <div style={{ flex: 1, minWidth: 280, display: "flex", flexDirection: "column", gap: 24 }}>
            {/* Current plan */}
            <div style={s.row}>
              <div style={s.label}>Current Plan</div>
              <div style={{ flex: 1 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 16, marginBottom: 8 }}>
                  <span style={{ fontFamily: "inherit", fontSize: "0.78rem", fontWeight: 600, color: "#111827" }}>artchitectours Basic</span>
                  <a href="#" style={{ fontFamily: "inherit", fontSize: "0.78rem", color: "#0EA5B7" }}>See other plans</a>
                </div>
                <button style={{ height: 32, padding: "0 16px", borderRadius: 4, background: "#0EA5B7", color: "#fff", fontFamily: "inherit", fontSize: "0.78rem", fontWeight: 600, border: "none", cursor: "pointer" }}>Upgrade</button>
              </div>
            </div>
            {/* Account type */}
            <div style={s.row}>
              <div style={s.label}>Account Type</div>
              <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 8 }}>
                {["personal","business"].map(type => (
                  <label key={type} style={{ display: "flex", alignItems: "center", gap: 8, cursor: "pointer", fontFamily: "inherit", fontSize: "0.78rem", color: "#4B5563" }}>
                    <input type="radio" name="account_type" checked={accountType === type} onChange={() => setAccountType(type)} style={{ accentColor: "#0EA5B7" }} />
                    {type === "personal" ? "Personal Account" : "Business Account"}
                  </label>
                ))}
              </div>
            </div>
            {/* Name fields */}
            {[["First Name", displayName.split(" ")[0] || ""], ["Last Name", displayName.split(" ")[1] || ""]].map(([label, val]) => (
              <div key={label} style={{ ...s.row, alignItems: "center" }}>
                <div style={s.label}>{label}</div>
                <div style={{ flex: 1 }}><input type="text" defaultValue={val} style={s.input} /></div>
              </div>
            ))}
            {/* Cover Photo */}
            <div style={s.row}>
              <div style={s.label}>Cover Photo</div>
              <div style={{ flex: 1 }}>
                <div style={{ height: 112, background: "#0EA5B7", borderRadius: 4, display: "flex", alignItems: "center", justifyContent: "center", position: "relative", overflow: "hidden", marginBottom: 4 }}>
                  <div style={{ position: "absolute", inset: 0, opacity: 0.2, backgroundImage: "repeating-linear-gradient(45deg, transparent, transparent 10px, #ffffff 10px, #ffffff 20px)" }} />
                  <button style={{ position: "relative", background: "#fff", color: "#0EA5B7", fontFamily: "inherit", fontSize: "0.78rem", fontWeight: 600, padding: "6px 16px", borderRadius: 4, border: "none", cursor: "pointer" }}>Upload Cover Photo</button>
                </div>
                <div style={{ fontFamily: "inherit", fontSize: "0.68rem", color: "#9CA3AF" }}>Minimum size 1100x500px</div>
              </div>
            </div>
            {/* Website */}
            <div style={{ ...s.row, alignItems: "center" }}>
              <div style={s.label}>Website</div>
              <div style={{ flex: 1 }}><input type="text" placeholder="www.artchitectours.com" style={s.input} /></div>
            </div>
            {/* Terms */}
            <div style={{ ...s.row, alignItems: "center" }}>
              <div style={{ ...s.label, lineHeight: 1.4 }}>Link to your terms and cancellation policy</div>
              <div style={{ flex: 1 }}><input type="text" placeholder="e.g. https://www.artchitectours.com/terms" style={s.input} /></div>
            </div>
            {/* Toggles */}
            {[["Enable trip brochure", tripBrochure, setTripBrochure], ["Enable Payment Link", paymentLink, setPaymentLink]].map(([label, val, setter]) => (
              <div key={label} style={{ ...s.row, alignItems: "center" }}>
                <div style={s.label}>{label}</div>
                <div style={{ display: "flex", background: "#F3F4F6", borderRadius: 4, padding: 2, maxWidth: 100 }}>
                  {["Yes","No"].map(opt => (
                    <button key={opt} onClick={() => setter(opt === "Yes")} style={{ flex: 1, padding: "4px 0", fontFamily: "inherit", fontSize: "0.78rem", fontWeight: 600, border: "none", borderRadius: 3, cursor: "pointer", background: (opt === "Yes") === val ? "#0EA5B7" : "transparent", color: (opt === "Yes") === val ? "#fff" : "#6B7280", boxShadow: (opt === "Yes") === val ? "0 1px 3px rgba(0,0,0,0.12)" : "none" }}>
                      {opt}
                    </button>
                  ))}
                </div>
              </div>
            ))}
            {/* Member of */}
            <div style={{ ...s.row, alignItems: "center" }}>
              <div style={s.label}>Member of</div>
              <div style={{ flex: 1 }}><input type="text" placeholder="ATTA, SYTA, Virtuoso, etc." style={s.input} /></div>
            </div>
            {/* Address */}
            <div style={s.row}>
              <div style={s.label}>Address</div>
              <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 10 }}>
                {["Address line 1","Address line 2","City/Town","State/Region"].map(p => (
                  <input key={p} type="text" placeholder={p} style={s.input} />
                ))}
              </div>
            </div>
            {/* Country */}
            <div style={{ ...s.row, alignItems: "center" }}>
              <div style={s.label}>Country</div>
              <div style={{ flex: 1 }}>
                <select style={{ ...s.input, background: "#fff", color: "#4B5563" }}>
                  <option>Select Country</option>
                </select>
              </div>
            </div>
            {/* Phone */}
            <div style={{ ...s.row, alignItems: "center" }}>
              <div style={s.label}>Phone</div>
              <div style={{ flex: 1, display: "flex" }}>
                <select style={{ width: 80, height: 40, padding: "0 8px", border: "1px solid #E5E7EB", borderRight: "none", borderRadius: "4px 0 0 4px", fontFamily: "inherit", fontSize: "0.78rem", background: "#F9FAFB", outline: "none" }}>
                  <option>🇺🇸 +1</option><option>🇮🇳 +91</option>
                </select>
                <input type="text" style={{ ...s.input, borderRadius: "0 4px 4px 0" }} />
              </div>
            </div>
            {/* About */}
            <div style={s.row}>
              <div style={s.label}>About</div>
              <div style={{ flex: 1 }}>
                <div style={{ border: "1px solid #E5E7EB", borderRadius: 4, overflow: "hidden" }}>
                  <div style={{ background: "#F9FAFB", borderBottom: "1px solid #E5E7EB", padding: "8px 12px", display: "flex", gap: 12, color: "#6B7280" }}>
                    <button style={{ background: "none", border: "none", fontWeight: 700, cursor: "pointer", fontFamily: "serif" }}>B</button>
                    <button style={{ background: "none", border: "none", cursor: "pointer", fontStyle: "italic", fontFamily: "serif" }}>I</button>
                    <button style={{ background: "none", border: "none", cursor: "pointer" }}>🔗</button>
                  </div>
                  <textarea placeholder="Please provide a short description" style={{ width: "100%", height: 96, padding: 12, fontFamily: "inherit", fontSize: "0.78rem", border: "none", outline: "none", resize: "none", boxSizing: "border-box" }} />
                </div>
              </div>
            </div>
          </div>

          {/* Avatar */}
          <div style={{ width: 192, display: "flex", flexDirection: "column", alignItems: "center", flexShrink: 0 }}>
            <div style={{ fontFamily: "inherit", fontSize: "0.78rem", fontWeight: 500, color: "#4B5563", marginBottom: 16, width: "100%", textAlign: "center" }}>{displayName}</div>
            <div style={{ width: 96, height: 96, borderRadius: "50%", background: "#0EA5B7", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "1.875rem", fontWeight: 400, marginBottom: 16 }}>
              {initial}
            </div>
            <button style={{ height: 32, padding: "0 16px", border: "1.5px solid #0EA5B7", borderRadius: 4, background: "transparent", color: "#0EA5B7", fontFamily: "inherit", fontSize: "0.72rem", fontWeight: 600, cursor: "pointer" }}>
              Upload Profile Picture
            </button>
          </div>
        </div>
      </div>

      {/* Pro Settings (locked) */}
      <div style={{ position: "relative", background: "#F3F4F6", border: "1px solid #E5E7EB", borderRadius: 4, padding: 24, marginBottom: 24, overflow: "hidden" }}>
        <h2 style={{ fontFamily: "inherit", fontSize: "1.1rem", fontWeight: 400, color: "#1F2937", marginBottom: 24 }}>artchitectours Pro Settings</h2>
        <div style={{ opacity: 0.4, filter: "blur(1px)", pointerEvents: "none", display: "flex", flexDirection: "column", gap: 20 }}>
          {[["Add a Business Logo",""],["Custom URL",""],["Include partner insurance",""]].map(([label]) => (
            <div key={label} style={{ display: "flex", gap: 24 }}>
              <div style={{ width: 160, fontSize: "0.78rem", color: "#4B5563", fontFamily: "inherit" }}>{label}</div>
              <div style={{ flex: 1, height: 36, background: "#D1D5DB", borderRadius: 4 }} />
            </div>
          ))}
        </div>
        <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", padding: 24 }}>
          <div style={{ background: "#fff", borderRadius: 8, boxShadow: "0 8px 32px rgba(0,0,0,0.12)", padding: 32, maxWidth: 320, width: "100%", textAlign: "center", border: "1px solid #E5E7EB" }}>
            <h3 style={{ fontFamily: "inherit", fontSize: "0.82rem", fontWeight: 500, color: "#4B5563", marginBottom: 20 }}>Upgrade your plan to get access to Pro settings</h3>
            <button style={{ width: "100%", height: 40, marginBottom: 16, borderRadius: 4, background: "#0EA5B7", color: "#fff", fontFamily: "inherit", fontSize: "0.78rem", fontWeight: 600, border: "none", cursor: "pointer" }}>Upgrade To Pro</button>
            <a href="#" style={{ fontFamily: "inherit", fontSize: "0.78rem", color: "#0EA5B7" }}>Learn more about plans</a>
          </div>
        </div>
      </div>

      {/* Partner API */}
      <div style={{ background: "#F3F4F6", border: "1px solid #E5E7EB", borderRadius: 4, padding: 24, marginBottom: 24 }}>
        <h2 style={{ fontFamily: "inherit", fontSize: "1.1rem", fontWeight: 400, color: "#1F2937", marginBottom: 24 }}>Partner API Integration</h2>
        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          {[["Learn about artchitectours APIs","Explore API documentation"],["Partner API key","Generate API key"]].map(([label, btnLabel]) => (
            <div key={label} style={{ ...s.row, alignItems: "center" }}>
              <div style={{ ...s.label, lineHeight: 1.4 }}>{label}</div>
              <div style={{ flex: 1, display: "flex", alignItems: "center", gap: 12 }}>
                {label.includes("key") && <input type="text" disabled style={{ ...s.input, flex: 1, background: "transparent", border: "1px solid #D1D5DB" }} />}
                <button style={{ ...s.outlineBtn, whiteSpace: "nowrap" }}>{btnLabel}</button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Zapier */}
      <div style={{ background: "#F3F4F6", border: "1px solid #E5E7EB", borderRadius: 4, padding: 24, marginBottom: 32 }}>
        <h2 style={{ fontFamily: "inherit", fontSize: "1.1rem", fontWeight: 400, color: "#1F2937", marginBottom: 24 }}>Zapier Integration</h2>
        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          {[["Connect with 2000+ apps","Explore artchitectours integrations"],["Zapier API key","Generate API key"]].map(([label, btnLabel]) => (
            <div key={label} style={{ ...s.row, alignItems: "center" }}>
              <div style={{ ...s.label, lineHeight: 1.4 }}>{label}</div>
              <div style={{ flex: 1, display: "flex", alignItems: "center", gap: 12 }}>
                {label.includes("key") && <input type="text" disabled style={{ ...s.input, flex: 1, background: "transparent", border: "1px solid #D1D5DB" }} />}
                <button style={{ ...s.outlineBtn, whiteSpace: "nowrap" }}>{btnLabel}</button>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div style={{ marginBottom: 80 }}>
        <button style={{ height: 40, padding: "0 24px", borderRadius: 4, background: "#22C55E", color: "#fff", fontFamily: "inherit", fontSize: "0.82rem", fontWeight: 600, border: "none", cursor: "pointer" }}>
          Update Profile
        </button>
      </div>
    </div>
  )
}

export default function AccountPage() {
  const [activeCategory, setActiveCategory] = useState("profile")

  const stored = (() => {
    try { const r = localStorage.getItem("artch.user"); return r ? JSON.parse(r) : null }
    catch { return null }
  })()

  return (
    <DashboardShell>
      {/* Sidebar */}
      <aside style={{ width: 260, flexShrink: 0, background: "#fff", borderRight: "1px solid #E5E7EB", minHeight: "calc(100vh - 120px)", padding: "24px 24px 80px" }}>
        <ul style={{ listStyle: "none", margin: "0 0 24px", padding: 0, display: "flex", flexDirection: "column", gap: 2 }}>
          {CATEGORIES.map(cat => {
            const active = cat.id === activeCategory
            return (
              <li key={cat.id}>
                <button onClick={() => setActiveCategory(cat.id)} style={{ ...s.sidebarBtn(active), fontWeight: active ? 600 : 500 }}>
                  {cat.label}
                  {active && <span style={{ color: "#9CA3AF", fontSize: "0.72rem" }}>›</span>}
                </button>
              </li>
            )
          })}
        </ul>
        <button style={{ width: "100%", height: 36, border: "1.5px solid #0EA5B7", borderRadius: 4, background: "transparent", color: "#0EA5B7", fontFamily: "inherit", fontSize: "0.82rem", fontWeight: 600, cursor: "pointer" }}>
          View Profile
        </button>
      </aside>

      {/* Main */}
      <main style={{ flex: 1, minWidth: 0, padding: "24px 32px", overflowY: "auto" }}>
        {activeCategory === "profile" ? (
          <ProfileContent stored={stored} />
        ) : (
          <div style={{ display: "flex", alignItems: "center", justifyContent: "center", minHeight: "50vh" }}>
            <div style={{ textAlign: "center" }}>
              <h2 style={{ fontFamily: "inherit", fontSize: "1.5rem", fontWeight: 700, color: "#4B5563", marginBottom: 8 }}>
                {CATEGORIES.find(c => c.id === activeCategory)?.label}
              </h2>
              <p style={{ fontFamily: "inherit", color: "#6B7280" }}>This section is coming soon.</p>
            </div>
          </div>
        )}
      </main>
    </DashboardShell>
  )
}
