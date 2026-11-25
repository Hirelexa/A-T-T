const BASE = import.meta.env.VITE_BREVO_API_BASE_URL || "http://localhost:8000/brevo/api/v1"
// Token refresh still goes through we_travel_service — that's the service
// that actually issues the admin portal's login tokens.
const AUTH_BASE = import.meta.env.VITE_API_BASE_URL || "http://localhost:8000/we-travel/api/v1"

const storage = {
  getAccess:  () => localStorage.getItem("artch.access_token"),
  getRefresh: () => localStorage.getItem("artch.refresh_token"),
  setTokens:  ({ access_token, refresh_token }) => {
    localStorage.setItem("artch.access_token", access_token)
    if (refresh_token) localStorage.setItem("artch.refresh_token", refresh_token)
  },
  clear: () => {
    localStorage.removeItem("artch.access_token")
    localStorage.removeItem("artch.refresh_token")
    localStorage.removeItem("artch.user")
  },
}

let refreshPromise = null

async function request(path, options = {}) {
  const headers = { ...options.headers }
  if (!(options.body instanceof FormData)) {
    headers["Content-Type"] = headers["Content-Type"] || "application/json"
  }
  const token = storage.getAccess()
  if (token) headers["Authorization"] = `Bearer ${token}`

  const lang = localStorage.getItem("app_lang") || "en"
  if (lang) {
    headers["Accept-Language"] = lang
  }

  let urlPath = path
  if (lang && !urlPath.includes("lang=")) {
    const separator = urlPath.includes("?") ? "&" : "?"
    urlPath = `${urlPath}${separator}lang=${lang}`
  }

  let res = await fetch(`${BASE}${urlPath}`, { ...options, headers })

  if (res.status === 401 && storage.getRefresh()) {
    if (!refreshPromise) {
      refreshPromise = fetch(`${AUTH_BASE}/auth/refresh`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ refresh_token: storage.getRefresh() }),
      })
        .then(r => r.ok ? r.json() : Promise.reject())
        .then(data => { storage.setTokens(data) })
        .catch(() => {
          storage.clear()
          window.location.href = "/"
        })
        .finally(() => { refreshPromise = null })
    }
    await refreshPromise
    headers["Authorization"] = `Bearer ${storage.getAccess()}`
    res = await fetch(`${BASE}${urlPath}`, { ...options, headers })
  }

  return res
}

async function json(path, options = {}) {
  const res = await request(path, options)
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: res.statusText }))
    throw new Error(err.detail || "Request failed")
  }
  if (res.status === 204) return null
  return res.json()
}

function upload(path, formData) {
  return json(path, { method: "POST", body: formData })
}

// ── Dashboard ──────────────────────────────────────────
export const brevoDashboardApi = {
  get: () => json("/dashboard"),
}

// ── Contacts / Folders / Attributes / Lists ─────────────
export const brevoContactsApi = {
  list: (params = {}) => {
    const qs = new URLSearchParams(params).toString()
    return json(`/contacts${qs ? `?${qs}` : ""}`)
  },
  get:    (id) => json(`/contacts/${id}`),
  create: (data) => json("/contacts", { method: "POST", body: JSON.stringify(data) }),
  update: (id, data) => json(`/contacts/${id}`, { method: "PUT", body: JSON.stringify(data) }),
  remove: (id) => json(`/contacts/${id}`, { method: "DELETE" }),
  // Staff record that the person agreed to marketing emails; `note` = how and when.
  recordConsent: (id, note) => json(`/contacts/${id}/consent`, { method: "POST", body: JSON.stringify({ note }) }),

  listFolders:  () => json("/contacts/folders"),
  createFolder: (data) => json("/contacts/folders", { method: "POST", body: JSON.stringify(data) }),
  updateFolder: (id, data) => json(`/contacts/folders/${id}`, { method: "PUT", body: JSON.stringify(data) }),
  deleteFolder: (id) => json(`/contacts/folders/${id}`, { method: "DELETE" }),

  // Contact field dictionary: [{ id, key, name, label, type, field_group, options, is_system, sort_order, maps_to_column }]
  listAttributes:  () => json("/contacts/attributes"),
  createAttribute: (data) => json("/contacts/attributes", { method: "POST", body: JSON.stringify(data) }),
  updateAttribute: (id, data) => json(`/contacts/attributes/${id}`, { method: "PUT", body: JSON.stringify(data) }),
  deleteAttribute: (id) => json(`/contacts/attributes/${id}`, { method: "DELETE" }),

  listLists:   (folderId) => json(`/contacts/lists${folderId ? `?folder_id=${folderId}` : ""}`),
  createList:  (data) => json("/contacts/lists", { method: "POST", body: JSON.stringify(data) }),
  updateList:  (id, data) => json(`/contacts/lists/${id}`, { method: "PUT", body: JSON.stringify(data) }),
  deleteList:  (id) => json(`/contacts/lists/${id}`, { method: "DELETE" }),
  addMember:    (listId, contactId) => json(`/contacts/lists/${listId}/members/${contactId}`, { method: "POST" }),
  removeMember: (listId, contactId) => json(`/contacts/lists/${listId}/members/${contactId}`, { method: "DELETE" }),
  addMembersBulk: (listId, contactIds) => json(`/contacts/lists/${listId}/members/bulk`, { method: "POST", body: JSON.stringify({ contact_ids: contactIds }) }),

  getExternalData:    (contactId) => json(`/contacts/${contactId}/external-data`),
  updateExternalData: (contactId, data) => json(`/contacts/${contactId}/external-data`, { method: "PUT", body: JSON.stringify(data) }),

  timeline: (contactId) => json(`/contacts/${contactId}/timeline`),

  listMessages: (contactId) => json(`/contacts/${contactId}/messages`),
  sendMessage:  (contactId, data) => json(`/contacts/${contactId}/messages`, { method: "POST", body: JSON.stringify(data) }),
}

// ── Segments ─────────────────────────────────────────────
export const brevoSegmentsApi = {
  predefined:         () => json("/segments/predefined"),
  predefinedContacts: (key, campaignId) => json(`/segments/predefined/${key}/contacts${campaignId ? `?campaign_id=${campaignId}` : ""}`),
  list:   () => json("/segments"),
  create: (data) => json("/segments", { method: "POST", body: JSON.stringify(data) }),
  update: (id, data) => json(`/segments/${id}`, { method: "PUT", body: JSON.stringify(data) }),
  remove: (id) => json(`/segments/${id}`, { method: "DELETE" }),
  contacts: (id) => json(`/segments/${id}/contacts`),
}

// ── Marketing: Campaigns / Templates / Forms ──────────────
export const brevoCampaignsApi = {
  list:   () => json("/campaigns"),
  get:    (id) => json(`/campaigns/${id}`),
  create: (data) => json("/campaigns", { method: "POST", body: JSON.stringify(data) }),
  update: (id, data) => json(`/campaigns/${id}`, { method: "PUT", body: JSON.stringify(data) }),
  duplicate: (id) => json(`/campaigns/${id}/duplicate`, { method: "POST" }),
  remove: (id) => json(`/campaigns/${id}`, { method: "DELETE" }),
  send:   (id) => json(`/campaigns/${id}/send`, { method: "POST" }),
  schedule: (id, scheduledAt) => json(`/campaigns/${id}/schedule`, { method: "POST", body: JSON.stringify({ scheduled_at: scheduledAt }) }),
  pause:  (id) => json(`/campaigns/${id}/pause`, { method: "POST" }),
  cancel: (id) => json(`/campaigns/${id}/cancel`, { method: "POST" }),
  recipients: (id, params = {}) => {
    const qs = new URLSearchParams(params).toString()
    return json(`/campaigns/${id}/recipients${qs ? `?${qs}` : ""}`)
  },
  uploadAttachments: (id, files) => {
    const fd = new FormData()
    files.forEach(f => fd.append("files", f))
    return upload(`/campaigns/${id}/attachments`, fd)
  },
  // Re-send a failed / partially sent / stuck campaign (already-sent contacts are skipped)
  retry:  (id) => json(`/campaigns/${id}/retry`, { method: "POST" }),
  removeAttachment: (id, attachmentId) => json(`/campaigns/${id}/attachments/${attachmentId}`, { method: "DELETE" }),
  // { default_sender_name, default_sender_email, smtp_configured, app_url_warning, worker_available, scheduler_last_seen, ... }
  settings: () => json("/campaigns/settings"),
}

export const brevoTemplatesApi = {
  list:   () => json("/templates"),
  create: (data) => json("/templates", { method: "POST", body: JSON.stringify(data) }),
  update: (id, data) => json(`/templates/${id}`, { method: "PUT", body: JSON.stringify(data) }),
  duplicate: (id) => json(`/templates/${id}/duplicate`, { method: "POST" }),
  remove: (id) => json(`/templates/${id}`, { method: "DELETE" }),
  uploadFile: (file) => {
    const fd = new FormData()
    fd.append("file", file)
    return upload("/templates/upload", fd)
  },
}

export const brevoFormsApi = {
  list:   () => json("/forms"),
  create: (data) => json("/forms", { method: "POST", body: JSON.stringify(data) }),
  remove: (id) => json(`/forms/${id}`, { method: "DELETE" }),
}

// ── Automations: Workflows / Messages / Logs ──────────────
export const brevoAutomationsApi = {
  list:   () => json("/automations"),
  get:    (id) => json(`/automations/${id}`),
  create: (data) => json("/automations", { method: "POST", body: JSON.stringify(data) }),
  update: (id, data) => json(`/automations/${id}`, { method: "PUT", body: JSON.stringify(data) }),
  remove: (id) => json(`/automations/${id}`, { method: "DELETE" }),
  trigger: (id, contactId) => json(`/automations/${id}/trigger/${contactId}`, { method: "POST" }),

  listMessages:   (automationId) => json(`/automations/${automationId}/messages`),
  createMessage:  (automationId, data) => json(`/automations/${automationId}/messages`, { method: "POST", body: JSON.stringify(data) }),
  updateMessage:  (messageId, data) => json(`/automations/messages/${messageId}`, { method: "PUT", body: JSON.stringify(data) }),
  deleteMessage:  (messageId) => json(`/automations/messages/${messageId}`, { method: "DELETE" }),

  allLogs: () => json("/automations/logs"),
  logsFor: (automationId) => json(`/automations/${automationId}/logs`),

  listAllRuns: (params = {}) => {
    const clean = {}
    if (params.automation_id && params.automation_id !== "undefined") clean.automation_id = params.automation_id
    if (params.state && params.state !== "undefined") clean.state = params.state
    const qs = new URLSearchParams(clean).toString()
    return json(`/automations/all-runs${qs ? `?${qs}` : ""}`)
  },
  listRuns: (automationId, state) => json(`/automations/${automationId}/runs${state ? `?state=${state}` : ""}`),
  retryRun: (runId) => json(`/automations/runs/${runId}/retry`, { method: "POST" }),
  cancelRun: (runId) => json(`/automations/runs/${runId}/cancel`, { method: "POST" }),
  stepStats: (automationId) => json(`/automations/${automationId}/step-stats`),
}

// ── Transactional: Email / SMS ────────────────────────────
export const brevoTransactionalApi = {
  emailRealtime:   () => json("/transactional/email/realtime"),
  emailStatistics: () => json("/transactional/email/statistics"),
  emailLogs:       () => json("/transactional/email/logs"),
  emailTemplates:  () => json("/transactional/email/templates"),
  createEmailTemplate: (data) => json("/transactional/email/templates", { method: "POST", body: JSON.stringify(data) }),
  deleteEmailTemplate: (id) => json(`/transactional/email/templates/${id}`, { method: "DELETE" }),
  sendEmail: (data) => json("/transactional/email/send", { method: "POST", body: JSON.stringify(data) }),

  smsRealtime:   () => json("/transactional/sms/realtime"),
  smsStatistics: () => json("/transactional/sms/statistics"),
  smsLogs:       () => json("/transactional/sms/logs"),
  sendSms: (data) => json("/transactional/sms/send", { method: "POST", body: JSON.stringify(data) }),
}
