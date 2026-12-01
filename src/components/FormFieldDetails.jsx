// Form fields 01/12 — shows the form fields a customer entered on the public
// websites (booking, payment and enquiry forms). Every one of them now has its
// own database column; this component only formats them for the admin.
import { formatDate, formatDateTime, isoDateOnly } from "../utils/dates"
import { useLanguage } from "../i18n"

/** "Street 5, 2º 1ª, 08001 Barcelona, Barcelona, Spain" from the address parts. */
export function formatAddress(a = {}) {
  const street = [a.street, a.number].filter(Boolean).join(" ")
  const town = [a.postalCode, a.city].filter(Boolean).join(" ")
  const parts = [street, a.floor, town, a.province, a.country].map(p => (p || "").toString().trim()).filter(Boolean)
  return parts.join(", ")
}

/** Address parts from an object using either API (camelCase) or column (snake_case) names. */
export function addressFrom(o = {}, prefix = "") {
  if (!o) return {}
  const pick = (...keys) => {
    for (const k of keys) {
      const v = o[k]
      if (v !== undefined && v !== null && String(v).trim() !== "") return String(v)
    }
    return ""
  }
  if (prefix === "billing") {
    return {
      street: pick("billing_street", "billingStreet"),
      number: pick("billing_number", "billingNumber"),
      floor: pick("billing_floor", "billingFloor"),
      postalCode: pick("billing_postal_code", "billingPostalCode"),
      city: pick("billing_city", "billingCity"),
      province: pick("billing_province", "billingProvince"),
      country: pick("billing_country", "billingCountry"),
    }
  }
  return {
    street: pick("address_street", "addressStreet"),
    number: pick("address_number", "addressNumber"),
    floor: pick("address_floor", "addressFloor"),
    postalCode: pick("postal_code", "postalCode"),
    city: pick("city"),
    province: pick("province"),
    country: pick("country"),
  }
}

/** Whole years between a birth date and `on` (default today). */
export function ageFrom(dob, on) {
  const b = isoDateOnly(dob)
  if (!b) return null
  const ref = isoDateOnly(on) || new Date().toISOString().slice(0, 10)
  const [by, bm, bd] = b.split("-").map(Number)
  const [ry, rm, rd] = ref.split("-").map(Number)
  let age = ry - by
  if (rm < bm || (rm === bm && rd < bd)) age -= 1
  return age >= 0 && age < 130 ? age : null
}

/** "12/03/1985 (41)" — date of birth in DD/MM/YYYY with the age. */
export function dobWithAge(dob, on) {
  if (!dob) return ""
  const age = ageFrom(dob, on)
  return `${formatDate(dob)}${age !== null ? ` (${age})` : ""}`
}

/** Consent shown as "Yes · 01/12/2026 14:05" / "No" / "" (not captured). */
export function consentText(value, at, t) {
  if (at) return `${t("common.yes", "Yes")} · ${formatDateTime(at)}`
  if (value === true) return t("common.yes", "Yes")
  if (value === false) return t("common.no", "No")
  return ""
}

const SCHEDULE_LABEL = { morning: "Morning", afternoon: "Afternoon" }
const METHOD_LABEL = { paypal: "PayPal / card", card: "Card", openbank: "Pay by bank (instant)", bank: "Bank transfer" }

/**
 * What the customer entered on the public booking / payment form for a
 * we_travel booking (GET /bookings, /trips/{id}/bookings): chosen date and
 * time slot, contact person, invoice details, consents and add-on lines.
 */
export function BookingFormDetails({ booking }) {
  const { t } = useLanguage()
  if (!booking) return null
  const money = (n) => (n === null || n === undefined ? "" : `€${Number(n).toFixed(2)}`)
  const contactName = [booking.contact_first_name, booking.contact_last_name].filter(Boolean).join(" ")
  const lines = booking.addon_lines || []
  return (
    <div style={{ display: "grid", gap: 14 }}>
      <FormFieldDetails
        title={t("booking.form_details", "Booking form")}
        columns={3}
        rows={[
          [t("booking.departure_date", "Chosen date"), formatDate(booking.departure_date)],
          [t("booking.schedule", "Time slot"), [SCHEDULE_LABEL[booking.tour_schedule] || booking.tour_schedule, booking.start_time].filter(Boolean).join(" · ")],
          [t("booking.duration", "Tour length"), booking.tour_duration],
          [t("booking.travellers", "Travellers"), booking.pax_count],
          [t("booking.payment_method", "Payment method"), METHOD_LABEL[booking.payment_method] || booking.payment_method],
          [t("booking.payment_option", "Payment option"), booking.payment_amount_type === "deposit" ? t("booking.deposit", "Deposit") : booking.payment_amount_type === "full" ? t("booking.full_amount", "Full amount") : ""],
        ]}
      />
      <FormFieldDetails
        title={t("booking.contact_person", "Contact person (as entered)")}
        columns={2}
        rows={[
          [t("form.name", "Name"), contactName],
          [t("form.email_address", "Email"), booking.contact_email],
          [t("form.phone", "Phone"), booking.contact_phone],
          [t("form.country", "Country"), booking.contact_country],
          [t("booking.customer_comments", "Comments"), booking.customer_comments],
        ]}
      />
      <FormFieldDetails
        title={t("booking.invoice_details", "Invoice details")}
        columns={2}
        rows={[
          [t("booking.billing_name", "Name / company"), booking.billing_name],
          [t("form.vat_number", "VAT / Tax ID"), booking.billing_vat_number],
          [t("form.address", "Address"), formatAddress(addressFrom(booking, "billing"))],
        ]}
      />
      <FormFieldDetails
        title={t("booking.consents", "Consents")}
        columns={3}
        rows={[
          [t("booking.terms_accepted", "Booking conditions"), consentText(null, booking.terms_accepted_at, t)],
          [t("form.privacy_consent", "Privacy policy"), consentText(null, booking.privacy_consent_at, t)],
          [t("form.newsletter", "Newsletter"), booking.newsletter_opt_in === null || booking.newsletter_opt_in === undefined ? "" : booking.newsletter_opt_in],
        ]}
      />
      {lines.length > 0 && (
        <div>
          <span className="text-[10px] uppercase font-bold tracking-wider text-gray-400 block mb-1.5">
            {t("booking.addons", "Add-ons")}
          </span>
          <table style={{ width: "100%", fontSize: "0.8rem", borderCollapse: "collapse" }}>
            <tbody>
              {lines.map(l => (
                <tr key={l.id} style={{ borderBottom: "1px solid #eee" }}>
                  <td style={{ padding: "4px 0" }}>{l.name}</td>
                  <td style={{ padding: "4px 8px", textAlign: "right" }}>× {l.quantity ?? 1}</td>
                  <td style={{ padding: "4px 8px", textAlign: "right" }}>{money(l.unit_price)}</td>
                  <td style={{ padding: "4px 0", textAlign: "right", fontWeight: 600 }}>{money(l.line_total)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}

/** Participant extras for tables / exports: "12/03/1985 (41)", one-line address, … */
export function participantExtras(p, departure) {
  return {
    dob: dobWithAge(p?.dob || p?.date_of_birth, departure),
    age: ageFrom(p?.dob || p?.date_of_birth, departure),
    address: formatAddress(addressFrom(p)),
  }
}

/**
 * Label / value grid. `rows` = [[label, value], ...]; empty values are skipped
 * so only what the customer actually entered is shown.
 */
export default function FormFieldDetails({ title, rows, columns = 2, className = "" }) {
  const { t } = useLanguage()
  const visible = (rows || []).filter(([, v]) => v !== undefined && v !== null && String(v).trim() !== "")
  if (!visible.length) return null
  return (
    <div className={className}>
      {title && (
        <span className="text-[10px] uppercase font-bold tracking-wider text-gray-400 block mb-1.5">
          {title}
        </span>
      )}
      <div
        className="bg-gray-50 border border-gray-150 rounded-xl p-3.5 grid gap-3 text-xs"
        style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}
      >
        {visible.map(([label, value]) => (
          <div key={label}>
            <span className="text-[10px] uppercase font-bold tracking-wider text-gray-400 block mb-0.5">{label}</span>
            <div className="font-semibold text-gray-800 break-words">
              {typeof value === "boolean" ? (value ? t("common.yes", "Yes") : t("common.no", "No")) : String(value)}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
