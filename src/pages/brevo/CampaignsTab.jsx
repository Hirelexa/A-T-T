import { useState, useEffect, useCallback } from "react"
import { brevoApi } from "../../lib/api"
import { s, Modal } from "./shared"

const emptyCampaign = { name: "", channel: "email", subject: "", content: "", list_id: "", template_id: "" }

export default function CampaignsTab() {
  const [campaigns, setCampaigns] = useState([])
  const [lists, setLists] = useState([])
  const [templates, setTemplates] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const [showCreate, setShowCreate] = useState(false)
  const [form, setForm] = useState(emptyCampaign)
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState(null)

  const [sendingId, setSendingId] = useState(null)
  const [detail, setDetail] = useState(null)
  const [report, setReport] = useState(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const [campaignsData, listsData, templatesData] = await Promise.all([
        brevoApi.campaigns.list(),
        brevoApi.lists.list(),
        brevoApi.templates.list(),
      ])
      setCampaigns(campaignsData)
      setLists(listsData)
      setTemplates(templatesData)
    } catch (e) {
      setError(e.message || "Failed to load campaigns")
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { load() }, [load])

  const handleCreate = async () => {
    if (!form.name.trim()) {
      setSaveError("Campaign name is required.")
      return
    }
    if (!form.list_id) {
      setSaveError("Select a list to send to.")
      return
    }
    setSaving(true)
    setSaveError(null)
    try {
      const template = templates.find(t => t.id === form.template_id)
      await brevoApi.campaigns.create({
        name: form.name,
        channel: form.channel,
        subject: form.subject || template?.subject || form.name,
        content: form.content || template?.html_content || "",
        list_id: form.list_id,
        template_id: form.template_id || undefined,
      })
      setShowCreate(false)
      setForm(emptyCampaign)
      load()
    } catch (e) {
      setSaveError(e.message || "Failed to create campaign")
    } finally {
      setSaving(false)
    }
  }

  const handleSend = async (id) => {
    setSendingId(id)
    try {
      await brevoApi.campaigns.send(id)
      await load()
    } catch (e) {
      alert(e.message || "Failed to send campaign")
    } finally {
      setSendingId(null)
    }
  }

  const openDetail = async (campaign) => {
    setDetail(campaign)
    setReport(null)
    try {
      setReport(await brevoApi.campaigns.report(campaign.id))
    } catch (e) {
      setReport({ error: e.message })
    }
  }

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
        <h2 style={s.sectionTitle}>Campaigns</h2>
        <button style={s.btnPrimary} onClick={() => setShowCreate(true)}>Create campaign</button>
      </div>

      {loading ? (
        <div style={{ color: "#6B7280" }}>Loading…</div>
      ) : error ? (
        <div style={{ color: "#B91C1C" }}>{error}</div>
      ) : (
        <div style={s.panel}>
          <table style={s.table}>
            <thead>
              <tr>
                <th style={s.th}>Name</th>
                <th style={s.th}>Channel</th>
                <th style={s.th}>Status</th>
                <th style={s.th}></th>
              </tr>
            </thead>
            <tbody>
              {campaigns.length === 0 ? (
                <tr><td style={s.td} colSpan={4}>No campaigns yet.</td></tr>
              ) : campaigns.map(c => (
                <tr key={c.id}>
                  <td style={s.td}>
                    <button onClick={() => openDetail(c)} style={{ background: "none", border: "none", color: "#0EA5B7", cursor: "pointer", fontFamily: "inherit", fontSize: "0.85rem", fontWeight: 600, padding: 0 }}>
                      {c.name}
                    </button>
                  </td>
                  <td style={{ ...s.td, textTransform: "capitalize" }}>{c.channel}</td>
                  <td style={{ ...s.td, textTransform: "capitalize" }}>{c.status}</td>
                  <td style={s.td}>
                    {c.status === "draft" && (
                      <button style={s.btnPrimary} disabled={sendingId === c.id} onClick={() => handleSend(c.id)}>
                        {sendingId === c.id ? "Starting…" : "Start"}
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {showCreate && (
        <Modal title="Create a campaign" onClose={() => setShowCreate(false)}>
          {saveError && <div style={{ color: "#B91C1C", fontSize: "0.82rem", marginBottom: 10 }}>{saveError}</div>}
          <div style={s.formRow}>
            <label style={s.label}>Campaign name *</label>
            <input style={s.input} value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
          </div>
          <div style={s.formRow}>
            <label style={s.label}>Channel</label>
            <select style={s.input} value={form.channel} onChange={e => setForm({ ...form, channel: e.target.value })}>
              <option value="email">Email</option>
              <option value="sms">SMS</option>
            </select>
          </div>
          <div style={s.formRow}>
            <label style={s.label}>List to send to *</label>
            <select style={s.input} value={form.list_id} onChange={e => setForm({ ...form, list_id: e.target.value })}>
              <option value="">Select a list…</option>
              {lists.map(l => <option key={l.id} value={l.id}>{l.name} ({l.contacts_count})</option>)}
            </select>
          </div>
          {form.channel === "email" && (
            <>
              <div style={s.formRow}>
                <label style={s.label}>Template (optional)</label>
                <select style={s.input} value={form.template_id} onChange={e => setForm({ ...form, template_id: e.target.value })}>
                  <option value="">No template — write your own</option>
                  {templates.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
                </select>
              </div>
              <div style={s.formRow}>
                <label style={s.label}>Subject</label>
                <input style={s.input} value={form.subject} onChange={e => setForm({ ...form, subject: e.target.value })} placeholder="Defaults to template subject" />
              </div>
            </>
          )}
          <div style={s.formRow}>
            <label style={s.label}>Content</label>
            <textarea style={{ ...s.input, minHeight: 90 }} value={form.content} onChange={e => setForm({ ...form, content: e.target.value })} placeholder="Defaults to template content. Use {{FIRSTNAME}} to personalize." />
          </div>
          <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
            <button style={s.btnSecondary} onClick={() => setShowCreate(false)}>Cancel</button>
            <button style={s.btnPrimary} onClick={handleCreate} disabled={saving}>{saving ? "Saving…" : "Create"}</button>
          </div>
        </Modal>
      )}

      {detail && (
        <Modal title={detail.name} onClose={() => setDetail(null)}>
          <div style={{ fontSize: "0.82rem", color: "#6B7280", marginBottom: 14 }}>
            {detail.channel.toUpperCase()} · {detail.status}
          </div>
          {!report ? (
            <div style={{ color: "#6B7280" }}>Loading report…</div>
          ) : report.error ? (
            <div style={{ color: "#B91C1C" }}>{report.error}</div>
          ) : (
            <div style={{ display: "flex", flexWrap: "wrap", gap: 12 }}>
              {[
                ["Delivered", report.delivered, `${report.delivery_rate}%`],
                ["Opens", report.opens, `${report.open_rate}%`],
                ["Clicks", report.clicks, `${report.click_rate}%`],
                ["Unsubscribes", report.unsubscribes, `${report.unsubscribe_rate}%`],
              ].map(([label, value, rate]) => (
                <div key={label} style={{ ...s.card, flex: "1 1 100px" }}>
                  <div style={{ fontSize: "0.72rem", color: "#6B7280", fontWeight: 600 }}>{label}</div>
                  <div style={{ fontSize: "1.3rem", fontWeight: 700 }}>{value}</div>
                  <div style={{ fontSize: "0.72rem", color: "#9CA3AF" }}>{rate}</div>
                </div>
              ))}
            </div>
          )}
        </Modal>
      )}
    </div>
  )
}
