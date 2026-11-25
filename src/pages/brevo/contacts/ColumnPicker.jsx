import { useEffect, useRef, useState } from "react"
import { Columns3 } from "lucide-react"
import { groupLabel } from "./contactFields"

// "Columns" button + popover: checkboxes grouped by field group, and Reset.
// `columns` = [{ key, label, group }], `visible` = array of keys.
export default function ColumnPicker({ columns, visible, onChange, onReset, error, t }) {
  const [open, setOpen] = useState(false)
  const ref = useRef(null)

  useEffect(() => {
    if (!open) return
    const close = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false) }
    const onKey = (e) => { if (e.key === "Escape") setOpen(false) }
    document.addEventListener("mousedown", close)
    document.addEventListener("keydown", onKey)
    return () => {
      document.removeEventListener("mousedown", close)
      document.removeEventListener("keydown", onKey)
    }
  }, [open])

  const groups = []
  for (const c of columns) {
    let g = groups.find(x => x.group === c.group)
    if (!g) { g = { group: c.group, items: [] }; groups.push(g) }
    g.items.push(c)
  }
  const toggle = (key) => onChange(visible.includes(key) ? visible.filter(k => k !== key) : [...visible, key])

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen(o => !o)}
        aria-expanded={open}
        className="inline-flex items-center gap-2 px-3 py-2 border border-gray-200 rounded-lg text-sm font-semibold text-gray-700 bg-white hover:bg-gray-50 transition-colors cursor-pointer"
      >
        <Columns3 size={15} className="text-gray-400" />
        <span>{t("contacts.columns", "Columns")}</span>
      </button>
      {open && (
        <div className="absolute right-0 mt-2 w-[min(92vw,560px)] max-h-[70vh] overflow-y-auto bg-white border border-gray-200 rounded-xl shadow-xl z-40 p-4">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold uppercase tracking-wider text-gray-500">{t("contacts.columns_title", "Visible columns")}</span>
            <button
              type="button"
              onClick={onReset}
              className="text-xs font-semibold text-[#2563EB] hover:underline cursor-pointer"
            >
              {t("contacts.columns_reset", "Reset")}
            </button>
          </div>
          {error && <div className="mb-3 text-[11px] font-semibold text-red-700 bg-red-50 border border-red-100 rounded-lg px-2.5 py-1.5">{error}</div>}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-4">
            {groups.map(g => (
              <div key={g.group}>
                <div className="text-[11px] font-bold text-gray-800 uppercase tracking-wide mb-1.5">{groupLabel(g.group, t)}</div>
                <div className="space-y-1">
                  {g.items.map(c => (
                    <label key={c.key} className="flex items-center gap-2 text-xs text-gray-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={visible.includes(c.key)}
                        onChange={() => toggle(c.key)}
                        className="rounded border-gray-300 text-[#2563EB] focus:ring-[#2563EB] cursor-pointer"
                      />
                      <span className="truncate">{c.label}</span>
                    </label>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
