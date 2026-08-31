import { useEffect, useState, useCallback } from "react"
import { Plus, Trash2, X, Power, Play, Edit3, GitBranch, ArrowDown, Clock, Mail, Tag, UserCheck, CheckCircle2, AlertCircle, ArrowLeft } from "lucide-react"
import { brevoAutomationsApi, brevoContactsApi } from "../../lib/brevoApi"

const TRIGGERS = [
  { value: "contact_created", label: "Contact created", desc: "Fires when a new contact is added" },
  { value: "contact_updated", label: "Contact updated", desc: "Fires when contact details are updated" },
  { value: "contact_added_to_list", label: "Contact added to list", desc: "Fires when contact joins a specific list" },
  { value: "contact_removed_from_list", label: "Contact removed from list", desc: "Fires when contact is removed from a list" },
  { value: "form_submitted", label: "Form submitted", desc: "Fires when a marketing form is submitted" },
  { value: "inquiry_created", label: "Inquiry created", desc: "Fires when a new inquiry is registered" },
  { value: "newsletter_subscribed", label: "Newsletter subscribed", desc: "Fires when someone subscribes to newsletter" },
  { value: "passport_registered", label: "Passport registered", desc: "Fires when passport/travel details are entered" },
  { value: "booking_created", label: "Booking created", desc: "Fires when a travel booking is created" },
  { value: "booking_completed", label: "Booking completed", desc: "Fires when a booking is finished/paid" },
  { value: "email_opened", label: "Email opened", desc: "Fires when a recipient opens an email" },
  { value: "link_clicked", label: "Link clicked", desc: "Fires when a link in an email is clicked" },
  { value: "manual", label: "Manual trigger", desc: "Triggered manually on demand for a contact" },
]

const STEP_TYPES = [
  // Rules
  { value: "wait", label: "Time delay", category: "rule", icon: Clock, desc: "Pause execution for minutes, hours, or days" },
  { value: "wait_until_event", label: "Wait until event", category: "rule", icon: Clock, desc: "Wait until a target event occurs or timeout" },
  { value: "condition", label: "Conditional split", category: "rule", icon: GitBranch, desc: "Branch execution based on IF/ELSE rules" },
  { value: "percentage_split", label: "Percentage split", category: "rule", icon: GitBranch, desc: "A/B test traffic split (e.g. 50% / 50%)" },
  // Actions
  { value: "send_email", label: "Send email", category: "action", icon: Mail, desc: "Send a personalized email message" },
  { value: "add_to_list", label: "Add to list", category: "action", icon: UserCheck, desc: "Add contact to a selected list" },
  { value: "remove_from_list", label: "Remove from list", category: "action", icon: UserCheck, desc: "Remove contact from a list" },
  { value: "update_contact", label: "Update contact attribute", category: "action", icon: Edit3, desc: "Update attributes or contact fields" },
  { value: "add_tag", label: "Add tag", category: "action", icon: Tag, desc: "Apply a tag to the contact" },
  { value: "remove_tag", label: "Remove tag", category: "action", icon: Tag, desc: "Remove a tag from the contact" },
  { value: "create_crm_task", label: "Create CRM task", category: "action", icon: CheckCircle2, desc: "Create a task in CRM" },
  { value: "create_deal", label: "Create CRM deal", category: "action", icon: CheckCircle2, desc: "Create an opportunity in CRM" },
  { value: "update_deal", label: "Update CRM deal", category: "action", icon: CheckCircle2, desc: "Move deal to another pipeline stage" },
  { value: "change_status", label: "Change contact status", category: "action", icon: UserCheck, desc: "Change status (subscribed/unsubscribed)" },
  { value: "start_automation", label: "Start another automation", category: "action", icon: Play, desc: "Trigger a secondary workflow" },
  { value: "end_automation", label: "End automation", category: "action", icon: AlertCircle, desc: "Terminate workflow run cleanly" },
]

const s = {
  panel: { background: "#fff", border: "1px solid #E5E7EB", borderRadius: 12, padding: 20 },
  btn: { display: "inline-flex", alignItems: "center", gap: 6, padding: "8px 14px", borderRadius: 8, fontFamily: "inherit", fontSize: "0.8rem", fontWeight: 600, background: "#0EA5B7", color: "#fff", border: "none", cursor: "pointer" },
  btnGhost: { display: "inline-flex", alignItems: "center", gap: 6, padding: "6px 10px", borderRadius: 6, fontFamily: "inherit", fontSize: "0.76rem", fontWeight: 600, background: "#F3F4F6", color: "#4B5563", border: "none", cursor: "pointer" },
  input: { width: "100%", padding: "8px 10px", borderRadius: 6, border: "1px solid #D1D5DB", fontFamily: "inherit", fontSize: "0.82rem", boxSizing: "border-box" },
  textarea: { width: "100%", padding: "8px 10px", borderRadius: 6, border: "1px solid #D1D5DB", fontFamily: "inherit", fontSize: "0.82rem", boxSizing: "border-box", minHeight: 90, resize: "vertical" },
  label: { fontFamily: "inherit", fontSize: "0.76rem", fontWeight: 600, color: "#4B5563", display: "block", marginBottom: 4 },
  th: { textAlign: "left", padding: "8px 10px", fontFamily: "inherit", fontSize: "0.72rem", fontWeight: 700, color: "#6B7280", textTransform: "uppercase", borderBottom: "1px solid #E5E7EB" },
  td: { padding: "10px 10px", fontFamily: "inherit", fontSize: "0.82rem", color: "#374151", borderBottom: "1px solid #F3F4F6" },
  modalOverlay: { position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 100 },
  modalCard: { background: "#fff", borderRadius: 12, padding: 24, width: 500, maxWidth: "90vw", maxHeight: "85vh", overflow: "auto" },
}

function Modal({ title, onClose, children }) {
  return (
    <div style={s.modalOverlay} onClick={onClose}>
      <div style={s.modalCard} onClick={e => e.stopPropagation()}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 16 }}>
          <h3 style={{ fontFamily: "inherit", fontSize: "1rem", fontWeight: 600, margin: 0 }}>{title}</h3>
          <button onClick={onClose} style={{ background: "none", border: "none", cursor: "pointer", color: "#6B7280" }}><X size={18} /></button>
        </div>
        {children}
      </div>
    </div>
  )
}

function Toast({ toast }) {
  if (!toast) return null
  return (
    <div style={{ position: "fixed", bottom: 24, right: 24, background: toast.type === "error" ? "#FEE2E2" : "#DCFCE7", color: toast.type === "error" ? "#991B1B" : "#166534", padding: "10px 16px", borderRadius: 8, fontFamily: "inherit", fontSize: "0.82rem", fontWeight: 600, zIndex: 200 }}>
      {toast.message}
    </div>
  )
}

export default function BrevoWorkflowsPage() {
  const [workflows, setWorkflows] = useState([])
  const [lists, setLists] = useState([])
  const [loading, setLoading] = useState(true)
  const [toast, setToast] = useState(null)
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [testingWorkflow, setTestingWorkflow] = useState(null)
  const [activeWorkflow, setActiveWorkflow] = useState(null)

  const showToast = (message, type = "success") => { setToast({ message, type }); setTimeout(() => setToast(null), 3000) }

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const [w, l] = await Promise.all([brevoAutomationsApi.list(), brevoContactsApi.listLists()])
      setWorkflows(w); setLists(l)
    } catch (e) {
      showToast(e.message || "Failed to load workflows", "error")
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { load() }, [load])

  const toggleStatus = async (wf, newStatus) => {
    try {
      const statusToSet = newStatus || (wf.status === "active" ? "paused" : "active")
      await brevoAutomationsApi.update(wf.id, { status: statusToSet })
      showToast(`Workflow status set to ${statusToSet}`)
      load()
    } catch (e) { showToast(e.message, "error") }
  }

  if (activeWorkflow) {
    return (
      <WorkflowBuilderView
        workflow={activeWorkflow}
        lists={lists}
        allWorkflows={workflows}
        onBack={() => setActiveWorkflow(null)}
        onReload={load}
        showToast={showToast}
      />
    )
  }

  return (
    <div>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 20 }}>
        <div>
          <h1 style={{ fontFamily: "inherit", fontSize: "1.4rem", fontWeight: 600, color: "#111", margin: 0 }}>Workflows</h1>
          <p style={{ fontFamily: "inherit", fontSize: "0.82rem", color: "#6B7280", margin: "4px 0 0" }}>
            Native Brevo-like Automation Engine — Trigger → Rule → Action → Branch
          </p>
        </div>
        <button style={s.btn} onClick={() => setShowCreateModal(true)}><Plus size={14} /> New Workflow</button>
      </div>

      <div style={s.panel}>
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead>
            <tr>
              <th style={s.th}>Workflow Name</th>
              <th style={s.th}>Trigger</th>
              <th style={s.th}>Steps</th>
              <th style={s.th}>Status</th>
              <th style={s.th}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td style={s.td} colSpan={5}>Loading workflows…</td></tr>
            ) : workflows.length === 0 ? (
              <tr><td style={s.td} colSpan={5}>No workflows created yet. Click "New Workflow" to start.</td></tr>
            ) : workflows.map(wf => {
              const triggerObj = TRIGGERS.find(t => t.value === wf.trigger_type)
              const triggerLabel = triggerObj ? triggerObj.label : wf.trigger_type
              const listName = wf.trigger_config?.list_id ? lists.find(l => l.id === wf.trigger_config.list_id)?.name : null

              return (
                <tr key={wf.id}>
                  <td style={s.td}>
                    <span style={{ fontWeight: 600, color: "#111827", display: "block" }}>{wf.name}</span>
                    <span style={{ fontSize: "0.72rem", color: "#9CA3AF" }}>ID: {wf.id.slice(0, 8)}...</span>
                  </td>
                  <td style={s.td}>
                    <span style={{ fontWeight: 500 }}>{triggerLabel}</span>
                    {listName && <span style={{ fontSize: "0.74rem", color: "#6B7280", display: "block" }}>List: {listName}</span>}
                  </td>
                  <td style={s.td}>
                    <span style={{ background: "#F3F4F6", padding: "2px 8px", borderRadius: 10, fontSize: "0.75rem", fontWeight: 600 }}>
                      {wf.messages?.length || 0} step(s)
                    </span>
                  </td>
                  <td style={s.td}>
                    <span style={{
                      padding: "3px 10px", borderRadius: 12, fontSize: "0.72rem", fontWeight: 600, textTransform: "capitalize",
                      background: wf.status === "active" ? "#DCFCE7" : wf.status === "paused" ? "#FEF3C7" : "#F3F4F6",
                      color: wf.status === "active" ? "#166534" : wf.status === "paused" ? "#92400E" : "#4B5563"
                    }}>
                      {wf.status || "draft"}
                    </span>
                  </td>
                  <td style={s.td}>
                    <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
                      <button style={{ ...s.btnGhost, background: "#E0F2FE", color: "#0369A1" }} onClick={() => setActiveWorkflow(wf)}>
                        <Edit3 size={12} /> Builder
                      </button>
                      {wf.status === "active" && (
                        <button title="Run manual test" style={{ ...s.btnGhost, background: "#D1FAE5", color: "#065F46" }} onClick={() => setTestingWorkflow(wf)}>
                          <Play size={11} /> Test
                        </button>
                      )}
                      <button
                        title={wf.status === "active" ? "Pause" : "Activate"}
                        style={{ ...s.btnGhost, color: wf.status === "active" ? "#D97706" : "#059669" }}
                        onClick={() => toggleStatus(wf)}
                      >
                        <Power size={13} />
                      </button>
                      <button
                        onClick={async () => {
                          if (confirm(`Delete workflow "${wf.name}"?`)) {
                            try { await brevoAutomationsApi.remove(wf.id); showToast("Workflow deleted"); load() } catch (e) { showToast(e.message, "error") }
                          }
                        }}
                        style={{ background: "none", border: "none", cursor: "pointer", color: "#9CA3AF" }}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      {showCreateModal && (
        <CreateWorkflowModal
          lists={lists}
          onClose={() => setShowCreateModal(false)}
          onCreated={(newWf) => {
            setShowCreateModal(false)
            showToast("Workflow created")
            load()
            if (newWf) setActiveWorkflow(newWf)
          }}
          onError={m => showToast(m, "error")}
        />
      )}

      {testingWorkflow && (
        <TestWorkflowModal
          workflow={testingWorkflow}
          onClose={() => setTestingWorkflow(null)}
          onTriggered={() => {
            setTestingWorkflow(null)
            showToast("Workflow manually triggered! Check Logs tab.")
          }}
          onError={m => showToast(m, "error")}
        />
      )}
      <Toast toast={toast} />
    </div>
  )
}

function CreateWorkflowModal({ lists, onClose, onCreated, onError }) {
  const [name, setName] = useState("")
  const [triggerType, setTriggerType] = useState("manual")
  const [listId, setListId] = useState("")
  const [saving, setSaving] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    if (!name.trim()) return
    setSaving(true)
    try {
      const trigger_config = (triggerType === "contact_added_to_list" || triggerType === "contact_removed_from_list") && listId ? { list_id: listId } : {}
      const created = await brevoAutomationsApi.create({ name, trigger_type: triggerType, trigger_config })
      onCreated(created)
    } catch (e) { onError(e.message) } finally { setSaving(false) }
  }

  return (
    <Modal title="New Automation Workflow" onClose={onClose}>
      <form onSubmit={submit}>
        <label style={s.label}>Workflow Name</label>
        <input style={s.input} value={name} onChange={e => setName(e.target.value)} placeholder="e.g. Welcome Onboarding Series" autoFocus required />

        <label style={{ ...s.label, marginTop: 14 }}>Trigger Event</label>
        <select style={s.input} value={triggerType} onChange={e => setTriggerType(e.target.value)}>
          {TRIGGERS.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
        </select>
        <p style={{ fontSize: "0.74rem", color: "#6B7280", margin: "4px 0 10px" }}>
          {TRIGGERS.find(t => t.value === triggerType)?.desc}
        </p>

        {(triggerType === "contact_added_to_list" || triggerType === "contact_removed_from_list") && (
          <>
            <label style={s.label}>Select Contact List</label>
            <select style={s.input} value={listId} onChange={e => setListId(e.target.value)} required>
              <option value="">Choose list...</option>
              {lists.map(l => <option key={l.id} value={l.id}>{l.name}</option>)}
            </select>
          </>
        )}

        <button type="submit" disabled={saving} style={{ ...s.btn, marginTop: 20, width: "100%", justifyContent: "center" }}>
          {saving ? "Creating..." : "Create & Open Builder"}
        </button>
      </form>
    </Modal>
  )
}

function WorkflowBuilderView({ workflow, lists, allWorkflows, onBack, onReload, showToast }) {
  const [messages, setMessages] = useState(workflow.messages || [])
  const [showAddModal, setShowAddModal] = useState(false)
  const [branchContext, setBranchContext] = useState(null)

  const reloadMessages = async () => {
    try {
      const res = await brevoAutomationsApi.listMessages(workflow.id)
      setMessages(res)
      onReload()
    } catch (e) { showToast(e.message, "error") }
  }

  const triggerObj = TRIGGERS.find(t => t.value === workflow.trigger_type)
  const triggerLabel = triggerObj ? triggerObj.label : workflow.trigger_type

  return (
    <div>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 20 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <button
            type="button"
            style={{ ...s.btnGhost, cursor: "pointer" }}
            onClick={(e) => { e.preventDefault(); e.stopPropagation(); onBack(); }}
          >
            <ArrowLeft size={16} /> Back to Workflows
          </button>
          <div>
            <h1 style={{ fontFamily: "inherit", fontSize: "1.3rem", fontWeight: 600, color: "#111", margin: 0, display: "flex", alignItems: "center", gap: 8 }}>
              {workflow.name}
              <span style={{
                padding: "2px 8px", borderRadius: 12, fontSize: "0.7rem", fontWeight: 600, textTransform: "capitalize",
                background: workflow.status === "active" ? "#DCFCE7" : workflow.status === "paused" ? "#FEF3C7" : "#F3F4F6",
                color: workflow.status === "active" ? "#166534" : workflow.status === "paused" ? "#92400E" : "#4B5563"
              }}>
                {workflow.status}
              </span>
            </h1>
            <span style={{ fontSize: "0.78rem", color: "#6B7280" }}>
              Trigger: <strong>{triggerLabel}</strong>
            </span>
          </div>
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          <button
            style={{ ...s.btn, background: workflow.status === "active" ? "#D97706" : "#059669" }}
            onClick={async () => {
              try {
                const nextSt = workflow.status === "active" ? "paused" : "active"
                await brevoAutomationsApi.update(workflow.id, { status: nextSt })
                showToast(`Workflow is now ${nextSt}`)
                onReload()
              } catch (e) { showToast(e.message, "error") }
            }}
          >
            <Power size={14} /> {workflow.status === "active" ? "Pause Workflow" : "Activate Workflow"}
          </button>
        </div>
      </div>

      <div style={{ ...s.panel, minHeight: 450, background: "#FAFDFD", display: "flex", flexDirection: "column", alignItems: "center", padding: "32px 20px" }}>
        {/* Trigger Node */}
        <div style={{
          background: "#0EA5B7", color: "#fff", padding: "14px 20px", borderRadius: 12, width: 340, textAlign: "center",
          boxShadow: "0 4px 6px -1px rgba(14, 165, 183, 0.2)", display: "flex", flexDirection: "column", alignItems: "center", gap: 6
        }}>
          <span style={{ fontSize: "0.7rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: 0.8, opacity: 0.9 }}>TRIGGER</span>
          <span style={{ fontSize: "0.92rem", fontWeight: 600 }}>{triggerLabel}</span>
          {workflow.trigger_config?.list_id && (
            <span style={{ fontSize: "0.75rem", opacity: 0.9 }}>
              List: {lists.find(l => l.id === workflow.trigger_config.list_id)?.name || workflow.trigger_config.list_id}
            </span>
          )}
        </div>

        {/* Tree flow */}
        {messages.length === 0 ? (
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", margin: "24px 0" }}>
            <ArrowDown color="#0EA5B7" size={24} style={{ margin: "8px 0" }} />
            <button style={s.btn} onClick={() => { setBranchContext(null); setShowAddModal(true) }}>
              <Plus size={14} /> Add First Step (Rule / Action)
            </button>
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", width: "100%", maxWidth: 640 }}>
            {messages.map((step, idx) => (
              <NodeStepCard
                key={step.id || idx}
                step={step}
                stepIndex={idx}
                totalSteps={messages.length}
                lists={lists}
                allWorkflows={allWorkflows}
                onAddNext={() => { setBranchContext({ parentId: step.id, branch: "next" }); setShowAddModal(true) }}
                onAddBranchTrue={() => { setBranchContext({ parentId: step.id, branch: "true" }); setShowAddModal(true) }}
                onAddBranchFalse={() => { setBranchContext({ parentId: step.id, branch: "false" }); setShowAddModal(true) }}
                onDelete={async () => {
                  if (confirm("Delete this step?")) {
                    try {
                      await brevoAutomationsApi.deleteMessage(step.id)
                      showToast("Step deleted")
                      reloadMessages()
                    } catch (e) { showToast(e.message, "error") }
                  }
                }}
              />
            ))}

            <div style={{ margin: "20px 0", display: "flex", flexDirection: "column", alignItems: "center" }}>
              <ArrowDown color="#9CA3AF" size={20} />
              <button style={{ ...s.btnGhost, background: "#E5E7EB", marginTop: 8 }} onClick={() => { setBranchContext(null); setShowAddModal(true) }}>
                <Plus size={13} /> Add End Step
              </button>
            </div>
          </div>
        )}
      </div>

      {showAddModal && (
        <AddStepModal
          workflowId={workflow.id}
          nextOrder={messages.length}
          branchContext={branchContext}
          lists={lists}
          allWorkflows={allWorkflows}
          onClose={() => setShowAddModal(false)}
          onAdded={() => {
            setShowAddModal(false)
            showToast("Step added")
            reloadMessages()
          }}
          onError={m => showToast(m, "error")}
        />
      )}
    </div>
  )
}

function NodeStepCard({ step, stepIndex, totalSteps, lists, allWorkflows, onAddNext, onAddBranchTrue, onAddBranchFalse, onDelete }) {
  const stepMeta = STEP_TYPES.find(t => t.value === step.step_type) || { label: step.step_type, icon: Clock, category: "action" }
  const IconComp = stepMeta.icon

  const isBranch = step.step_type === "condition" || step.step_type === "percentage_split"

  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", width: "100%", margin: "8px 0" }}>
      <ArrowDown color="#9CA3AF" size={20} style={{ margin: "4px 0" }} />

      <div style={{
        background: "#fff", border: `1px solid ${stepMeta.category === "rule" ? "#3B82F6" : "#10B981"}`,
        borderRadius: 12, padding: 14, width: 360, boxShadow: "0 2px 4px rgba(0,0,0,0.04)"
      }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 6 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <div style={{
              width: 28, height: 28, borderRadius: 6, display: "flex", alignItems: "center", justifyContent: "center",
              background: stepMeta.category === "rule" ? "#EFF6FF" : "#ECFDF5",
              color: stepMeta.category === "rule" ? "#2563EB" : "#059669"
            }}>
              <IconComp size={15} />
            </div>
            <span style={{ fontSize: "0.84rem", fontWeight: 600, color: "#111827" }}>
              Step {step.step_order + 1}: {stepMeta.label}
            </span>
          </div>
          <button onClick={onDelete} style={{ background: "none", border: "none", cursor: "pointer", color: "#9CA3AF" }}>
            <Trash2 size={13} />
          </button>
        </div>

        {step.subject && (
          <div style={{ fontSize: "0.8rem", color: "#374151", margin: "4px 0", fontWeight: 500 }}>
            {step.subject}
          </div>
        )}

        {step.step_type === "wait" && (
          <div style={{ fontSize: "0.76rem", color: "#6B7280" }}>
            Wait duration: {step.config?.minutes ?? step.delay_minutes} minute(s)
          </div>
        )}

        {step.step_type === "condition" && (
          <div style={{ fontSize: "0.75rem", color: "#4B5563", background: "#F3F4F6", padding: "4px 8px", borderRadius: 6, marginTop: 4 }}>
            IF: {JSON.stringify(step.config?.condition || step.config || {})}
          </div>
        )}

        {step.step_type === "percentage_split" && (
          <div style={{ fontSize: "0.75rem", color: "#4B5563", background: "#F3F4F6", padding: "4px 8px", borderRadius: 6, marginTop: 4 }}>
            A/B Split: {step.config?.percentage || 50}% True / {100 - (step.config?.percentage || 50)}% False
          </div>
        )}

        {step.step_type === "send_email" && step.content && (
          <div style={{ fontSize: "0.72rem", color: "#9CA3AF", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
            HTML: {step.content.slice(0, 60)}...
          </div>
        )}
      </div>

      {isBranch && (
        <div style={{ display: "flex", gap: 32, marginTop: 12, width: "100%", justifyContent: "center" }}>
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", flex: 1 }}>
            <span style={{ fontSize: "0.7rem", fontWeight: 700, color: "#166534", background: "#DCFCE7", padding: "2px 8px", borderRadius: 10 }}>
              YES / TRUE
            </span>
            <button style={{ ...s.btnGhost, fontSize: "0.7rem", padding: "4px 8px", marginTop: 6 }} onClick={onAddBranchTrue}>
              <Plus size={11} /> Add True Action
            </button>
          </div>
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", flex: 1 }}>
            <span style={{ fontSize: "0.7rem", fontWeight: 700, color: "#991B1B", background: "#FEE2E2", padding: "2px 8px", borderRadius: 10 }}>
              NO / FALSE
            </span>
            <button style={{ ...s.btnGhost, fontSize: "0.7rem", padding: "4px 8px", marginTop: 6 }} onClick={onAddBranchFalse}>
              <Plus size={11} /> Add False Action
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

function AddStepModal({ workflowId, nextOrder, branchContext, lists, allWorkflows, onClose, onAdded, onError }) {
  const [stepType, setStepType] = useState("send_email")
  const [subject, setSubject] = useState("")
  const [content, setContent] = useState("")
  const [delayVal, setDelayVal] = useState(60)
  const [delayUnit, setDelayUnit] = useState("minutes")
  const [selectedListId, setSelectedListId] = useState("")
  const [tagName, setTagName] = useState("")
  const [statusVal, setStatusVal] = useState("subscribed")
  const [dealTitle, setDealTitle] = useState("")
  const [dealValue, setDealValue] = useState(500)
  const [taskTitle, setTaskTitle] = useState("")
  const [targetWfId, setTargetWfId] = useState("")
  const [splitPct, setSplitPct] = useState(50)
  // Condition builder
  const [condField, setCondField] = useState("email")
  const [condOp, setCondOp] = useState("contains")
  const [condVal, setCondVal] = useState("")
  const [saving, setSaving] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    setSaving(true)
    try {
      let config = {}
      let delay_minutes = 0

      if (stepType === "wait") {
        const mult = delayUnit === "hours" ? 60 : delayUnit === "days" ? 1440 : 1
        delay_minutes = Number(delayVal) * mult
        config = { minutes: delay_minutes }
      } else if (stepType === "wait_until_event") {
        config = { event_name: subject || "any", timeout_minutes: Number(delayVal) }
      } else if (stepType === "condition") {
        config = { condition: { field: condField, operator: condOp, value: condVal } }
      } else if (stepType === "percentage_split") {
        config = { percentage: Number(splitPct) }
      } else if (stepType === "add_to_list" || stepType === "remove_from_list") {
        config = { list_id: selectedListId }
      } else if (stepType === "add_tag" || stepType === "remove_tag") {
        config = { tag: tagName }
      } else if (stepType === "change_status") {
        config = { status: statusVal }
      } else if (stepType === "create_deal") {
        config = { title: dealTitle || "New Deal", value: Number(dealValue) }
      } else if (stepType === "create_crm_task") {
        config = { title: taskTitle || "Follow up" }
      } else if (stepType === "start_automation") {
        config = { automation_id: targetWfId }
      }

      const payload = {
        step_type: stepType,
        subject: stepType === "send_email" ? subject : (subject || stepType),
        content: stepType === "send_email" ? content : null,
        step_order: Number(nextOrder),
        delay_minutes,
        config,
      }

      const created = await brevoAutomationsApi.createMessage(workflowId, payload)
      if (branchContext && branchContext.parentId && created && created.id) {
        if (branchContext.branch === "true") {
          await brevoAutomationsApi.updateMessage(branchContext.parentId, { branch_true_step_id: created.id })
        } else if (branchContext.branch === "false") {
          await brevoAutomationsApi.updateMessage(branchContext.parentId, { branch_false_step_id: created.id })
        } else if (branchContext.branch === "next") {
          await brevoAutomationsApi.updateMessage(branchContext.parentId, { next_step_id: created.id })
        }
      }
      onAdded()
    } catch (e) { onError(e.message) } finally { setSaving(false) }
  }

  return (
    <Modal title="Add Workflow Step" onClose={onClose}>
      <form onSubmit={submit}>
        <label style={s.label}>Step Type</label>
        <select style={s.input} value={stepType} onChange={e => setStepType(e.target.value)}>
          <optgroup label="Rules">
            {STEP_TYPES.filter(t => t.category === "rule").map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
          </optgroup>
          <optgroup label="Actions">
            {STEP_TYPES.filter(t => t.category === "action").map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
          </optgroup>
        </select>
        <p style={{ fontSize: "0.74rem", color: "#6B7280", margin: "4px 0 12px" }}>
          {STEP_TYPES.find(t => t.value === stepType)?.desc}
        </p>

        {stepType === "send_email" && (
          <>
            <label style={s.label}>Email Subject</label>
            <input style={s.input} value={subject} onChange={e => setSubject(e.target.value)} placeholder="e.g. Welcome {{first_name}}!" required />
            <label style={{ ...s.label, marginTop: 10 }}>HTML Content</label>
            <textarea style={s.textarea} value={content} onChange={e => setContent(e.target.value)} placeholder="<p>Hi {{first_name}}, thank you for joining...</p>" required />
          </>
        )}

        {stepType === "wait" && (
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
            <div>
              <label style={s.label}>Duration</label>
              <input type="number" style={s.input} value={delayVal} onChange={e => setDelayVal(e.target.value)} min={1} required />
            </div>
            <div>
              <label style={s.label}>Unit</label>
              <select style={s.input} value={delayUnit} onChange={e => setDelayUnit(e.target.value)}>
                <option value="minutes">Minutes</option>
                <option value="hours">Hours</option>
                <option value="days">Days</option>
              </select>
            </div>
          </div>
        )}

        {stepType === "condition" && (
          <div style={{ background: "#F9FAFB", padding: 12, borderRadius: 8, border: "1px solid #E5E7EB" }}>
            <label style={s.label}>Condition Field</label>
            <select style={s.input} value={condField} onChange={e => setCondField(e.target.value)}>
              <option value="email">Contact Email</option>
              <option value="first_name">First Name</option>
              <option value="country">Country</option>
              <option value="language">Language</option>
              <option value="status">Status</option>
              <option value="tags">Tags</option>
              <option value="attribute:idioma">Attribute: idioma</option>
            </select>
            <label style={{ ...s.label, marginTop: 8 }}>Operator</label>
            <select style={s.input} value={condOp} onChange={e => setCondOp(e.target.value)}>
              <option value="equals">equals</option>
              <option value="not_equals">does not equal</option>
              <option value="contains">contains</option>
              <option value="does_not_contain">does not contain</option>
              <option value="is_empty">is empty</option>
              <option value="not_empty">is not empty</option>
            </select>
            <label style={{ ...s.label, marginTop: 8 }}>Value</label>
            <input style={s.input} value={condVal} onChange={e => setCondVal(e.target.value)} placeholder="e.g. FR or US" />
          </div>
        )}

        {stepType === "percentage_split" && (
          <div>
            <label style={s.label}>True Branch Percentage ({splitPct}%)</label>
            <input type="range" min="1" max="99" value={splitPct} onChange={e => setSplitPct(e.target.value)} style={{ width: "100%" }} />
          </div>
        )}

        {(stepType === "add_to_list" || stepType === "remove_from_list") && (
          <>
            <label style={s.label}>Target List</label>
            <select style={s.input} value={selectedListId} onChange={e => setSelectedListId(e.target.value)} required>
              <option value="">Select List...</option>
              {lists.map(l => <option key={l.id} value={l.id}>{l.name}</option>)}
            </select>
          </>
        )}

        {(stepType === "add_tag" || stepType === "remove_tag") && (
          <>
            <label style={s.label}>Tag Name</label>
            <input style={s.input} value={tagName} onChange={e => setTagName(e.target.value)} placeholder="e.g. VIP, Engaged" required />
          </>
        )}

        {stepType === "change_status" && (
          <>
            <label style={s.label}>New Status</label>
            <select style={s.input} value={statusVal} onChange={e => setStatusVal(e.target.value)}>
              <option value="subscribed">subscribed</option>
              <option value="unsubscribed">unsubscribed</option>
            </select>
          </>
        )}

        {stepType === "create_deal" && (
          <>
            <label style={s.label}>Deal Title</label>
            <input style={s.input} value={dealTitle} onChange={e => setDealTitle(e.target.value)} placeholder="e.g. Tour Package Lead" required />
            <label style={{ ...s.label, marginTop: 8 }}>Deal Value ($)</label>
            <input type="number" style={s.input} value={dealValue} onChange={e => setDealValue(e.target.value)} />
          </>
        )}

        {stepType === "create_crm_task" && (
          <>
            <label style={s.label}>Task Title</label>
            <input style={s.input} value={taskTitle} onChange={e => setTaskTitle(e.target.value)} placeholder="e.g. Call customer for feedback" required />
          </>
        )}

        {stepType === "start_automation" && (
          <>
            <label style={s.label}>Target Workflow</label>
            <select style={s.input} value={targetWfId} onChange={e => setTargetWfId(e.target.value)} required>
              <option value="">Select Target Automation...</option>
              {allWorkflows.map(w => <option key={w.id} value={w.id}>{w.name}</option>)}
            </select>
          </>
        )}

        <button type="submit" disabled={saving} style={{ ...s.btn, marginTop: 16, width: "100%", justifyContent: "center" }}>
          {saving ? "Saving Step..." : "Save Step"}
        </button>
      </form>
    </Modal>
  )
}

function TestWorkflowModal({ workflow, onClose, onTriggered, onError }) {
  const [contacts, setContacts] = useState([])
  const [selectedContactId, setSelectedContactId] = useState("")
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    brevoContactsApi.list({ skip: 0, limit: 100 })
      .then(res => {
        const items = res?.items || []
        setContacts(items)
        if (items.length > 0) setSelectedContactId(items[0].id)
      })
      .catch(e => onError(e.message || "Failed to load contacts"))
      .finally(() => setLoading(false))
  }, [onError])

  const submit = async (e) => {
    e.preventDefault()
    if (!selectedContactId) return
    setSaving(true)
    try {
      await brevoAutomationsApi.trigger(workflow.id, selectedContactId)
      onTriggered()
    } catch (e) {
      onError(e.message || "Failed to trigger workflow")
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal title={`Test Workflow: ${workflow.name}`} onClose={onClose}>
      <form onSubmit={submit}>
        <p style={{ fontFamily: "inherit", fontSize: "0.78rem", color: "#6B7280", margin: "0 0 16px", lineHeight: "1.4" }}>
          Manually trigger this workflow's message steps for a specific contact profile.
        </p>

        <label style={s.label}>Choose Contact</label>
        {loading ? (
          <span style={{ fontSize: "0.8rem", color: "#6B7280" }}>Loading contacts...</span>
        ) : contacts.length === 0 ? (
          <span style={{ fontSize: "0.8rem", color: "#EF4444" }}>No contacts found. Create a contact first!</span>
        ) : (
          <select style={s.input} value={selectedContactId} onChange={e => setSelectedContactId(e.target.value)} required>
            {contacts.map(c => (
              <option key={c.id} value={c.id}>
                {[c.first_name, c.last_name].filter(Boolean).join(" ") || "—"} ({c.email})
              </option>
            ))}
          </select>
        )}

        <button 
          type="submit" 
          disabled={saving || contacts.length === 0} 
          style={{ ...s.btn, marginTop: 20, width: "100%", justifyContent: "center", background: "#10B981" }}
        >
          {saving ? "Triggering..." : "Run Test Run"}
        </button>
      </form>
    </Modal>
  )
}
