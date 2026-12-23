// Contact profile (23/12): the guest-profile fields the old WeTravel kept —
// structured address, identity, interests, emergency contact, relatives and
// past trips — editable on the CRM contact. Trips booked on the platform are
// listed read-only next to the ones staff register by hand.
import { useEffect, useState } from "react"
import { Trash2, Plus } from "lucide-react"
import { crmApi } from "../../lib/api"
import DateInput from "../DateInput"
import { formatDate } from "../../utils/dates"

const input = { width: "100%", height: 38, padding: "0 10px", border: "1px solid #E5E7EB", borderRadius: 6, boxSizing: "border-box", fontFamily: "inherit", fontSize: "0.85rem", color: "#374151", background: "#fff", outline: "none" }
const label = { display: "block", fontSize: "0.78rem", fontWeight: 600, color: "#4B5563", marginBottom: 4 }
const card = { background: "#fff", border: "1px solid #E5E7EB", borderRadius: 10, padding: 20, marginBottom: 20 }
const h3 = { margin: "0 0 14px", fontSize: "0.95rem", fontWeight: 600, color: "#374151" }
const btn = (primary) => ({ height: 36, padding: "0 16px", borderRadius: 6, fontFamily: "inherit", fontSize: "0.82rem", fontWeight: 600, cursor: "pointer", border: primary ? "none" : "1px solid #2563EB", background: primary ? "#22C55E" : "#fff", color: primary ? "#fff" : "#2563EB" })

const PROFILE_KEYS = [
  "address_street", "address_number", "address_floor", "postal_code", "city", "province", "country",
  "nationality", "date_of_birth", "passport_number", "vat_number", "preferred_language", "dietary_requirements",
  "emergency_contact_name", "emergency_contact_phone", "emergency_contact_relationship",
]
const SUGGESTED_INTERESTS = ["Tours", "Trips", "Student Trips", "Custom Itineraries", "Corporate Journeys", "Architecture", "Art & Design", "Gastronomy"]
const RELATIONSHIPS = ["Spouse / partner", "Child", "Parent", "Sibling", "Friend", "Colleague", "Other"]

const fromContact = (c) => {
  const f = {}
  PROFILE_KEYS.forEach(k => { f[k] = c?.[k] ?? "" })
  f.interests = Array.isArray(c?.interests) ? c.interests : []
  return f
}

function Field({ k, text, form, set, type, wide, placeholder }) {
  return (
    <div style={wide ? { gridColumn: "1 / -1" } : undefined}>
      <label style={label} htmlFor={`cp-${k}`}>{text}</label>
      {type === "date"
        ? <DateInput id={`cp-${k}`} value={form[k] || ""} onChange={e => set(k, e.target.value)} style={input} />
        : <input id={`cp-${k}`} value={form[k] || ""} placeholder={placeholder} onChange={e => set(k, e.target.value)} style={input} />}
    </div>
  )
}

export default function ContactProfilePanel({ contact, notify, onSaved }) {
  const [form, setForm] = useState(() => fromContact(contact))
  const [interestDraft, setInterestDraft] = useState("")
  const [saving, setSaving] = useState(false)
  const [relatives, setRelatives] = useState([])
  const [pastTrips, setPastTrips] = useState([])
  const [relDraft, setRelDraft] = useState(null)
  const [tripDraft, setTripDraft] = useState(null)

  useEffect(() => { setForm(fromContact(contact)) }, [contact?.id]) // eslint-disable-line react-hooks/exhaustive-deps
  const loadLists = () => {
    if (!contact?.id) return
    crmApi.listRelatives(contact.id).then(r => setRelatives(Array.isArray(r) ? r : [])).catch(() => {})
    crmApi.listPastTrips(contact.id).then(r => setPastTrips(Array.isArray(r) ? r : [])).catch(() => {})
  }
  useEffect(loadLists, [contact?.id]) // eslint-disable-line react-hooks/exhaustive-deps

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }))
  const addInterest = (raw) => {
    const v = (raw || "").trim()
    if (!v || form.interests.some(i => i.toLowerCase() === v.toLowerCase())) return
    setForm(f => ({ ...f, interests: [...f.interests, v] }))
    setInterestDraft("")
  }

  const save = async () => {
    setSaving(true)
    try {
      const body = { ...form }
      PROFILE_KEYS.forEach(k => { body[k] = (typeof body[k] === "string" ? body[k].trim() : body[k]) || null })
      await crmApi.updateContact(contact.id, body)
      notify?.("Profile saved")
      onSaved?.()
    } catch (e) {
      notify?.(e.message || "Could not save the profile", false)
    } finally { setSaving(false) }
  }

  const saveRelative = async () => {
    try {
      const { id, ...data } = relDraft
      data.date_of_birth = data.date_of_birth || null
      if (id) await crmApi.updateRelative(contact.id, id, data)
      else await crmApi.addRelative(contact.id, data)
      setRelDraft(null)
      loadLists()
    } catch (e) { notify?.(e.message || "Could not save the relative", false) }
  }
  const saveTrip = async () => {
    try {
      const d = { ...tripDraft, trip_date: tripDraft.trip_date || null, year: tripDraft.year ? Number(tripDraft.year) : null }
      await crmApi.addPastTrip(contact.id, d)
      setTripDraft(null)
      loadLists()
    } catch (e) { notify?.(e.message || "Could not save the trip", false) }
  }

  const grid = { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 14 }
  const fp = { form, set }

  return (
    <div style={{ maxWidth: 1000 }} data-testid="contact-profile">
      <div style={card}>
        <h3 style={h3}>Address</h3>
        <div style={grid}>
          <Field k="address_street" text="Street" {...fp} />
          <Field k="address_number" text="Number" {...fp} />
          <Field k="address_floor" text="Floor / door" {...fp} />
          <Field k="postal_code" text="Postal code" {...fp} />
          <Field k="city" text="City" {...fp} />
          <Field k="province" text="Province / state" {...fp} />
          <Field k="country" text="Country" {...fp} />
        </div>
      </div>

      <div style={card}>
        <h3 style={h3}>Traveller details</h3>
        <div style={grid}>
          <Field k="date_of_birth" text="Date of birth" type="date" {...fp} />
          <Field k="nationality" text="Nationality" {...fp} />
          <Field k="passport_number" text="Passport / ID number" {...fp} />
          <Field k="vat_number" text="VAT / Tax ID" {...fp} />
          <Field k="preferred_language" text="Preferred language" {...fp} />
          <Field k="dietary_requirements" text="Dietary requirements" {...fp} />
        </div>
        <h3 style={{ ...h3, marginTop: 20 }}>Emergency contact</h3>
        <div style={grid}>
          <Field k="emergency_contact_name" text="Name" {...fp} />
          <Field k="emergency_contact_phone" text="Phone" {...fp} />
          <Field k="emergency_contact_relationship" text="Relationship" {...fp} />
        </div>
      </div>

      <div style={card}>
        <h3 style={h3}>Interests</h3>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 12 }}>
          {form.interests.length === 0 && <span style={{ fontSize: "0.82rem", color: "#9CA3AF" }}>No interests yet.</span>}
          {form.interests.map(i => (
            <span key={i} style={{ display: "inline-flex", alignItems: "center", gap: 6, background: "#EFF6FF", color: "#1D4ED8", borderRadius: 999, padding: "4px 10px", fontSize: "0.8rem" }}>
              {i}
              <button type="button" aria-label={`Remove ${i}`} onClick={() => setForm(f => ({ ...f, interests: f.interests.filter(x => x !== i) }))} style={{ background: "none", border: "none", cursor: "pointer", color: "inherit", padding: 0, fontSize: "1rem", lineHeight: 1 }}>×</button>
            </span>
          ))}
        </div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 10 }}>
          {SUGGESTED_INTERESTS.filter(s => !form.interests.some(i => i.toLowerCase() === s.toLowerCase())).map(s => (
            <button key={s} type="button" onClick={() => addInterest(s)} style={{ border: "1px dashed #CBD5E1", background: "#fff", borderRadius: 999, padding: "3px 10px", fontSize: "0.78rem", color: "#4B5563", cursor: "pointer", fontFamily: "inherit" }}>+ {s}</button>
          ))}
        </div>
        <div style={{ display: "flex", gap: 8, maxWidth: 420 }}>
          <input value={interestDraft} placeholder="Add another interest" onChange={e => setInterestDraft(e.target.value)} onKeyDown={e => { if (e.key === "Enter") { e.preventDefault(); addInterest(interestDraft) } }} style={input} />
          <button type="button" onClick={() => addInterest(interestDraft)} style={btn(false)}>Add</button>
        </div>
      </div>

      <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: 28 }}>
        <button type="button" onClick={save} disabled={saving} style={btn(true)}>{saving ? "Saving…" : "Save profile"}</button>
      </div>

      <div style={card}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
          <h3 style={{ ...h3, margin: 0 }}>Past trips ({pastTrips.length})</h3>
          <button type="button" onClick={() => setTripDraft({ trip_name: "", destination: "", trip_date: "", year: "", notes: "" })} style={btn(false)}><Plus size={14} style={{ verticalAlign: -2 }} /> Register a past trip</button>
        </div>
        <div style={{ fontSize: "0.78rem", color: "#6B7280", marginBottom: 12 }}>Trips booked on this platform appear automatically; add the ones the traveller did before.</div>
        {tripDraft && (
          <div style={{ ...grid, background: "#F9FAFB", padding: 14, borderRadius: 8, marginBottom: 14 }}>
            <div><label style={label}>Trip name *</label><input value={tripDraft.trip_name} onChange={e => setTripDraft({ ...tripDraft, trip_name: e.target.value })} style={input} /></div>
            <div><label style={label}>Destination</label><input value={tripDraft.destination} onChange={e => setTripDraft({ ...tripDraft, destination: e.target.value })} style={input} /></div>
            <div><label style={label}>Date</label><DateInput value={tripDraft.trip_date} onChange={e => setTripDraft({ ...tripDraft, trip_date: e.target.value })} style={input} /></div>
            <div><label style={label}>…or year</label><input value={tripDraft.year} inputMode="numeric" onChange={e => setTripDraft({ ...tripDraft, year: e.target.value.replace(/\D/g, "").slice(0, 4) })} style={input} /></div>
            <div style={{ gridColumn: "1 / -1" }}><label style={label}>Notes</label><input value={tripDraft.notes} onChange={e => setTripDraft({ ...tripDraft, notes: e.target.value })} style={input} /></div>
            <div style={{ gridColumn: "1 / -1", display: "flex", gap: 8, justifyContent: "flex-end" }}>
              <button type="button" onClick={() => setTripDraft(null)} style={btn(false)}>Cancel</button>
              <button type="button" onClick={saveTrip} disabled={!tripDraft.trip_name.trim()} style={btn(true)}>Add trip</button>
            </div>
          </div>
        )}
        {pastTrips.length === 0 ? <div style={{ fontSize: "0.82rem", color: "#9CA3AF" }}>No past trips registered.</div> : pastTrips.map(t => (
          <div key={t.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, padding: "10px 0", borderTop: "1px solid #F3F4F6" }}>
            <div style={{ minWidth: 0 }}>
              <div style={{ fontSize: "0.88rem", fontWeight: 600, color: "#111827" }}>{t.trip_name}{t.destination ? ` · ${t.destination}` : ""}</div>
              <div style={{ fontSize: "0.78rem", color: "#6B7280" }}>{t.trip_date ? formatDate(t.trip_date, "") : (t.year || "No date")}{t.notes ? ` — ${t.notes}` : ""}</div>
            </div>
            {t.source === "booking"
              ? <span style={{ fontSize: "0.72rem", color: "#166534", background: "#DCFCE7", borderRadius: 999, padding: "2px 8px", whiteSpace: "nowrap" }}>Booked here</span>
              : <button type="button" aria-label={`Remove ${t.trip_name}`} onClick={async () => { try { await crmApi.deletePastTrip(contact.id, t.id); loadLists() } catch (e) { notify?.(e.message || "Could not remove", false) } }} style={{ background: "none", border: "none", cursor: "pointer", color: "#9CA3AF" }}><Trash2 size={16} /></button>}
          </div>
        ))}
      </div>

      <div style={card}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
          <h3 style={{ ...h3, margin: 0 }}>Relatives ({relatives.length})</h3>
          <button type="button" onClick={() => setRelDraft({ first_name: "", last_name: "", relationship: "", email: "", phone: "", date_of_birth: "", is_emergency_contact: false, notes: "" })} style={btn(false)}><Plus size={14} style={{ verticalAlign: -2 }} /> Add a relative</button>
        </div>
        {relDraft && (
          <div style={{ ...grid, background: "#F9FAFB", padding: 14, borderRadius: 8, marginBottom: 14 }}>
            <div><label style={label}>First name</label><input value={relDraft.first_name || ""} onChange={e => setRelDraft({ ...relDraft, first_name: e.target.value })} style={input} /></div>
            <div><label style={label}>Last name</label><input value={relDraft.last_name || ""} onChange={e => setRelDraft({ ...relDraft, last_name: e.target.value })} style={input} /></div>
            <div><label style={label}>Relationship</label>
              <input list="cp-relationships" value={relDraft.relationship || ""} onChange={e => setRelDraft({ ...relDraft, relationship: e.target.value })} style={input} />
              <datalist id="cp-relationships">{RELATIONSHIPS.map(r => <option key={r} value={r} />)}</datalist></div>
            <div><label style={label}>Date of birth</label><DateInput value={relDraft.date_of_birth || ""} onChange={e => setRelDraft({ ...relDraft, date_of_birth: e.target.value })} style={input} /></div>
            <div><label style={label}>Email</label><input value={relDraft.email || ""} onChange={e => setRelDraft({ ...relDraft, email: e.target.value })} style={input} /></div>
            <div><label style={label}>Phone</label><input value={relDraft.phone || ""} onChange={e => setRelDraft({ ...relDraft, phone: e.target.value })} style={input} /></div>
            <div style={{ gridColumn: "1 / -1" }}><label style={label}>Notes</label><input value={relDraft.notes || ""} onChange={e => setRelDraft({ ...relDraft, notes: e.target.value })} style={input} /></div>
            <label style={{ gridColumn: "1 / -1", fontSize: "0.82rem", color: "#4B5563", display: "flex", gap: 8, alignItems: "center" }}>
              <input type="checkbox" checked={!!relDraft.is_emergency_contact} onChange={e => setRelDraft({ ...relDraft, is_emergency_contact: e.target.checked })} /> Emergency contact
            </label>
            <div style={{ gridColumn: "1 / -1", display: "flex", gap: 8, justifyContent: "flex-end" }}>
              <button type="button" onClick={() => setRelDraft(null)} style={btn(false)}>Cancel</button>
              <button type="button" onClick={saveRelative} disabled={!(relDraft.first_name || relDraft.last_name || "").trim()} style={btn(true)}>{relDraft.id ? "Save" : "Add relative"}</button>
            </div>
          </div>
        )}
        {relatives.length === 0 ? <div style={{ fontSize: "0.82rem", color: "#9CA3AF" }}>No relatives registered.</div> : relatives.map(r => (
          <div key={r.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, padding: "10px 0", borderTop: "1px solid #F3F4F6" }}>
            <div style={{ minWidth: 0 }}>
              <div style={{ fontSize: "0.88rem", fontWeight: 600, color: "#111827" }}>{`${r.first_name || ""} ${r.last_name || ""}`.trim()}{r.relationship ? ` · ${r.relationship}` : ""}{r.is_emergency_contact ? " · emergency contact" : ""}</div>
              <div style={{ fontSize: "0.78rem", color: "#6B7280" }}>{[r.email, r.phone, r.date_of_birth ? formatDate(r.date_of_birth, "") : null].filter(Boolean).join(" · ") || "—"}</div>
            </div>
            <div style={{ display: "flex", gap: 8 }}>
              <button type="button" onClick={() => setRelDraft({ ...r })} style={btn(false)}>Edit</button>
              <button type="button" aria-label="Remove relative" onClick={async () => { try { await crmApi.deleteRelative(contact.id, r.id); loadLists() } catch (e) { notify?.(e.message || "Could not remove", false) } }} style={{ background: "none", border: "none", cursor: "pointer", color: "#9CA3AF" }}><Trash2 size={16} /></button>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
