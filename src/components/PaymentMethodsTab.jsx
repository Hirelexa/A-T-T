import { useEffect, useState } from "react"
import { paymentsApi } from "../lib/api"
import { useLanguage } from "../i18n"

// Admin → Payments → Payment methods (client feedback 26/11). Master user only:
// PaymentsPage renders this tab only when isAdmin() is true, and the backend
// (GET/PUT /payments/admin/payment-methods) requires the admin role as well.
// Gateway secrets live in server env vars; this screen only shows whether they
// are set. Bank details are entered here and nowhere else — never invented.

// IBAN check (ISO 13616): format + mod-97 check digits. The backend repeats it.
export function ibanProblem(value) {
  const compact = String(value || "").replace(/[\s-]/g, "").toUpperCase()
  if (!compact) return null
  if (!/^[A-Z]{2}[0-9]{2}[A-Z0-9]{11,30}$/.test(compact)) return "format"
  const rearranged = compact.slice(4) + compact.slice(0, 4)
  let remainder = 0
  for (const ch of rearranged) {
    const digits = String(parseInt(ch, 36))
    for (const d of digits) remainder = (remainder * 10 + Number(d)) % 97
  }
  return remainder === 1 ? null : "checksum"
}

const bicProblem = (value) => {
  const compact = String(value || "").replace(/\s/g, "").toUpperCase()
  if (!compact) return null
  return /^[A-Z]{4}[A-Z]{2}[A-Z0-9]{2}([A-Z0-9]{3})?$/.test(compact) ? null : "format"
}

const EMPTY_BANK = { bank_account_holder: "", bank_iban: "", bank_swift: "", bank_name: "", bank_transfer_instructions: "" }

const card = { background: "#fff", border: "1px solid #E5E7EB", borderRadius: 12, padding: 20, boxShadow: "0 1px 4px rgba(0,0,0,0.04)", display: "flex", flexDirection: "column", gap: 12 }
const label = { display: "block", fontSize: "0.78rem", fontWeight: 600, color: "#374151", marginBottom: 4 }
const input = { width: "100%", height: 40, padding: "0 12px", border: "1px solid #E5E7EB", borderRadius: 6, fontSize: "0.85rem", color: "#111827", fontFamily: "inherit", boxSizing: "border-box", outline: "none" }

function Badge({ ok, okText, badText }) {
  return (
    <span style={{ display: "inline-block", padding: "3px 10px", borderRadius: 999, fontSize: "0.72rem", fontWeight: 600, background: ok ? "#DEF7EC" : "#FEF3C7", color: ok ? "#03543F" : "#92400E" }}>
      {ok ? okText : badText}
    </span>
  )
}

function Toggle({ checked, disabled, onChange, labelText }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={labelText}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      style={{ width: 44, height: 24, borderRadius: 999, border: "none", padding: 2, background: checked ? "#22C55E" : "#D1D5DB", cursor: disabled ? "default" : "pointer", opacity: disabled ? 0.6 : 1, display: "flex", justifyContent: checked ? "flex-end" : "flex-start", transition: "background 0.15s", flexShrink: 0 }}
    >
      <span style={{ width: 20, height: 20, borderRadius: "50%", background: "#fff", boxShadow: "0 1px 2px rgba(0,0,0,0.2)" }} />
    </button>
  )
}

export function PaymentMethodsTab({ showToast }) {
  const { t } = useLanguage()
  const notify = (message, type = "success") => (showToast ? showToast(message, type) : undefined)

  const [settings, setSettings] = useState(null)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState("")
  const [savingSwitch, setSavingSwitch] = useState(null)
  const [bank, setBank] = useState(EMPTY_BANK)
  const [bankSaving, setBankSaving] = useState(false)
  const [bankFeedback, setBankFeedback] = useState(null) // { type, message }

  const applySettings = (data) => {
    setSettings(data)
    setBank({
      bank_account_holder: data?.bank_account_holder || "",
      bank_iban: data?.bank_iban || "",
      bank_swift: data?.bank_swift || "",
      bank_name: data?.bank_name || "",
      bank_transfer_instructions: data?.bank_transfer_instructions || "",
    })
  }

  const load = () => {
    setLoading(true)
    setLoadError("")
    paymentsApi.getPaymentMethods()
      .then(applySettings)
      .catch(err => setLoadError(err?.message || t("payments.methods_load_error", "The payment methods could not be loaded.")))
      .finally(() => setLoading(false))
  }

  useEffect(() => { load() }, [])

  const toggle = (field, value) => {
    setSavingSwitch(field)
    paymentsApi.savePaymentMethods({ [field]: value })
      .then(data => {
        setSettings(data)
        notify(value ? t("payments.method_enabled", "Payment method switched on") : t("payments.method_disabled", "Payment method switched off"))
      })
      .catch(err => notify(err?.message || t("payments.method_save_error", "The change could not be saved"), "error"))
      .finally(() => setSavingSwitch(null))
  }

  const ibanError = ibanProblem(bank.bank_iban)
  const bicError = bicProblem(bank.bank_swift)
  const holderMissing = !bank.bank_account_holder.trim() && !!bank.bank_iban.trim()
  const ibanMissing = !!bank.bank_account_holder.trim() && !bank.bank_iban.trim()

  const saveBank = (e) => {
    e.preventDefault()
    setBankFeedback(null)
    if (ibanError) {
      setBankFeedback({ type: "error", message: ibanError === "checksum"
        ? t("payments.iban_checksum", "The IBAN's check digits don't match. Please check it for typos.")
        : t("payments.iban_format", "The IBAN is not valid. Check the country code, length and characters.") })
      return
    }
    if (bicError) {
      setBankFeedback({ type: "error", message: t("payments.bic_format", "The SWIFT/BIC code is not valid. It has 8 or 11 letters and digits.") })
      return
    }
    setBankSaving(true)
    // "" clears a field on the server; values are trimmed there too.
    paymentsApi.savePaymentMethods({
      bank_account_holder: bank.bank_account_holder.trim(),
      bank_iban: bank.bank_iban.trim(),
      bank_swift: bank.bank_swift.trim(),
      bank_name: bank.bank_name.trim(),
      bank_transfer_instructions: bank.bank_transfer_instructions.trim(),
    })
      .then(data => {
        applySettings(data)
        setBankFeedback({ type: "success", message: t("payments.bank_saved", "Bank transfer details saved. The websites show them at checkout.") })
        notify(t("payments.bank_saved_short", "Bank transfer details saved"))
      })
      .catch(err => {
        setBankFeedback({ type: "error", message: err?.message || t("payments.bank_save_error", "The bank details could not be saved.") })
        notify(err?.message || t("payments.bank_save_error", "The bank details could not be saved."), "error")
      })
      .finally(() => setBankSaving(false))
  }

  if (loading) {
    return <div style={{ padding: 24, color: "#6B7280", fontSize: "0.85rem" }}>{t("payments.methods_loading", "Loading payment methods…")}</div>
  }
  if (loadError || !settings) {
    return (
      <div style={{ ...card, maxWidth: 560 }}>
        <div style={{ color: "#B91C1C", fontSize: "0.85rem" }}>{loadError || t("payments.methods_load_error", "The payment methods could not be loaded.")}</div>
        <button type="button" onClick={load} style={{ alignSelf: "flex-start", height: 36, padding: "0 16px", borderRadius: 6, border: "1px solid #E5E7EB", background: "#fff", fontWeight: 600, fontSize: "0.82rem", cursor: "pointer", fontFamily: "inherit" }}>{t("actions.retry", "Retry")}</button>
      </div>
    )
  }

  const gw = settings.gateways || {}
  const notConfigured = t("payments.not_configured_server", "Not configured — credentials must be set on the server")
  const configured = t("payments.configured", "Configured")
  const methods = [
    {
      field: "paypal_enabled",
      title: t("payments.method_paypal", "PayPal"),
      description: t("payments.method_paypal_desc", "PayPal checkout on the websites. The websites' \"Credit / Debit card\" option is also processed by PayPal (card without a PayPal account), so it follows this switch."),
      configured: !!gw.paypal?.configured,
      mode: gw.paypal?.mode,
    },
    {
      field: "stripe_enabled",
      title: t("payments.method_stripe", "Card (Stripe)"),
      description: t("payments.method_stripe_desc", "Card payments processed by Stripe, including \"Request payment\" charges created here."),
      configured: !!gw.stripe?.configured,
      mode: gw.stripe?.mode,
    },
    {
      field: "openbanking_enabled",
      title: t("payments.method_openbanking", "Open Banking (GlobalPay)"),
      description: t("payments.method_openbanking_desc", "\"Pay by bank\": the customer approves the transfer in their banking app (Global Payments). EUR and GBP only."),
      configured: !!gw.openbanking?.configured,
      mode: gw.openbanking?.mode,
    },
    {
      field: "bank_transfer_enabled",
      title: t("payments.method_bank_transfer", "Bank transfer"),
      description: t("payments.method_bank_transfer_desc", "Manual wire transfer to the account below. The booking stays pending until you record the payment."),
      configured: !!settings.bank_details_configured,
      bank: true,
    },
  ]

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
      <div>
        <h1 style={{ fontFamily: "inherit", fontSize: "1.5rem", fontWeight: 600, color: "#111827", margin: "0 0 6px 0" }}>{t("payments.tab_payment_methods", "Payment methods")}</h1>
        <p style={{ margin: 0, fontSize: "0.85rem", color: "#6B7280", maxWidth: 720 }}>
          {t("payments.methods_intro", "Choose which payment methods customers can use on the websites. A card or PayPal gateway is offered only when it is switched on and its credentials are configured on the server.")}
        </p>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: 16 }}>
        {methods.map(m => {
          const enabled = !!settings[m.field]
          return (
            <div key={m.field} style={card}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
                <div style={{ fontWeight: 700, fontSize: "0.95rem", color: "#111827" }}>{m.title}</div>
                <Toggle checked={enabled} disabled={savingSwitch !== null} onChange={(v) => toggle(m.field, v)} labelText={m.title} />
              </div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 6, alignItems: "center" }}>
                <Badge
                  ok={m.configured}
                  okText={configured}
                  badText={m.bank ? t("payments.bank_not_configured", "Not configured — enter the bank details below") : notConfigured}
                />
                {m.mode && <span style={{ fontSize: "0.72rem", color: "#6B7280", textTransform: "capitalize" }}>{t("payments.gateway_mode", "Mode")}: {m.mode}</span>}
              </div>
              <div style={{ fontSize: "0.8rem", color: "#6B7280", lineHeight: 1.45 }}>{m.description}</div>
              <div style={{ fontSize: "0.78rem", fontWeight: 600, color: enabled ? (m.configured || m.bank ? "#047857" : "#92400E") : "#6B7280" }}>
                {!enabled
                  ? t("payments.method_off", "Off — hidden on the websites")
                  : m.bank
                    ? (m.configured
                      ? t("payments.method_on_bank", "On — the websites show these bank details")
                      : t("payments.method_on_bank_missing", "On — the websites say the team will send the bank details by email"))
                    : (m.configured
                      ? t("payments.method_on", "On — offered on the websites")
                      : t("payments.method_on_unconfigured", "On, but not offered until the server credentials are set"))}
              </div>
            </div>
          )
        })}
      </div>

      <form onSubmit={saveBank} style={{ ...card, maxWidth: 720 }}>
        <div>
          <div style={{ fontWeight: 700, fontSize: "1rem", color: "#111827" }}>{t("payments.bank_details_title", "Bank transfer details")}</div>
          <div style={{ fontSize: "0.8rem", color: "#6B7280", marginTop: 4 }}>
            {t("payments.bank_details_help", "Shown to customers who choose bank transfer on the trips and tours websites. The account holder and IBAN are required for the details to be shown.")}
          </div>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: 16 }}>
          <div>
            <label style={label} htmlFor="pm-holder">{t("payments.bank_account_holder", "Account holder")}</label>
            <input id="pm-holder" value={bank.bank_account_holder} maxLength={200} onChange={e => setBank({ ...bank, bank_account_holder: e.target.value })} style={{ ...input, borderColor: holderMissing ? "#F59E0B" : "#E5E7EB" }} />
            {holderMissing && <div style={{ fontSize: "0.72rem", color: "#92400E", marginTop: 4 }}>{t("payments.holder_required", "Enter the account holder too, or the details won't be shown.")}</div>}
          </div>
          <div>
            <label style={label} htmlFor="pm-iban">{t("payments.bank_iban", "IBAN")}</label>
            <input id="pm-iban" value={bank.bank_iban} maxLength={64} onChange={e => setBank({ ...bank, bank_iban: e.target.value })} style={{ ...input, fontFamily: "monospace", borderColor: ibanError ? "#EF4444" : (ibanMissing ? "#F59E0B" : "#E5E7EB") }} />
            {ibanError && <div style={{ fontSize: "0.72rem", color: "#B91C1C", marginTop: 4 }}>{ibanError === "checksum" ? t("payments.iban_checksum", "The IBAN's check digits don't match. Please check it for typos.") : t("payments.iban_format", "The IBAN is not valid. Check the country code, length and characters.")}</div>}
            {!ibanError && ibanMissing && <div style={{ fontSize: "0.72rem", color: "#92400E", marginTop: 4 }}>{t("payments.iban_required", "Enter the IBAN too, or the details won't be shown.")}</div>}
          </div>
          <div>
            <label style={label} htmlFor="pm-swift">{t("payments.bank_swift", "SWIFT / BIC")}</label>
            <input id="pm-swift" value={bank.bank_swift} maxLength={32} onChange={e => setBank({ ...bank, bank_swift: e.target.value })} style={{ ...input, fontFamily: "monospace", borderColor: bicError ? "#EF4444" : "#E5E7EB" }} />
            {bicError && <div style={{ fontSize: "0.72rem", color: "#B91C1C", marginTop: 4 }}>{t("payments.bic_format", "The SWIFT/BIC code is not valid. It has 8 or 11 letters and digits.")}</div>}
          </div>
          <div>
            <label style={label} htmlFor="pm-bank-name">{t("payments.bank_name", "Bank name")}</label>
            <input id="pm-bank-name" value={bank.bank_name} maxLength={200} onChange={e => setBank({ ...bank, bank_name: e.target.value })} style={input} />
          </div>
        </div>

        <div>
          <label style={label} htmlFor="pm-instructions">{t("payments.bank_instructions", "Payment instructions / reference text")}</label>
          <textarea
            id="pm-instructions"
            value={bank.bank_transfer_instructions}
            maxLength={4000}
            rows={4}
            onChange={e => setBank({ ...bank, bank_transfer_instructions: e.target.value })}
            placeholder={t("payments.bank_instructions_placeholder", "e.g. Please use your booking reference as the transfer concept.")}
            style={{ ...input, height: "auto", padding: 12, resize: "vertical", lineHeight: 1.45 }}
          />
        </div>

        {bankFeedback && (
          <div role={bankFeedback.type === "error" ? "alert" : "status"} style={{ fontSize: "0.82rem", fontWeight: 600, padding: "10px 12px", borderRadius: 6, background: bankFeedback.type === "error" ? "#FEF2F2" : "#ECFDF5", color: bankFeedback.type === "error" ? "#B91C1C" : "#047857" }}>
            {bankFeedback.message}
          </div>
        )}

        <div style={{ display: "flex", justifyContent: "flex-end" }}>
          <button type="submit" disabled={bankSaving || !!ibanError || !!bicError} style={{ height: 40, padding: "0 24px", borderRadius: 8, background: "#2563EB", color: "#fff", border: "none", fontWeight: 600, fontSize: "0.85rem", cursor: bankSaving ? "default" : "pointer", opacity: (bankSaving || ibanError || bicError) ? 0.6 : 1, fontFamily: "inherit" }}>
            {bankSaving ? t("payments.saving", "Saving…") : t("payments.save_bank_details", "Save bank details")}
          </button>
        </div>
      </form>
    </div>
  )
}
