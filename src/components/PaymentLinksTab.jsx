import { useState, useEffect } from "react"
import { paymentsApi, bookingsApi } from "../lib/api"
import { useLanguage } from "../i18n"
import { 
  Link2, Plus, Search, RefreshCw, Copy, Check, ExternalLink, 
  Clock, CheckCircle2, AlertCircle, XCircle, Calendar, User, 
  Mail, Phone, FileText, DollarSign, X
} from "lucide-react"
import { formatDateTime as formatDateTimeDMY } from "../utils/dates"

const CURRENCIES = [
  { code: "EUR", symbol: "€", name: "Euro", flag: "🇪🇺" },
  { code: "USD", symbol: "$", name: "US Dollar", flag: "🇺🇸" },
  { code: "GBP", symbol: "£", name: "British Pound", flag: "🇬🇧" },
  { code: "CAD", symbol: "$", name: "Canadian Dollar", flag: "🇨🇦" },
  { code: "AUD", symbol: "$", name: "Australian Dollar", flag: "🇦🇺" },
  { code: "CHF", symbol: "CHF", name: "Swiss Franc", flag: "🇨🇭" },
  { code: "JPY", symbol: "¥", name: "Japanese Yen", flag: "🇯🇵" },
]

const EXPIRATION_PRESETS = [
  { label: "24 Hours", hours: 24 },
  { label: "48 Hours", hours: 48 },
  { label: "3 Days", hours: 72 },
  { label: "7 Days", hours: 168 },
  { label: "14 Days", hours: 336 },
  { label: "30 Days", hours: 720 },
]

export function PaymentLinksTab() {
  const { t } = useLanguage()
  const [links, setLinks] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [search, setSearch] = useState("")
  const [statusFilter, setStatusFilter] = useState("all")
  const [copiedToken, setCopiedToken] = useState(null)
  
  // Modal state
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [createdLink, setCreatedLink] = useState(null)
  
  const [form, setForm] = useState({
    client_name: "",
    client_email: "",
    client_phone: "",
    tour_reference: "",
    booking_id: "",
    description: "",
    amount: "",
    currency: "EUR",
    expires_in_hours: 72,
  })

  // cf261126 payments: a link can be tied to a booking, so its payment updates
  // that booking's paid total and balance when the customer pays.
  const [bookings, setBookings] = useState([])
  const loadBookings = () => {
    bookingsApi.list(0, 200)
      .then(data => { if (Array.isArray(data)) setBookings(data) })
      .catch(() => {})
  }

  const fetchLinks = async () => {
    try {
      setLoading(true)
      setError(null)
      const params = {}
      if (statusFilter && statusFilter !== "all") params.status = statusFilter
      if (search.trim()) params.search = search.trim()
      const data = await paymentsApi.listLinks(params)
      setLinks(Array.isArray(data) ? data : [])
    } catch (err) {
      console.error("Failed to fetch payment links:", err)
      setError(err?.message || "Failed to load payment links")
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchLinks()
  }, [statusFilter])

  const handleSearchSubmit = (e) => {
    e.preventDefault()
    fetchLinks()
  }

  const getShareableUrl = (link) => {
    if (!link) return ""
    const isLocal = typeof window !== "undefined" && (window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1")
    if (isLocal) {
      const port = window.location.port === "5175" || window.location.port === "5180" ? "5174" : "5173"
      return `http://${window.location.hostname}:${port}/pay/${link.token}`
    }
    return link.payment_url || `https://architectural-canvas-three.vercel.app/pay/${link.token}`
  }

  const handleCopy = (link) => {
    const url = getShareableUrl(link)
    navigator.clipboard.writeText(url)
    setCopiedToken(link.token)
    setTimeout(() => setCopiedToken(null), 2500)
  }

  const handleCancel = async (link) => {
    if (!window.confirm(`Are you sure you want to cancel the payment link for ${link.client_name}?`)) return
    try {
      await paymentsApi.cancelLink(link.id)
      fetchLinks()
    } catch (err) {
      alert(err?.message || "Failed to cancel payment link")
    }
  }

  const handleCreateSubmit = async (e) => {
    e.preventDefault()
    if (!form.client_name || !form.client_email || !form.amount) {
      alert("Please fill in client name, email, and amount.")
      return
    }
    const numAmount = parseFloat(form.amount)
    if (isNaN(numAmount) || numAmount <= 0) {
      alert("Amount must be a positive number.")
      return
    }

    try {
      setSubmitting(true)
      const payload = {
        client_name: form.client_name.trim(),
        client_email: form.client_email.trim(),
        client_phone: form.client_phone.trim() || undefined,
        tour_reference: form.tour_reference.trim() || undefined,
        booking_id: form.booking_id || undefined,
        description: form.description.trim() || undefined,
        amount: numAmount,
        currency: form.currency,
        expires_in_hours: parseInt(form.expires_in_hours, 10) || 72,
      }
      const res = await paymentsApi.createLink(payload)
      setCreatedLink(res)
      fetchLinks()
    } catch (err) {
      alert(err?.message || "Failed to create payment link")
    } finally {
      setSubmitting(false)
    }
  }

  const resetForm = () => {
    setForm({
      client_name: "",
      client_email: "",
      client_phone: "",
      tour_reference: "",
      booking_id: "",
      description: "",
      amount: "",
      currency: "EUR",
      expires_in_hours: 72,
    })
    setCreatedLink(null)
    setIsModalOpen(false)
  }

  const getStatusBadge = (status) => {
    const s = String(status || "").toLowerCase()
    if (s === "paid") {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
          <CheckCircle2 className="w-3.5 h-3.5" /> {t("payments.status_paid", "Paid")}
        </span>
      )
    }
    if (s === "pending") {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200">
          <Clock className="w-3.5 h-3.5" /> {t("payments.status_pending", "Pending")}
        </span>
      )
    }
    if (s === "expired") {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-gray-100 text-gray-600 border border-gray-200">
          <AlertCircle className="w-3.5 h-3.5" /> {t("payments.status_expired", "Expired")}
        </span>
      )
    }
    if (s === "failed") {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200">
          <XCircle className="w-3.5 h-3.5" /> {t("payments.status_failed", "Failed")}
        </span>
      )
    }
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-600 border border-slate-200">
        {status}
      </span>
    )
  }

  const formatDate = (dateStr) => {
    if (!dateStr) return "—"
    try {
      return formatDateTimeDMY(dateStr, "—")
    } catch {
      return String(dateStr)
    }
  }

  return (
    <div className="space-y-6">
      {/* Top Banner / Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white p-6 rounded-xl border border-gray-200 shadow-sm">
        <div>
          <div className="flex items-center gap-2">
            <Link2 className="w-6 h-6 text-blue-600" />
            <h2 className="text-xl font-bold text-gray-900">
              {t("payments.payment_links_title", "Personalized Payment Links")}
            </h2>
          </div>
          <p className="text-sm text-gray-500 mt-1">
            {t(
              "payments.payment_links_desc",
              "Generate single-use, secure payment links for clients. Automatically expires upon completion or time limit."
            )}
          </p>
        </div>
        <button
          onClick={() => {
            setCreatedLink(null)
            setIsModalOpen(true)
            loadBookings()
          }}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white font-medium text-sm rounded-lg shadow-sm transition-colors duration-150"
        >
          <Plus className="w-4 h-4" />
          {t("payments.generate_payment_link", "Generate Payment Link")}
        </button>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
        {/* Status Filter Tabs */}
        <div className="flex items-center gap-1 overflow-x-auto pb-1 md:pb-0">
          {["all", "pending", "paid", "expired", "failed"].map((st) => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium capitalize whitespace-nowrap transition-colors ${
                statusFilter === st
                  ? "bg-blue-50 text-blue-700 font-semibold border border-blue-200"
                  : "text-gray-600 hover:bg-gray-100 border border-transparent"
              }`}
            >
              {st}
            </button>
          ))}
        </div>

        {/* Search input */}
        <form onSubmit={handleSearchSubmit} className="flex items-center gap-2">
          <div className="relative flex-1 sm:w-64">
            <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t("payments.search_placeholder", "Search client, email, ref...")}
              className="w-full pl-9 pr-3 py-1.5 text-xs rounded-lg border border-gray-300 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            />
          </div>
          <button
            type="submit"
            className="px-3 py-1.5 bg-gray-100 hover:bg-gray-200 text-gray-700 text-xs font-medium rounded-lg border border-gray-300 transition-colors"
          >
            {t("common.search", "Search")}
          </button>
          <button
            type="button"
            onClick={fetchLinks}
            title="Refresh"
            className="p-1.5 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-lg border border-gray-300 transition-colors"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
          </button>
        </form>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-gray-500 flex flex-col items-center justify-center gap-3">
            <RefreshCw className="w-6 h-6 animate-spin text-blue-600" />
            <p className="text-sm">{t("common.loading", "Loading payment links...")}</p>
          </div>
        ) : error ? (
          <div className="p-8 text-center text-rose-600">
            <AlertCircle className="w-6 h-6 mx-auto mb-2" />
            <p className="text-sm">{error}</p>
          </div>
        ) : links.length === 0 ? (
          <div className="p-12 text-center text-gray-500">
            <Link2 className="w-10 h-10 mx-auto text-gray-300 mb-3" />
            <p className="text-base font-medium text-gray-700">
              {t("payments.no_links_found", "No payment links found")}
            </p>
            <p className="text-xs text-gray-500 mt-1">
              {t("payments.no_links_hint", "Create your first personalized payment link to get started.")}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-gray-50/80 border-b border-gray-200 text-gray-500 font-semibold uppercase tracking-wider text-[11px]">
                  <th className="py-3 px-4">Client</th>
                  <th className="py-3 px-4">Tour / Reference</th>
                  <th className="py-3 px-4">Amount</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Created / Expires</th>
                  <th className="py-3 px-4">Transaction Ref</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {links.map((link) => (
                  <tr key={link.id} className="hover:bg-gray-50/60 transition-colors">
                    {/* Client */}
                    <td className="py-3.5 px-4">
                      <div className="font-medium text-gray-900">{link.client_name}</div>
                      <div className="text-gray-500 text-[11px] flex items-center gap-1 mt-0.5">
                        <Mail className="w-3 h-3" /> {link.client_email}
                      </div>
                      {link.client_phone && (
                        <div className="text-gray-400 text-[11px] flex items-center gap-1 mt-0.5">
                          <Phone className="w-3 h-3" /> {link.client_phone}
                        </div>
                      )}
                    </td>

                    {/* Reference & Notes */}
                    <td className="py-3.5 px-4">
                      <div className="font-medium text-gray-800">
                        {link.tour_reference || "—"}
                      </div>
                      {link.booking_id && (
                        <div className="text-gray-400 text-[11px] mt-0.5">
                          {t("payments.link_booking", "Booking")} #{String(link.booking_id).slice(0, 8).toUpperCase()}
                        </div>
                      )}
                      {link.description && (
                        <div className="text-gray-500 text-[11px] line-clamp-1 max-w-xs mt-0.5">
                          {link.description}
                        </div>
                      )}
                    </td>

                    {/* Amount */}
                    <td className="py-3.5 px-4 font-mono font-bold text-gray-900">
                      {link.currency} {Number(link.amount).toFixed(2)}
                    </td>

                    {/* Status */}
                    <td className="py-3.5 px-4">
                      {getStatusBadge(link.status)}
                    </td>

                    {/* Dates */}
                    <td className="py-3.5 px-4 text-[11px] text-gray-600">
                      <div>Created: {formatDate(link.created_at)}</div>
                      <div className="text-gray-400 mt-0.5">Expires: {formatDate(link.expires_at)}</div>
                      {link.paid_at && (
                        <div className="text-emerald-600 font-medium mt-0.5">Paid: {formatDate(link.paid_at)}</div>
                      )}
                    </td>

                    {/* Transaction Ref */}
                    <td className="py-3.5 px-4 font-mono text-[11px] text-gray-500">
                      {link.provider_ref ? (
                        <span className="bg-gray-100 px-2 py-0.5 rounded text-gray-700">
                          {link.provider_ref}
                        </span>
                      ) : (
                        "—"
                      )}
                    </td>

                    {/* Actions */}
                    <td className="py-3.5 px-4 text-right">
                      <div className="inline-flex items-center gap-1.5 justify-end">
                        <button
                          onClick={() => handleCopy(link)}
                          className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium border transition-all ${
                            copiedToken === link.token
                              ? "bg-emerald-50 text-emerald-700 border-emerald-300"
                              : "bg-white text-gray-700 border-gray-300 hover:bg-gray-50"
                          }`}
                          title="Copy Shareable Link"
                        >
                          {copiedToken === link.token ? (
                            <>
                              <Check className="w-3.5 h-3.5 text-emerald-600" />
                              <span>Copied!</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3.5 h-3.5" />
                              <span>Copy Link</span>
                            </>
                          )}
                        </button>

                        <a
                          href={getShareableUrl(link)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="p-1.5 text-gray-500 hover:text-blue-600 hover:bg-blue-50 rounded-lg border border-gray-200 transition-colors"
                          title="Open Payment Page"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>

                        {link.status === "pending" && (
                          <button
                            onClick={() => handleCancel(link)}
                            className="p-1.5 text-gray-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg border border-gray-200 transition-colors"
                            title="Cancel / Invalidate Link"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal: Generate Payment Link */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in">
          <div className="bg-white rounded-2xl shadow-2xl border border-gray-200 w-full max-w-lg overflow-hidden max-h-[90vh] flex flex-col">
            {/* Header */}
            <div className="p-6 pb-4 border-b border-gray-100 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="p-2 bg-blue-50 text-blue-600 rounded-lg">
                  <Link2 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-gray-900">
                    {createdLink ? "Payment Link Created!" : "Generate Personalized Payment Link"}
                  </h3>
                  <p className="text-xs text-gray-500">
                    {createdLink ? "Share this unique URL with your client." : "Enter the client details and amount."}
                  </p>
                </div>
              </div>
              <button
                onClick={resetForm}
                className="p-1 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-100 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Body */}
            <div className="p-6 overflow-y-auto space-y-4">
              {createdLink ? (
                <div className="space-y-4 py-2">
                  <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl flex items-start gap-3">
                    <CheckCircle2 className="w-5 h-5 text-emerald-600 mt-0.5 shrink-0" />
                    <div>
                      <h4 className="text-sm font-bold text-emerald-900">Payment Link is Live</h4>
                      <p className="text-xs text-emerald-700 mt-0.5">
                        Client: <span className="font-semibold">{createdLink.client_name}</span> ({createdLink.currency} {Number(createdLink.amount).toFixed(2)})
                      </p>
                      <p className="text-xs text-emerald-600 mt-0.5">
                        Expires: {formatDate(createdLink.expires_at)}
                      </p>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">
                      Shareable URL
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        readOnly
                        value={getShareableUrl(createdLink)}
                        className="w-full text-xs font-mono bg-gray-50 border border-gray-300 rounded-lg px-3 py-2 text-gray-800 select-all"
                      />
                      <button
                        onClick={() => handleCopy(createdLink)}
                        className={`px-3 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 shrink-0 border transition-colors ${
                          copiedToken === createdLink.token
                            ? "bg-emerald-600 text-white border-emerald-600"
                            : "bg-blue-600 hover:bg-blue-700 text-white border-blue-600"
                        }`}
                      >
                        {copiedToken === createdLink.token ? (
                          <>
                            <Check className="w-4 h-4" /> Copied!
                          </>
                        ) : (
                          <>
                            <Copy className="w-4 h-4" /> Copy
                          </>
                        )}
                      </button>
                    </div>
                  </div>

                  <div className="pt-2 flex justify-end">
                    <button
                      onClick={resetForm}
                      className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-800 text-xs font-semibold rounded-lg transition-colors"
                    >
                      Done
                    </button>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleCreateSubmit} className="space-y-4">
                  {/* Client Name & Email */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-gray-700 mb-1">
                        Client Name *
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="e.g. John Doe"
                        value={form.client_name}
                        onChange={(e) => setForm({ ...form, client_name: e.target.value })}
                        className="w-full px-3 py-2 text-xs border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-gray-700 mb-1">
                        Client Email *
                      </label>
                      <input
                        type="email"
                        required
                        placeholder="client@example.com"
                        value={form.client_email}
                        onChange={(e) => setForm({ ...form, client_email: e.target.value })}
                        className="w-full px-3 py-2 text-xs border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
                      />
                    </div>
                  </div>

                  {/* Phone & Tour Ref */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-gray-700 mb-1">
                        Phone Number (optional)
                      </label>
                      <input
                        type="tel"
                        placeholder="+34 600 000 000"
                        value={form.client_phone}
                        onChange={(e) => setForm({ ...form, client_phone: e.target.value })}
                        className="w-full px-3 py-2 text-xs border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-gray-700 mb-1">
                        Tour / Booking Ref
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. Barcelona Modernism Tour"
                        value={form.tour_reference}
                        onChange={(e) => setForm({ ...form, tour_reference: e.target.value })}
                        className="w-full px-3 py-2 text-xs border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
                      />
                    </div>
                  </div>

                  {/* Linked booking (optional) */}
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">
                      {t("payments.link_booking_label", "Linked booking (optional)")}
                    </label>
                    <select
                      value={form.booking_id}
                      onChange={(e) => {
                        const bookingId = e.target.value
                        const booking = bookings.find((b) => b.id === bookingId)
                        const ref = bookingId ? `BK-${bookingId.slice(0, 8).toUpperCase()}` : ""
                        setForm({
                          ...form,
                          booking_id: bookingId,
                          tour_reference: form.tour_reference || ref,
                          amount: form.amount || (booking && Number(booking.balance_due) > 0 ? String(booking.balance_due) : ""),
                        })
                      }}
                      className="w-full px-3 py-2 text-xs border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none bg-white"
                    >
                      <option value="">{t("payments.link_no_booking", "No booking")}</option>
                      {bookings.map((b) => (
                        <option key={b.id} value={b.id}>
                          #{String(b.id).slice(0, 8).toUpperCase()}
                          {b.customer?.full_name || b.customer?.email ? ` — ${b.customer.full_name || b.customer.email}` : ""}
                          {` — total €${Number(b.total_price || 0).toFixed(2)}`}
                          {Number(b.balance_due) > 0 ? ` · due €${Number(b.balance_due).toFixed(2)}` : ""}
                        </option>
                      ))}
                    </select>
                    <p className="text-[11px] text-gray-500 mt-1">
                      {t("payments.link_booking_help", "When the link is paid, the payment is added to this booking and its balance is updated.")}
                    </p>
                  </div>

                  {/* Description */}
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">
                      Payment Description / Notes
                    </label>
                    <textarea
                      rows={2}
                      placeholder="e.g. Balance payment for 4 participants"
                      value={form.description}
                      onChange={(e) => setForm({ ...form, description: e.target.value })}
                      className="w-full px-3 py-2 text-xs border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none resize-none"
                    />
                  </div>

                  {/* Amount & Currency */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-gray-700 mb-1">
                        Amount *
                      </label>
                      <div className="relative">
                        <input
                          type="number"
                          step="0.01"
                          min="0.01"
                          required
                          placeholder="0.00"
                          value={form.amount}
                          onChange={(e) => setForm({ ...form, amount: e.target.value })}
                          className="w-full px-3 py-2 text-xs font-mono border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-gray-700 mb-1">
                        Currency
                      </label>
                      <select
                        value={form.currency}
                        onChange={(e) => setForm({ ...form, currency: e.target.value })}
                        className="w-full px-3 py-2 text-xs border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none bg-white"
                      >
                        {CURRENCIES.map((c) => (
                          <option key={c.code} value={c.code}>
                            {c.flag} {c.code} ({c.symbol})
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Expiration Preset */}
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                      Link Expiration
                    </label>
                    <div className="grid grid-cols-3 gap-2">
                      {EXPIRATION_PRESETS.map((p) => (
                        <button
                          key={p.hours}
                          type="button"
                          onClick={() => setForm({ ...form, expires_in_hours: p.hours })}
                          className={`py-1.5 px-2 text-xs rounded-lg border font-medium transition-colors ${
                            form.expires_in_hours === p.hours
                              ? "bg-blue-50 text-blue-700 border-blue-300 font-semibold"
                              : "bg-white text-gray-600 border-gray-200 hover:bg-gray-50"
                          }`}
                        >
                          {p.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Submit Button */}
                  <div className="pt-2 flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={resetForm}
                      disabled={submitting}
                      className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 text-xs font-semibold rounded-lg transition-colors"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={submitting}
                      className="px-5 py-2 bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white text-xs font-semibold rounded-lg shadow-sm transition-colors flex items-center gap-1.5 disabled:opacity-50"
                    >
                      {submitting ? (
                        <>
                          <RefreshCw className="w-3.5 h-3.5 animate-spin" /> Generating...
                        </>
                      ) : (
                        <>
                          <Link2 className="w-3.5 h-3.5" /> Generate Link
                        </>
                      )}
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
