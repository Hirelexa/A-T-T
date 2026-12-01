import { useState } from "react"
import { X, Sparkles, Layout, Check, Eye } from "lucide-react"
import { PREDEFINED_TEMPLATES } from "./newsletterTemplates"
import { useLanguage } from "../../../i18n"

export default function TemplateGalleryModal({ isOpen, onClose, onSelectTemplate }) {
  const { t } = useLanguage()
  const [selectedCategory, setSelectedCategory] = useState("All")
  const [previewTemplate, setPreviewTemplate] = useState(null)

  if (!isOpen) return null

  const categories = ["All", "Tours & Travel", "Editorial", "Promotional", "Welcome", "Custom"]

  const filtered = selectedCategory === "All"
    ? PREDEFINED_TEMPLATES
    : PREDEFINED_TEMPLATES.filter(t => t.category === selectedCategory)

  return (
    <div className="fixed inset-0 bg-gray-900/60 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-fade-in" onClick={onClose}>
      <div 
        className="bg-white rounded-2xl shadow-2xl w-full max-w-5xl max-h-[90vh] overflow-hidden flex flex-col"
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 bg-gray-50/70">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-blue-50 text-[#2563EB] flex items-center justify-center font-bold">
              <Sparkles size={18} />
            </div>
            <div>
              <h3 className="text-base font-bold text-gray-900">{t("gallery.title", "Choose a Newsletter Template")}</h3>
              <p className="text-xs text-gray-500">{t("gallery.subtitle", "Select a pre-designed layout or start with a blank canvas")}</p>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="p-1.5 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        {/* Category Filter Pills */}
        <div className="px-6 py-3 border-b border-gray-100 bg-white flex items-center gap-2 overflow-x-auto">
          {categories.map(cat => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
                selectedCategory === cat
                  ? "bg-[#2563EB] text-white shadow-sm"
                  : "bg-gray-100 text-gray-600 hover:bg-gray-200"
              }`}
            >
              {t("gallery.cat_" + cat.toLowerCase().replace(/[^a-z0-9]/g, "_"), cat)}
            </button>
          ))}
        </div>

        {/* Templates Grid */}
        <div className="p-6 overflow-y-auto flex-1 bg-gray-50/50">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filtered.map(tmpl => (
              <div
                key={tmpl.id}
                className="group bg-white rounded-xl border border-gray-200 hover:border-[#2563EB] hover:shadow-lg transition-all overflow-hidden flex flex-col cursor-pointer"
                onClick={() => onSelectTemplate(tmpl)}
              >
                {/* Thumbnail Image */}
                <div className="relative h-44 w-full bg-gray-100 overflow-hidden border-b border-gray-100">
                  <img
                    src={tmpl.thumbnail}
                    alt={tmpl.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                  <span className="absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-white/90 text-gray-800 shadow-sm backdrop-blur-sm">
                    {tmpl.category}
                  </span>
                </div>

                {/* Card Content */}
                <div className="p-4 flex-1 flex flex-col justify-between">
                  <div>
                    <h4 className="text-sm font-bold text-gray-900 group-hover:text-[#2563EB] transition-colors mb-1">
                      {tmpl.name}
                    </h4>
                    <p className="text-xs text-gray-500 leading-relaxed line-clamp-2">
                      {tmpl.description}
                    </p>
                  </div>

                  {/* Actions */}
                  <div className="mt-4 pt-3 border-t border-gray-100 flex items-center justify-between">
                    <span className="text-[11px] text-gray-400 font-medium">
                      {tmpl.blocks?.length || 0} {t("gallery.blocks", "blocks")}
                    </span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation()
                        onSelectTemplate(tmpl)
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-[#2563EB] text-white hover:bg-[#1D4ED8] transition-colors shadow-sm"
                    >
                      <Check size={13} />
                      <span>{t("gallery.use_template", "Use Template")}</span>
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 border-t border-gray-100 bg-white flex items-center justify-between">
          <div className="text-xs text-gray-500">
            {t("gallery.footer_hint", "You can customize every section, color, image, and block after choosing a template.")}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 border border-gray-200 hover:bg-gray-50 text-gray-700 text-xs font-bold rounded-xl transition-colors cursor-pointer"
          >
            {t("actions.cancel", "Cancel")}
          </button>
        </div>
      </div>
    </div>
  )
}
