import { useState, useEffect, useCallback, useRef } from "react"
import { DashboardShell } from "../components/DashboardShell"
import { aiApi, isAdmin } from "../lib/api"
import { ChevronUp, ChevronDown, MessageSquare, Bot } from "lucide-react"

// ─── Design tokens (matches AccountPage/NetworkPage conventions) ─────────
const C = {
  primary: "#2563EB", primaryHover: "#1D4ED8",
  dark: "#111827", mid: "#374151", muted: "#6B7280", subtle: "#9CA3AF",
  border: "#E5E7EB", bg: "#F9FAFB", white: "#FFFFFF",
  green: "#22C55E", red: "#EF4444",
  userBubble: "#2563EB", assistantBubble: "#FFFFFF",
}

const s = {
  input: { width: "100%", height: 40, padding: "0 12px", border: `1px solid ${C.border}`, borderRadius: 6, fontSize: "0.8rem", fontFamily: "inherit", color: "#111", outline: "none", boxSizing: "border-box", background: C.white },
  textarea: { width: "100%", padding: "10px 12px", border: `1px solid ${C.border}`, borderRadius: 6, fontSize: "0.8rem", fontFamily: "inherit", color: "#111", outline: "none", boxSizing: "border-box", background: C.white, resize: "vertical" },
  label: { fontSize: "0.72rem", fontWeight: 600, color: C.mid, display: "block", marginBottom: 6, fontFamily: "inherit" },
  btnPrimary: { height: 40, padding: "0 18px", border: "none", borderRadius: 6, background: C.primary, color: "#fff", fontFamily: "inherit", fontSize: "0.8rem", fontWeight: 600, cursor: "pointer", whiteSpace: "nowrap" },
  btnGhost: { padding: "8px 12px", border: `1px solid ${C.border}`, borderRadius: 6, background: "#fff", color: C.mid, fontFamily: "inherit", fontSize: "0.75rem", fontWeight: 600, cursor: "pointer", whiteSpace: "nowrap" },
  toast: (ok) => ({ position: "fixed", bottom: 24, right: 24, zIndex: 9999, background: ok ? C.green : C.red, color: "#fff", padding: "12px 20px", borderRadius: 10, fontWeight: 600, fontSize: "0.875rem", fontFamily: "inherit", boxShadow: "0 4px 20px rgba(0,0,0,0.18)" }),
}

// ─── Toast (local pattern, mirrors AccountPage) ───────────────────────────
function Toast({ msg, ok, onClose }) {
  useEffect(() => { if (msg) { const t = setTimeout(onClose, 3500); return () => clearTimeout(t) } }, [msg, onClose])
  if (!msg) return null
  return <div style={s.toast(ok)}>{msg}</div>
}

function useToast() {
  const [toast, setToast] = useState(null)
  const show = useCallback((msg, ok = true) => setToast({ msg, ok }), [])
  return [toast, show, () => setToast(null)]
}

function EmptyState({ icon: Icon, title, subtitle }) {
  return (
    <div style={{ textAlign: "center", padding: "52px 24px", margin: "auto" }}>
      {Icon && <div style={{ display: "flex", justifyContent: "center", marginBottom: 12, color: C.subtle }}><Icon size={36} strokeWidth={1.5} /></div>}
      <div style={{ fontWeight: 600, color: C.mid, marginBottom: 6, fontSize: "0.95rem", fontFamily: "inherit" }}>{title}</div>
      {subtitle && <div style={{ fontSize: "0.83rem", color: C.subtle, fontFamily: "inherit" }}>{subtitle}</div>}
    </div>
  )
}

function conversationPreview(conv) {
  const firstUserMsg = (conv.messages || []).find(m => m.role === "user")
  if (firstUserMsg) return firstUserMsg.content.slice(0, 60)
  return "New conversation"
}

function formatTime(dateStr) {
  try {
    const d = new Date(dateStr)
    return d.toLocaleDateString(undefined, { month: "short", day: "numeric" })
  } catch { return "" }
}

// ─── Message bubble ────────────────────────────────────────────────────
function MessageBubble({ role, content }) {
  const isUser = role === "user"
  return (
    <div style={{ display: "flex", justifyContent: isUser ? "flex-end" : "flex-start" }}>
      <div
        style={{
          maxWidth: "70%",
          padding: "12px 16px",
          borderRadius: 14,
          borderBottomRightRadius: isUser ? 4 : 14,
          borderBottomLeftRadius: isUser ? 14 : 4,
          background: isUser ? C.userBubble : C.assistantBubble,
          color: isUser ? "#fff" : C.dark,
          border: isUser ? "none" : `1px solid ${C.border}`,
          fontSize: "0.85rem",
          lineHeight: 1.5,
          fontFamily: "inherit",
          whiteSpace: "pre-wrap",
          wordBreak: "break-word",
          boxShadow: isUser ? "none" : "0 1px 2px rgba(0,0,0,0.04)",
        }}
      >
        {content}
      </div>
    </div>
  )
}

function TypingIndicator() {
  return (
    <div style={{ display: "flex", justifyContent: "flex-start" }}>
      <div style={{ padding: "12px 16px", borderRadius: 14, borderBottomLeftRadius: 4, background: C.assistantBubble, border: `1px solid ${C.border}`, fontSize: "0.85rem", color: C.subtle, fontFamily: "inherit" }}>
        Thinking…
      </div>
    </div>
  )
}

// ─── Knowledge Base admin panel ────────────────────────────────────────
function KnowledgeBasePanel({ showToast }) {
  const [open, setOpen] = useState(false)
  const [form, setForm] = useState({ title: "", content: "", source: "" })
  const [saving, setSaving] = useState(false)
  const [query, setQuery] = useState("")
  const [results, setResults] = useState(null)
  const [searching, setSearching] = useState(false)

  const handleAdd = () => {
    if (!form.title.trim() || !form.content.trim()) {
      showToast("Title and content are required", false)
      return
    }
    setSaving(true)
    aiApi.addKnowledge({ title: form.title.trim(), content: form.content.trim(), source: form.source.trim() || undefined })
      .then(() => {
        showToast("Knowledge document added")
        setForm({ title: "", content: "", source: "" })
      })
      .catch(err => showToast(err.message || "Failed to add document", false))
      .finally(() => setSaving(false))
  }

  const handleSearch = () => {
    if (!query.trim()) return
    setSearching(true)
    aiApi.searchKnowledge(query.trim())
      .then(setResults)
      .catch(err => { showToast(err.message || "Search failed", false); setResults([]) })
      .finally(() => setSearching(false))
  }

  return (
    <div style={{ borderTop: `1px solid ${C.border}` }}>
      <button
        onClick={() => setOpen(o => !o)}
        style={{ width: "100%", textAlign: "left", padding: "14px 16px", background: "none", border: "none", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "space-between", fontFamily: "inherit", fontSize: "0.8rem", fontWeight: 700, color: C.dark }}
      >
        <span>Knowledge Base</span>
        <span style={{ color: C.subtle, display: "flex" }}>{open ? <ChevronUp size={14} /> : <ChevronDown size={14} />}</span>
      </button>
      {open && (
        <div style={{ padding: "0 16px 16px" }}>
          <div style={{ fontSize: "0.72rem", fontWeight: 600, color: C.muted, marginBottom: 8 }}>Add document</div>
          <div style={{ marginBottom: 10 }}>
            <label style={s.label}>Title</label>
            <input style={s.input} value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} placeholder="Document title" />
          </div>
          <div style={{ marginBottom: 10 }}>
            <label style={s.label}>Content</label>
            <textarea style={{ ...s.textarea, minHeight: 80 }} value={form.content} onChange={e => setForm({ ...form, content: e.target.value })} placeholder="Document content" />
          </div>
          <div style={{ marginBottom: 12 }}>
            <label style={s.label}>Source (optional)</label>
            <input style={s.input} value={form.source} onChange={e => setForm({ ...form, source: e.target.value })} placeholder="e.g. FAQ, policy doc" />
          </div>
          <button style={{ ...s.btnPrimary, width: "100%", opacity: saving ? 0.7 : 1 }} disabled={saving} onClick={handleAdd}>
            {saving ? "Adding…" : "Add document"}
          </button>

          <div style={{ fontSize: "0.72rem", fontWeight: 600, color: C.muted, margin: "18px 0 8px" }}>Search knowledge</div>
          <div style={{ display: "flex", gap: 8, marginBottom: 10 }}>
            <input
              style={{ ...s.input, flex: 1 }}
              value={query}
              onChange={e => setQuery(e.target.value)}
              onKeyDown={e => e.key === "Enter" && handleSearch()}
              placeholder="Search…"
            />
            <button style={s.btnGhost} onClick={handleSearch} disabled={searching}>{searching ? "…" : "Go"}</button>
          </div>
          {results !== null && (
            results.length === 0 ? (
              <div style={{ fontSize: "0.78rem", color: C.subtle }}>No results.</div>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                {results.map(r => (
                  <div key={r.id} style={{ padding: "8px 10px", border: `1px solid ${C.border}`, borderRadius: 6, background: C.bg }}>
                    <div style={{ fontSize: "0.78rem", fontWeight: 600, color: C.dark }}>{r.title}</div>
                    {r.source && <div style={{ fontSize: "0.7rem", color: C.subtle, marginTop: 2 }}>{r.source}</div>}
                  </div>
                ))}
              </div>
            )
          )}
        </div>
      )}
    </div>
  )
}

// ════════════════════════════════════════
//  AI ASSISTANT PAGE
// ════════════════════════════════════════
export default function AIAssistantPage() {
  const [toast, showToast, hideToast] = useToast()

  const [conversations, setConversations] = useState([])
  const [conversationsLoading, setConversationsLoading] = useState(false)
  const [activeConversationId, setActiveConversationId] = useState(null)
  const [conversationLoading, setConversationLoading] = useState(false)

  const [messages, setMessages] = useState([])
  const [input, setInput] = useState("")
  const [sending, setSending] = useState(false)

  const bottomRef = useRef(null)

  const loadConversations = useCallback(() => {
    setConversationsLoading(true)
    aiApi.listConversations()
      .then(data => setConversations(Array.isArray(data) ? data : []))
      .catch(err => showToast(err.message || "Failed to load conversations", false))
      .finally(() => setConversationsLoading(false))
  }, [showToast])

  useEffect(() => { loadConversations() }, [loadConversations])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" })
  }, [messages, sending])

  const handleNewChat = () => {
    setActiveConversationId(null)
    setMessages([])
    setInput("")
  }

  const handleSelectConversation = (id) => {
    if (id === activeConversationId) return
    setConversationLoading(true)
    aiApi.getConversation(id)
      .then(conv => {
        setActiveConversationId(conv.id)
        setMessages((conv.messages || []).map(m => ({ role: m.role, content: m.content })))
      })
      .catch(err => showToast(err.message || "Failed to load conversation", false))
      .finally(() => setConversationLoading(false))
  }

  const handleSend = () => {
    const text = input.trim()
    if (!text || sending) return

    setMessages(prev => [...prev, { role: "user", content: text }])
    setInput("")
    setSending(true)

    const wasNewConversation = !activeConversationId

    aiApi.chat({ message: text, conversation_id: activeConversationId || undefined })
      .then(res => {
        setMessages(prev => [...prev, { role: "assistant", content: res.reply }])
        setActiveConversationId(res.conversation_id)
        if (wasNewConversation) loadConversations()
      })
      .catch(err => {
        showToast(err.message || "Failed to send message", false)
        setMessages(prev => prev.slice(0, -1)) // roll back the optimistic user message
        setInput(text)
      })
      .finally(() => setSending(false))
  }

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  return (
    <DashboardShell>
      <div style={{ display: "flex", flex: 1, minHeight: 0, minWidth: 0 }}>

        {/* Sidebar */}
        <aside style={{ width: 300, borderRight: `1px solid ${C.border}`, background: C.white, display: "flex", flexDirection: "column", minHeight: 0 }}>
          <div style={{ padding: 16, borderBottom: `1px solid ${C.border}` }}>
            <h1 style={{ fontSize: "1.05rem", fontWeight: 700, color: C.dark, margin: "0 0 12px", fontFamily: "inherit" }}>AI Assistant</h1>
            <button style={{ ...s.btnPrimary, width: "100%" }} onClick={handleNewChat}>+ New chat</button>
          </div>

          <div style={{ flex: 1, overflowY: "auto", minHeight: 0 }}>
            {conversationsLoading ? (
              <div style={{ padding: 24, textAlign: "center", color: C.subtle, fontSize: "0.8rem" }}>Loading…</div>
            ) : conversations.length === 0 ? (
              <EmptyState icon={MessageSquare} title="No conversations yet" subtitle="Start a new chat to begin" />
            ) : (
              conversations
                .slice()
                .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
                .map(conv => {
                  const active = conv.id === activeConversationId
                  return (
                    <button
                      key={conv.id}
                      onClick={() => handleSelectConversation(conv.id)}
                      style={{
                        width: "100%", textAlign: "left", padding: "12px 16px",
                        background: active ? C.bg : "transparent", border: "none",
                        borderLeft: active ? `3px solid ${C.primary}` : "3px solid transparent",
                        cursor: "pointer", display: "block", fontFamily: "inherit",
                      }}
                    >
                      <div style={{ fontSize: "0.8rem", fontWeight: 600, color: C.dark, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                        {conversationPreview(conv)}
                      </div>
                      <div style={{ fontSize: "0.7rem", color: C.subtle, marginTop: 2 }}>{formatTime(conv.created_at)}</div>
                    </button>
                  )
                })
            )}
          </div>

          {isAdmin() && <KnowledgeBasePanel showToast={showToast} />}
        </aside>

        {/* Main chat pane */}
        <main style={{ flex: 1, display: "flex", flexDirection: "column", minWidth: 0, background: "#F7F8FA" }}>
          <div style={{ flex: 1, overflowY: "auto", padding: "32px", display: "flex", flexDirection: "column", gap: 14 }}>
            {conversationLoading ? (
              <div style={{ margin: "auto", color: C.subtle, fontSize: "0.85rem" }}>Loading conversation…</div>
            ) : messages.length === 0 ? (
              <EmptyState icon={Bot} title="Ask the AI Assistant anything" subtitle="Questions about trips, bookings, or general help — just start typing below." />
            ) : (
              messages.map((m, i) => <MessageBubble key={i} role={m.role} content={m.content} />)
            )}
            {sending && <TypingIndicator />}
            <div ref={bottomRef} />
          </div>

          <div style={{ borderTop: `1px solid ${C.border}`, background: C.white, padding: "16px 32px", display: "flex", gap: 12, alignItems: "flex-end" }}>
            <textarea
              style={{ ...s.textarea, flex: 1, minHeight: 44, maxHeight: 140 }}
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Type a message… (Enter to send, Shift+Enter for a new line)"
              rows={1}
            />
            <button style={{ ...s.btnPrimary, opacity: (!input.trim() || sending) ? 0.6 : 1 }} onClick={handleSend} disabled={!input.trim() || sending}>
              {sending ? "Sending…" : "Send"}
            </button>
          </div>
        </main>
      </div>

      <Toast msg={toast?.msg} ok={toast?.ok} onClose={hideToast} />
    </DashboardShell>
  )
}
