import { useMemo, useRef, useState } from "react"
import { ChevronLeft, ChevronRight, X, Lock, Unlock, RotateCcw } from "lucide-react"
import { useLanguage } from "../../i18n"
import {
  LEAD_DAYS,
  actionFor,
  applyAction,
  dateOf,
  daysBetween,
  dayStatus,
  isoOf,
  today as todayDate,
} from "./tourCalendar"

const C = {
  primary: "#2563EB",
  dark: "#1F2937",
  mid: "#4B5563",
  muted: "#6B7280",
  subtle: "#9CA3AF",
  border: "#E5E7EB",
  bg: "#F9FAFB",
  green: "#059669",
  greenBg: "#ECFDF5",
  greenStrong: "#D1FAE5",
  red: "#DC2626",
  redBg: "#FEF2F2",
  offBg: "#F3F4F6",
}

const HATCH = "repeating-linear-gradient(135deg, #F3F4F6 0 6px, #E5E7EB 6px 7px)"

// Visual style of each day state. Hand-made changes get a solid 2px border.
const LOOK = {
  available: { background: C.greenBg, border: `1px solid #A7F3D0`, color: C.dark },
  open: { background: C.greenStrong, border: `2px solid ${C.green}`, color: C.dark },
  closed: { background: C.redBg, border: `2px solid ${C.red}`, color: C.red },
  off: { background: C.offBg, border: `1px solid ${C.border}`, color: C.subtle },
  notice: { background: HATCH, border: `1px solid ${C.border}`, color: C.subtle },
  past: { background: "#fff", border: `1px solid ${C.border}`, color: "#D1D5DB" },
}

const ACTION_ICON = { close: Lock, open: Unlock, reopen: RotateCcw, unopen: RotateCcw }

/**
 * Month calendar of a tour's online booking availability (client feedback
 * 04/12). A click closes an available day or opens a day the weekly schedule /
 * departure list doesn't offer; clicking a changed day undoes the change.
 * Shift+click applies the same change to every day since the previous click.
 * Edits are local until the Schedule tab's Save button is pressed.
 *
 * rules = { operatingDays, departures, openDates, closedDates }
 */
export function TourBookingCalendar({ rules, onChange, bookingsByDay = {}, leadDays = LEAD_DAYS }) {
  const { t, language } = useLanguage()
  const now = useMemo(() => todayDate(), [])
  const [month, setMonth] = useState(() => {
    const first = new Date(now.getFullYear(), now.getMonth(), 1)
    return first
  })
  const anchorRef = useRef(null)

  const locale = { es: "es-ES", fr: "fr-FR", pt: "pt-PT", ca: "ca-ES" }[language] || "en-GB"
  const monthLabel = month.toLocaleDateString(locale, { month: "long", year: "numeric" })
  const weekdayLabels = useMemo(() => {
    // Monday first.
    const monday = new Date(2024, 0, 1)
    return Array.from({ length: 7 }, (_, i) =>
      new Date(monday.getFullYear(), 0, 1 + i).toLocaleDateString(locale, { weekday: "short" }),
    )
  }, [locale])

  const days = useMemo(() => {
    const count = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate()
    return Array.from({ length: count }, (_, i) => isoOf(new Date(month.getFullYear(), month.getMonth(), i + 1)))
  }, [month])
  const leading = (new Date(month.getFullYear(), month.getMonth(), 1).getDay() + 6) % 7

  const statusLabel = {
    available: t("tourCalendar.status_available", "Open"),
    open: t("tourCalendar.status_opened", "Opened"),
    closed: t("tourCalendar.status_closed", "Closed"),
    off: t("tourCalendar.status_off", "Not offered"),
    notice: t("tourCalendar.status_notice", `< ${leadDays} days`),
    past: "",
  }
  const actionLabel = {
    close: t("tourCalendar.action_close", "Click to close this date for online bookings"),
    open: t("tourCalendar.action_open", "Click to open this date for online bookings"),
    reopen: t("tourCalendar.action_reopen", "Click to undo: reopen this date"),
    unopen: t("tourCalendar.action_unopen", "Click to undo: no longer open this date"),
  }

  const editable = (iso) => {
    const status = dayStatus(rules, iso, now, leadDays)
    if (status !== "past" && status !== "notice") return true
    // A change left inside the notice window can still be undone.
    return status === "notice" && ["reopen", "unopen"].includes(actionFor(rules, iso))
  }

  const confirmClosingBooked = (isos) => {
    const booked = isos.filter((iso) => actionFor(rules, iso) === "close" && bookingsByDay[iso] > 0)
    if (booked.length === 0) return true
    const list = booked.map((iso) => dateOf(iso).toLocaleDateString(locale)).join(", ")
    return window.confirm(
      `${t("tourCalendar.confirm_booked", "These dates already have bookings")}: ${list}.\n${t(
        "tourCalendar.confirm_booked_note",
        "Closing only stops new online bookings; existing bookings are not cancelled. Continue?",
      )}`,
    )
  }

  const handleClick = (iso, event) => {
    if (!editable(iso)) return
    const action = actionFor(rules, iso)
    const anchor = anchorRef.current
    const range = event.shiftKey && anchor && anchor !== iso ? daysBetween(anchor, iso).filter(editable) : [iso]
    if (!confirmClosingBooked(range)) return
    let next = rules
    for (const day of range) next = applyAction(next, day, action)
    anchorRef.current = iso
    onChange(next)
  }

  const monthIsos = days.filter(editable)
  const closeAllInMonth = () => {
    const targets = monthIsos.filter((iso) => actionFor(rules, iso) === "close")
    if (targets.length === 0 || !confirmClosingBooked(targets)) return
    onChange(targets.reduce((acc, iso) => applyAction(acc, iso, "close"), rules))
  }
  const clearMonth = () => {
    let next = rules
    for (const iso of days) {
      const action = actionFor(next, iso)
      if (action === "reopen" || action === "unopen") next = applyAction(next, iso, action)
    }
    onChange(next)
  }
  const monthHasChanges = days.some((iso) => ["reopen", "unopen"].includes(actionFor(rules, iso)))
  const monthHasOpenDays = monthIsos.some((iso) => actionFor(rules, iso) === "close")

  const go = (delta) => setMonth((m) => new Date(m.getFullYear(), m.getMonth() + delta, 1))
  const isCurrentMonth = month.getFullYear() === now.getFullYear() && month.getMonth() === now.getMonth()

  const upcoming = (list) => (list || []).filter((iso) => iso >= isoOf(now))
  const closedUpcoming = upcoming(rules.closedDates)
  const openedUpcoming = upcoming(rules.openDates)

  const navBtn = {
    width: 34, height: 34, display: "inline-flex", alignItems: "center", justifyContent: "center",
    border: `1px solid ${C.border}`, borderRadius: 8, background: "#fff", cursor: "pointer", color: C.dark,
  }
  const smallBtn = (enabled) => ({
    display: "inline-flex", alignItems: "center", gap: 6, padding: "7px 12px", borderRadius: 8,
    border: `1px solid ${C.border}`, background: "#fff", color: enabled ? C.dark : C.subtle,
    fontSize: "0.78rem", fontWeight: 600, cursor: enabled ? "pointer" : "not-allowed",
  })

  return (
    <div>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, flexWrap: "wrap", marginBottom: 14 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <button type="button" style={navBtn} onClick={() => go(-1)} disabled={isCurrentMonth} aria-label={t("tourCalendar.prev_month", "Previous month")}>
            <ChevronLeft size={16} />
          </button>
          <div style={{ minWidth: 150, textAlign: "center", fontWeight: 700, color: C.dark, textTransform: "capitalize" }} aria-live="polite">
            {monthLabel}
          </div>
          <button type="button" style={navBtn} onClick={() => go(1)} aria-label={t("tourCalendar.next_month", "Next month")}>
            <ChevronRight size={16} />
          </button>
          {!isCurrentMonth && (
            <button type="button" style={smallBtn(true)} onClick={() => setMonth(new Date(now.getFullYear(), now.getMonth(), 1))}>
              {t("tourCalendar.today", "Today")}
            </button>
          )}
        </div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <button type="button" style={smallBtn(monthHasOpenDays)} disabled={!monthHasOpenDays} onClick={closeAllInMonth}>
            <Lock size={13} /> {t("tourCalendar.close_month", "Close all open days of this month")}
          </button>
          <button type="button" style={smallBtn(monthHasChanges)} disabled={!monthHasChanges} onClick={clearMonth}>
            <RotateCcw size={13} /> {t("tourCalendar.clear_month", "Undo changes in this month")}
          </button>
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(7, minmax(0, 1fr))", gap: 6 }}>
        {weekdayLabels.map((label) => (
          <div key={label} style={{ textAlign: "center", fontSize: "0.7rem", fontWeight: 700, color: C.muted, textTransform: "uppercase", paddingBottom: 2 }}>
            {label}
          </div>
        ))}
        {Array.from({ length: leading }, (_, i) => <div key={`lead-${i}`} />)}
        {days.map((iso) => {
          const status = dayStatus(rules, iso, now, leadDays)
          const canEdit = editable(iso)
          const action = actionFor(rules, iso)
          const changed = action === "reopen" || action === "unopen"
          const look = LOOK[status]
          const booked = bookingsByDay[iso] || 0
          const Icon = canEdit ? ACTION_ICON[action] : null
          const dayLabel = dateOf(iso).toLocaleDateString(locale, { weekday: "long", day: "numeric", month: "long", year: "numeric" })
          const title = [
            dayLabel,
            statusLabel[status] || "",
            booked ? `${booked} ${t("tourCalendar.bookings", "booking(s)")}` : "",
            status === "notice" ? t("tourCalendar.notice_hint", `Within the ${leadDays}-day advance notice: not bookable online`) : "",
            canEdit ? actionLabel[action] : "",
          ].filter(Boolean).join(" · ")
          return (
            <button
              key={iso}
              type="button"
              onClick={(e) => handleClick(iso, e)}
              disabled={!canEdit}
              title={title}
              aria-label={title}
              data-day={iso}
              data-status={status}
              style={{
                ...look,
                position: "relative",
                minHeight: 58,
                borderRadius: 8,
                padding: "6px 6px 5px",
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between",
                alignItems: "flex-start",
                textAlign: "left",
                cursor: canEdit ? "pointer" : "default",
                outlineOffset: 2,
                ...(changed && status === "notice" ? { border: `2px dashed ${C.muted}` } : null),
              }}
            >
              <span style={{ display: "flex", width: "100%", justifyContent: "space-between", alignItems: "center", gap: 4 }}>
                <span style={{ fontWeight: 700, fontSize: "0.85rem", textDecoration: status === "closed" ? "line-through" : "none" }}>
                  {dateOf(iso).getDate()}
                </span>
                {booked > 0 && (
                  <span style={{ fontSize: "0.62rem", fontWeight: 700, background: C.primary, color: "#fff", borderRadius: 999, padding: "1px 6px" }} aria-hidden="true">
                    {booked}
                  </span>
                )}
              </span>
              <span style={{ display: "flex", width: "100%", justifyContent: "space-between", alignItems: "center", gap: 4, minHeight: 14 }}>
                <span style={{ fontSize: "0.64rem", fontWeight: 600, lineHeight: 1.1, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                  {statusLabel[status]}
                </span>
                {Icon && <Icon size={11} aria-hidden="true" style={{ flexShrink: 0, opacity: 0.55 }} />}
              </span>
            </button>
          )
        })}
      </div>

      <div style={{ display: "flex", flexWrap: "wrap", gap: "8px 16px", marginTop: 14, fontSize: "0.74rem", color: C.mid }}>
        {[
          ["available", t("tourCalendar.legend_available", "Open for online booking")],
          ["open", t("tourCalendar.legend_opened", "Opened by you")],
          ["closed", t("tourCalendar.legend_closed", "Closed by you")],
          ["off", t("tourCalendar.legend_off", "Not offered by the weekly days / departure dates")],
          ["notice", t("tourCalendar.legend_notice", `Less than ${leadDays} days ahead`)],
        ].map(([key, label]) => (
          <span key={key} style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
            <span style={{ width: 14, height: 14, borderRadius: 4, ...LOOK[key] }} aria-hidden="true" />
            {label}
          </span>
        ))}
        <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
          <span style={{ fontSize: "0.62rem", fontWeight: 700, background: C.primary, color: "#fff", borderRadius: 999, padding: "1px 6px" }} aria-hidden="true">2</span>
          {t("tourCalendar.legend_bookings", "Bookings on that date")}
        </span>
      </div>

      {(closedUpcoming.length > 0 || openedUpcoming.length > 0) && (
        <div style={{ marginTop: 18, display: "grid", gap: 10 }}>
          {[
            ["closed", closedUpcoming, t("tourCalendar.list_closed", "Closed dates"), "reopen"],
            ["open", openedUpcoming, t("tourCalendar.list_opened", "Opened dates"), "unopen"],
          ].filter(([, list]) => list.length > 0).map(([key, list, label, undo]) => (
            <div key={key}>
              <div style={{ fontSize: "0.72rem", fontWeight: 700, color: C.muted, textTransform: "uppercase", marginBottom: 6 }}>
                {label} ({list.length})
              </div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                {list.map((iso) => (
                  <span key={iso} style={{ display: "inline-flex", alignItems: "center", gap: 4, padding: "4px 4px 4px 10px", borderRadius: 999, fontSize: "0.76rem", fontWeight: 600, ...LOOK[key] }}>
                    <button
                      type="button"
                      onClick={() => setMonth(new Date(dateOf(iso).getFullYear(), dateOf(iso).getMonth(), 1))}
                      style={{ background: "none", border: "none", padding: 0, color: "inherit", font: "inherit", cursor: "pointer" }}
                      title={t("tourCalendar.show_month", "Show in the calendar")}
                    >
                      {dateOf(iso).toLocaleDateString(locale, { weekday: "short", day: "numeric", month: "short", year: "numeric" })}
                    </button>
                    <button
                      type="button"
                      onClick={() => onChange(applyAction(rules, iso, undo))}
                      aria-label={`${t("tourCalendar.remove", "Remove")} ${iso}`}
                      style={{ display: "inline-flex", background: "none", border: "none", padding: 2, color: "inherit", cursor: "pointer" }}
                    >
                      <X size={13} />
                    </button>
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
