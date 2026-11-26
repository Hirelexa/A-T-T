import { useMemo, useState } from "react"
import { useLanguage } from "../../../i18n"
import { brevoContactsApi } from "../../../lib/brevoApi"
import { formatDateTime } from "../../../utils/dates"
import ContactFieldInput from "./ContactFieldInput"
import { Modal, InlineMessage } from "./ui"
import {
  fieldKey, fieldLabel, groupFields, groupLabel, resolveFieldValue,
  toFormValue, toStoredValue, computeAge,
} from "./contactFields"

// Contact columns the POST/PUT /contacts endpoints accept. Other mapped
// columns (email after creation, marketing_opt_in) are not written here.
const WRITABLE_COLUMNS = new Set(["first_name", "last_name", "phone", "country", "language"])
const READ_ONLY_KEYS = new Set(["email", "marketing_opt_in"])

const same = (a, b) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null)

// Create / edit form built from the contact field dictionary, grouped by
// field_group. Saving writes mapped columns as columns and everything else
// into `attributes`, merged onto the contact's current attributes so no
// other key is ever dropped. Only changed fields are sent.
export default function ContactFormModal({ contact, fields: fieldsProp, lists = [], onClose, onSaved }) {
  const { t } = useLanguage()
  const isEdit = !!contact
  // The dictionary is frozen while the dialog is open so a late reload can't
  // reshuffle the inputs or the "changed" comparison.
  const [fields] = useState(fieldsProp)

  const editable = useMemo(() => fields.filter(f => !READ_ONLY_KEYS.has(fieldKey(f))), [fields])
  const initial = useMemo(() => {
    const out = {}
    for (const f of editable) out[fieldKey(f)] = toFormValue(f, resolveFieldValue(contact, f))
    return out
  }, [editable, contact])

  const [values, setValues] = useState(initial)
  const [email, setEmail] = useState("")
  const [listIds, setListIds] = useState([])
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState(null)
  // Marketing consent recorded by staff from this dialog (the contact as saved).
  const [consentNote, setConsentNote] = useState(null) // null = closed
  const [consentSaved, setConsentSaved] = useState(null)
  const [consentSaving, setConsentSaving] = useState(false)
  // Closing after recording consent reloads the table (the status changed).
  const close = () => (consentSaved ? onSaved(consentSaved, false) : onClose())

  const recordConsent = async () => {
    setConsentSaving(true)
    setMessage(null)
    try {
      const saved = await brevoContactsApi.recordConsent(contact.id, consentNote.trim())
      setConsentSaved(saved)
      setConsentNote(null)
      setMessage({ type: "success", text: t("contacts.form.consent_recorded", "Marketing consent recorded. This contact can now receive campaigns.") })
    } catch (err) {
      setMessage({ type: "error", text: err.message })
    } finally {
      setConsentSaving(false)
    }
  }

  const setValue = (key, v) => setValues(prev => ({ ...prev, [key]: v }))
  const toggleList = (id) => setListIds(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id])

  const submit = async (e) => {
    e.preventDefault()
    setMessage(null)
    const changed = editable.filter(f => !same(values[fieldKey(f)], initial[fieldKey(f)]))

    if (!isEdit && !email.trim()) {
      setMessage({ type: "error", text: t("contacts.form.email_required", "Email address is required.") })
      return
    }
    if (isEdit && changed.length === 0) {
      close()
      return
    }

    setSaving(true)
    try {
      let saved
      if (isEdit) {
        // Merge onto the freshest attributes so a form submission that
        // arrived while this dialog was open is not overwritten.
        const fresh = await brevoContactsApi.get(contact.id).catch(() => contact)
        const attributes = { ...(fresh?.attributes || {}) }
        const payload = {}
        let attrsChanged = false
        for (const f of changed) {
          const key = fieldKey(f)
          const v = toStoredValue(f, values[key])
          if (f.maps_to_column && WRITABLE_COLUMNS.has(f.maps_to_column)) {
            payload[f.maps_to_column] = v
          } else if (!f.maps_to_column) {
            attributes[key] = v
            attrsChanged = true
          }
        }
        if (attrsChanged) payload.attributes = attributes
        saved = await brevoContactsApi.update(contact.id, payload)
      } else {
        const payload = { email: email.trim(), list_ids: listIds, attributes: {} }
        for (const f of editable) {
          const key = fieldKey(f)
          const v = toStoredValue(f, values[key])
          if (v === null || v === false) continue
          if (f.maps_to_column && WRITABLE_COLUMNS.has(f.maps_to_column)) payload[f.maps_to_column] = v
          else if (!f.maps_to_column) payload.attributes[key] = v
        }
        saved = await brevoContactsApi.create(payload)
      }
      onSaved(saved, !isEdit)
    } catch (err) {
      setMessage({ type: "error", text: err.message || t("contacts.form.save_failed", "Could not save the contact.") })
    } finally {
      setSaving(false)
    }
  }

  const renderReadOnly = (f) => {
    const key = fieldKey(f)
    if (key === "email") {
      return <div className="px-3 py-2 rounded-lg bg-gray-50 border border-gray-100 text-sm text-gray-800 break-all">{contact?.email || "—"}</div>
    }
    // marketing_opt_in: granted by the person on a website form, or recorded
    // by staff (with how and when the person agreed) when they agreed another
    // way. Never a plain checkbox; subscription status is edited in the detail view.
    const shown = consentSaved || contact
    const optIn = shown?.marketing_opt_in
    return (
      <div className="text-xs text-gray-600 space-y-0.5">
        <div className="text-sm font-semibold text-gray-800">
          {optIn === true ? t("common.yes", "Yes") : optIn === false ? t("common.no", "No") : "—"}
          {optIn && shown?.consent_at ? ` · ${formatDateTime(shown.consent_at)}` : ""}
          {optIn && shown?.consent_source ? ` · ${shown.consent_source}` : ""}
        </div>
        <div className="text-[11px] text-gray-400">
          {t("contacts.form.consent_note", "Recorded when the person opts in on a website form. Use the subscription status to unsubscribe.")}
        </div>
        {isEdit && !optIn && (consentNote === null ? (
          <button
            type="button"
            onClick={() => setConsentNote("")}
            className="mt-1 text-[11px] font-semibold text-[#2563EB] hover:underline cursor-pointer"
          >
            {t("contacts.form.record_consent", "Record consent given another way")}
          </button>
        ) : (
          <div className="mt-2 space-y-2 border border-amber-200 bg-amber-50/60 rounded-lg p-2.5">
            <div className="text-[11px] text-amber-900">
              {t("contacts.form.record_consent_help", "Only if this person really agreed to receive marketing emails. Say how and when (e.g. \"Phone call, 12/11/2026\").")}
            </div>
            <input
              type="text"
              value={consentNote}
              onChange={e => setConsentNote(e.target.value)}
              maxLength={300}
              className="w-full px-2.5 py-1.5 border border-gray-200 rounded-lg text-xs outline-none focus:border-[#2563EB] bg-white"
              placeholder={t("contacts.form.record_consent_placeholder", "How and when the person agreed")}
            />
            <div className="flex gap-2 justify-end">
              <button type="button" onClick={() => setConsentNote(null)} className="px-2.5 py-1 rounded text-[11px] font-semibold text-gray-600 hover:bg-gray-100 cursor-pointer">
                {t("actions.cancel", "Cancel")}
              </button>
              <button
                type="button"
                onClick={recordConsent}
                disabled={consentSaving || consentNote.trim().length < 3}
                className="px-2.5 py-1 rounded text-[11px] font-semibold text-white bg-[#2563EB] hover:bg-[#1D4ED8] disabled:opacity-50 cursor-pointer"
              >
                {consentSaving ? t("actions.saving", "Saving...") : t("contacts.form.record_consent_confirm", "Record consent")}
              </button>
            </div>
          </div>
        ))}
      </div>
    )
  }

  const title = isEdit ? t("actions.edit_contact", "Edit Contact") : t("actions.create_contact", "Create Contact")

  return (
    <Modal title={title} onClose={close} wide>
      <form onSubmit={submit} className="space-y-5">
        {!isEdit && (
          <div>
            <label htmlFor="cf-email" className="block text-xs font-bold uppercase tracking-wider text-gray-500 mb-1.5">
              {t("form.email_address", "Email address")} *
            </label>
            <input
              id="cf-email"
              type="email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              placeholder="name@company.com"
              className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/10 transition-colors"
              autoFocus
              required
            />
          </div>
        )}

        {groupFields(fields).map(({ group, fields: groupItems }) => {
          const items = groupItems.filter(f => !(fieldKey(f) === "email" && !isEdit) && !(fieldKey(f) === "marketing_opt_in" && !isEdit))
          if (items.length === 0) return null
          return (
            <fieldset key={group} className="pt-4 border-t border-gray-100 first:border-t-0 first:pt-0">
              <legend className="text-xs font-bold text-gray-800 uppercase tracking-wide mb-3">{groupLabel(group, t)}</legend>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-3">
                {items.map(f => {
                  const key = fieldKey(f)
                  const id = `cf-${key}`
                  const wide = f.type === "multi"
                  const age = key === "date_of_birth" ? computeAge(values[key]) : null
                  return (
                    <div key={key} className={wide ? "sm:col-span-2" : ""}>
                      <label htmlFor={id} className="block text-[11px] font-semibold text-gray-500 mb-1">
                        {fieldLabel(f, t)}
                        {age !== null && <span className="ml-1 text-gray-400 font-normal">({t("contacts.age_years", "{n} years").replace("{n}", age)})</span>}
                      </label>
                      {READ_ONLY_KEYS.has(key)
                        ? renderReadOnly(f)
                        : <ContactFieldInput id={id} field={f} value={values[key]} onChange={v => setValue(key, v)} t={t} />}
                    </div>
                  )
                })}
              </div>
            </fieldset>
          )
        })}

        {!isEdit && lists.length > 0 && (
          <div className="pt-4 border-t border-gray-100">
            <label className="block text-xs font-bold uppercase tracking-wider text-gray-500 mb-2">{t("contacts.subscribe_to_lists", "Subscribe to Lists")}</label>
            <div className="flex flex-col gap-2 max-h-[120px] overflow-y-auto pr-1">
              {lists.map(l => (
                <label key={l.id} className="flex items-center gap-2 px-3 py-2 border border-gray-150 rounded-lg hover:bg-gray-50 transition-colors text-xs font-semibold text-gray-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={listIds.includes(l.id)}
                    onChange={() => toggleList(l.id)}
                    className="rounded border-gray-300 text-[#2563EB] focus:ring-[#2563EB] cursor-pointer"
                  />
                  <span>{l.name}</span>
                </label>
              ))}
            </div>
          </div>
        )}

        <InlineMessage message={message} onDismiss={() => setMessage(null)} />

        <div className="flex gap-3 justify-end pt-3 border-t border-gray-100">
          <button
            type="button"
            onClick={close}
            className="px-4 py-2 border border-gray-200 text-gray-700 font-semibold hover:bg-gray-50 rounded-lg transition-colors cursor-pointer"
          >
            {t("actions.cancel", "Cancel")}
          </button>
          <button
            type="submit"
            disabled={saving}
            className="px-5 py-2 bg-[#2563EB] hover:bg-[#1D4ED8] text-white font-semibold rounded-lg transition-colors cursor-pointer disabled:opacity-60"
          >
            {saving ? t("actions.saving", "Saving...") : (isEdit ? t("actions.save", "Save") : t("actions.create", "Create"))}
          </button>
        </div>
      </form>
    </Modal>
  )
}
