import { useEffect, useRef, useState } from "react"
import { Calendar } from "lucide-react"
import { formatDate, parseDMY } from "../utils/dates"

/**
 * Date field that shows and accepts DD/MM/YYYY whatever the browser language
 * (client request: French date format), with a calendar button that opens the
 * browser's date picker.
 *
 * Drop-in replacement for <input type="date">: `value` is ISO "YYYY-MM-DD" (or
 * ""), and `onChange` receives an input-like event `{ target: { value } }` with
 * an ISO value, so existing handlers such as `e => set(e.target.value)` keep
 * working. `min` / `max` are ISO too.
 */
export default function DateInput({
  value,
  onChange,
  min,
  max,
  style,
  disabled,
  placeholder = "DD/MM/YYYY",
  id,
  name,
  className,
  "aria-label": ariaLabel,
  title,
}) {
  const [text, setText] = useState(formatDate(value))
  const [invalid, setInvalid] = useState(false)
  const pickerRef = useRef(null)

  // Follow outside changes (another field, reset, data load).
  useEffect(() => {
    setText(formatDate(value))
    setInvalid(false)
  }, [value])

  const emit = (iso) => {
    if (onChange) onChange({ target: { value: iso, name }, currentTarget: { value: iso, name } })
  }

  const outOfRange = (iso) => (min && iso < String(min).slice(0, 10)) || (max && iso > String(max).slice(0, 10))

  const handleType = (e) => {
    // Keep digits and separators; add the slashes for people who type 25122026.
    let raw = e.target.value.replace(/[^\d/.\-]/g, "")
    // Typing digit by digit: after the auto "20/1", keep adding the second
    // slash ("20/112026" → "20/11/2026").
    if (/^\d{3,8}$/.test(raw) || /^\d{2}\/\d{3,6}$/.test(raw)) {
      const d = raw.replace(/\D/g, "")
      raw = d.length <= 4 ? `${d.slice(0, 2)}/${d.slice(2)}` : `${d.slice(0, 2)}/${d.slice(2, 4)}/${d.slice(4, 8)}`
    }
    setText(raw)
    if (!raw) {
      setInvalid(false)
      emit("")
      return
    }
    // Only emit while typing once the year has 4 digits: "25/11/20" would
    // otherwise be read as 2020 and the re-sync would overwrite the text the
    // person is still typing (2-digit years are accepted on blur).
    const iso = /[/.\-\s]\d{4}$|^\d{8}$/.test(raw) ? parseDMY(raw) : null
    if (iso && !outOfRange(iso)) {
      setInvalid(false)
      emit(iso)
    }
  }

  const handleBlur = () => {
    if (!text) return
    const iso = parseDMY(text)
    if (!iso || outOfRange(iso)) {
      setInvalid(true)
      return
    }
    setInvalid(false)
    setText(formatDate(iso))
    if (iso !== String(value || "").slice(0, 10)) emit(iso)
  }

  const openPicker = () => {
    const el = pickerRef.current
    if (!el || disabled) return
    try {
      if (typeof el.showPicker === "function") el.showPicker()
      else el.click()
    } catch {
      el.click()
    }
  }

  const { width, flex, ...inputStyle } = style || {}
  return (
    <span
      className={className}
      style={{ position: "relative", display: "inline-flex", alignItems: "center", width: width || "100%", flex, minWidth: 0 }}
    >
      <input
        id={id}
        name={name}
        type="text"
        inputMode="numeric"
        autoComplete="off"
        value={text}
        placeholder={placeholder}
        disabled={disabled}
        aria-label={ariaLabel}
        aria-invalid={invalid || undefined}
        title={invalid ? "Use the format DD/MM/YYYY" : title}
        onChange={handleType}
        onBlur={handleBlur}
        style={{
          ...inputStyle,
          width: "100%",
          boxSizing: "border-box",
          paddingRight: 34,
          ...(invalid ? { borderColor: "#EF4444" } : null),
        }}
      />
      <button
        type="button"
        onClick={openPicker}
        disabled={disabled}
        aria-label="Open calendar"
        title="Open calendar"
        style={{ position: "absolute", right: 6, background: "none", border: "none", padding: 4, cursor: disabled ? "default" : "pointer", color: "#6B7280", display: "flex" }}
      >
        <Calendar size={15} />
      </button>
      <input
        ref={pickerRef}
        type="date"
        tabIndex={-1}
        aria-hidden="true"
        value={String(value || "").slice(0, 10)}
        min={min ? String(min).slice(0, 10) : undefined}
        max={max ? String(max).slice(0, 10) : undefined}
        onChange={(e) => emit(e.target.value)}
        style={{ position: "absolute", right: 0, bottom: 0, width: 1, height: 1, opacity: 0, pointerEvents: "none", border: 0, padding: 0 }}
      />
    </span>
  )
}
