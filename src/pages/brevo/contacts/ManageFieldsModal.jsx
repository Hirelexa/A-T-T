import { useState } from "react"
import { Lock, Pencil, Trash2, Plus } from "lucide-react"
import { useLanguage } from "../../../i18n"
import { brevoContactsApi } from "../../../lib/brevoApi"
import { isMaster } from "../../../lib/api"
import { Modal, InlineMessage } from "./ui"
import { fieldKey, fieldLabel, groupFields, groupLabel } from "./contactFields"

// Same rule as the backend (brevo schemas CONTACT_FIELD_KEY_PATTERN).
const KEY_RE = /^[a-z][a-z0-9_]{0,62}$/
const TYPES = [
  ["text", "Text"],
  ["number", "Number"],
  ["date", "Date"],
  ["boolean", "Yes / No"],
  ["category", "List (one choice)"],
  ["multi", "List (several choices)"],
]
const hasOptions = (type) => type === "category" || type === "multi"
const toKey = (label) => String(label || "").trim()
  .replace(/[^a-zA-Z0-9]+/g, "_").replace(/^_+|_+$/g, "").toLowerCase()
  .replace(/^[^a-z]+/, "")
const parseOptions = (text) => String(text || "").split("\n").map(o => o.trim()).filter(Boolean)

const inputCls = "w-full px-3 py-2 border border-gray-200 rounded-lg text-sm outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/10 bg-white"
const labelCls = "block text-[11px] font-bold uppercase tracking-wider text-gray-500 mb-1"

// Database -> Contacts -> "Manage fields": the contact field dictionary.
// Standard fields are locked. Custom fields can be added, edited (label, type,
// options; the key never changes because values are stored under it) and,
// by a Master User, deleted.
export default function ManageFieldsModal({ fields, onClose, onChanged }) {
  const { t } = useLanguage()
  const master = isMaster()
  // editing: null = closed, {} = new field, field object = edit
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState({ label: "", key: "", type: "text", options: "" })
  const [keyTouched, setKeyTouched] = useState(false)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState(null)

  const typeLabel = (type) => t(`contacts.field_type_${type}`, (TYPES.find(([v]) => v === type) || [type, type])[1])

  const openNew = () => {
    setEditing({})
    setForm({ label: "", key: "", type: "text", options: "" })
    setKeyTouched(false)
    setMessage(null)
  }
  const openEdit = (f) => {
    setEditing(f)
    setForm({ label: f.label || "", key: fieldKey(f), type: f.type || "text", options: (f.options || []).join("\n") })
    setMessage(null)
  }

  const reload = () => brevoContactsApi.listAttributes().then(list => onChanged(list))

  const save = async (e) => {
    e.preventDefault()
    const isNew = !editing?.id
    const label = form.label.trim()
    const key = form.key.trim()
    if (!label) { setMessage({ type: "error", text: t("contacts.field_label_required", "Enter a label.") }); return }
    if (isNew && !KEY_RE.test(key)) {
      setMessage({ type: "error", text: t("contacts.field_key_invalid", "The key must use lowercase letters, digits and _ and start with a letter.") })
      return
    }
    const options = hasOptions(form.type) ? parseOptions(form.options) : []
    if (hasOptions(form.type) && options.length === 0) {
      setMessage({ type: "error", text: t("contacts.field_options_required", "Enter at least one choice (one per line).") })
      return
    }
    setBusy(true)
    setMessage(null)
    try {
      if (isNew) {
        await brevoContactsApi.createAttribute({ key, label, type: form.type, field_group: "custom", options })
      } else {
        await brevoContactsApi.updateAttribute(editing.id, { label, type: form.type, options })
      }
      await reload()
      setEditing(null)
      setMessage({ type: "success", text: isNew ? t("contacts.field_created", "Field added to the contact database.") : t("contacts.field_updated", "Field updated.") })
    } catch (err) {
      setMessage({ type: "error", text: err.message })
    } finally {
      setBusy(false)
    }
  }

  const remove = async (f) => {
    const ok = window.confirm(t("contacts.field_delete_confirm", "Delete this field? The values already saved on contacts are kept but no longer shown as a field."))
    if (!ok) return
    setBusy(true)
    setMessage(null)
    try {
      await brevoContactsApi.deleteAttribute(f.id)
      await reload()
      if (editing?.id === f.id) setEditing(null)
      setMessage({ type: "success", text: t("contacts.field_deleted", "Field deleted.") })
    } catch (err) {
      setMessage({ type: "error", text: err.message })
    } finally {
      setBusy(false)
    }
  }

  const realFields = fields.filter(f => f.id && !String(f.id).startsWith("fallback-"))

  return (
    <Modal title={t("contacts.manage_fields", "Manage fields")} onClose={onClose} wide>
      <div className="space-y-4">
        <p className="text-xs text-gray-500">
          {t("contacts.manage_fields_help", "The fields every contact can have. Standard fields are fixed. Add a field for a new concept and it can be used in contact forms, in the table columns and on every contact.")}
        </p>
        <InlineMessage message={message} onDismiss={() => setMessage(null)} />

        {editing ? (
          <form onSubmit={save} className="border border-gray-200 rounded-xl p-4 space-y-3 bg-gray-50/50">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className={labelCls}>{t("contacts.field_label", "Label")}</label>
                <input
                  className={inputCls}
                  value={form.label}
                  onChange={e => {
                    const label = e.target.value
                    setForm(p => ({ ...p, label, key: !editing.id && !keyTouched ? toKey(label) : p.key }))
                  }}
                  autoFocus
                />
              </div>
              <div>
                <label className={labelCls}>{t("contacts.field_key", "Key")}</label>
                <input
                  className={`${inputCls} font-mono ${editing.id ? "bg-gray-100 text-gray-500" : ""}`}
                  value={form.key}
                  disabled={!!editing.id}
                  onChange={e => { setKeyTouched(true); setForm(p => ({ ...p, key: e.target.value })) }}
                />
              </div>
              <div>
                <label className={labelCls}>{t("contacts.field_type", "Type")}</label>
                <select className={inputCls} value={form.type} onChange={e => setForm(p => ({ ...p, type: e.target.value }))}>
                  {TYPES.map(([v]) => <option key={v} value={v}>{typeLabel(v)}</option>)}
                </select>
              </div>
              {hasOptions(form.type) && (
                <div>
                  <label className={labelCls}>{t("contacts.field_options", "Choices (one per line)")}</label>
                  <textarea className={inputCls} rows={4} value={form.options} onChange={e => setForm(p => ({ ...p, options: e.target.value }))} />
                </div>
              )}
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setEditing(null)} className="px-3 py-2 rounded-lg text-sm font-semibold text-gray-600 hover:bg-gray-100 cursor-pointer">
                {t("actions.cancel", "Cancel")}
              </button>
              <button type="submit" disabled={busy} className="px-4 py-2 rounded-lg text-sm font-semibold text-white bg-[#2563EB] hover:bg-[#1D4ED8] disabled:opacity-60 cursor-pointer">
                {busy ? t("actions.saving", "Saving...") : t("actions.save", "Save")}
              </button>
            </div>
          </form>
        ) : (
          <button type="button" onClick={openNew} className="inline-flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-semibold text-[#2563EB] border border-[#2563EB]/30 hover:bg-blue-50 cursor-pointer">
            <Plus size={14} /> {t("contacts.add_field", "Add field")}
          </button>
        )}

        {realFields.length === 0 ? (
          <p className="text-xs text-gray-400 italic">{t("contacts.fields_unavailable", "The field list could not be loaded.")}</p>
        ) : groupFields(realFields).map(({ group, fields: list }) => (
          <div key={group}>
            <div className="text-[11px] font-bold uppercase tracking-wider text-gray-400 mb-1.5">{groupLabel(group, t)}</div>
            <div className="border border-gray-100 rounded-lg divide-y divide-gray-100">
              {list.map(f => (
                <div key={f.id} className="flex items-center justify-between gap-3 px-3 py-2">
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-gray-800 truncate">{fieldLabel(f, t)}</div>
                    <div className="text-[11px] text-gray-400 font-mono truncate">
                      {fieldKey(f)} · {typeLabel(f.type)}{hasOptions(f.type) && f.options?.length ? ` · ${f.options.length} ${t("contacts.field_choices", "choices")}` : ""}
                    </div>
                  </div>
                  {f.is_system ? (
                    <span className="inline-flex items-center gap-1 text-[11px] text-gray-400 shrink-0" title={t("contacts.field_standard_locked", "Standard field: it can't be changed")}>
                      <Lock size={12} /> {t("contacts.field_standard", "Standard")}
                    </span>
                  ) : (
                    <div className="flex items-center gap-1 shrink-0">
                      <button type="button" onClick={() => openEdit(f)} disabled={busy} title={t("actions.edit", "Edit")} className="p-1.5 rounded-lg text-gray-500 hover:text-[#2563EB] hover:bg-blue-50 cursor-pointer">
                        <Pencil size={14} />
                      </button>
                      {master && (
                        <button type="button" onClick={() => remove(f)} disabled={busy} title={t("actions.delete", "Delete")} className="p-1.5 rounded-lg text-gray-500 hover:text-red-600 hover:bg-red-50 cursor-pointer">
                          <Trash2 size={14} />
                        </button>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </Modal>
  )
}
