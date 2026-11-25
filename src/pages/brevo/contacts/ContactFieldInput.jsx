import { toList } from "./contactFields"

const inputCls = "w-full px-3 py-2 border border-gray-200 rounded-lg text-sm outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-[#2563EB]/10 transition-colors bg-white"

// Type-appropriate input for one dictionary field. `value` is the form value
// produced by toFormValue(); onChange receives the next form value.
export default function ContactFieldInput({ field, value, onChange, id, t }) {
  const options = Array.isArray(field.options) ? field.options : []

  if (field.type === "boolean") {
    return (
      <label className="inline-flex items-center gap-2 text-sm text-gray-700 cursor-pointer">
        <input
          id={id}
          type="checkbox"
          checked={!!value}
          onChange={e => onChange(e.target.checked)}
          className="rounded border-gray-300 text-[#2563EB] focus:ring-[#2563EB] cursor-pointer"
        />
        <span>{value ? t("common.yes", "Yes") : t("common.no", "No")}</span>
      </label>
    )
  }

  if (field.type === "multi") {
    const selected = toList(value)
    // Keep values that aren't (or are no longer) among the options visible and removable.
    const all = [...options, ...selected.filter(v => !options.includes(v))]
    const toggle = (opt) => onChange(selected.includes(opt) ? selected.filter(v => v !== opt) : [...selected, opt])
    if (all.length === 0) {
      return (
        <input
          id={id}
          type="text"
          value={selected.join(", ")}
          onChange={e => onChange(toList(e.target.value))}
          placeholder={t("contacts.form.comma_separated", "Separate values with commas")}
          className={inputCls}
        />
      )
    }
    return (
      <div id={id} className="flex flex-wrap gap-1.5">
        {all.map(opt => {
          const on = selected.includes(opt)
          return (
            <button
              key={opt}
              type="button"
              onClick={() => toggle(opt)}
              aria-pressed={on}
              className={`px-2.5 py-1 rounded-full text-xs font-semibold border transition-colors cursor-pointer ${
                on ? "bg-blue-50 text-[#2563EB] border-blue-200" : "bg-white text-gray-500 border-gray-200 hover:bg-gray-50"
              }`}
            >
              {opt}
            </button>
          )
        })}
      </div>
    )
  }

  if (field.type === "category" && options.length > 0) {
    const current = value ?? ""
    return (
      <select id={id} value={current} onChange={e => onChange(e.target.value)} className={`${inputCls} cursor-pointer`}>
        <option value="">—</option>
        {current && !options.includes(current) && <option value={current}>{current}</option>}
        {options.map(opt => <option key={opt} value={opt}>{opt}</option>)}
      </select>
    )
  }

  if (field.type === "date") {
    return <input id={id} type="date" value={value || ""} onChange={e => onChange(e.target.value)} className={inputCls} />
  }

  if (field.type === "number") {
    return <input id={id} type="number" value={value ?? ""} onChange={e => onChange(e.target.value)} className={inputCls} />
  }

  const key = field.key || field.name
  const type = key === "email" ? "email" : (key === "phone" || key === "landline_phone") ? "tel" : "text"
  return <input id={id} type={type} value={value ?? ""} onChange={e => onChange(e.target.value)} className={inputCls} />
}
