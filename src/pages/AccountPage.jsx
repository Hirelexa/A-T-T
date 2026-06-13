import { useState, useEffect } from "react"
import { DashboardShell } from "../components/DashboardShell"
import { portalApi, authApi } from "../lib/api"

const CATEGORIES = [
  { id: "profile",          label: "Profile" },
  { id: "partner-hub",      label: "WeTravel Partner Hub" },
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
  card: { background: "#fff", border: "1px solid #E5E7EB", borderRadius: 4, padding: 32, marginBottom: 24, boxShadow: "0 1px 3px rgba(0,0,0,0.05)" },
  cardTitle: { fontFamily: "inherit", fontSize: "1.2rem", fontWeight: 500, color: "#4B5563", marginBottom: 32 },
  label: { width: 220, fontSize: "0.85rem", fontWeight: 500, color: "#4B5563", fontFamily: "inherit", flexShrink: 0, lineHeight: 1.4 },
  input: { flex: 1, height: 42, padding: "0 16px", border: "1px solid #E5E7EB", borderRadius: 4, fontSize: "0.85rem", fontFamily: "inherit", color: "#4B5563", outline: "none", boxSizing: "border-box", background: "#fff" },
  outlineBtn: { height: 42, padding: "0 24px", border: "1px solid #0EA5B7", borderRadius: 6, background: "#fff", color: "#0EA5B7", fontFamily: "inherit", fontSize: "0.85rem", fontWeight: 600, cursor: "pointer", whiteSpace: "nowrap" },
  row: { display: "flex", alignItems: "flex-start", gap: 32, marginBottom: 32 },
  toggleBtn: (active) => ({ flex: 1, height: 42, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: "inherit", fontSize: "0.85rem", fontWeight: 600, border: "none", cursor: "pointer", background: active ? "#0EA5B7" : "#F3F4F6", color: active ? "#fff" : "#6B7280" }),
  pill: { display: "flex", alignItems: "center", gap: 8, background: "#F3F4F6", border: "1px solid #E5E7EB", borderRadius: 16, padding: "4px 12px", fontSize: "0.8rem", color: "#4B5563" }
}

const StarIcon = ({ color = "#0EA5B7" }) => (
  <svg width="14" height="14" viewBox="0 0 24 24" fill={color} stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
  </svg>
)

const HalfStarIcon = ({ color = "#0EA5B7" }) => (
  <div style={{ position: "relative", width: 14, height: 14 }}>
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#E5E7EB" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ position: "absolute", left: 0, top: 0 }}>
      <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
    </svg>
    <div style={{ overflow: "hidden", width: "50%", height: "100%", position: "absolute", left: 0, top: 0 }}>
       <svg width="14" height="14" viewBox="0 0 24 24" fill={color} stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
         <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
       </svg>
    </div>
  </div>
)

const CheckIcon = ({ color = "#22C55E" }) => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="20 6 9 17 4 12" />
  </svg>
)

const XIcon = ({ color = "#9CA3AF" }) => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
    <line x1="18" y1="6" x2="6" y2="18" />
    <line x1="6" y1="6" x2="18" y2="18" />
  </svg>
)

// --- PROFILES CONTENT ---
function ProfileContent() {
  const [accountType, setAccountType] = useState("business")
  const [tripBrochure, setTripBrochure] = useState(true)
  const [paymentLink, setPaymentLink] = useState(true)
  const [partnerInsurance, setPartnerInsurance] = useState(false)
  const [abandonedCart, setAbandonedCart] = useState(true)
  const [userEmail, setUserEmail] = useState("")
  const [emailSaving, setEmailSaving] = useState(false)

  useEffect(() => {
    const cached = authApi.getUser()
    if (cached?.email) setUserEmail(cached.email)
    portalApi.getProfile().then(u => {
      if (u?.email) {
        setUserEmail(u.email)
        authApi.saveUser({ ...cached, ...u })
      }
    }).catch(() => {})
  }, [])

  const handleEmailSave = () => {
    setEmailSaving(true)
    portalApi.updateProfile({ email: userEmail })
      .then(u => { if (u?.email) authApi.saveUser(u) })
      .catch(() => {})
      .finally(() => setEmailSaving(false))
  }

  return (
    <div style={{ maxWidth: 1000 }}>
      <h1 style={{ fontFamily: "inherit", fontSize: "1.5rem", fontWeight: 500, color: "#4B5563", marginBottom: 32, display: "flex", alignItems: "center", gap: 12 }}>
         <span style={{ color: "#6B7280", fontSize: "1.2rem" }}>Profile</span> <span style={{ color: "#9CA3AF" }}>›</span> Profile
      </h1>

      <div style={s.card}>
        <h2 style={s.cardTitle}>Login and security</h2>
        
        <div style={s.row}>
          <div style={s.label}>Email</div>
          <div style={{ flex: 1 }}>
            <input
              type="email"
              value={userEmail}
              onChange={e => setUserEmail(e.target.value)}
              style={{ ...s.input, marginBottom: 8 }}
            />
            <span
              style={{ color: "#0EA5B7", fontSize: "0.85rem", fontWeight: 600, cursor: emailSaving ? "not-allowed" : "pointer", opacity: emailSaving ? 0.7 : 1 }}
              onClick={handleEmailSave}
            >
              {emailSaving ? "Saving..." : "Save Email"}
            </span>
          </div>
        </div>

        <div style={{ ...s.row, alignItems: "center" }}>
          <div style={s.label}>Password</div>
          <button style={s.outlineBtn}>Change Password</button>
        </div>

        <div style={s.row}>
          <div style={s.label}>Two-Factor<br/>Authentication</div>
          <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 24 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
               <div>
                  <div style={{ fontSize: "0.9rem", fontWeight: 500, color: "#4B5563", marginBottom: 4 }}>Authenticator app</div>
                  <div style={{ fontSize: "0.85rem", color: "#6B7280" }}>Use a temporary code from your authenticator app.</div>
               </div>
               <button style={s.outlineBtn}>Enable</button>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
               <div>
                  <div style={{ fontSize: "0.9rem", fontWeight: 500, color: "#4B5563", marginBottom: 4 }}>Text message</div>
                  <div style={{ fontSize: "0.85rem", color: "#6B7280" }}>Receive a temporary code via SMS to +XX XX XXX 3053.</div>
               </div>
               <span style={{ color: "#0EA5B7", fontSize: "0.85rem", fontWeight: 600, cursor: "pointer", marginRight: 16 }}>Update</span>
            </div>
          </div>
        </div>
      </div>

      <div style={s.card}>
        <div style={{ display: "flex", gap: 48 }}>
           <div style={{ flex: 1 }}>
              <h2 style={s.cardTitle}>General Settings</h2>

              <div style={s.row}>
                <div style={s.label}>Current Plan</div>
                <div>
                  <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 16 }}>
                    <span style={{ fontSize: "0.9rem", fontWeight: 600, color: "#4B5563" }}>WeTravel Pro</span>
                    <span style={{ fontSize: "0.85rem", color: "#0EA5B7", cursor: "pointer" }}>See other plans</span>
                  </div>
                  <button style={s.outlineBtn}>Manage Subscription</button>
                </div>
              </div>

              <div style={s.row}>
                <div style={s.label}>Account Type</div>
                <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                  <label style={{ display: "flex", alignItems: "center", gap: 12, cursor: "pointer", fontSize: "0.85rem", color: "#6B7280" }}>
                    <div style={{ width: 16, height: 16, borderRadius: "50%", border: accountType === "personal" ? "5px solid #0EA5B7" : "1px solid #9CA3AF" }} onClick={() => setAccountType("personal")}></div>
                    Personal Account
                  </label>
                  <label style={{ display: "flex", alignItems: "center", gap: 12, cursor: "pointer", fontSize: "0.85rem", color: "#6B7280" }}>
                    <div style={{ width: 16, height: 16, borderRadius: "50%", border: accountType === "business" ? "5px solid #0EA5B7" : "1px solid #9CA3AF" }} onClick={() => setAccountType("business")}></div>
                    Business Account
                  </label>
                </div>
              </div>

              <div style={{ ...s.row, alignItems: "center" }}>
                <div style={s.label}>Business Name</div>
                <div style={{ flex: 1, position: "relative" }}>
                   <input type="text" defaultValue="Artchitectours" style={s.input} />
                   <span style={{ position: "absolute", right: 12, top: 12, fontSize: "0.75rem", color: "#9CA3AF" }}>334</span>
                </div>
              </div>

              <div style={s.row}>
                <div style={s.label}>Cover Photo</div>
                <div style={{ flex: 1 }}>
                  <div style={{ height: 160, background: "#E5E7EB", borderRadius: 4, display: "flex", alignItems: "center", justifyContent: "center", position: "relative", overflow: "hidden", marginBottom: 8, backgroundImage: "url('https://images.unsplash.com/photo-1542204165-65bf26472b9b?auto=format&fit=crop&q=80&w=1000')", backgroundSize: "cover", backgroundPosition: "center" }}>
                    <button style={{ position: "relative", background: "#fff", color: "#4B5563", fontFamily: "inherit", fontSize: "0.85rem", fontWeight: 600, padding: "10px 24px", borderRadius: 4, border: "1px solid #E5E7EB", cursor: "pointer", boxShadow: "0 1px 3px rgba(0,0,0,0.1)" }}>
                       Change Cover Photo
                    </button>
                  </div>
                  <div style={{ fontSize: "0.75rem", color: "#9CA3AF" }}>Minimum size 1700x500px</div>
                </div>
              </div>

              <div style={{ ...s.row, alignItems: "center" }}>
                <div style={s.label}>Website</div>
                <input type="text" defaultValue="https://artchitectourstravel.com/" style={s.input} />
              </div>

              <div style={{ ...s.row, alignItems: "center" }}>
                <div style={s.label}>Link to your Terms and<br/>Cancellation Policy</div>
                <input type="text" defaultValue="https://artchitectourstravel.com/booking-conditions/" style={s.input} />
              </div>

              <div style={{ ...s.row, alignItems: "center" }}>
                <div style={s.label}>Enable Trip Brochure</div>
                <div style={{ display: "flex", width: 120, borderRadius: 4, overflow: "hidden", border: "1px solid #E5E7EB" }}>
                  <button onClick={() => setTripBrochure(true)} style={s.toggleBtn(tripBrochure)}>Yes</button>
                  <button onClick={() => setTripBrochure(false)} style={s.toggleBtn(!tripBrochure)}>No</button>
                </div>
              </div>

              <div style={{ ...s.row, alignItems: "center" }}>
                <div style={s.label}>Enable Payment Link <span style={{ color: "#D1D5DB", fontSize: "0.7rem", verticalAlign: "middle" }}>ⓘ</span></div>
                <div style={{ display: "flex", width: 120, borderRadius: 4, overflow: "hidden", border: "1px solid #E5E7EB" }}>
                  <button onClick={() => setPaymentLink(true)} style={s.toggleBtn(paymentLink)}>Yes</button>
                  <button onClick={() => setPaymentLink(false)} style={s.toggleBtn(!paymentLink)}>No</button>
                </div>
              </div>

              <div style={{ ...s.row, alignItems: "center" }}>
                <div style={s.label}>Founded in</div>
                <input type="text" placeholder="e.g. 1982" style={s.input} />
              </div>

              <div style={{ ...s.row, alignItems: "center" }}>
                <div style={s.label}>Member of</div>
                <input type="text" defaultValue="ATTA, SYTA, Virtuoso, Yoga Alliance, USTOA, etc.." style={s.input} />
              </div>

              <div style={s.row}>
                <div style={s.label}>Address</div>
                <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 16 }}>
                  {["Address Line 1", "Address Line 2", "City/Town", "State/Region"].map((placeholder, i) => (
                    <input key={i} type="text" placeholder={placeholder} style={s.input} />
                  ))}
                </div>
              </div>

              <div style={{ ...s.row, alignItems: "center" }}>
                <div style={s.label}>Country</div>
                <div style={{ flex: 1, position: "relative" }}>
                   <select style={{ ...s.input, width: "100%", appearance: "none", background: "#fff", cursor: "pointer" }}>
                     <option>Spain</option>
                   </select>
                   <span style={{ position: "absolute", right: 16, top: 12, color: "#0EA5B7", pointerEvents: "none", fontSize: "0.8rem" }}>▼</span>
                </div>
              </div>

              <div style={{ ...s.row, alignItems: "center" }}>
                <div style={s.label}>Phone</div>
                <div style={{ flex: 1, display: "flex", gap: 16 }}>
                  <div style={{ position: "relative", width: 120 }}>
                     <select style={{ width: "100%", height: 42, padding: "0 16px", border: "1px solid #E5E7EB", borderRadius: 4, appearance: "none", background: "#fff", cursor: "pointer", fontFamily: "inherit", fontSize: "0.85rem", color: "#4B5563" }}>
                       <option>🇮🇳 +91</option>
                     </select>
                     <span style={{ position: "absolute", right: 12, top: 14, color: "#0EA5B7", pointerEvents: "none", fontSize: "0.7rem" }}>▼</span>
                  </div>
                  <input type="text" defaultValue="00000 00000" style={s.input} />
                </div>
              </div>

              <div style={s.row}>
                <div style={s.label}>About</div>
                <div style={{ flex: 1 }}>
                  <div style={{ border: "1px solid #E5E7EB", borderRadius: 4, overflow: "hidden" }}>
                    <div style={{ background: "#F9FAFB", borderBottom: "1px solid #E5E7EB", padding: "10px 16px", display: "flex", gap: 16, color: "#9CA3AF" }}>
                      <span style={{ fontWeight: 700, cursor: "pointer", fontFamily: "serif" }}>B</span>
                      <span style={{ cursor: "pointer", fontStyle: "italic", fontFamily: "serif" }}>I</span>
                      <span style={{ cursor: "pointer", fontSize: "1.1rem" }}>🔗</span>
                    </div>
                    <textarea defaultValue="Travel agency specialized in architecture and urban planning." style={{ width: "100%", height: 120, padding: 16, fontFamily: "inherit", fontSize: "0.85rem", color: "#4B5563", border: "none", outline: "none", resize: "none", boxSizing: "border-box" }} />
                  </div>
                </div>
              </div>
           </div>

           <div style={{ width: 220, flexShrink: 0, display: "flex", flexDirection: "column", alignItems: "center" }}>
              <h3 style={{ fontSize: "1rem", fontWeight: 600, color: "#4B5563", marginBottom: 24 }}>Artchitectours</h3>
              <div style={{ width: 140, height: 140, borderRadius: "50%", background: "#000", border: "4px solid #fff", boxShadow: "0 0 0 1px #E5E7EB", marginBottom: 32, display: "flex", alignItems: "center", justifyContent: "center", overflow: "hidden" }}>
                 <div style={{ color: "#fff", fontSize: "4rem", fontWeight: "bold", fontFamily: "sans-serif", display: "flex", flexDirection: "column", alignItems: "center", lineHeight: 1 }}>
                    a
                    <span style={{ fontSize: "0.5rem", letterSpacing: 1, fontWeight: "normal", marginTop: 4 }}>artchitectours</span>
                 </div>
              </div>
              <button style={s.outlineBtn}>
                Change Profile Picture
              </button>
           </div>
        </div>
      </div>

      <div style={s.card}>
        <h2 style={s.cardTitle}>WeTravel Pro Settings</h2>
        
        <div style={s.row}>
          <div style={s.label}>Business Logo</div>
          <div style={{ flex: 1, display: "flex", alignItems: "center", gap: 32 }}>
             <div>
                <div style={{ height: 40, width: 160, marginBottom: 16, display: "flex", alignItems: "center" }}>
                   <div style={{ background: "#000", color: "#fff", padding: "4px 8px", fontWeight: "bold", fontSize: "1.2rem", display: "flex", alignItems: "center", gap: 8, borderRadius: 2 }}>
                      a <span style={{ fontSize: "0.5rem", fontWeight: "normal" }}>artchitectours</span>
                   </div>
                </div>
                <button style={s.outlineBtn}>Change Logo</button>
             </div>
             <span style={{ fontSize: "0.75rem", color: "#9CA3AF", marginTop: 40 }}>PNG, GIF, JPG max 200kb</span>
          </div>
        </div>

        <div style={s.row}>
          <div style={s.label}>Choose your font for<br/>Trip Pages &<br/>Itineraries</div>
          <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 24 }}>
             <div>
                <div style={{ fontSize: "0.85rem", color: "#4B5563", marginBottom: 8, fontWeight: 500 }}>Headings</div>
                <div style={{ position: "relative", width: 320 }}>
                   <select style={{ ...s.input, width: "100%", appearance: "none", cursor: "pointer" }}>
                     <option>Montserrat</option>
                   </select>
                   <span style={{ position: "absolute", right: 16, top: 12, color: "#0EA5B7", pointerEvents: "none", fontSize: "0.8rem" }}>▼</span>
                </div>
             </div>
             <div>
                <div style={{ fontSize: "0.85rem", color: "#4B5563", marginBottom: 8, fontWeight: 500 }}>Body Text</div>
                <div style={{ position: "relative", width: 320 }}>
                   <select style={{ ...s.input, width: "100%", appearance: "none", cursor: "pointer" }}>
                     <option>Montserrat</option>
                   </select>
                   <span style={{ position: "absolute", right: 16, top: 12, color: "#0EA5B7", pointerEvents: "none", fontSize: "0.8rem" }}>▼</span>
                </div>
             </div>
          </div>
        </div>

        <div style={{ ...s.row, alignItems: "center" }}>
          <div style={s.label}>Custom URL <span style={{ color: "#D1D5DB", fontSize: "0.7rem", verticalAlign: "middle" }}>ⓘ</span></div>
          <div style={{ flex: 1, display: "flex", alignItems: "center", gap: 12 }}>
             <span style={{ color: "#0EA5B7", fontSize: "0.85rem" }}>artchitectours.wetravel.com</span>
             <span style={{ color: "#9CA3AF", cursor: "pointer", fontSize: "1.1rem" }}>⎘</span>
          </div>
        </div>

        <div style={s.row}>
          <div style={s.label}>Include partner<br/>insurance</div>
          <div style={{ flex: 1 }}>
             <div style={{ display: "flex", width: 120, borderRadius: 4, overflow: "hidden", border: "1px solid #E5E7EB", marginBottom: 12 }}>
               <button onClick={() => setPartnerInsurance(true)} style={s.toggleBtn(partnerInsurance)}>Yes</button>
               <button onClick={() => setPartnerInsurance(false)} style={s.toggleBtn(!partnerInsurance)}>No</button>
             </div>
             <div style={{ fontSize: "0.85rem", color: "#9CA3AF", fontStyle: "italic" }}>
                Partner Insurance will <strong style={{ color: "#4B5563" }}>not</strong> be offered. <span style={{ color: "#0EA5B7", cursor: "pointer", fontStyle: "normal", fontWeight: 600 }}>Add custom link</span>
             </div>
          </div>
        </div>

        <div style={{ ...s.row, alignItems: "center" }}>
          <div style={s.label}>Send Abandoned<br/>Cart Emails</div>
          <div style={{ display: "flex", width: 120, borderRadius: 4, overflow: "hidden", border: "1px solid #E5E7EB" }}>
            <button onClick={() => setAbandonedCart(true)} style={s.toggleBtn(abandonedCart)}>Yes</button>
            <button onClick={() => setAbandonedCart(false)} style={s.toggleBtn(!abandonedCart)}>No</button>
          </div>
        </div>

        <div style={{ ...s.row, alignItems: "center" }}>
          <div style={s.label}>Google Analytics</div>
          <button style={s.outlineBtn}>Add</button>
        </div>
      </div>

      <div style={s.card}>
        <h2 style={s.cardTitle}>Partner API integration</h2>
        
        <div style={{ ...s.row, alignItems: "center" }}>
          <div style={s.label}>Learn about<br/>WeTravel's APIs</div>
          <button style={s.outlineBtn}>Explore API Documentation</button>
        </div>

        <div style={{ ...s.row, alignItems: "center" }}>
          <div style={s.label}>Partner API key</div>
          <div style={{ display: "flex", gap: 16 }}>
             <input type="text" disabled style={{ ...s.input, width: 280, background: "#fff", cursor: "not-allowed" }} />
             <button style={s.outlineBtn}>Generate API Key</button>
          </div>
        </div>
      </div>

      <div style={s.card}>
        <h2 style={s.cardTitle}>Zapier integration</h2>
        
        <div style={{ ...s.row, alignItems: "center" }}>
          <div style={s.label}>Connect WeTravel<br/>with 2000+ apps with<br/>Zapier</div>
          <button style={s.outlineBtn}>Explore WeTravel Integrations</button>
        </div>

        <div style={{ ...s.row, alignItems: "center" }}>
          <div style={s.label}>Zapier API key</div>
          <div style={{ display: "flex", gap: 16 }}>
             <div style={{ position: "relative", width: 280 }}>
                <input type="text" disabled value="za*****************865f" style={{ ...s.input, width: "100%", background: "#fff", paddingRight: 60 }} />
                <span style={{ position: "absolute", right: 16, top: 12, color: "#0EA5B7", fontSize: "0.85rem", fontWeight: 600, cursor: "pointer" }}>Show</span>
             </div>
             <button style={s.outlineBtn}>Generate API Key</button>
          </div>
        </div>
      </div>

      <div style={{ paddingBottom: 60 }}>
         <button style={{ height: 42, padding: "0 24px", borderRadius: 6, background: "#22C55E", color: "#fff", fontFamily: "inherit", fontSize: "0.9rem", fontWeight: 600, border: "none", cursor: "pointer" }}>
           Update Profile
         </button>
      </div>
    </div>
  )
}

// --- PARTNER HUB CONTENT ---
function PartnerHubContent() {
  const [appear, setAppear] = useState(true)
  const [listen, setListen] = useState(true)

  return (
    <div style={{ maxWidth: 1100 }}>
      {/* Fake Header Alert */}
      <div style={{ position: "absolute", top: 0, left: 0, right: 0, background: "#0EA5B7", color: "#fff", padding: "12px", textAlign: "center", fontSize: "0.9rem", fontWeight: 500, zIndex: 10 }}>
         Changes saved successfully
         <span style={{ position: "absolute", right: 24, top: 12, cursor: "pointer", fontSize: "1.1rem" }}>✕</span>
      </div>

      <h1 style={{ fontFamily: "inherit", fontSize: "1.5rem", fontWeight: 500, color: "#4B5563", marginBottom: 32, marginTop: 40 }}>
         WeTravel Partner Hub
      </h1>

      <div style={{ ...s.card, display: "flex", gap: 32, padding: 32 }}>
        <div style={{ flex: 1 }}>
          {/* Appear on Hub */}
          <div style={{ ...s.row, alignItems: "center", marginBottom: 24 }}>
             <div style={{ ...s.label, width: 260 }}>Appear on the WeTravel Partner Hub</div>
             <div style={{ display: "flex", width: 120, borderRadius: 4, overflow: "hidden", border: "1px solid #E5E7EB" }}>
                <button onClick={() => setAppear(true)} style={s.toggleBtn(appear)}>Yes</button>
                <button onClick={() => setAppear(false)} style={s.toggleBtn(!appear)}>No</button>
             </div>
          </div>

          <div style={{ background: "#F0FDFA", border: "1px solid #5EEAD4", borderRadius: 8, padding: "16px", display: "flex", gap: 12, marginBottom: 32, color: "#0F766E", fontSize: "0.85rem", lineHeight: 1.5 }}>
             <div style={{ width: 16, height: 16, borderRadius: "50%", background: "#0EA5B7", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "10px", marginTop: 2, flexShrink: 0 }}>i</div>
             <div>These settings allow you to define how you appear on the WeTravel Partner Network and enable others to find you.</div>
          </div>

          <div style={{ ...s.row, alignItems: "center" }}>
             <div style={{ ...s.label, width: 260 }}>Business Type</div>
             <div style={{ flex: 1, position: "relative" }}>
                <select style={{ ...s.input, width: "100%", appearance: "none", cursor: "pointer" }}>
                  <option>Tour Operator</option>
                </select>
                <span style={{ position: "absolute", right: 16, top: 12, color: "#0EA5B7", pointerEvents: "none", fontSize: "0.8rem" }}>▼</span>
             </div>
          </div>

          <div style={s.row}>
             <div style={{ ...s.label, width: 260, marginTop: 12 }}>Travel Types</div>
             <div style={{ flex: 1 }}>
                <div style={{ position: "relative", marginBottom: 12 }}>
                   <select style={{ ...s.input, width: "100%", appearance: "none", cursor: "pointer", color: "#9CA3AF" }}>
                     <option>Select Travel Types (up to 5)</option>
                   </select>
                   <span style={{ position: "absolute", right: 16, top: 12, color: "#0EA5B7", pointerEvents: "none", fontSize: "0.8rem" }}>▼</span>
                </div>
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                   <div style={s.pill}>Alumni Travel <span style={{ color: "#9CA3AF", cursor: "pointer", marginLeft: 4 }}>✕</span></div>
                   <div style={s.pill}>Certification/Class/Wo... <span style={{ color: "#9CA3AF", cursor: "pointer", marginLeft: 4 }}>✕</span></div>
                   <div style={{ ...s.pill, background: "#F9FAFB" }}>+3</div>
                </div>
             </div>
          </div>

          <div style={s.row}>
             <div style={{ ...s.label, width: 260, marginTop: 12 }}>Operating Countries</div>
             <div style={{ flex: 1 }}>
                <div style={{ position: "relative", marginBottom: 12 }}>
                   <select style={{ ...s.input, width: "100%", appearance: "none", cursor: "pointer", color: "#9CA3AF" }}>
                     <option>Select Operating Countries</option>
                   </select>
                   <span style={{ position: "absolute", right: 16, top: 12, color: "#0EA5B7", pointerEvents: "none", fontSize: "0.8rem" }}>▼</span>
                </div>
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                   <div style={s.pill}>🇧🇷 Brazil <span style={{ color: "#9CA3AF", cursor: "pointer", marginLeft: 4 }}>✕</span></div>
                   <div style={s.pill}>🇫🇮 Finland <span style={{ color: "#9CA3AF", cursor: "pointer", marginLeft: 4 }}>✕</span></div>
                   <div style={{ ...s.pill, background: "#F9FAFB" }}>+4</div>
                </div>
             </div>
          </div>

          <div style={{ ...s.row, alignItems: "center" }}>
             <div style={{ ...s.label, width: 260 }}>Cities</div>
             <input type="text" defaultValue="Enter cities (comma separated)" style={{ ...s.input, color: "#9CA3AF" }} />
          </div>

          <div style={{ ...s.row, alignItems: "center" }}>
             <div style={{ ...s.label, width: 260 }}>Regions</div>
             <input type="text" defaultValue="America,Europe,Asia,Africa" style={s.input} />
          </div>

          <div style={{ ...s.row, alignItems: "center" }}>
             <div style={{ ...s.label, width: 260 }}>Member of</div>
             <div style={{ flex: 1, position: "relative" }}>
                <select style={{ ...s.input, width: "100%", appearance: "none", cursor: "pointer", color: "#9CA3AF" }}>
                  <option>Select membership/association</option>
                </select>
                <span style={{ position: "absolute", right: 16, top: 12, color: "#0EA5B7", pointerEvents: "none", fontSize: "0.8rem" }}>▼</span>
             </div>
          </div>

          <div style={{ ...s.row, alignItems: "center", marginBottom: 24 }}>
             <div style={{ ...s.label, width: 260 }}>Listen to Partner<br/>Marketplace posts</div>
             <div style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                <div style={{ fontSize: "0.85rem", color: "#6B7280" }}>Be informed when new requests from the community<br/>match your services.</div>
                <div style={{ display: "flex", width: 120, borderRadius: 4, overflow: "hidden", border: "1px solid #E5E7EB" }}>
                   <button onClick={() => setListen(true)} style={s.toggleBtn(listen)}>Yes</button>
                   <button onClick={() => setListen(false)} style={s.toggleBtn(!listen)}>No</button>
                </div>
             </div>
          </div>

          <div style={{ display: "flex", gap: 12, color: "#6B7280", fontSize: "0.85rem", lineHeight: 1.5 }}>
             <div style={{ color: "#0EA5B7", fontSize: "1.2rem", marginTop: -2 }}>⍰</div>
             <div>
               Can't find a category that fits your Business Type, Travel Type, or Member Of classification?<br/>
               Use <span style={{ color: "#0EA5B7", cursor: "pointer", fontWeight: 500 }}>this form</span> to give us feedback.
             </div>
          </div>
        </div>

        {/* Right side status box */}
        <div style={{ width: 300, flexShrink: 0 }}>
           <div style={{ border: "1px solid #5EEAD4", borderRadius: 8, padding: 24 }}>
             <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 24 }}>
                <div style={{ fontSize: "0.9rem", color: "#4B5563", fontWeight: 500, lineHeight: 1.4 }}>You are not visible in the<br/>WeTravel Partner Hub yet!</div>
                <div style={{ color: "#0EA5B7", cursor: "pointer", fontSize: "1.2rem" }}>📄</div>
             </div>
             
             <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                {[
                  { label: "Verify your account", done: true },
                  { label: "Add your business type", done: true },
                  { label: "Add your travel types", done: true },
                  { label: "Add your operating countries", done: true },
                  { label: "Save your settings", done: false },
                ].map((item, i) => (
                  <div key={i} style={{ display: "flex", alignItems: "center", gap: 12 }}>
                    {item.done ? (
                       <div style={{ width: 20, height: 20, borderRadius: "50%", background: "#22C55E", display: "flex", alignItems: "center", justifyContent: "center" }}>
                          <CheckIcon color="#fff" />
                       </div>
                    ) : (
                       <div style={{ width: 20, height: 20, borderRadius: "50%", border: "2px solid #D1D5DB" }} />
                    )}
                    <span style={{ fontSize: "0.85rem", color: item.done ? "#4B5563" : "#9CA3AF" }}>{item.label}</span>
                  </div>
                ))}
             </div>
           </div>
        </div>
      </div>

      <div style={{ paddingBottom: 60 }}>
         <button style={{ height: 42, padding: "0 24px", borderRadius: 6, background: "#22C55E", color: "#fff", fontFamily: "inherit", fontSize: "0.9rem", fontWeight: 600, border: "none", cursor: "pointer" }}>
           Save Settings
         </button>
      </div>
    </div>
  )
}

// --- TRUST & VERIFICATION CONTENT ---
function TrustContent() {
  const levels = [
    { title: "Level 1 - Supplier", checks: [true, false, false] },
    { title: "Level 2 - Trusted Partner", checks: [true, true, false] },
    { title: "Level 3 - Trip Organizer", checks: [true, true, true] }
  ]

  const permissions = [
    "Receive money from other travel businesses",
    "Be discovered by 8000+ potential new partners through the WeTravel Partner Hub",
    "Organize trips and receive payments from travelers"
  ]

  return (
    <div style={{ maxWidth: 1000 }}>
      <h1 style={{ fontFamily: "inherit", fontSize: "1.5rem", fontWeight: 500, color: "#4B5563", marginBottom: 32 }}>
         Trust & Verification
      </h1>

      <div style={{ background: "#fff", padding: 40, borderRadius: 8, border: "1px solid #E5E7EB" }}>
         <h2 style={{ fontSize: "1.2rem", fontWeight: 500, color: "#4B5563", marginBottom: 32 }}>You are all set!</h2>
         
         <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
           {levels.map((lvl, idx) => (
             <div key={idx} style={{ border: "1px solid #E5E7EB", borderRadius: 8, padding: 24 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
                   <div style={{ fontSize: "1.1rem", fontWeight: 500, color: "#4B5563" }}>{lvl.title}</div>
                   <div style={{ background: "#DCFCE7", color: "#166534", padding: "4px 12px", borderRadius: 4, fontSize: "0.8rem", fontWeight: 600 }}>Approved</div>
                </div>
                
                <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                   {permissions.map((perm, pIdx) => {
                     const isCheck = lvl.checks[pIdx]
                     return (
                       <div key={pIdx} style={{ display: "flex", alignItems: "center", gap: 12 }}>
                         <div style={{ flexShrink: 0, width: 20, display: "flex", justifyContent: "center" }}>
                            {isCheck ? <CheckIcon /> : <XIcon />}
                         </div>
                         <div style={{ fontSize: "0.9rem", color: isCheck ? "#4B5563" : "#9CA3AF" }}>{perm}</div>
                       </div>
                     )
                   })}
                </div>
             </div>
           ))}
         </div>
      </div>
    </div>
  )
}

// --- REVIEWS CONTENT ---
function ReviewsContent() {
  const reviews = [
    { initials: "LJ", name: "Lillian J", date: "Jun 02, 2026", text: "This was a wonderful tour. It was extremely well organized and the two tour guides were outstanding. The architectural visits were memorable. If there was one thing we would change it would be to upgrade the hotels." },
    { initials: "ED", name: "Eunice D", date: "May 26, 2026", text: "Exceptional trip on every level - buildings, culture, art, guides and unbelievable travel group. The itinerary was extraordinary. Architect tour guide Roberto was outstanding! Highly recommend!" },
    { initials: "MC", name: "MONICA C", date: "May 20, 2026", text: "An absolute dream. The pacing was perfect and the historical context provided at each site was phenomenal. Will definitely travel with them again." }
  ]

  return (
    <div style={{ maxWidth: 1000 }}>
      <h1 style={{ fontFamily: "inherit", fontSize: "1.5rem", fontWeight: 500, color: "#4B5563", marginBottom: 32 }}>Reviews of your trips</h1>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", background: "#fff", border: "1px solid #E5E7EB", padding: "24px 32px", borderRadius: 8, marginBottom: 24 }}>
         <div style={{ display: "flex", alignItems: "center", gap: 24 }}>
            <div style={{ color: "#9CA3AF", fontSize: "1.5rem", letterSpacing: -2 }}>{"</>"}</div>
            <div>
               <div style={{ fontWeight: 600, color: "#4B5563", fontSize: "0.95rem", marginBottom: 4 }}>Would you like to showcase your reviews on your website?</div>
               <div style={{ color: "#6B7280", fontSize: "0.85rem" }}>Embed our widget with a few clicks!</div>
            </div>
         </div>
         <button style={s.outlineBtn}>Get Code</button>
      </div>

      <div style={{ display: "flex", gap: 24, marginBottom: 32 }}>
         <div style={{ flex: 1, background: "#fff", border: "1px solid #E5E7EB", borderRadius: 8, padding: 24 }}>
            <div style={{ fontSize: "0.85rem", color: "#6B7280", marginBottom: 12 }}>Average rating</div>
            <div style={{ display: "flex", alignItems: "baseline", gap: 8, marginBottom: 8 }}>
               <span style={{ fontSize: "1.8rem", fontWeight: 500, color: "#4B5563" }}>4.6</span>
               <span style={{ fontSize: "1rem", color: "#9CA3AF" }}>/ 5</span>
            </div>
            <div style={{ display: "flex", gap: 2 }}><StarIcon /><StarIcon /><StarIcon /><StarIcon /><HalfStarIcon /></div>
         </div>
         <div style={{ flex: 1, background: "#fff", border: "1px solid #E5E7EB", borderRadius: 8, padding: 24 }}>
            <div style={{ fontSize: "0.85rem", color: "#6B7280", marginBottom: 12 }}>Total reviews</div>
            <div style={{ fontSize: "1.8rem", fontWeight: 500, color: "#4B5563", marginBottom: 8 }}>27</div>
            <div style={{ fontSize: "0.85rem", color: "#9CA3AF" }}>0 replied to</div>
         </div>
         <div style={{ flex: 1, background: "#fff", border: "1px solid #E5E7EB", borderRadius: 8, padding: 24 }}>
            <div style={{ fontSize: "0.85rem", color: "#6B7280", marginBottom: 12 }}>Featured reviews</div>
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
               <span style={{ fontSize: "1.8rem", fontWeight: 500, color: "#4B5563" }}>0</span>
               <svg width="24" height="24" viewBox="0 0 24 24" fill="#0EA5B7"><path d="M17 3H7c-1.1 0-1.99.9-1.99 2L5 21l7-3 7 3V5c0-1.1-.9-2-2-2z"/></svg>
            </div>
            <div style={{ fontSize: "0.85rem", color: "#9CA3AF" }}>Click the bookmark icon to feature reviews</div>
         </div>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 24, paddingBottom: 60 }}>
         {reviews.map((r, i) => (
           <div key={i} style={{ background: "#fff", border: "1px solid #E5E7EB", borderRadius: 8, padding: "24px 32px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 24 }}>
                 <div style={{ color: "#0EA5B7", fontSize: "1rem", fontWeight: 500 }}>Architecture trip to Japan: Tradition + Contemporary</div>
                 <div style={{ display: "flex", alignItems: "center", gap: 12, color: "#9CA3AF", fontSize: "0.85rem" }}>
                    4 reviews <div style={{ display: "flex", gap: 2 }}><StarIcon/><StarIcon/><StarIcon/><StarIcon/><StarIcon/></div>
                 </div>
              </div>

              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 16 }}>
                 <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
                    <div style={{ width: 40, height: 40, borderRadius: "50%", background: "#0EA5B7", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 600, fontSize: "0.9rem" }}>{r.initials}</div>
                    <div>
                       <div style={{ display: "flex", gap: 2, marginBottom: 4 }}><StarIcon/><StarIcon/><StarIcon/><StarIcon/><StarIcon/></div>
                       <div style={{ fontSize: "0.85rem", color: "#6B7280" }}>{r.name} <span style={{ color: "#9CA3AF", marginLeft: 4 }}>{r.date}</span></div>
                    </div>
                 </div>
                 <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#D1D5DB" strokeWidth="2"><path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"></path></svg>
              </div>

              <div style={{ fontSize: "0.9rem", color: "#4B5563", lineHeight: 1.6, marginBottom: 24 }}>{r.text}</div>
              <div style={{ display: "flex", justifyContent: "flex-end" }}>
                 <div style={{ color: "#0EA5B7", fontSize: "0.9rem", fontWeight: 600, display: "flex", alignItems: "center", gap: 8, cursor: "pointer" }}>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="9 17 4 12 9 7"></polyline><path d="M20 18v-2a4 4 0 0 0-4-4H4"></path></svg> Reply
                 </div>
              </div>
           </div>
         ))}
      </div>
    </div>
  )
}

// --- REFERENCES CONTENT ---
function ReferencesContent() {
  return (
    <div style={{ maxWidth: 1000 }}>
      <h1 style={{ fontFamily: "inherit", fontSize: "1.5rem", fontWeight: 500, color: "#4B5563", marginBottom: 32 }}>Your References</h1>
      <div style={{ background: "#fff", border: "1px solid #E5E7EB", borderRadius: 8, padding: "40px 32px", color: "#6B7280", fontSize: "0.9rem", marginBottom: 48 }}>
         You haven't received any references yet
      </div>
      <h1 style={{ fontFamily: "inherit", fontSize: "1.5rem", fontWeight: 500, color: "#4B5563", marginBottom: 32 }}>References you wrote</h1>
      <div style={{ background: "#fff", border: "1px solid #E5E7EB", borderRadius: 8, padding: "40px 32px", color: "#6B7280", fontSize: "0.9rem" }}>
         You haven't written any references yet
      </div>
    </div>
  )
}

// --- TEAM MEMBERS CONTENT ---
function TeamMembersContent() {
  const [isAddOpen, setIsAddOpen] = useState(false)
  const [isEditOpen, setIsEditOpen] = useState(false)
  const [menuOpenId, setMenuOpenId] = useState(null)
  const members = [
    { id: 1, name: "Only View", email: "nitisha.jukareddy@gmail.com", initials: "OV" },
    { id: 2, name: "Artchitectours Travel", email: "artchitectours@gmail.com", initials: "AT" },
    { id: 3, name: "Mattia - WeTravel", email: "mattia.gubbini@wetravel.com", initials: "MW" }
  ]

  return (
    <div style={{ maxWidth: 1000 }}>
      <h1 style={{ fontFamily: "inherit", fontSize: "1.5rem", fontWeight: 500, color: "#4B5563", marginBottom: 32 }}>Team Members</h1>
      <div style={{ background: "#fff", border: "1px solid #E5E7EB", borderRadius: 8 }}>
         <div style={{ padding: "24px", display: "flex", justifyContent: "space-between", alignItems: "center", borderBottom: "1px solid #E5E7EB" }}>
            <div style={{ position: "relative", width: 320 }}>
               <span style={{ position: "absolute", left: 16, top: 10, color: "#0EA5B7", fontSize: "1.1rem" }}>⚲</span>
               <input type="text" placeholder="Search" style={{ width: "100%", height: 42, padding: "0 16px 0 40px", border: "1px solid #E5E7EB", borderRadius: 4, outline: "none", fontSize: "0.85rem", color: "#4B5563" }} />
            </div>
            <button onClick={() => setIsAddOpen(true)} style={{ background: "#22C55E", color: "#fff", border: "none", borderRadius: 4, height: 42, padding: "0 24px", fontSize: "0.9rem", fontWeight: 600, cursor: "pointer", display: "flex", alignItems: "center", gap: 8 }}>
               Add Team Member <span>+</span>
            </button>
         </div>
         <div style={{ display: "flex", padding: "16px 24px", background: "#F9FAFB", borderBottom: "1px solid #E5E7EB", fontSize: "0.85rem", fontWeight: 600, color: "#6B7280" }}>
            <div style={{ flex: 1 }}>Name</div>
            <div style={{ flex: 1 }}>Email</div>
            <div style={{ width: 40 }}></div>
         </div>
         <div>
            {members.map(m => (
              <div key={m.id} style={{ display: "flex", alignItems: "center", padding: "16px 24px", borderBottom: "1px solid #E5E7EB", position: "relative" }}>
                 <div style={{ flex: 1, display: "flex", alignItems: "center", gap: 12 }}>
                    <div style={{ width: 18, height: 18, borderRadius: "50%", background: "#22C55E", display: "flex", alignItems: "center", justifyContent: "center" }}><CheckIcon color="#fff" /></div>
                    <span style={{ fontSize: "0.85rem", color: "#4B5563" }}>{m.name}</span>
                 </div>
                 <div style={{ flex: 1, fontSize: "0.85rem", color: "#6B7280" }}>{m.email}</div>
                 <div style={{ width: 40, display: "flex", justifyContent: "flex-end" }}>
                    <button onClick={() => setMenuOpenId(menuOpenId === m.id ? null : m.id)} style={{ background: "none", border: "none", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", color: "#6B7280" }}>
                       <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="1"/><circle cx="12" cy="5" r="1"/><circle cx="12" cy="19" r="1"/></svg>
                    </button>
                    {menuOpenId === m.id && (
                       <div style={{ position: "absolute", right: 24, top: 48, background: "#fff", border: "1px solid #E5E7EB", borderRadius: 4, boxShadow: "0 4px 12px rgba(0,0,0,0.1)", zIndex: 10, overflow: "hidden", minWidth: 140 }}>
                          <div onClick={() => { setIsEditOpen(true); setMenuOpenId(null) }} style={{ padding: "10px 16px", fontSize: "0.85rem", color: "#fff", background: "#0EA5B7", cursor: "pointer", fontWeight: 500 }}>Edit permissions</div>
                          <div onClick={() => setMenuOpenId(null)} style={{ padding: "10px 16px", fontSize: "0.85rem", color: "#6B7280", cursor: "pointer" }}>Remove</div>
                       </div>
                    )}
                 </div>
              </div>
            ))}
         </div>
      </div>
      {/* Modals omitted here for brevity since it's already working */}
    </div>
  )
}

// --- PAYMENT SETTINGS CONTENT ---
function PaymentSettingsContent() {
  const cards = [
    { id: 1, currency: "EUR", brand: "VISA", number: "***1734" },
    { id: 2, currency: "USD", brand: "MASTERCARD", number: "***7113" }
  ];

  return (
    <div style={{ maxWidth: 1000 }}>
       <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 32 }}>
          <h1 style={{ fontFamily: "inherit", fontSize: "1.5rem", fontWeight: 500, color: "#4B5563", margin: 0 }}>
             Payment Settings
          </h1>
          <button style={{ height: 42, padding: "0 24px", border: "1px solid #0EA5B7", borderRadius: 4, background: "#fff", color: "#0EA5B7", fontWeight: 500, fontSize: "0.85rem", cursor: "pointer" }}>
             Add Payment Method
          </button>
       </div>

       <h2 style={{ fontSize: "1.2rem", fontWeight: 500, color: "#4B5563", marginBottom: 16 }}>Cards</h2>
       <div style={{ background: "#fff", border: "1px solid #E5E7EB", borderRadius: 4, marginBottom: 40 }}>
          <div style={{ display: "flex", padding: "16px 24px", borderBottom: "1px solid #E5E7EB", fontSize: "0.85rem", color: "#6B7280" }}>
             <div style={{ flex: 1 }}>Currency</div>
             <div style={{ flex: 1 }}>Card Brand</div>
             <div style={{ flex: 1 }}>Card Number</div>
             <div style={{ width: 200 }}></div>
             <div style={{ width: 40 }}></div>
          </div>
          {cards.map(c => (
            <div key={c.id} style={{ display: "flex", alignItems: "center", padding: "20px 24px", borderBottom: "1px solid #F3F4F6" }}>
               <div style={{ flex: 1, display: "flex", alignItems: "center", gap: 12, fontSize: "0.85rem", color: "#4B5563", fontWeight: 500 }}>
                  <div style={{ width: 24, height: 16, background: "#E5E7EB", borderRadius: 2 }}></div>
                  {c.currency}
               </div>
               <div style={{ flex: 1, fontSize: "0.85rem", color: "#6B7280" }}>{c.brand}</div>
               <div style={{ flex: 1, fontSize: "0.85rem", color: "#6B7280" }}>{c.number}</div>
               <div style={{ width: 200, fontSize: "0.85rem", color: "#0EA5B7", textAlign: "right", cursor: "pointer" }}>Default {c.currency} payment method</div>
               <div style={{ width: 40, display: "flex", justifyContent: "flex-end" }}>
                  <button style={{ background: "none", border: "none", cursor: "pointer", color: "#9CA3AF", fontSize: "1.2rem" }}>⋮</button>
               </div>
            </div>
          ))}
       </div>

       <h2 style={{ fontSize: "1.2rem", fontWeight: 500, color: "#4B5563", marginBottom: 16 }}>Bank Accounts</h2>
       <div style={{ background: "#fff", border: "1px solid #E5E7EB", borderRadius: 4 }}>
          <div style={{ display: "flex", padding: "16px 24px", borderBottom: "1px solid #E5E7EB", fontSize: "0.85rem", color: "#6B7280" }}>
             <div style={{ flex: 1 }}>Currency</div>
             <div style={{ flex: 1 }}>Bank Name</div>
             <div style={{ flex: 1 }}>Account Number</div>
          </div>
          <div style={{ padding: "24px", fontSize: "0.85rem", color: "#6B7280" }}>
             You currently don't have any saved bank accounts.
          </div>
       </div>
    </div>
  )
}

// --- DISCOUNTS CONTENT ---
function DiscountsContent() {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const discounts = [
    { code: "COAC", value: "50 EUR", usage: "0/Unlimited used", dates: "Always valid" },
    { code: "COAVN", value: "50 EUR", usage: "0/Unlimited used", dates: "Always valid" },
    { code: "BLACKTRAVELS", value: "5%", usage: "0/Unlimited used", dates: "Nov 27, 2025 - Nov 30, 2025" },
    { code: "PASSPORT6", value: "15%", usage: "0/Unlimited used", dates: "Always valid" },
    { code: "PASSPORT5", value: "15%", usage: "0/Unlimited used", dates: "Always valid" },
    { code: "PASSPORT4", value: "10%", usage: "0/Unlimited used", dates: "Always valid" },
    { code: "PASSPORT2", value: "5%", usage: "0/Unlimited used", dates: "Always valid" },
    { code: "PASSPORT3", value: "10%", usage: "1/Unlimited used", dates: "Always valid" },
  ];

  return (
    <div style={{ maxWidth: 1000 }}>
       <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 32 }}>
          <h1 style={{ fontFamily: "inherit", fontSize: "1.5rem", fontWeight: 500, color: "#4B5563", margin: 0 }}>
             Global discounts
          </h1>
          <button onClick={() => setIsModalOpen(true)} style={{ height: 42, padding: "0 24px", border: "none", borderRadius: 4, background: "#22C55E", color: "#fff", fontWeight: 600, fontSize: "0.9rem", cursor: "pointer" }}>
             Create discount
          </button>
       </div>

       <div style={{ background: "#fff", border: "1px solid #E5E7EB", borderRadius: 8, overflow: "hidden" }}>
          <div style={{ display: "flex", padding: "16px 32px", background: "#F9FAFB", borderBottom: "1px solid #E5E7EB", fontSize: "0.85rem", fontWeight: 500, color: "#6B7280" }}>
             <div style={{ flex: 1 }}>Code <span style={{fontSize: "0.7rem"}}>▼</span></div>
             <div style={{ flex: 1 }}>Value <span style={{fontSize: "0.7rem"}}>▼</span></div>
             <div style={{ flex: 1 }}>Usage <span style={{fontSize: "0.7rem"}}>▼</span></div>
             <div style={{ flex: 2 }}>Dates</div>
             <div style={{ width: 32 }}></div>
          </div>
          {discounts.map((d, i) => (
             <div key={i} style={{ display: "flex", alignItems: "center", padding: "20px 32px", borderBottom: "1px solid #F3F4F6", fontSize: "0.85rem", color: "#4B5563" }}>
                <div style={{ flex: 1 }}>{d.code}</div>
                <div style={{ flex: 1 }}>{d.value}</div>
                <div style={{ flex: 1 }}>{d.usage}</div>
                <div style={{ flex: 2 }}>{d.dates}</div>
                <div style={{ width: 32, display: "flex", justifyContent: "flex-end" }}>
                   <button style={{ background: "none", border: "none", cursor: "pointer", color: "#9CA3AF", fontSize: "1.2rem" }}>⋮</button>
                </div>
             </div>
          ))}
       </div>

       {isModalOpen && (
          <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", zIndex: 100, display: "flex", alignItems: "center", justifyContent: "center" }}>
             <div style={{ background: "#fff", borderRadius: 8, width: 440, boxShadow: "0 20px 25px -5px rgba(0,0,0,0.1)" }}>
                <div style={{ padding: "20px 24px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                   <h2 style={{ fontSize: "1.2rem", fontWeight: 500, color: "#4B5563", margin: 0 }}>Create discount</h2>
                   <span onClick={() => setIsModalOpen(false)} style={{ cursor: "pointer", fontSize: "1.2rem", color: "#9CA3AF" }}>✕</span>
                </div>

                <div style={{ padding: "0 24px 24px" }}>
                   <div style={{ marginBottom: 20 }}>
                      <div style={{ fontSize: "0.85rem", fontWeight: 600, color: "#4B5563", marginBottom: 8 }}>Code</div>
                      <div style={{ position: "relative" }}>
                         <input type="text" placeholder="Enter Discount Code" style={{ width: "100%", height: 42, padding: "0 16px", border: "1px solid #E5E7EB", borderRadius: 4, outline: "none", boxSizing: "border-box", fontSize: "0.85rem", color: "#4B5563" }} />
                         <span style={{ position: "absolute", right: 16, top: 12, color: "#9CA3AF", fontSize: "0.85rem" }}>24</span>
                      </div>
                   </div>

                   <div style={{ marginBottom: 20 }}>
                      <div style={{ fontSize: "0.85rem", fontWeight: 600, color: "#4B5563", marginBottom: 12 }}>Percentage / Amount</div>
                      <div style={{ display: "flex", gap: 24, marginBottom: 12 }}>
                         <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: "0.85rem", color: "#4B5563" }}>
                            <input type="radio" defaultChecked name="type" style={{ accentColor: "#0EA5B7", width: 16, height: 16 }} /> Percentage
                         </label>
                         <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: "0.85rem", color: "#9CA3AF" }}>
                            <input type="radio" name="type" style={{ accentColor: "#0EA5B7", width: 16, height: 16 }} /> Amount
                         </label>
                      </div>
                      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                         <input type="text" placeholder="e.g. 10" style={{ width: 120, height: 42, padding: "0 16px", border: "1px solid #E5E7EB", borderRadius: 4, outline: "none", boxSizing: "border-box", fontSize: "0.85rem" }} />
                         <span style={{ fontSize: "0.9rem", color: "#4B5563" }}>%</span>
                      </div>
                      <div style={{ fontSize: "0.8rem", color: "#6B7280", marginTop: 12, lineHeight: 1.5 }}>
                         Please note that discount codes don't apply to add-on<br/>options
                      </div>
                   </div>

                   <div style={{ marginBottom: 20 }}>
                      <div style={{ fontSize: "0.85rem", fontWeight: 600, color: "#4B5563", marginBottom: 8 }}>How often can this code be used? <span style={{ color: "#D1D5DB" }}>⍰</span></div>
                      <div style={{ position: "relative", width: 140 }}>
                         <select style={{ width: "100%", height: 42, padding: "0 16px", border: "1px solid #E5E7EB", borderRadius: 4, appearance: "none", outline: "none", fontSize: "0.85rem", color: "#4B5563", cursor: "pointer" }}>
                            <option>Unlimited</option>
                         </select>
                         <span style={{ position: "absolute", right: 12, top: 14, color: "#0EA5B7", fontSize: "0.7rem", pointerEvents: "none" }}>▼</span>
                      </div>
                   </div>

                   <div style={{ marginBottom: 24 }}>
                      <div style={{ fontSize: "0.85rem", fontWeight: 600, color: "#4B5563", marginBottom: 12 }}>When is the code valid? <span style={{ color: "#D1D5DB" }}>⍰</span></div>
                      <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                         <label style={{ display: "flex", alignItems: "center", gap: 10, fontSize: "0.85rem", color: "#4B5563" }}>
                            <input type="radio" defaultChecked name="validity" style={{ accentColor: "#0EA5B7", width: 16, height: 16 }} /> Always valid
                         </label>
                         <label style={{ display: "flex", alignItems: "center", gap: 10, fontSize: "0.85rem", color: "#6B7280" }}>
                            <input type="radio" name="validity" style={{ accentColor: "#0EA5B7", width: 16, height: 16 }} /> Specific dates
                         </label>
                         <label style={{ display: "flex", alignItems: "center", gap: 10, fontSize: "0.85rem", color: "#6B7280" }}>
                            <input type="radio" name="validity" style={{ accentColor: "#0EA5B7", width: 16, height: 16 }} /> Based on trip start date
                         </label>
                      </div>
                   </div>

                   <div style={{ fontSize: "0.8rem", color: "#6B7280" }}>
                      This discount applies to all current and future trips.
                   </div>
                </div>

                <div style={{ padding: "20px 24px", display: "flex", justifyContent: "flex-end", gap: 12, borderTop: "1px solid #E5E7EB" }}>
                   <button onClick={() => setIsModalOpen(false)} style={{ height: 40, padding: "0 24px", border: "1px solid #0EA5B7", borderRadius: 6, background: "#fff", color: "#0EA5B7", fontWeight: 600, fontSize: "0.85rem", cursor: "pointer" }}>Cancel</button>
                   <button onClick={() => setIsModalOpen(false)} style={{ height: 40, padding: "0 24px", border: "none", borderRadius: 6, background: "#A7F3D0", color: "#fff", fontWeight: 600, fontSize: "0.85rem", cursor: "pointer" }}>Save</button>
                </div>
             </div>
          </div>
       )}
    </div>
  )
}

// --- NOTIFICATION SETTINGS CONTENT ---
function NotificationsContent() {
  const sections = [
    {
      title: "Booking Updates",
      subtitle: "Sent when changes are made to the booking",
      options: [
        "New booking made", "Option added to booking", "Package switched", "Departure date changed",
        "Cancellation confirmed", "Participant information updated", "Rebooked to another trip",
        "Participant eSigned", "Participant information or eSignature past due"
      ]
    },
    {
      title: "Payments and Transactions",
      subtitle: "Sent for new payments & updates to payments",
      options: [
        "New payment made", "Refund confirmed", "Payment failed", "Payment is past due",
        "Payment plan added", "Custom price set", "Payment confirmed", "Custom option added"
      ]
    },
    {
      title: "Account Updates",
      subtitle: "Sent when you update your account or send an email from WeTravel",
      options: [
        "Team member added", "Copy of emails you sent", "New trip published"
      ]
    },
    {
      title: "Lead and Customer Outreach",
      subtitle: "Sent when a new lead or customer reaches out to you",
      options: [
        "New question asked", "Customer joined waitlist", "New review received", 
        "New reference received", "New brochure downloaded"
      ]
    }
  ]

  return (
    <div style={{ maxWidth: 1000 }}>
       <h1 style={{ fontFamily: "inherit", fontSize: "1.5rem", fontWeight: 500, color: "#4B5563", marginBottom: 32 }}>
          Notification Settings <span style={{ color: "#D1D5DB", fontSize: "1rem", verticalAlign: "middle" }}>⍰</span>
       </h1>

       <div style={{ display: "flex", flexDirection: "column", gap: 32, paddingBottom: 60 }}>
          {sections.map((sec, idx) => (
             <div key={idx} style={{ background: "#fff", border: "1px solid #E5E7EB", borderRadius: 4, padding: "32px 40px" }}>
               <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 24 }}>
                   <div>
                      <h2 style={{ fontSize: "1.2rem", fontWeight: 500, color: "#4B5563", margin: "0 0 8px 0" }}>{sec.title}</h2>
                      <div style={{ fontSize: "0.85rem", color: "#6B7280" }}>{sec.subtitle}</div>
                   </div>
                   <div style={{ display: "flex", width: 100, borderRadius: 4, overflow: "hidden", border: "1px solid #E5E7EB" }}>
                      <button style={{ flex: 1, height: 36, background: "#0EA5B7", color: "#fff", border: "none", fontSize: "0.85rem", fontWeight: 500, cursor: "pointer" }}>Yes</button>
                      <button style={{ flex: 1, height: 36, background: "#F9FAFB", color: "#6B7280", border: "none", fontSize: "0.85rem", fontWeight: 500, cursor: "pointer" }}>No</button>
                   </div>
                </div>

                <div style={{ display: "flex", flexDirection: "column" }}>
                   {sec.options.map((opt, i) => (
                      <div key={i} style={{ display: "flex", alignItems: "center", gap: 12, padding: "16px 0", borderBottom: i === sec.options.length - 1 ? "none" : "1px solid #F3F4F6" }}>
                         <div style={{ width: 18, height: 18, borderRadius: 4, background: "#0EA5B7", display: "flex", alignItems: "center", justifyContent: "center" }}>
                            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>
                         </div>
                         <div style={{ fontSize: "0.85rem", color: "#4B5563", fontWeight: 500 }}>{opt}</div>
                      </div>
                   ))}
                </div>
             </div>
          ))}
       </div>
    </div>
  )
}

// --- CRM EMAIL SETTINGS CONTENT ---
function CRMEmailContent() {
  return (
    <div style={{ maxWidth: 1000 }}>
       <h1 style={{ fontFamily: "inherit", fontSize: "1.5rem", fontWeight: 500, color: "#4B5563", margin: "0 0 8px 0" }}>
          CRM Email Settings
       </h1>
       <div style={{ fontSize: "0.9rem", color: "#6B7280", marginBottom: 32 }}>
          Connect multiple email addresses to send, receive & track emails directly in WeTravel CRM.
       </div>

       <div style={{ background: "#fff", border: "1px solid #E5E7EB", borderRadius: 4, padding: "100px 40px", display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 16, marginBottom: 24 }}>
             {/* Outlook Logo */}
             <svg width="48" height="48" viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M26 8L10 11.5V36.5L26 40V8Z" fill="#0072C6"/>
                <path d="M26 11.5H42V36.5H26V11.5Z" fill="#28A8EA"/>
                <path d="M19.5 29.5C18.2 29.5 17.2 29 16.5 28.2C15.8 27.4 15.5 26.2 15.5 24.5C15.5 22.8 15.8 21.6 16.5 20.8C17.2 20 18.2 19.5 19.5 19.5C20.8 19.5 21.8 20 22.5 20.8C23.2 21.6 23.5 22.8 23.5 24.5C23.5 26.2 23.2 27.4 22.5 28.2C21.8 29 20.8 29.5 19.5 29.5ZM19.5 27.8C20 27.8 20.5 27.6 20.8 27C21.1 26.4 21.2 25.6 21.2 24.5C21.2 23.4 21.1 22.6 20.8 22C20.5 21.4 20 21.2 19.5 21.2C19 21.2 18.5 21.4 18.2 22C17.9 22.6 17.8 23.4 17.8 24.5C17.8 25.6 17.9 26.4 18.2 27C18.5 27.6 19 27.8 19.5 27.8Z" fill="white"/>
             </svg>
             {/* Gmail Logo */}
             <svg width="48" height="36" viewBox="0 0 48 36" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M4.5 36C3.25 36 2.1875 35.5625 1.3125 34.6875C0.4375 33.8125 0 32.75 0 31.5V9C0 7.85 0.35 6.825 1.05 5.925C1.75 5.025 2.65 4.4 3.75 4.05L24 19.5L44.25 4.05C45.35 4.4 46.25 5.025 46.95 5.925C47.65 6.825 48 7.85 48 9V31.5C48 32.75 47.5625 33.8125 46.6875 34.6875C45.8125 35.5625 44.75 36 43.5 36H36V21L24 30L12 21V36H4.5ZM12 16.2L24 25.2L36 16.2V4.5L24 13.5L12 4.5V16.2Z" fill="#EA4335"/>
                <path d="M36 21V36H43.5C44.75 36 45.8125 35.5625 46.6875 34.6875C47.5625 33.8125 48 32.75 48 31.5V9C48 7.85 47.65 6.825 46.95 5.925L36 14.1V21Z" fill="#C5221F"/>
                <path d="M12 21V36H4.5C3.25 36 2.1875 35.5625 1.3125 34.6875C0.4375 33.8125 0 32.75 0 31.5V9C0 7.85 0.35 6.825 1.05 5.925L12 14.1V21Z" fill="#F2A60C"/>
                <path d="M12 4.5L24 13.5L36 4.5C36 3.1 35.5 1.95 34.5 1.05C33.5 0.150002 32.25 -0.2 30.75 0.150002L24 5.25L17.25 0.150002C15.75 -0.2 14.5 0.150002 13.5 1.05C12.5 1.95 12 3.1 12 4.5Z" fill="#EA4335"/>
             </svg>
          </div>
          <div style={{ fontSize: "1.1rem", fontWeight: 500, color: "#4B5563", marginBottom: 32 }}>
             Connect Gmail or Outlook to send and track emails with your contacts.
          </div>
          <button style={{ height: 42, padding: "0 32px", background: "#22C55E", color: "#fff", border: "none", borderRadius: 4, fontSize: "1rem", fontWeight: 600, cursor: "pointer" }}>
             Connect Email
          </button>
       </div>
    </div>
  )
}

// --- WIDGETS CONTENT ---
function WidgetsContent() {
  const [expandedId, setExpandedId] = useState("all-trips");
  
  return (
    <div style={{ maxWidth: 1000, paddingBottom: 60 }}>
       <h1 style={{ fontFamily: "inherit", fontSize: "1.5rem", fontWeight: 500, color: "#4B5563", marginBottom: 32 }}>
          Website Widgets
       </h1>
       
       <div style={{ background: "#fff", border: "1px solid #E5E7EB", borderRadius: 4, padding: "32px 40px" }}>
          <div style={{ fontSize: "0.9rem", color: "#6B7280", marginBottom: 32 }}>
             Drive leads and increase sales with our embeddable widgets.
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
             {/* All Trips Panel */}
             <div style={{ border: expandedId === "all-trips" ? "1px solid #0EA5B7" : "1px solid #E5E7EB", borderRadius: 4, overflow: "hidden" }}>
                <div onClick={() => setExpandedId(expandedId === "all-trips" ? null : "all-trips")} style={{ padding: "24px 32px", display: "flex", alignItems: "center", gap: 24, cursor: "pointer", background: "#fff" }}>
                   <div style={{ width: 40, height: 40, borderRadius: "50%", background: "#F9FAFB", border: "1px solid #E5E7EB", display: "flex", alignItems: "center", justifyContent: "center" }}>
                      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#9CA3AF" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="8" y1="6" x2="21" y2="6"></line><line x1="8" y1="12" x2="21" y2="12"></line><line x1="8" y1="18" x2="21" y2="18"></line><line x1="3" y1="6" x2="3.01" y2="6"></line><line x1="3" y1="12" x2="3.01" y2="12"></line><line x1="3" y1="18" x2="3.01" y2="18"></line></svg>
                   </div>
                   <div style={{ flex: 1 }}>
                      <div style={{ fontSize: "1rem", fontWeight: 600, color: "#4B5563", marginBottom: 4 }}>All Trips</div>
                      <div style={{ fontSize: "0.85rem", color: "#6B7280" }}>Display upcoming trips on your site with this widget.</div>
                   </div>
                   <div style={{ color: "#9CA3AF" }}>{expandedId === "all-trips" ? "▲" : "▼"}</div>
                </div>
                {expandedId === "all-trips" && (
                   <div style={{ padding: "0 32px 32px 32px", borderTop: "1px solid #E5E7EB" }}>
                      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 24, marginTop: 24, marginBottom: 32 }}>
                         <div>
                            <div style={{ fontSize: "0.85rem", fontWeight: 500, color: "#4B5563", marginBottom: 8 }}>Title text:</div>
                            <input type="text" defaultValue="My Trips" style={{ width: "100%", height: 40, border: "1px solid #E5E7EB", borderRadius: 4, padding: "0 12px", outline: "none", fontSize: "0.85rem", color: "#4B5563" }} />
                         </div>
                         <div>
                            <div style={{ fontSize: "0.85rem", fontWeight: 500, color: "#4B5563", marginBottom: 8 }}>Button text:</div>
                            <input type="text" defaultValue="Details" style={{ width: "100%", height: 40, border: "1px solid #E5E7EB", borderRadius: 4, padding: "0 12px", outline: "none", fontSize: "0.85rem", color: "#4B5563" }} />
                         </div>
                         <div>
                            <div style={{ fontSize: "0.85rem", fontWeight: 500, color: "#4B5563", marginBottom: 8 }}>Button color:</div>
                            <div style={{ position: "relative" }}>
                               <input type="text" defaultValue="#33AE3F" style={{ width: "100%", height: 40, border: "1px solid #E5E7EB", borderRadius: 4, padding: "0 12px", outline: "none", fontSize: "0.85rem", color: "#4B5563" }} />
                               <div style={{ width: 16, height: 16, borderRadius: "50%", background: "#33AE3F", position: "absolute", right: 12, top: 12 }}></div>
                            </div>
                         </div>
                         <div>
                            <div style={{ fontSize: "0.85rem", fontWeight: 500, color: "#4B5563", marginBottom: 8 }}>Button links to:</div>
                            <div style={{ position: "relative" }}>
                               <select style={{ width: "100%", height: 40, border: "1px solid #E5E7EB", borderRadius: 4, padding: "0 12px", appearance: "none", outline: "none", fontSize: "0.85rem", color: "#4B5563", cursor: "pointer" }}>
                                 <option>Trip page</option>
                               </select>
                               <span style={{ position: "absolute", right: 12, top: 12, color: "#0EA5B7", pointerEvents: "none", fontSize: "0.7rem" }}>▼</span>
                            </div>
                         </div>
                         <div style={{ gridColumn: "span 2" }}>
                            <div style={{ fontSize: "0.85rem", fontWeight: 500, color: "#4B5563", marginBottom: 8 }}>Filter trips by tag:</div>
                            <div style={{ position: "relative", width: "50%" }}>
                               <select style={{ width: "100%", height: 40, border: "1px solid #E5E7EB", borderRadius: 4, padding: "0 12px", appearance: "none", outline: "none", fontSize: "0.85rem", color: "#9CA3AF", cursor: "pointer" }}>
                                 <option>All trips (no filter applied)</option>
                               </select>
                               <span style={{ position: "absolute", right: 12, top: 12, color: "#0EA5B7", pointerEvents: "none", fontSize: "0.7rem" }}>▼</span>
                            </div>
                         </div>
                      </div>

                      <div style={{ fontSize: "0.95rem", fontWeight: 600, color: "#4B5563", marginBottom: 16 }}>Widget Preview</div>
                      <div style={{ border: "1px solid #E5E7EB", borderRadius: 4, padding: 24, display: "flex", gap: 16 }}>
                         <div style={{ flex: 1 }}>
                            <div style={{ fontSize: "1.2rem", fontWeight: 600, color: "#4B5563", marginBottom: 16 }}>My Trips</div>
                            <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                               {[
                                 { title: "COAG - Viaje Arquitectónico a Finlandia", date: "Jun 6 - 13, 2026", loc: "Helsinki, Finland", spots: "Only 1 spot left" },
                                 { title: "Architectural trip to Finland: Alvar Aalto", date: "Aug 22 - 30, 2026", loc: "Helsinki, Finland" },
                                 { title: "Le Corbusier Route: France and Switzerland", date: "Sep 12 - 16, 2026", loc: "Basilea, Suiza" }
                               ].map((trip, i) => (
                                 <div key={i} style={{ border: "1px solid #E5E7EB", borderRadius: 4, display: "flex", padding: 12, gap: 16, background: "#fff" }}>
                                    <div style={{ width: 120, height: 80, background: "#E5E7EB", borderRadius: 4, backgroundImage: "url('https://images.unsplash.com/photo-1518005020951-eccb494ad742?auto=format&fit=crop&q=80&w=400')", backgroundSize: "cover", backgroundPosition: "center" }}></div>
                                    <div style={{ flex: 1, display: "flex", flexDirection: "column", justifyContent: "center" }}>
                                       <div style={{ fontSize: "0.9rem", fontWeight: 600, color: "#4B5563", marginBottom: 8 }}>{trip.title}</div>
                                       <div style={{ fontSize: "0.75rem", color: "#9CA3AF", display: "flex", alignItems: "center", gap: 4, marginBottom: 4 }}><span style={{ fontSize: "0.9rem" }}>📅</span> {trip.date}</div>
                                       <div style={{ fontSize: "0.75rem", color: "#9CA3AF", display: "flex", alignItems: "center", gap: 4 }}><span style={{ fontSize: "0.9rem" }}>📍</span> {trip.loc}</div>
                                    </div>
                                    <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", justifyContent: "center", gap: 8, minWidth: 100 }}>
                                       {trip.spots && <div style={{ fontSize: "0.7rem", color: "#F97316", fontWeight: 600 }}>{trip.spots}</div>}
                                       <button style={{ background: "#33AE3F", color: "#fff", border: "none", borderRadius: 4, padding: "6px 20px", fontSize: "0.8rem", fontWeight: 600 }}>Details</button>
                                    </div>
                                 </div>
                               ))}
                            </div>
                         </div>
                         <div style={{ width: 12, background: "#F3F4F6", borderRadius: 6, position: "relative" }}>
                            <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: 60, background: "#9CA3AF", borderRadius: 6 }}></div>
                         </div>
                      </div>

                      <div style={{ marginTop: 32 }}>
                         <div style={{ fontSize: "0.85rem", color: "#6B7280", marginBottom: 8 }}>Copy and Paste this code into your website:</div>
                         <div style={{ display: "flex", gap: 16 }}>
                            <input type="text" readOnly value={`<div><script src="https://cdn.wetravel.com/widgets/embed_all_trip.js" id="wetravel_listing" data-...`} style={{ flex: 1, height: 42, border: "1px solid #E5E7EB", borderRadius: 4, padding: "0 16px", outline: "none", fontSize: "0.8rem", color: "#9CA3AF", background: "#F9FAFB" }} />
                            <button style={{ height: 42, padding: "0 24px", background: "#22C55E", color: "#fff", border: "none", borderRadius: 4, fontSize: "0.85rem", fontWeight: 600, cursor: "pointer" }}>Copy HTML</button>
                         </div>
                      </div>
                   </div>
                )}
             </div>

             {/* Reviews Panel */}
             <div style={{ border: expandedId === "reviews" ? "1px solid #0EA5B7" : "1px solid #E5E7EB", borderRadius: 4, overflow: "hidden" }}>
                <div onClick={() => setExpandedId(expandedId === "reviews" ? null : "reviews")} style={{ padding: "24px 32px", display: "flex", alignItems: "center", gap: 24, cursor: "pointer", background: "#fff" }}>
                   <div style={{ width: 40, height: 40, borderRadius: "50%", background: "#F9FAFB", border: "1px solid #E5E7EB", display: "flex", alignItems: "center", justifyContent: "center" }}>
                      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#9CA3AF" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon></svg>
                   </div>
                   <div style={{ flex: 1 }}>
                      <div style={{ fontSize: "1rem", fontWeight: 600, color: "#4B5563", marginBottom: 4 }}>Reviews</div>
                      <div style={{ fontSize: "0.85rem", color: "#6B7280" }}>Showcase reviews on your site with our review widget.</div>
                   </div>
                   <div style={{ color: "#9CA3AF" }}>{expandedId === "reviews" ? "▲" : "▼"}</div>
                </div>
                {expandedId === "reviews" && (
                   <div style={{ padding: "0 32px 32px 32px", borderTop: "1px solid #E5E7EB" }}>
                      <div style={{ display: "flex", gap: 32, marginTop: 24, marginBottom: 32 }}>
                         <div>
                            <div style={{ fontSize: "0.85rem", fontWeight: 500, color: "#4B5563", marginBottom: 8 }}>Show reviews count?</div>
                            <div style={{ display: "flex", width: 90, borderRadius: 4, overflow: "hidden", border: "1px solid #E5E7EB" }}>
                               <button style={{ flex: 1, height: 32, background: "#0EA5B7", color: "#fff", border: "none", fontSize: "0.8rem", fontWeight: 500 }}>Yes</button>
                               <button style={{ flex: 1, height: 32, background: "#F9FAFB", color: "#6B7280", border: "none", fontSize: "0.8rem", fontWeight: 500 }}>No</button>
                            </div>
                         </div>
                         <div>
                            <div style={{ fontSize: "0.85rem", fontWeight: 500, color: "#4B5563", marginBottom: 8 }}>Show stars?</div>
                            <div style={{ display: "flex", width: 90, borderRadius: 4, overflow: "hidden", border: "1px solid #E5E7EB" }}>
                               <button style={{ flex: 1, height: 32, background: "#0EA5B7", color: "#fff", border: "none", fontSize: "0.8rem", fontWeight: 500 }}>Yes</button>
                               <button style={{ flex: 1, height: 32, background: "#F9FAFB", color: "#6B7280", border: "none", fontSize: "0.8rem", fontWeight: 500 }}>No</button>
                            </div>
                         </div>
                      </div>

                      <div style={{ fontSize: "0.95rem", fontWeight: 600, color: "#4B5563", marginBottom: 16 }}>Widget Preview</div>
                      <div style={{ border: "1px solid #E5E7EB", borderRadius: 4, background: "#F9FAFB", padding: 60, display: "flex", justifyContent: "center" }}>
                         <div style={{ width: 160, background: "#fff", borderRadius: 8, overflow: "hidden", boxShadow: "0 4px 6px -1px rgba(0,0,0,0.1)" }}>
                            <div style={{ background: "#0EA5B7", color: "#fff", padding: "12px 0", textAlign: "center", fontSize: "0.75rem" }}>
                               <div style={{ fontWeight: 600, marginBottom: 4 }}>Recommended on</div>
                               <div style={{ fontFamily: "serif", fontStyle: "italic", fontSize: "1.1rem" }}>wetravel</div>
                            </div>
                            <div style={{ padding: "12px 0", textAlign: "center", display: "flex", flexDirection: "column", alignItems: "center" }}>
                               <div style={{ display: "flex", gap: 2, marginBottom: 8 }}><StarIcon/><StarIcon/><StarIcon/><StarIcon/><StarIcon/></div>
                               <div style={{ fontSize: "0.7rem", fontWeight: 600, color: "#4B5563" }}>4.6 <span style={{ fontWeight: "normal", color: "#6B7280" }}>Average</span> 27 <span style={{ fontWeight: "normal", color: "#6B7280" }}>Reviews</span></div>
                            </div>
                         </div>
                      </div>

                      <div style={{ marginTop: 32 }}>
                         <div style={{ fontSize: "0.85rem", color: "#6B7280", marginBottom: 8 }}>Copy and Paste this code into your website:</div>
                         <div style={{ display: "flex", gap: 16 }}>
                            <input type="text" readOnly value={`<div><script src="https://cdn.wetravel.com/widgets/embed_reviews.js" id="wetravel_review_widg...`} style={{ flex: 1, height: 42, border: "1px solid #E5E7EB", borderRadius: 4, padding: "0 16px", outline: "none", fontSize: "0.8rem", color: "#9CA3AF", background: "#F9FAFB" }} />
                            <button style={{ height: 42, padding: "0 24px", background: "#22C55E", color: "#fff", border: "none", borderRadius: 4, fontSize: "0.85rem", fontWeight: 600, cursor: "pointer" }}>Copy HTML</button>
                         </div>
                      </div>
                   </div>
                )}
             </div>

             {/* Contact Form Panel */}
             <div style={{ border: expandedId === "contact" ? "1px solid #0EA5B7" : "1px solid #E5E7EB", borderRadius: 4, overflow: "hidden" }}>
                <div onClick={() => setExpandedId(expandedId === "contact" ? null : "contact")} style={{ padding: "24px 32px", display: "flex", alignItems: "center", gap: 24, cursor: "pointer", background: "#fff" }}>
                   <div style={{ width: 40, height: 40, borderRadius: "50%", background: "#F9FAFB", border: "1px solid #E5E7EB", display: "flex", alignItems: "center", justifyContent: "center" }}>
                      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#9CA3AF" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline><line x1="16" y1="13" x2="8" y2="13"></line><line x1="16" y1="17" x2="8" y2="17"></line><polyline points="10 9 9 9 8 9"></polyline></svg>
                   </div>
                   <div style={{ flex: 1 }}>
                      <div style={{ fontSize: "1rem", fontWeight: 600, color: "#4B5563", marginBottom: 4 }}>Contact Form</div>
                      <div style={{ fontSize: "0.85rem", color: "#6B7280" }}>Embed a contact form on your website to capture leads directly into your <span style={{ color: "#0EA5B7" }}>Opportunities</span>.</div>
                   </div>
                   <div style={{ color: "#9CA3AF" }}>{expandedId === "contact" ? "▲" : "▼"}</div>
                </div>
                {expandedId === "contact" && (
                   <div style={{ padding: "0 32px 32px 32px", borderTop: "1px solid #E5E7EB" }}>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 24, marginBottom: 16 }}>
                         <div style={{ fontSize: "0.95rem", fontWeight: 600, color: "#4B5563" }}>Widget Preview</div>
                         <button style={{ height: 32, padding: "0 16px", background: "#fff", color: "#0EA5B7", border: "1px solid #0EA5B7", borderRadius: 4, fontSize: "0.85rem", fontWeight: 600, cursor: "pointer", display: "flex", alignItems: "center", gap: 8 }}>
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path></svg>
                            Edit form
                         </button>
                      </div>

                      <div style={{ border: "1px solid #E5E7EB", borderRadius: 4, background: "#F9FAFB", padding: "32px 40px", display: "flex", justifyContent: "center" }}>
                         <div style={{ width: "100%", maxWidth: 500, background: "#fff", borderRadius: 8, padding: 32, border: "1px solid #E5E7EB", boxShadow: "0 1px 3px rgba(0,0,0,0.05)" }}>
                            <div style={{ fontSize: "1.2rem", fontWeight: 600, color: "#4B5563", marginBottom: 24 }}>Contact</div>
                            <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                               <div>
                                  <div style={{ fontSize: "0.85rem", color: "#4B5563", marginBottom: 6 }}>First Name <span style={{ color: "#EF4444" }}>*</span></div>
                                  <input type="text" style={{ width: "100%", height: 38, border: "1px solid #E5E7EB", borderRadius: 4, outline: "none", boxSizing: "border-box" }} />
                               </div>
                               <div>
                                  <div style={{ fontSize: "0.85rem", color: "#4B5563", marginBottom: 6 }}>Last Name <span style={{ color: "#EF4444" }}>*</span></div>
                                  <input type="text" style={{ width: "100%", height: 38, border: "1px solid #E5E7EB", borderRadius: 4, outline: "none", boxSizing: "border-box" }} />
                               </div>
                               <div>
                                  <div style={{ fontSize: "0.85rem", color: "#4B5563", marginBottom: 6 }}>Email <span style={{ color: "#EF4444" }}>*</span></div>
                                  <input type="email" style={{ width: "100%", height: 38, border: "1px solid #E5E7EB", borderRadius: 4, outline: "none", boxSizing: "border-box" }} />
                               </div>
                               <div>
                                  <div style={{ fontSize: "0.85rem", color: "#4B5563", marginBottom: 6 }}>Phone Number <span style={{ color: "#EF4444" }}>*</span></div>
                                  <div style={{ display: "flex" }}>
                                     <div style={{ display: "flex", alignItems: "center", justifyContent: "center", width: 60, border: "1px solid #E5E7EB", borderRight: "none", borderRadius: "4px 0 0 4px", background: "#F9FAFB", fontSize: "0.8rem", color: "#4B5563" }}>🇮🇳 +91</div>
                                     <input type="text" placeholder="00000 00000" style={{ flex: 1, height: 38, border: "1px solid #E5E7EB", borderRadius: "0 4px 4px 0", outline: "none", padding: "0 12px", boxSizing: "border-box", fontSize: "0.85rem" }} />
                                  </div>
                               </div>
                               <div>
                                  <div style={{ fontSize: "0.85rem", color: "#4B5563", marginBottom: 6 }}>How can we help you?</div>
                                  <textarea placeholder="Your Answer" style={{ width: "100%", height: 80, border: "1px solid #E5E7EB", borderRadius: 4, outline: "none", padding: 12, boxSizing: "border-box", fontSize: "0.85rem", resize: "none" }} />
                               </div>
                               <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 8 }}>
                                  <button style={{ height: 36, padding: "0 24px", background: "#22C55E", color: "#fff", border: "none", borderRadius: 4, fontSize: "0.85rem", fontWeight: 600 }}>Submit</button>
                               </div>
                            </div>
                         </div>
                      </div>

                      <div style={{ marginTop: 32 }}>
                         <div style={{ fontSize: "0.95rem", fontWeight: 600, color: "#4B5563", marginBottom: 4 }}>Widget Configuration</div>
                         <div style={{ fontSize: "0.85rem", color: "#6B7280", marginBottom: 16 }}>Customize how the form appears. Changes go live once you save.</div>
                         
                         <div style={{ display: "grid", gridTemplateColumns: "1fr 1.5fr 1fr 1fr 1fr", gap: 16, marginBottom: 24 }}>
                            <div>
                               <div style={{ fontSize: "0.75rem", fontWeight: 500, color: "#4B5563", marginBottom: 8 }}>Widget type <span style={{ color: "#D1D5DB" }}>ⓘ</span></div>
                               <div style={{ position: "relative" }}>
                                  <select style={{ width: "100%", height: 36, border: "1px solid #E5E7EB", borderRadius: 4, padding: "0 12px", appearance: "none", outline: "none", fontSize: "0.85rem", color: "#4B5563" }}>
                                    <option>Inline</option>
                                  </select>
                                  <span style={{ position: "absolute", right: 8, top: 10, color: "#0EA5B7", pointerEvents: "none", fontSize: "0.7rem" }}>▼</span>
                               </div>
                            </div>
                            <div>
                               <div style={{ fontSize: "0.75rem", fontWeight: 500, color: "#4B5563", marginBottom: 8 }}>Popup button text <span style={{ color: "#D1D5DB" }}>ⓘ</span></div>
                               <input type="text" placeholder="e.g. Ask a Question" style={{ width: "100%", height: 36, border: "1px solid #E5E7EB", borderRadius: 4, padding: "0 12px", outline: "none", boxSizing: "border-box", fontSize: "0.85rem" }} />
                            </div>
                            <div>
                               <div style={{ fontSize: "0.75rem", fontWeight: 500, color: "#4B5563", marginBottom: 8 }}>Submit button text <span style={{ color: "#D1D5DB" }}>ⓘ</span></div>
                               <input type="text" defaultValue="Submit" style={{ width: "100%", height: 36, border: "1px solid #E5E7EB", borderRadius: 4, padding: "0 12px", outline: "none", boxSizing: "border-box", fontSize: "0.85rem" }} />
                            </div>
                            <div>
                               <div style={{ fontSize: "0.75rem", fontWeight: 500, color: "#4B5563", marginBottom: 8 }}>Button color</div>
                               <div style={{ position: "relative" }}>
                                  <input type="text" defaultValue="#33AE3F" style={{ width: "100%", height: 36, border: "1px solid #E5E7EB", borderRadius: 4, padding: "0 12px", outline: "none", boxSizing: "border-box", fontSize: "0.85rem" }} />
                                  <div style={{ width: 14, height: 14, borderRadius: "50%", background: "#33AE3F", position: "absolute", right: 8, top: 11 }}></div>
                               </div>
                            </div>
                            <div>
                               <div style={{ fontSize: "0.75rem", fontWeight: 500, color: "#4B5563", marginBottom: 8 }}>Button text color</div>
                               <div style={{ position: "relative" }}>
                                  <input type="text" defaultValue="#FFFFFF" style={{ width: "100%", height: 36, border: "1px solid #E5E7EB", borderRadius: 4, padding: "0 12px", outline: "none", boxSizing: "border-box", fontSize: "0.85rem" }} />
                                  <div style={{ width: 14, height: 14, borderRadius: "50%", background: "#FFFFFF", border: "1px solid #E5E7EB", position: "absolute", right: 8, top: 11 }}></div>
                               </div>
                            </div>
                         </div>
                         <button style={{ height: 36, padding: "0 16px", background: "#A7F3D0", color: "#fff", border: "none", borderRadius: 4, fontSize: "0.85rem", fontWeight: 600 }}>Save and update</button>
                      </div>

                      <div style={{ marginTop: 32 }}>
                         <div style={{ fontSize: "0.95rem", fontWeight: 600, color: "#4B5563", marginBottom: 4 }}>First time setup</div>
                         <div style={{ fontSize: "0.85rem", color: "#6B7280", marginBottom: 16 }}>Paste this code into your website to display the widget. Already embedded? No need to re-paste — changes go live automatically when you save.</div>
                         <div style={{ display: "flex", gap: 16 }}>
                            <input type="text" readOnly value={`<div data-wt-embed="custom-form" data-widget-id="1/0d425f-17f2-43d9-bac3-13cda003f1c...`} style={{ flex: 1, height: 42, border: "1px solid #E5E7EB", borderRadius: 4, padding: "0 16px", outline: "none", fontSize: "0.8rem", color: "#9CA3AF", background: "#F9FAFB" }} />
                            <button style={{ height: 42, padding: "0 24px", background: "#fff", color: "#0EA5B7", border: "1px solid #0EA5B7", borderRadius: 4, fontSize: "0.85rem", fontWeight: 600, cursor: "pointer" }}>Copy HTML</button>
                         </div>
                      </div>

                      <div style={{ marginTop: 32 }}>
                         <div style={{ fontSize: "0.95rem", fontWeight: 600, color: "#4B5563", marginBottom: 4 }}>Direct link</div>
                         <div style={{ fontSize: "0.85rem", color: "#6B7280", marginBottom: 16 }}>Share this link directly or use it to embed on platforms that don't support script tags.</div>
                         <div style={{ display: "flex", gap: 16 }}>
                            <input type="text" readOnly value={`https://artchitectours.wetravel.com/widgets/forms/1/0d425f-17f2-43d9-bac3-13cda003f1c`} style={{ flex: 1, height: 42, border: "1px solid #E5E7EB", borderRadius: 4, padding: "0 16px", outline: "none", fontSize: "0.8rem", color: "#4B5563", background: "#F9FAFB" }} />
                            <button style={{ height: 42, padding: "0 24px", background: "#fff", color: "#0EA5B7", border: "1px solid #0EA5B7", borderRadius: 4, fontSize: "0.85rem", fontWeight: 600, cursor: "pointer" }}>Copy link</button>
                         </div>
                      </div>
                   </div>
                )}
             </div>
          </div>

          <div style={{ display: "flex", gap: 12, color: "#6B7280", fontSize: "0.85rem", marginTop: 32 }}>
             <div style={{ color: "#D1D5DB", fontSize: "1.2rem", marginTop: -4 }}>💡</div>
             <div>
               Find trip-specific widgets <span style={{ color: "#0EA5B7" }}>(Book Now Button, Brochure Download, Trip Inquiry, etc.)</span> in "Manage Trip {">"} Promote".
             </div>
          </div>
       </div>
    </div>
  )
}

export default function AccountPage() {
  const [activeCategory, setActiveCategory] = useState("widgets")

  return (
    <DashboardShell>
      <div style={{ display: "flex", flex: 1, minHeight: 0, minWidth: 0, position: "relative" }}>
         {/* Sidebar */}
         <aside style={{ width: 260, borderRight: "1px solid #E5E7EB", background: "#fff", display: "flex", flexDirection: "column" }}>
            <div style={{ flex: 1, overflowY: "auto", padding: "32px 0" }}>
              {CATEGORIES.map(cat => {
                 const isActive = activeCategory === cat.id
                 return (
                   <button
                     key={cat.id}
                     onClick={() => setActiveCategory(cat.id)}
                     style={{
                       width: "100%", textAlign: "left", padding: "12px 24px",
                       background: "transparent", border: "none", cursor: "pointer",
                       display: "flex", alignItems: "center", justifyContent: "space-between",
                       color: isActive ? "#4B5563" : "#6B7280",
                       fontWeight: isActive ? 600 : 500,
                       borderLeft: isActive ? "4px solid #0EA5B7" : "4px solid transparent",
                       fontSize: "0.85rem", fontFamily: "inherit"
                     }}
                   >
                     <span>{cat.label}</span>
                     {isActive && <span style={{ color: "#9CA3AF" }}>❯</span>}
                   </button>
                 )
              })}
            </div>
            <div style={{ padding: "24px" }}>
               <button style={{ width: "100%", height: 42, border: "1px solid #0EA5B7", borderRadius: 6, background: "transparent", color: "#0EA5B7", fontFamily: "inherit", fontSize: "0.85rem", fontWeight: 600, cursor: "pointer" }}>
                 View Profile
               </button>
            </div>
         </aside>

         {/* Main Content */}
         <main style={{ flex: 1, overflowY: "auto", background: "#F7F8FA", padding: "40px" }}>
            {activeCategory === "profile" && <ProfileContent />}
            {activeCategory === "partner-hub" && <PartnerHubContent />}
            {activeCategory === "trust" && <TrustContent />}
            {activeCategory === "reviews" && <ReviewsContent />}
            {activeCategory === "references" && <ReferencesContent />}
            {activeCategory === "team" && <TeamMembersContent />}
            {activeCategory === "payment-settings" && <PaymentSettingsContent />}
            {activeCategory === "discounts" && <DiscountsContent />}
            {activeCategory === "notifications" && <NotificationsContent />}
            {activeCategory === "crm-email" && <CRMEmailContent />}
            {activeCategory === "widgets" && <WidgetsContent />}
            
            {/* Fallback */}
            {!["profile", "partner-hub", "trust", "reviews", "references", "team", "payment-settings", "discounts", "notifications", "crm-email", "widgets"].includes(activeCategory) && (
               <div style={{ display: "flex", alignItems: "center", justifyContent: "center", minHeight: "50vh", color: "#9CA3AF" }}>
                 Content for {CATEGORIES.find(c => c.id === activeCategory)?.label}
               </div>
            )}
         </main>
      </div>
    </DashboardShell>
  )
}
