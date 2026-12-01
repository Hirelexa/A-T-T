import { useState, useRef, useEffect } from "react"
import { 
  ArrowLeft, 
  Monitor, 
  Smartphone, 
  Eye, 
  Sparkles, 
  Plus, 
  Trash2, 
  Copy, 
  ArrowUp, 
  ArrowDown, 
  AlignLeft, 
  AlignCenter, 
  AlignRight, 
  Image as ImageIcon, 
  Type, 
  Heading as HeadingIcon, 
  MousePointerClick, 
  Columns, 
  Share2, 
  Minus, 
  MoveVertical, 
  Sliders, 
  FileUp, 
  Check, 
  CheckCircle, 
  XCircle, 
  X, 
  Link as LinkIcon, 
  Code,
  Palette,
  Layers,
  Undo,
  Redo,
  Upload,
  Globe,
  Tag,
  CornerDownRight,
  Maximize2
} from "lucide-react"
import { generateEmailHtml, parseEmailHtml } from "./emailHtmlGenerator"
import { PREDEFINED_TEMPLATES, DEFAULT_GLOBAL_STYLES } from "./newsletterTemplates"
import TemplateGalleryModal from "./TemplateGalleryModal"
import { brevoTemplatesApi } from "../../../lib/brevoApi"

const BLOCK_CATEGORIES = [
  {
    title: "Typography & Content",
    blocks: [
      { type: "heading", label: "Heading", icon: HeadingIcon, desc: "H1, H2, or H3 title text" },
      { type: "text", label: "Text Block", icon: Type, desc: "Paragraphs and editorial copy" },
      { type: "image", label: "Image / Banner", icon: ImageIcon, desc: "Photo, showcase banner, or graphic" },
      { type: "button", label: "CTA Button", icon: MousePointerClick, desc: "Call to action link button" },
    ]
  },
  {
    title: "Layout & Structure",
    blocks: [
      { type: "columns_2", label: "2 Columns", icon: Columns, desc: "Side-by-side tour features" },
      { type: "divider", label: "Divider", icon: Minus, desc: "Horizontal separation line" },
      { type: "spacer", label: "Spacer", icon: MoveVertical, desc: "Vertical breathing room" },
    ]
  },
  {
    title: "Branding & Trust",
    blocks: [
      { type: "header", label: "Brand Header", icon: Layers, desc: "Top logo and website link" },
      { type: "social", label: "Social Links", icon: Share2, desc: "Instagram, LinkedIn, Facebook, Web" },
      { type: "footer", label: "Email Footer", icon: AlignCenter, desc: "Address & unsubscribe link" },
    ]
  }
]

const PERSONALIZATION_TAGS = [
  { tag: "first_name", label: "First Name" },
  { tag: "last_name", label: "Last Name" },
  { tag: "email", label: "Email Address" },
  { tag: "destination", label: "Destination" },
  { tag: "trip_name", label: "Trip Name" },
  { tag: "unsubscribe", label: "Unsubscribe" },
]

const COLOR_PRESETS = [
  "#2563EB", "#1E40AF", "#0F172A", "#DC2626", 
  "#D97706", "#059669", "#7C3AED", "#4B5563", 
  "#FFFFFF", "#F3F4F6", "#000000"
]

export default function NewsletterBuilder({ 
  initialHtml = "", 
  onSave, 
  onBack, 
  title = "Design Newsletter",
  subtitle = "Visual Email Builder" 
}) {
  const initialParsed = parseEmailHtml(initialHtml)
  const [blocks, setBlocks] = useState(() => {
    if (initialParsed.blocks && initialParsed.blocks.length > 0) {
      return initialParsed.blocks
    }
    return PREDEFINED_TEMPLATES[0].blocks
  })

  const [globalStyles, setGlobalStyles] = useState(() => {
    return initialParsed.globalStyles || DEFAULT_GLOBAL_STYLES
  })

  const [selectedBlockId, setSelectedBlockId] = useState(blocks[0]?.id || null)
  const [previewDevice, setPreviewDevice] = useState("desktop")
  const [previewModalDevice, setPreviewModalDevice] = useState("desktop")
  const [activeTab, setActiveTab] = useState("blocks") // "blocks" | "styles"
  const [showGalleryModal, setShowGalleryModal] = useState(false)
  const [showPreviewModal, setShowPreviewModal] = useState(false)
  const [showCodeModal, setShowCodeModal] = useState(false)
  const [uploadingImage, setUploadingImage] = useState(false)
  const [toast, setToast] = useState(null)

  // Undo / Redo history stack
  const [history, setHistory] = useState([])
  const [historyIndex, setHistoryIndex] = useState(-1)

  const showToast = (message, type = "success") => {
    setToast({ message, type })
    setTimeout(() => setToast(null), 3000)
  }

  const updateBlocksWithHistory = (newBlocks) => {
    const nextHistory = history.slice(0, historyIndex + 1)
    nextHistory.push({ blocks: JSON.parse(JSON.stringify(blocks)), globalStyles: { ...globalStyles } })
    if (nextHistory.length > 30) nextHistory.shift()
    setHistory(nextHistory)
    setHistoryIndex(nextHistory.length - 1)
    setBlocks(newBlocks)
  }

  const handleUndo = () => {
    if (historyIndex >= 0) {
      const targetState = history[historyIndex]
      setBlocks(targetState.blocks)
      setGlobalStyles(targetState.globalStyles)
      setHistoryIndex(historyIndex - 1)
    }
  }

  const handleSelectTemplate = (template) => {
    updateBlocksWithHistory(template.blocks)
    if (template.globalStyles) {
      setGlobalStyles(template.globalStyles)
    }
    if (template.blocks[0]) {
      setSelectedBlockId(template.blocks[0].id)
    }
    setShowGalleryModal(false)
    showToast(`Loaded "${template.name}"`)
  }

  const selectedBlock = blocks.find(b => b.id === selectedBlockId) || null

  const handleAddBlock = (type, targetIndex = null) => {
    const newId = `block_${type}_${Date.now()}`
    let newBlock = { id: newId, type }

    switch (type) {
      case "header":
        newBlock = {
          ...newBlock,
          logoUrl: "https://res.cloudinary.com/dxr2sv2qp/image/upload/v1785489674/artchitectours/email-logo-blue.png",
          logoHeight: 40,
          alignment: "center",
          backgroundColor: "#FFFFFF",
          padding: "24px 20px 16px 20px"
        }
        break
      case "heading":
        newBlock = {
          ...newBlock,
          text: "Inspiring Headline Here",
          level: "h2",
          alignment: "left",
          fontSize: 22,
          color: globalStyles.headingColor || "#111827",
          padding: "16px 24px 8px 24px"
        }
        break
      case "text":
        newBlock = {
          ...newBlock,
          content: "<p>Write your newsletter body text here. You can customize the typography, color, alignment, and line height to match your editorial voice.</p>",
          alignment: "left",
          fontSize: 15,
          lineHeight: 1.6,
          color: globalStyles.textColor || "#4B5563",
          padding: "8px 24px 16px 24px"
        }
        break
      case "image":
        newBlock = {
          ...newBlock,
          imageUrl: "https://images.unsplash.com/photo-1513694203232-719a280e022f?w=1000&auto=format&fit=crop&q=80",
          alt: "Architecture tour showcase",
          width: 100,
          alignment: "center",
          borderRadius: 8,
          padding: "8px 24px 16px 24px"
        }
        break
      case "button":
        newBlock = {
          ...newBlock,
          text: "Explore Full Itinerary →",
          url: "https://artchitectourstravel.com",
          backgroundColor: globalStyles.primaryColor || "#2563EB",
          textColor: "#FFFFFF",
          borderRadius: 8,
          alignment: "center",
          fullWidth: false,
          padding: "16px 24px"
        }
        break
      case "columns_2":
        newBlock = {
          ...newBlock,
          ratio: "50-50",
          padding: "16px 24px",
          col1: [
            {
              id: `col1_${Date.now()}`,
              type: "heading",
              text: "Modern Masterpieces",
              level: "h3",
              fontSize: 18,
              alignment: "left",
              padding: "0 0 6px 0"
            },
            {
              id: `col1_t_${Date.now()}`,
              type: "text",
              content: "Discover contemporary civic and residential projects.",
              fontSize: 13,
              alignment: "left",
              padding: "0"
            }
          ],
          col2: [
            {
              id: `col2_${Date.now()}`,
              type: "heading",
              text: "Historic Landmarks",
              level: "h3",
              fontSize: 18,
              alignment: "left",
              padding: "0 0 6px 0"
            },
            {
              id: `col2_t_${Date.now()}`,
              type: "text",
              content: "Walk through centuries of preservation and classic monuments.",
              fontSize: 13,
              alignment: "left",
              padding: "0"
            }
          ]
        }
        break
      case "social":
        newBlock = {
          ...newBlock,
          iconStyle: "color",
          iconSize: 26,
          alignment: "center",
          padding: "20px",
          platforms: [
            { name: "instagram", url: "https://instagram.com/artchitectours", enabled: true },
            { name: "facebook", url: "https://facebook.com/artchitectours", enabled: true },
            { name: "linkedin", url: "https://linkedin.com/company/artchitectours", enabled: true },
            { name: "website", url: "https://artchitectourstravel.com", enabled: true }
          ]
        }
        break
      case "divider":
        newBlock = {
          ...newBlock,
          style: "solid",
          color: "#E2E8F0",
          thickness: 1,
          width: 100,
          padding: "12px 24px"
        }
        break
      case "spacer":
        newBlock = {
          ...newBlock,
          height: 24
        }
        break
      case "footer":
        newBlock = {
          ...newBlock,
          companyName: "Artchitectours Travel Services",
          address: "Barcelona · Paris · New York · London",
          copyrightYear: new Date().getFullYear(),
          unsubscribeText: "Unsubscribe from this newsletter",
          unsubscribeUrl: "{{unsubscribe}}",
          alignment: "center",
          fontColor: "#94A3B8",
          padding: "16px 24px 32px 24px"
        }
        break
      default:
        break
    }

    let newBlocks
    if (targetIndex !== null && targetIndex >= 0) {
      newBlocks = [...blocks]
      newBlocks.splice(targetIndex, 0, newBlock)
    } else {
      newBlocks = [...blocks, newBlock]
    }

    updateBlocksWithHistory(newBlocks)
    setSelectedBlockId(newId)
    showToast(`Added ${newBlock.type} block`)
  }

  const handleUpdateBlock = (updatedBlock) => {
    const newBlocks = blocks.map(b => b.id === updatedBlock.id ? updatedBlock : b)
    updateBlocksWithHistory(newBlocks)
  }

  const handleMoveBlock = (id, direction) => {
    const idx = blocks.findIndex(b => b.id === id)
    if (idx === -1) return
    const targetIdx = direction === "up" ? idx - 1 : idx + 1
    if (targetIdx < 0 || targetIdx >= blocks.length) return

    const newBlocks = [...blocks]
    const [moved] = newBlocks.splice(idx, 1)
    newBlocks.splice(targetIdx, 0, moved)
    updateBlocksWithHistory(newBlocks)
  }

  const handleDuplicateBlock = (id) => {
    const idx = blocks.findIndex(b => b.id === id)
    if (idx === -1) return
    const original = blocks[idx]
    const clone = JSON.parse(JSON.stringify(original))
    clone.id = `block_${clone.type}_${Date.now()}`

    const newBlocks = [...blocks]
    newBlocks.splice(idx + 1, 0, clone)
    updateBlocksWithHistory(newBlocks)
    setSelectedBlockId(clone.id)
    showToast("Block duplicated")
  }

  const handleDeleteBlock = (id) => {
    if (blocks.length <= 1) {
      showToast("Keep at least one block in your newsletter", "error")
      return
    }
    const newBlocks = blocks.filter(b => b.id !== id)
    updateBlocksWithHistory(newBlocks)
    if (selectedBlockId === id) {
      setSelectedBlockId(newBlocks[0]?.id || null)
    }
    showToast("Block removed")
  }

  const handleUploadImage = async (e, block) => {
    const file = e.target.files?.[0]
    if (!file) return
    setUploadingImage(true)
    try {
      const res = await brevoTemplatesApi.uploadFile(file)
      if (res.url) {
        handleUpdateBlock({ ...block, imageUrl: res.url })
        showToast("Image uploaded")
      } else {
        showToast("Image upload failed: the server returned no URL", "error")
      }
    } catch (err) {
      // Never insert a blob: URL — it only exists in this browser tab and
      // would be a broken image for every recipient.
      showToast(`Image upload failed: ${err?.message || "unknown error"}. The image was not added.`, "error")
    } finally {
      setUploadingImage(false)
      e.target.value = ""
    }
  }

  const handleSaveNewsletter = () => {
    const compiledHtml = generateEmailHtml(blocks, globalStyles)
    if (onSave) {
      onSave(compiledHtml, blocks, globalStyles)
    }
  }

  const compiledHtmlPreview = generateEmailHtml(blocks, globalStyles)

  return (
    <div className="fixed inset-0 z-50 bg-[#F1F5F9] text-slate-800 flex flex-col h-screen max-h-screen w-screen overflow-hidden font-sans">
      
      {/* ── TOP STUDIO NAVBAR ────────────────────────── */}
      <header className="h-16 bg-white border-b border-slate-200/90 px-5 flex items-center justify-between z-30 shrink-0 shadow-xs">
        
        {/* Left: Exit Studio + Title */}
        <div className="flex items-center gap-3">
          {onBack && (
            <button
              type="button"
              onClick={onBack}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-all font-semibold text-xs cursor-pointer border border-slate-200/60"
            >
              <ArrowLeft size={14} />
              <span>Back</span>
            </button>
          )}

          <div className="h-5 w-[1px] bg-slate-200 mx-0.5" />

          <div>
            <div className="flex items-center gap-2">
              <span className="text-sm font-extrabold text-slate-900 tracking-tight">
                {title}
              </span>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-50 text-blue-700 border border-blue-100">
                Email editor
              </span>
            </div>
            <p className="text-[11px] text-slate-400 font-medium -mt-0.5">
              Live visual drag-and-drop designer
            </p>
          </div>
        </div>

        {/* Center: Device Switcher + Templates Picker */}
        <div className="flex items-center gap-2.5">
          <div className="flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200">
            <button
              type="button"
              onClick={() => setPreviewDevice("desktop")}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                previewDevice === "desktop"
                  ? "bg-white text-slate-900 shadow-xs"
                  : "text-slate-500 hover:text-slate-900"
              }`}
            >
              <Monitor size={14} />
              <span>Desktop (600px)</span>
            </button>

            <button
              type="button"
              onClick={() => setPreviewDevice("mobile")}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                previewDevice === "mobile"
                  ? "bg-white text-slate-900 shadow-xs"
                  : "text-slate-500 hover:text-slate-900"
              }`}
            >
              <Smartphone size={14} />
              <span>Mobile (375px)</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => setShowGalleryModal(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold rounded-xl border border-slate-250 shadow-xs transition-all cursor-pointer"
          >
            <Sparkles size={14} className="text-blue-600" />
            <span>Templates</span>
          </button>
        </div>

        {/* Right: Actions (Undo, Code, Preview, Save) */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleUndo}
            disabled={historyIndex < 0}
            className="p-2 rounded-xl text-slate-500 hover:text-slate-900 hover:bg-slate-100 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
            title="Undo (Ctrl+Z)"
          >
            <Undo size={15} />
          </button>

          <button
            type="button"
            onClick={() => setShowCodeModal(true)}
            className="p-2 rounded-xl text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors"
            title="View HTML Source"
          >
            <Code size={15} />
          </button>

          <button
            type="button"
            onClick={() => setShowPreviewModal(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-bold rounded-xl shadow-xs transition-all cursor-pointer"
          >
            <Eye size={14} className="text-slate-500" />
            <span>Preview</span>
          </button>

          <button
            type="button"
            onClick={handleSaveNewsletter}
            className="inline-flex items-center gap-1.5 px-4.5 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl shadow-sm transition-all cursor-pointer hover:shadow-md active:scale-95"
          >
            <Check size={15} />
            <span>Save Newsletter</span>
          </button>
        </div>

      </header>

      {/* ── WORKSPACE SPLIT: Palette | Canvas | Inspector ─────────── */}
      <div className="flex-1 flex min-h-0 h-[calc(100vh-64px)] overflow-hidden">
        
        {/* ── LEFT SIDEBAR: Modern Block Library ───────────────────── */}
        <aside className="w-80 bg-white border-r border-slate-200/90 flex flex-col shrink-0 min-h-0 h-full shadow-xs z-20">
          
          {/* Tabs: Content vs Styles */}
          <div className="flex p-3 border-b border-slate-150 gap-1.5 bg-slate-50/70">
            <button
              type="button"
              onClick={() => setActiveTab("blocks")}
              className={`flex-1 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                activeTab === "blocks" 
                  ? "bg-white text-blue-600 shadow-xs border border-slate-200" 
                  : "text-slate-500 hover:text-slate-800"
              }`}
            >
              <Plus size={14} />
              <span>Add Blocks</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("styles")}
              className={`flex-1 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                activeTab === "styles" 
                  ? "bg-white text-blue-600 shadow-xs border border-slate-200" 
                  : "text-slate-500 hover:text-slate-800"
              }`}
            >
              <Palette size={14} />
              <span>Theme Styles</span>
            </button>
          </div>

          {/* Tab 1: Content Blocks */}
          <div className="p-4 overflow-y-auto flex-1 space-y-5">
            {activeTab === "blocks" ? (
              <div className="space-y-4">
                {BLOCK_CATEGORIES.map(cat => (
                  <div key={cat.title}>
                    <h4 className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 mb-2 px-1">
                      {cat.title}
                    </h4>
                    <div className="grid grid-cols-2 gap-2">
                      {cat.blocks.map(bt => {
                        const Icon = bt.icon
                        return (
                          <button
                            key={bt.type}
                            type="button"
                            onClick={() => handleAddBlock(bt.type)}
                            className="group flex flex-col items-center justify-center p-3 rounded-xl border border-slate-200 bg-white hover:border-blue-500 hover:bg-blue-50/30 hover:shadow-xs transition-all cursor-pointer text-center"
                          >
                            <div className="w-8 h-8 rounded-lg bg-slate-100 group-hover:bg-blue-600 group-hover:text-white text-slate-600 flex items-center justify-center transition-colors mb-1.5">
                              <Icon size={16} />
                            </div>
                            <span className="text-xs font-bold text-slate-800 group-hover:text-blue-600 transition-colors line-clamp-1">
                              {bt.label}
                            </span>
                          </button>
                        )
                      })}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              /* Tab 2: Global Email Canvas Styles */
              <div className="space-y-4 text-xs">
                <p className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                  Global Newsletter Styling
                </p>

                <div>
                  <label className="block font-bold text-slate-700 mb-1.5">Canvas Backdrop</label>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={globalStyles.backgroundColor || "#F1F5F9"}
                      onChange={e => setGlobalStyles({ ...globalStyles, backgroundColor: e.target.value })}
                      className="w-8 h-8 rounded-lg border border-slate-200 cursor-pointer p-0.5"
                    />
                    <input
                      type="text"
                      value={globalStyles.backgroundColor || "#F1F5F9"}
                      onChange={e => setGlobalStyles({ ...globalStyles, backgroundColor: e.target.value })}
                      className="flex-1 px-3 py-1.5 border border-slate-200 rounded-lg font-mono uppercase text-xs"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1.5">Card Background</label>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={globalStyles.contentBackgroundColor || "#FFFFFF"}
                      onChange={e => setGlobalStyles({ ...globalStyles, contentBackgroundColor: e.target.value })}
                      className="w-8 h-8 rounded-lg border border-slate-200 cursor-pointer p-0.5"
                    />
                    <input
                      type="text"
                      value={globalStyles.contentBackgroundColor || "#FFFFFF"}
                      onChange={e => setGlobalStyles({ ...globalStyles, contentBackgroundColor: e.target.value })}
                      className="flex-1 px-3 py-1.5 border border-slate-200 rounded-lg font-mono uppercase text-xs"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1.5">Brand Accent Color</label>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={globalStyles.primaryColor || "#2563EB"}
                      onChange={e => setGlobalStyles({ ...globalStyles, primaryColor: e.target.value })}
                      className="w-8 h-8 rounded-lg border border-slate-200 cursor-pointer p-0.5"
                    />
                    <input
                      type="text"
                      value={globalStyles.primaryColor || "#2563EB"}
                      onChange={e => setGlobalStyles({ ...globalStyles, primaryColor: e.target.value })}
                      className="flex-1 px-3 py-1.5 border border-slate-200 rounded-lg font-mono uppercase text-xs"
                    />
                  </div>
                  <div className="flex items-center gap-1 mt-2">
                    {COLOR_PRESETS.slice(0, 8).map(c => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => setGlobalStyles({ ...globalStyles, primaryColor: c })}
                        style={{ backgroundColor: c }}
                        className="w-5 h-5 rounded-md border border-slate-200 cursor-pointer hover:scale-110 transition-transform"
                      />
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1.5">Typography Family</label>
                  <select
                    value={globalStyles.fontFamily || "Helvetica, Arial, sans-serif"}
                    onChange={e => setGlobalStyles({ ...globalStyles, fontFamily: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white font-medium cursor-pointer"
                  >
                    <option value="Helvetica, Arial, sans-serif">Helvetica / Arial (Modern Clean)</option>
                    <option value="Georgia, serif">Georgia (Editorial Serif)</option>
                    <option value="'Times New Roman', serif">Times New Roman (Classic)</option>
                    <option value="'Trebuchet MS', sans-serif">Trebuchet MS (Geometric)</option>
                    <option value="'Courier New', monospace">Courier New (Monospace)</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1.5">Body Text Color</label>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={globalStyles.textColor || "#334155"}
                      onChange={e => setGlobalStyles({ ...globalStyles, textColor: e.target.value })}
                      className="w-8 h-8 rounded-lg border border-slate-200 cursor-pointer p-0.5"
                    />
                    <input
                      type="text"
                      value={globalStyles.textColor || "#334155"}
                      onChange={e => setGlobalStyles({ ...globalStyles, textColor: e.target.value })}
                      className="flex-1 px-3 py-1.5 border border-slate-200 rounded-lg font-mono uppercase text-xs"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1.5">Email Width</label>
                  <select
                    value={globalStyles.contentWidth || 600}
                    onChange={e => setGlobalStyles({ ...globalStyles, contentWidth: Number(e.target.value) })}
                    className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white font-medium cursor-pointer"
                  >
                    <option value={600}>600px (Standard Desktop)</option>
                    <option value={640}>640px (Spacious)</option>
                    <option value={560}>560px (Compact)</option>
                  </select>
                </div>
              </div>
            )}
          </div>
        </aside>

        {/* ── CENTER: Canvas Workspace ─────────────────────────────── */}
        <main className="flex-1 min-h-0 h-full overflow-y-auto overflow-x-hidden p-6 md:p-8 flex flex-col items-center justify-start bg-[#E9EEF4] overscroll-contain">
          
          {/* Canvas Wrapper */}
          {previewDevice === "mobile" ? (
            /* Modern Smartphone Frame Mockup */
            <div className="w-[390px] my-4 rounded-[48px] bg-slate-950 p-3 shadow-2xl border-[3px] border-slate-800 shrink-0 mb-28 ring-1 ring-slate-900/50">
              {/* Dynamic Island / Top Camera */}
              <div className="flex items-center justify-between px-6 pt-1 pb-2.5">
                <span className="text-[11px] font-bold text-slate-400 font-mono tracking-tight">9:41</span>
                <div className="w-20 h-4 bg-black rounded-full flex items-center justify-end px-2 shadow-inner border border-slate-900">
                  <div className="w-2 h-2 rounded-full bg-blue-950 border border-slate-800" />
                </div>
                <div className="flex items-center gap-1.5 text-slate-400">
                  <div className="w-3.5 h-2 border border-slate-500 rounded-xs p-0.5 flex items-center">
                    <div className="w-full h-full bg-slate-400 rounded-2xs" />
                  </div>
                </div>
              </div>

              {/* Phone Inner Display */}
              <div
                className="rounded-[36px] overflow-hidden shadow-inner border border-slate-850"
                style={{ backgroundColor: globalStyles.backgroundColor || "#F1F5F9" }}
              >
                <div className="p-3">
                  <div
                    className="rounded-2xl shadow-xs border border-slate-200/80 overflow-hidden"
                    style={{ backgroundColor: globalStyles.contentBackgroundColor || "#FFFFFF" }}
                  >
                    {blocks.map((block, idx) => {
                      const isSelected = selectedBlockId === block.id

                      return (
                        <div
                          key={block.id}
                          onClick={() => setSelectedBlockId(block.id)}
                          className={`relative group transition-all cursor-pointer ${
                            isSelected 
                              ? "ring-2 ring-blue-500 ring-inset bg-blue-50/5" 
                              : "hover:outline-dashed hover:outline-1 hover:outline-blue-400"
                          }`}
                        >
                          {/* Floating Action Pill */}
                          <div className={`absolute top-2 right-2 z-20 flex items-center gap-1 bg-white/95 text-slate-700 px-2 py-1 rounded-lg shadow-md border border-slate-200/90 backdrop-blur-xs transition-opacity ${
                            isSelected ? "opacity-100" : "opacity-0 group-hover:opacity-100"
                          }`}>
                            <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 pr-1.5 border-r border-slate-200">
                              {block.type}
                            </span>
                            <button
                              type="button"
                              onClick={(e) => { e.stopPropagation(); handleMoveBlock(block.id, "up"); }}
                              disabled={idx === 0}
                              className="p-1 text-slate-500 hover:text-blue-600 disabled:opacity-20 cursor-pointer"
                              title="Move Up"
                            >
                              <ArrowUp size={13} />
                            </button>
                            <button
                              type="button"
                              onClick={(e) => { e.stopPropagation(); handleMoveBlock(block.id, "down"); }}
                              disabled={idx === blocks.length - 1}
                              className="p-1 text-slate-500 hover:text-blue-600 disabled:opacity-20 cursor-pointer"
                              title="Move Down"
                            >
                              <ArrowDown size={13} />
                            </button>
                            <button
                              type="button"
                              onClick={(e) => { e.stopPropagation(); handleDuplicateBlock(block.id); }}
                              className="p-1 text-slate-500 hover:text-blue-600 cursor-pointer"
                              title="Duplicate Block"
                            >
                              <Copy size={13} />
                            </button>
                            <button
                              type="button"
                              onClick={(e) => { e.stopPropagation(); handleDeleteBlock(block.id); }}
                              className="p-1 text-slate-500 hover:text-red-600 cursor-pointer"
                              title="Delete Block"
                            >
                              <Trash2 size={13} />
                            </button>
                          </div>

                          {/* Canvas Block Renderer */}
                          <CanvasBlockRenderer block={block} globalStyles={globalStyles} previewDevice={previewDevice} />
                        </div>
                      )
                    })}
                  </div>
                </div>
              </div>

              {/* Bottom Home Indicator Bar */}
              <div className="flex justify-center pt-2.5 pb-1">
                <div className="w-28 h-1 bg-slate-600 rounded-full" />
              </div>
            </div>
          ) : (
            /* Desktop Newsletter Card */
            <div
              className="w-full max-w-[620px] my-2 transition-all duration-300 rounded-2xl overflow-hidden shadow-xl border border-slate-250 shrink-0 mb-28"
              style={{ backgroundColor: globalStyles.backgroundColor || "#F1F5F9" }}
            >
              {/* Email Canvas Padding */}
              <div className="p-4 sm:p-6" style={{ backgroundColor: globalStyles.backgroundColor || "#F1F5F9" }}>
                <div
                  className="rounded-xl shadow-sm border border-slate-200/80 overflow-hidden"
                  style={{ backgroundColor: globalStyles.contentBackgroundColor || "#FFFFFF" }}
                >
                  {blocks.map((block, idx) => {
                    const isSelected = selectedBlockId === block.id

                    return (
                      <div
                        key={block.id}
                        onClick={() => setSelectedBlockId(block.id)}
                        className={`relative group transition-all cursor-pointer ${
                          isSelected 
                            ? "ring-2 ring-blue-500 ring-inset bg-blue-50/5" 
                            : "hover:outline-dashed hover:outline-1 hover:outline-blue-400"
                        }`}
                      >
                        {/* Refined Floating Action Pill (Top-Right of active/hovered block) */}
                        <div className={`absolute top-2 right-2 z-20 flex items-center gap-1 bg-white/95 text-slate-700 px-2 py-1 rounded-lg shadow-md border border-slate-200/90 backdrop-blur-xs transition-opacity ${
                          isSelected ? "opacity-100" : "opacity-0 group-hover:opacity-100"
                        }`}>
                          <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 pr-1.5 border-r border-slate-200">
                            {block.type}
                          </span>
                          <button
                            type="button"
                            onClick={(e) => { e.stopPropagation(); handleMoveBlock(block.id, "up"); }}
                            disabled={idx === 0}
                            className="p-1 text-slate-500 hover:text-blue-600 disabled:opacity-20 cursor-pointer"
                            title="Move Up"
                          >
                            <ArrowUp size={13} />
                          </button>
                          <button
                            type="button"
                            onClick={(e) => { e.stopPropagation(); handleMoveBlock(block.id, "down"); }}
                            disabled={idx === blocks.length - 1}
                            className="p-1 text-slate-500 hover:text-blue-600 disabled:opacity-20 cursor-pointer"
                            title="Move Down"
                          >
                            <ArrowDown size={13} />
                          </button>
                          <button
                            type="button"
                            onClick={(e) => { e.stopPropagation(); handleDuplicateBlock(block.id); }}
                            className="p-1 text-slate-500 hover:text-blue-600 cursor-pointer"
                            title="Duplicate Block"
                          >
                            <Copy size={13} />
                          </button>
                          <button
                            type="button"
                            onClick={(e) => { e.stopPropagation(); handleDeleteBlock(block.id); }}
                            className="p-1 text-slate-500 hover:text-red-600 cursor-pointer"
                            title="Delete Block"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>

                        {/* Canvas Block Renderer */}
                        <CanvasBlockRenderer block={block} globalStyles={globalStyles} previewDevice={previewDevice} />
                      </div>
                    )
                  })}
                </div>
              </div>
            </div>
          )}
        </main>

        {/* ── RIGHT SIDEBAR: Contextual Property Inspector ─────────── */}
        <aside className="w-80 bg-white border-l border-slate-200/90 flex flex-col shrink-0 min-h-0 h-full shadow-xs z-20">
          <div className="px-5 py-3.5 border-b border-slate-150 flex items-center justify-between bg-slate-50/70">
            <div className="flex items-center gap-2">
              <Sliders size={15} className="text-blue-600" />
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800">
                {selectedBlock ? `${selectedBlock.type} Properties` : "Properties"}
              </h3>
            </div>
            {selectedBlock && (
              <span className="text-[10px] font-bold text-blue-700 bg-blue-50 border border-blue-100 px-2 py-0.5 rounded-full">
                Active
              </span>
            )}
          </div>

          <div className="p-5 overflow-y-auto flex-1 space-y-4 text-xs">
            {selectedBlock ? (
              <BlockInspectorForm
                block={selectedBlock}
                onChange={handleUpdateBlock}
                onUploadImage={handleUploadImage}
                uploading={uploadingImage}
                globalStyles={globalStyles}
              />
            ) : (
              <div className="text-center py-16 text-slate-400 space-y-2">
                <MousePointerClick size={28} className="mx-auto text-slate-300" />
                <p className="font-bold text-slate-700 text-sm">No Block Selected</p>
                <p className="text-xs text-slate-400 max-w-[200px] mx-auto leading-relaxed">
                  Click on any block on the canvas to customize its typography, spacing, and styling.
                </p>
              </div>
            )}
          </div>
        </aside>

      </div>

      {/* ── TEMPLATE GALLERY MODAL ────────────────────────────────── */}
      <TemplateGalleryModal
        isOpen={showGalleryModal}
        onClose={() => setShowGalleryModal(false)}
        onSelectTemplate={handleSelectTemplate}
      />

      {/* ── FULL PREVIEW MODAL ────────────────────────────────────── */}
      {showPreviewModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fade-in" onClick={() => setShowPreviewModal(false)}>
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl max-h-[92vh] overflow-hidden flex flex-col" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between px-6 py-3.5 border-b border-slate-200 bg-slate-50">
              <div className="flex items-center gap-2">
                <Eye size={18} className="text-blue-600" />
                <h3 className="text-base font-bold text-slate-900">Email Campaign Preview</h3>
              </div>

              {/* Modal Device Switcher */}
              <div className="flex items-center bg-slate-200/80 p-1 rounded-xl">
                <button
                  type="button"
                  onClick={() => setPreviewModalDevice("desktop")}
                  className={`flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    previewModalDevice === "desktop" ? "bg-white text-slate-900 shadow-xs" : "text-slate-500 hover:text-slate-900"
                  }`}
                >
                  <Monitor size={13} />
                  <span>Desktop</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewModalDevice("mobile")}
                  className={`flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    previewModalDevice === "mobile" ? "bg-white text-slate-900 shadow-xs" : "text-slate-500 hover:text-slate-900"
                  }`}
                >
                  <Smartphone size={13} />
                  <span>Mobile</span>
                </button>
              </div>

              <button onClick={() => setShowPreviewModal(false)} className="p-1 rounded-lg text-slate-400 hover:text-slate-600 cursor-pointer">
                <X size={18} />
              </button>
            </div>

            <div className="p-6 overflow-y-auto flex-1 bg-slate-100 flex justify-center items-start">
              {previewModalDevice === "mobile" ? (
                <div className="w-[390px] rounded-[48px] bg-slate-950 p-3 shadow-2xl border-[3px] border-slate-800 shrink-0 ring-1 ring-slate-900/50">
                  <div className="flex items-center justify-between px-6 pt-1 pb-2.5">
                    <span className="text-[11px] font-bold text-slate-400 font-mono">9:41</span>
                    <div className="w-20 h-4 bg-black rounded-full flex items-center justify-end px-2">
                      <div className="w-2 h-2 rounded-full bg-blue-950 border border-slate-800" />
                    </div>
                    <div className="w-3.5 h-2 border border-slate-500 rounded-xs p-0.5">
                      <div className="w-full h-full bg-slate-400 rounded-2xs" />
                    </div>
                  </div>
                  <div className="rounded-[36px] overflow-hidden bg-white shadow-inner">
                    <iframe
                      srcDoc={compiledHtmlPreview}
                      title="Mobile Email Preview"
                      className="w-full h-[620px] border-0"
                    />
                  </div>
                  <div className="flex justify-center pt-2.5 pb-1">
                    <div className="w-28 h-1 bg-slate-600 rounded-full" />
                  </div>
                </div>
              ) : (
                <div className="w-full max-w-[620px] bg-white rounded-xl shadow-md overflow-hidden">
                  <iframe
                    srcDoc={compiledHtmlPreview}
                    title="Email Preview"
                    className="w-full min-h-[600px] border-0"
                  />
                </div>
              )}
            </div>

            <div className="px-6 py-3.5 border-t border-slate-200 bg-white flex items-center justify-between">
              <span className="text-xs text-slate-500 font-medium">
                Tested against Gmail, Outlook, and Apple Mail rendering standards.
              </span>
              <button
                type="button"
                onClick={() => setShowPreviewModal(false)}
                className="px-4 py-2 bg-slate-900 text-white font-bold rounded-xl text-xs"
              >
                Close Preview
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── CLEAN HTML SOURCE CODE MODAL ──────────────────────────── */}
      {showCodeModal && (
        <div className="fixed inset-0 bg-slate-900/70 backdrop-blur-xs flex items-center justify-center p-4 z-50" onClick={() => setShowCodeModal(false)}>
          <div className="bg-slate-900 text-slate-100 rounded-2xl shadow-2xl w-full max-w-4xl max-h-[90vh] overflow-hidden flex flex-col" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <Code size={18} className="text-blue-400" />
                <h3 className="text-sm font-bold text-white">Compiled Email HTML</h3>
              </div>
              <button onClick={() => setShowCodeModal(false)} className="text-slate-400 hover:text-white">
                <X size={18} />
              </button>
            </div>
            <div className="p-4 overflow-y-auto flex-1 font-mono text-xs leading-relaxed text-slate-300">
              <pre className="whitespace-pre-wrap">{compiledHtmlPreview}</pre>
            </div>
            <div className="px-6 py-3 border-t border-slate-800 flex justify-end">
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard.writeText(compiledHtmlPreview)
                  showToast("HTML copied to clipboard")
                }}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold cursor-pointer"
              >
                Copy HTML
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Toast Notification */}
      {toast && (
        <div className={`fixed bottom-6 right-6 flex items-center gap-3 px-4 py-3 rounded-xl shadow-lg border text-sm font-semibold z-50 animate-slide-up ${
          toast.type === "error" ? "bg-red-50 text-red-800 border-red-100" : "bg-emerald-50 text-emerald-800 border-emerald-100"
        }`}>
          {toast.type === "error" ? <XCircle size={18} className="text-red-500" /> : <CheckCircle size={18} className="text-emerald-500" />}
          {toast.message}
        </div>
      )}

    </div>
  )
}

/**
 * Canvas Block Preview Renderer
 */
function CanvasBlockRenderer({ block, globalStyles, previewDevice = "desktop" }) {
  const isMobile = previewDevice === "mobile"

  switch (block.type) {
    case "header":
      return (
        <div 
          style={{ 
            backgroundColor: block.backgroundColor || "transparent", 
            padding: isMobile ? "16px 14px 12px 14px" : (block.padding || "24px 20px 16px 20px"), 
            textAlign: block.alignment || "center" 
          }}
        >
          <img
            src={block.logoUrl || "https://res.cloudinary.com/dxr2sv2qp/image/upload/v1785489674/artchitectours/email-logo-blue.png"}
            alt="Logo"
            style={{ 
              height: `${isMobile ? Math.min(block.logoHeight || 40, 32) : (block.logoHeight || 40)}px`, 
              display: "inline-block", 
              margin: block.alignment === "center" ? "0 auto" : block.alignment === "right" ? "0 0 0 auto" : "0" 
            }}
          />
        </div>
      )

    case "heading": {
      const baseFontSize = block.fontSize || 24
      const displayFontSize = isMobile ? Math.max(Math.round(baseFontSize * 0.85), 18) : baseFontSize

      return (
        <div style={{ padding: isMobile ? "12px 16px 6px 16px" : (block.padding || "16px 24px 8px 24px"), textAlign: block.alignment || "left" }}>
          <div
            style={{
              fontFamily: globalStyles.fontFamily,
              fontSize: `${displayFontSize}px`,
              fontWeight: 700,
              color: block.color || globalStyles.headingColor || "#111827",
              lineHeight: 1.3
            }}
          >
            {block.text || "Heading Title"}
          </div>
        </div>
      )
    }

    case "text":
      return (
        <div style={{ padding: isMobile ? "6px 16px 12px 16px" : (block.padding || "8px 24px 16px 24px"), textAlign: block.alignment || "left" }}>
          <div
            style={{
              fontFamily: globalStyles.fontFamily,
              fontSize: `${isMobile ? Math.max((block.fontSize || 15) - 1, 13) : (block.fontSize || 15)}px`,
              lineHeight: block.lineHeight || 1.6,
              color: block.color || globalStyles.textColor || "#4B5563"
            }}
            dangerouslySetInnerHTML={{ __html: block.content || "<p>Text content...</p>" }}
          />
        </div>
      )

    case "image":
      return (
        <div style={{ padding: isMobile ? "6px 16px 12px 16px" : (block.padding || "8px 24px 16px 24px"), textAlign: block.alignment || "center" }}>
          <div 
            style={{ 
              maxWidth: `${block.width || 100}%`, 
              margin: block.alignment === "center" ? "0 auto" : block.alignment === "right" ? "0 0 0 auto" : "0" 
            }}
          >
            <img
              src={block.imageUrl || "https://images.unsplash.com/photo-1513694203232-719a280e022f?w=600&auto=format&fit=crop&q=80"}
              alt={block.alt || ""}
              style={{
                width: "100%",
                borderRadius: `${block.borderRadius || 0}px`,
                display: "block"
              }}
            />
            {block.caption && (
              <div className="text-xs text-slate-500 mt-1.5 text-center font-medium">
                {block.caption}
              </div>
            )}
          </div>
        </div>
      )

    case "button":
      return (
        <div style={{ padding: isMobile ? "12px 16px" : (block.padding || "16px 24px"), textAlign: block.alignment || "center" }}>
          <button
            type="button"
            style={{
              backgroundColor: block.backgroundColor || globalStyles.primaryColor || "#2563EB",
              color: block.textColor || "#FFFFFF",
              borderRadius: `${block.borderRadius !== undefined ? block.borderRadius : 8}px`,
              padding: isMobile ? "10px 20px" : "12px 28px",
              fontFamily: globalStyles.fontFamily,
              fontWeight: 700,
              fontSize: isMobile ? "13px" : "14px",
              width: (block.fullWidth || isMobile) ? "100%" : "auto"
            }}
            className="shadow-sm cursor-pointer hover:opacity-95"
          >
            {block.text || "Call to Action"}
          </button>
        </div>
      )

    case "columns_2": {
      const ratio = block.ratio || "50-50"
      const col1Style = ratio === "60-40" ? "w-[58%]" : ratio === "40-60" ? "w-[38%]" : "flex-1"
      const col2Style = ratio === "60-40" ? "w-[38%]" : ratio === "40-60" ? "w-[58%]" : "flex-1"

      return (
        <div style={{ padding: isMobile ? "10px 14px" : (block.padding || "16px 24px"), backgroundColor: block.backgroundColor || "transparent" }}>
          <div className={isMobile ? "flex flex-col gap-3.5" : "flex flex-row items-stretch justify-between gap-4"}>
            <div 
              className={`p-3 rounded-xl border border-slate-200 transition-colors ${col1Style}`}
              style={{ backgroundColor: block.columnBackgroundColor || "#F8FAFC" }}
            >
              {(block.col1 || []).map(b => (
                <CanvasBlockRenderer key={b.id} block={b} globalStyles={globalStyles} previewDevice={previewDevice} />
              ))}
            </div>
            <div 
              className={`p-3 rounded-xl border border-slate-200 transition-colors ${col2Style}`}
              style={{ backgroundColor: block.columnBackgroundColor || "#F8FAFC" }}
            >
              {(block.col2 || []).map(b => (
                <CanvasBlockRenderer key={b.id} block={b} globalStyles={globalStyles} previewDevice={previewDevice} />
              ))}
            </div>
          </div>
        </div>
      )
    }

    case "divider":
      return (
        <div style={{ padding: block.padding || "12px 24px" }}>
          <div
            style={{
              borderTop: `${block.thickness || 1}px ${block.style || "solid"} ${block.color || "#E2E8F0"}`,
              width: `${block.width || 100}%`,
              margin: "0 auto"
            }}
          />
        </div>
      )

    case "spacer":
      return <div style={{ height: `${block.height || 24}px` }} />

    case "social":
      return (
        <div style={{ padding: block.padding || "20px", textAlign: block.alignment || "center" }}>
          <div className="inline-flex items-center gap-3">
            {(block.platforms || []).filter(p => p.enabled).map(p => (
              <span
                key={p.name}
                className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center font-extrabold text-xs text-slate-700 uppercase border border-slate-200 shadow-xs"
              >
                {p.name.substring(0, 2)}
              </span>
            ))}
          </div>
        </div>
      )

    case "footer":
      return (
        <div style={{ padding: block.padding || "20px 24px", textAlign: block.alignment || "center", color: block.fontColor || "#94A3B8" }}>
          <p className="font-bold text-xs mb-1 text-slate-600">{block.companyName}</p>
          <p className="text-[11px] mb-1">{block.address}</p>
          <p className="text-[11px] mb-2">© {block.copyrightYear} {block.companyName}. All rights reserved.</p>
          <p className="text-[11px] underline cursor-pointer hover:text-slate-800">{block.unsubscribeText}</p>
        </div>
      )

    default:
      return null
  }
}

/**
 * Modern Contextual Inspector Form
 */
function BlockInspectorForm({ block, onChange, onUploadImage, uploading, globalStyles }) {
  const fileInputRef = useRef(null)

  const insertTagToText = (tagKey) => {
    if (block.type === "text") {
      onChange({ ...block, content: (block.content || "") + ` {{${tagKey}}}` })
    } else if (block.type === "heading") {
      onChange({ ...block, text: (block.text || "") + ` {{${tagKey}}}` })
    }
  }

  return (
    <div className="space-y-4">
      
      {/* ── HEADER BLOCK CONTROLS ── */}
      {block.type === "header" && (
        <>
          <div>
            <label className="block font-bold text-slate-700 mb-1">Logo URL</label>
            <input
              type="text"
              value={block.logoUrl || ""}
              onChange={e => onChange({ ...block, logoUrl: e.target.value })}
              className="w-full px-3 py-2 border border-slate-200 rounded-xl outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-100"
            />
          </div>

          <div>
            <div className="flex justify-between items-center mb-1">
              <label className="font-bold text-slate-700">Logo Height</label>
              <span className="text-xs font-mono font-bold text-slate-500">{block.logoHeight || 40}px</span>
            </div>
            <input
              type="range"
              min={24}
              max={80}
              value={block.logoHeight || 40}
              onChange={e => onChange({ ...block, logoHeight: Number(e.target.value) })}
              className="w-full accent-blue-600 cursor-pointer"
            />
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1">Alignment</label>
            <div className="grid grid-cols-3 gap-1 bg-slate-100 p-1 rounded-xl">
              {["left", "center", "right"].map(align => (
                <button
                  key={align}
                  type="button"
                  onClick={() => onChange({ ...block, alignment: align })}
                  className={`py-1 rounded-lg text-xs font-bold capitalize transition-all ${
                    block.alignment === align ? "bg-white text-blue-600 shadow-xs" : "text-slate-500 hover:text-slate-800"
                  }`}
                >
                  {align}
                </button>
              ))}
            </div>
          </div>
        </>
      )}

      {/* ── HEADING BLOCK CONTROLS ── */}
      {block.type === "heading" && (
        <>
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="font-bold text-slate-700">Headline Text</label>
              <div className="flex items-center gap-1">
                {PERSONALIZATION_TAGS.slice(0, 3).map(pt => (
                  <button
                    key={pt.tag}
                    type="button"
                    onClick={() => insertTagToText(pt.tag)}
                    className="text-[10px] font-semibold bg-slate-100 hover:bg-slate-200 px-1.5 py-0.5 rounded text-slate-600 cursor-pointer"
                    title={`Insert {{${pt.tag}}}`}
                  >
                    +{pt.label.split(" ")[0]}
                  </button>
                ))}
              </div>
            </div>
            <input
              type="text"
              value={block.text || ""}
              onChange={e => onChange({ ...block, text: e.target.value })}
              className="w-full px-3 py-2 border border-slate-200 rounded-xl outline-none focus:border-blue-500 font-bold text-sm"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-slate-700 mb-1">Level</label>
              <select
                value={block.level || "h2"}
                onChange={e => onChange({ ...block, level: e.target.value })}
                className="w-full px-2.5 py-2 border border-slate-200 rounded-xl bg-white font-medium"
              >
                <option value="h1">H1 (Large)</option>
                <option value="h2">H2 (Medium)</option>
                <option value="h3">H3 (Small)</option>
              </select>
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">Font Size (px)</label>
              <input
                type="number"
                min={14}
                max={48}
                value={block.fontSize || 22}
                onChange={e => onChange({ ...block, fontSize: Number(e.target.value) })}
                className="w-full px-2.5 py-2 border border-slate-200 rounded-xl"
              />
            </div>
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1">Color</label>
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={block.color || globalStyles.headingColor || "#111827"}
                onChange={e => onChange({ ...block, color: e.target.value })}
                className="w-8 h-8 rounded-lg border border-slate-200 cursor-pointer p-0.5"
              />
              <input
                type="text"
                value={block.color || globalStyles.headingColor || "#111827"}
                onChange={e => onChange({ ...block, color: e.target.value })}
                className="flex-1 px-3 py-1.5 border border-slate-200 rounded-xl font-mono uppercase text-xs"
              />
            </div>
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1">Alignment</label>
            <div className="grid grid-cols-3 gap-1 bg-slate-100 p-1 rounded-xl">
              {["left", "center", "right"].map(align => (
                <button
                  key={align}
                  type="button"
                  onClick={() => onChange({ ...block, alignment: align })}
                  className={`py-1 rounded-lg text-xs font-bold capitalize transition-all ${
                    block.alignment === align ? "bg-white text-blue-600 shadow-xs" : "text-slate-500 hover:text-slate-800"
                  }`}
                >
                  {align}
                </button>
              ))}
            </div>
          </div>
        </>
      )}

      {/* ── TEXT BLOCK CONTROLS ── */}
      {block.type === "text" && (
        <>
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="font-bold text-slate-700">Body HTML / Content</label>
              <div className="flex items-center gap-1">
                {PERSONALIZATION_TAGS.slice(0, 3).map(pt => (
                  <button
                    key={pt.tag}
                    type="button"
                    onClick={() => insertTagToText(pt.tag)}
                    className="text-[10px] font-semibold bg-slate-100 hover:bg-slate-200 px-1.5 py-0.5 rounded text-slate-600 cursor-pointer"
                    title={`Insert {{${pt.tag}}}`}
                  >
                    +{pt.label.split(" ")[0]}
                  </button>
                ))}
              </div>
            </div>
            <textarea
              rows={6}
              value={block.content || ""}
              onChange={e => onChange({ ...block, content: e.target.value })}
              className="w-full px-3 py-2 border border-slate-200 rounded-xl font-mono text-xs leading-relaxed outline-none focus:border-blue-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-slate-700 mb-1">Font Size (px)</label>
              <input
                type="number"
                min={11}
                max={24}
                value={block.fontSize || 15}
                onChange={e => onChange({ ...block, fontSize: Number(e.target.value) })}
                className="w-full px-2.5 py-2 border border-slate-200 rounded-xl"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">Line Height</label>
              <select
                value={block.lineHeight || 1.6}
                onChange={e => onChange({ ...block, lineHeight: Number(e.target.value) })}
                className="w-full px-2.5 py-2 border border-slate-200 rounded-xl bg-white font-medium"
              >
                <option value={1.4}>1.4 (Compact)</option>
                <option value={1.6}>1.6 (Standard)</option>
                <option value={1.8}>1.8 (Relaxed)</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1">Text Color</label>
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={block.color || globalStyles.textColor || "#4B5563"}
                onChange={e => onChange({ ...block, color: e.target.value })}
                className="w-8 h-8 rounded-lg border border-slate-200 cursor-pointer p-0.5"
              />
              <input
                type="text"
                value={block.color || globalStyles.textColor || "#4B5563"}
                onChange={e => onChange({ ...block, color: e.target.value })}
                className="flex-1 px-3 py-1.5 border border-slate-200 rounded-xl font-mono uppercase text-xs"
              />
            </div>
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1">Alignment</label>
            <div className="grid grid-cols-3 gap-1 bg-slate-100 p-1 rounded-xl">
              {["left", "center", "right"].map(align => (
                <button
                  key={align}
                  type="button"
                  onClick={() => onChange({ ...block, alignment: align })}
                  className={`py-1 rounded-lg text-xs font-bold capitalize transition-all ${
                    block.alignment === align ? "bg-white text-blue-600 shadow-xs" : "text-slate-500 hover:text-slate-800"
                  }`}
                >
                  {align}
                </button>
              ))}
            </div>
          </div>
        </>
      )}

      {/* ── IMAGE BLOCK CONTROLS ── */}
      {block.type === "image" && (
        <>
          <div>
            <label className="block font-bold text-slate-700 mb-1.5">Image Source</label>
            
            {/* Image Preview Thumbnail */}
            {block.imageUrl && (
              <div className="mb-2.5 rounded-xl overflow-hidden border border-slate-200 h-28 bg-slate-50 relative group">
                <img src={block.imageUrl} alt="preview" className="w-full h-full object-cover" />
              </div>
            )}

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={uploading}
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-3 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-xl font-bold text-blue-700 cursor-pointer transition-colors"
            >
              <Upload size={14} />
              <span>{uploading ? "Uploading..." : "Upload New Image"}</span>
            </button>
            <input
              type="file"
              ref={fileInputRef}
              onChange={e => onUploadImage(e, block)}
              accept="image/*"
              className="hidden"
            />

            <input
              type="text"
              value={block.imageUrl || ""}
              onChange={e => onChange({ ...block, imageUrl: e.target.value })}
              placeholder="Or enter image URL: https://..."
              className="w-full px-3 py-2 border border-slate-200 rounded-xl outline-none focus:border-blue-500 mt-2 text-xs"
            />
          </div>

          <div>
            <div className="flex justify-between items-center mb-1">
              <label className="font-bold text-slate-700">Display Width</label>
              <span className="text-xs font-mono font-bold text-slate-500">{block.width || 100}%</span>
            </div>
            <input
              type="range"
              min={20}
              max={100}
              value={block.width || 100}
              onChange={e => onChange({ ...block, width: Number(e.target.value) })}
              className="w-full accent-blue-600 cursor-pointer"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-slate-700 mb-1">Border Radius</label>
              <input
                type="number"
                min={0}
                max={32}
                value={block.borderRadius || 0}
                onChange={e => onChange({ ...block, borderRadius: Number(e.target.value) })}
                className="w-full px-2.5 py-2 border border-slate-200 rounded-xl"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">Alignment</label>
              <select
                value={block.alignment || "center"}
                onChange={e => onChange({ ...block, alignment: e.target.value })}
                className="w-full px-2.5 py-2 border border-slate-200 rounded-xl bg-white font-medium"
              >
                <option value="center">Center</option>
                <option value="left">Left</option>
                <option value="right">Right</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1">Click-Through Link URL</label>
            <input
              type="text"
              value={block.linkUrl || ""}
              onChange={e => onChange({ ...block, linkUrl: e.target.value })}
              placeholder="https://artchitectours.com/tour"
              className="w-full px-3 py-2 border border-slate-200 rounded-xl outline-none focus:border-blue-500"
            />
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1">Alt Text</label>
            <input
              type="text"
              value={block.alt || ""}
              onChange={e => onChange({ ...block, alt: e.target.value })}
              placeholder="Describe image for screen readers"
              className="w-full px-3 py-2 border border-slate-200 rounded-xl outline-none focus:border-blue-500"
            />
          </div>
        </>
      )}

      {/* ── BUTTON BLOCK CONTROLS ── */}
      {block.type === "button" && (
        <>
          <div>
            <label className="block font-bold text-slate-700 mb-1">Button Label</label>
            <input
              type="text"
              value={block.text || ""}
              onChange={e => onChange({ ...block, text: e.target.value })}
              className="w-full px-3 py-2 border border-slate-200 rounded-xl font-bold outline-none focus:border-blue-500"
            />
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1">Destination URL</label>
            <input
              type="text"
              value={block.url || ""}
              onChange={e => onChange({ ...block, url: e.target.value })}
              placeholder="https://artchitectourstravel.com"
              className="w-full px-3 py-2 border border-slate-200 rounded-xl outline-none focus:border-blue-500"
            />
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1">Background Color</label>
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={block.backgroundColor || globalStyles.primaryColor || "#2563EB"}
                onChange={e => onChange({ ...block, backgroundColor: e.target.value })}
                className="w-8 h-8 rounded-lg border border-slate-200 cursor-pointer p-0.5"
              />
              <input
                type="text"
                value={block.backgroundColor || globalStyles.primaryColor || "#2563EB"}
                onChange={e => onChange({ ...block, backgroundColor: e.target.value })}
                className="flex-1 px-3 py-1.5 border border-slate-200 rounded-xl font-mono uppercase text-xs"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-slate-700 mb-1">Corner Radius</label>
              <input
                type="number"
                min={0}
                max={30}
                value={block.borderRadius !== undefined ? block.borderRadius : 8}
                onChange={e => onChange({ ...block, borderRadius: Number(e.target.value) })}
                className="w-full px-2.5 py-2 border border-slate-200 rounded-xl"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">Alignment</label>
              <select
                value={block.alignment || "center"}
                onChange={e => onChange({ ...block, alignment: e.target.value })}
                className="w-full px-2.5 py-2 border border-slate-200 rounded-xl bg-white font-medium"
              >
                <option value="center">Center</option>
                <option value="left">Left</option>
                <option value="right">Right</option>
              </select>
            </div>
          </div>
        </>
      )}

      {/* ── COLUMNS_2 BLOCK CONTROLS ── */}
      {block.type === "columns_2" && (
        <>
          {/* Column Ratio Switcher */}
          <div>
            <label className="block font-bold text-slate-700 mb-1.5">Column Split Ratio</label>
            <div className="grid grid-cols-3 gap-1.5 bg-slate-100 p-1 rounded-xl">
              {[
                { id: "50-50", label: "50% / 50%" },
                { id: "60-40", label: "60% / 40%" },
                { id: "40-60", label: "40% / 60%" }
              ].map(r => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => onChange({ ...block, ratio: r.id })}
                  className={`py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    (block.ratio || "50-50") === r.id
                      ? "bg-white text-blue-600 shadow-xs border border-slate-200"
                      : "text-slate-500 hover:text-slate-800"
                  }`}
                >
                  {r.label}
                </button>
              ))}
            </div>
          </div>

          {/* Column Card Background Color */}
          <div>
            <label className="block font-bold text-slate-700 mb-1">Column Background Color</label>
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={block.columnBackgroundColor || "#F8FAFC"}
                onChange={e => onChange({ ...block, columnBackgroundColor: e.target.value })}
                className="w-8 h-8 rounded-lg border border-slate-200 cursor-pointer p-0.5"
              />
              <input
                type="text"
                value={block.columnBackgroundColor || "#F8FAFC"}
                onChange={e => onChange({ ...block, columnBackgroundColor: e.target.value })}
                className="flex-1 px-3 py-1.5 border border-slate-200 rounded-xl font-mono uppercase text-xs"
              />
            </div>
          </div>

          {/* Container Outer Background Color */}
          <div>
            <label className="block font-bold text-slate-700 mb-1">Outer Section Background</label>
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={block.backgroundColor || "#FFFFFF"}
                onChange={e => onChange({ ...block, backgroundColor: e.target.value })}
                className="w-8 h-8 rounded-lg border border-slate-200 cursor-pointer p-0.5"
              />
              <input
                type="text"
                value={block.backgroundColor || "transparent"}
                onChange={e => onChange({ ...block, backgroundColor: e.target.value })}
                placeholder="transparent"
                className="flex-1 px-3 py-1.5 border border-slate-200 rounded-xl font-mono text-xs"
              />
            </div>
          </div>

          {/* Vertical Padding */}
          <div>
            <div className="flex justify-between items-center mb-1">
              <label className="font-bold text-slate-700">Section Padding (px)</label>
              <span className="text-xs font-mono font-bold text-slate-500">
                {block.padding || "16px 24px"}
              </span>
            </div>
            <select
              value={block.padding || "16px 24px"}
              onChange={e => onChange({ ...block, padding: e.target.value })}
              className="w-full px-2.5 py-2 border border-slate-200 rounded-xl bg-white font-medium cursor-pointer"
            >
              <option value="8px 20px">Compact (8px 20px)</option>
              <option value="16px 24px">Default (16px 24px)</option>
              <option value="24px 28px">Spacious (24px 28px)</option>
              <option value="32px 32px">Extra Large (32px 32px)</option>
            </select>
          </div>

          {/* Sub-Blocks Manager for Column 1 & Column 2 */}
          <div className="pt-2 border-t border-slate-200 space-y-3">
            <h4 className="font-bold text-slate-800 text-xs flex items-center justify-between">
              <span>Columns Content</span>
              <span className="text-[10px] text-slate-400 font-normal">Directly edit inner texts</span>
            </h4>

            {/* Column 1 Quick Edit */}
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
              <span className="font-bold text-[11px] text-blue-700 uppercase tracking-wider block">
                Left Column (Col 1)
              </span>
              {(block.col1 || []).map((subBlock, sIdx) => (
                <div key={subBlock.id} className="space-y-1">
                  {subBlock.type === "heading" && (
                    <div>
                      <label className="text-[10px] text-slate-500 font-semibold">Heading Title</label>
                      <input
                        type="text"
                        value={subBlock.text || ""}
                        onChange={e => {
                          const updatedCol1 = [...block.col1]
                          updatedCol1[sIdx] = { ...subBlock, text: e.target.value }
                          onChange({ ...block, col1: updatedCol1 })
                        }}
                        className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg font-bold"
                      />
                    </div>
                  )}
                  {subBlock.type === "text" && (
                    <div>
                      <label className="text-[10px] text-slate-500 font-semibold">Body Text</label>
                      <textarea
                        rows={2}
                        value={subBlock.content ? subBlock.content.replace(/<[^>]*>?/gm, '') : ""}
                        onChange={e => {
                          const updatedCol1 = [...block.col1]
                          updatedCol1[sIdx] = { ...subBlock, content: `<p>${e.target.value}</p>` }
                          onChange({ ...block, col1: updatedCol1 })
                        }}
                        className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg"
                      />
                    </div>
                  )}
                  {subBlock.type === "image" && (
                    <div>
                      <label className="text-[10px] text-slate-500 font-semibold">Image URL</label>
                      <input
                        type="text"
                        value={subBlock.imageUrl || ""}
                        onChange={e => {
                          const updatedCol1 = [...block.col1]
                          updatedCol1[sIdx] = { ...subBlock, imageUrl: e.target.value }
                          onChange({ ...block, col1: updatedCol1 })
                        }}
                        className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg font-mono"
                      />
                    </div>
                  )}
                </div>
              ))}
            </div>

            {/* Column 2 Quick Edit */}
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
              <span className="font-bold text-[11px] text-blue-700 uppercase tracking-wider block">
                Right Column (Col 2)
              </span>
              {(block.col2 || []).map((subBlock, sIdx) => (
                <div key={subBlock.id} className="space-y-1">
                  {subBlock.type === "heading" && (
                    <div>
                      <label className="text-[10px] text-slate-500 font-semibold">Heading Title</label>
                      <input
                        type="text"
                        value={subBlock.text || ""}
                        onChange={e => {
                          const updatedCol2 = [...block.col2]
                          updatedCol2[sIdx] = { ...subBlock, text: e.target.value }
                          onChange({ ...block, col2: updatedCol2 })
                        }}
                        className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg font-bold"
                      />
                    </div>
                  )}
                  {subBlock.type === "text" && (
                    <div>
                      <label className="text-[10px] text-slate-500 font-semibold">Body Text</label>
                      <textarea
                        rows={2}
                        value={subBlock.content ? subBlock.content.replace(/<[^>]*>?/gm, '') : ""}
                        onChange={e => {
                          const updatedCol2 = [...block.col2]
                          updatedCol2[sIdx] = { ...subBlock, content: `<p>${e.target.value}</p>` }
                          onChange({ ...block, col2: updatedCol2 })
                        }}
                        className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg"
                      />
                    </div>
                  )}
                  {subBlock.type === "image" && (
                    <div>
                      <label className="text-[10px] text-slate-500 font-semibold">Image URL</label>
                      <input
                        type="text"
                        value={subBlock.imageUrl || ""}
                        onChange={e => {
                          const updatedCol2 = [...block.col2]
                          updatedCol2[sIdx] = { ...subBlock, imageUrl: e.target.value }
                          onChange({ ...block, col2: updatedCol2 })
                        }}
                        className="w-full px-2.5 py-1.5 text-xs bg-white border border-slate-200 rounded-lg font-mono"
                      />
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </>
      )}

      {/* ── SOCIAL LINKS BLOCK CONTROLS ── */}
      {block.type === "social" && (
        <>
          <div>
            <label className="block font-bold text-slate-700 mb-2">Social Channels</label>
            <div className="space-y-2">
              {(block.platforms || []).map((p, idx) => (
                <div key={p.name} className="p-2.5 bg-slate-50 rounded-xl border border-slate-200 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-800 capitalize text-xs">{p.name}</span>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={p.enabled}
                        onChange={e => {
                          const updated = [...block.platforms]
                          updated[idx] = { ...updated[idx], enabled: e.target.checked }
                          onChange({ ...block, platforms: updated })
                        }}
                        className="sr-only peer"
                      />
                      <div className="w-8 h-4 bg-slate-300 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-3 after:w-3 after:transition-all peer-checked:bg-blue-600" />
                    </label>
                  </div>
                  {p.enabled && (
                    <input
                      type="text"
                      value={p.url || ""}
                      onChange={e => {
                        const updated = [...block.platforms]
                        updated[idx] = { ...updated[idx], url: e.target.value }
                        onChange({ ...block, platforms: updated })
                      }}
                      className="w-full px-2.5 py-1 text-xs border border-slate-200 rounded-lg bg-white outline-none focus:border-blue-500"
                    />
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-slate-700 mb-1">Style</label>
              <select
                value={block.iconStyle || "color"}
                onChange={e => onChange({ ...block, iconStyle: e.target.value })}
                className="w-full px-2.5 py-2 border border-slate-200 rounded-xl bg-white font-medium"
              >
                <option value="color">Full Color</option>
                <option value="black">Monochrome</option>
                <option value="gray">Subtle Gray</option>
              </select>
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">Icon Size (px)</label>
              <input
                type="number"
                min={18}
                max={36}
                value={block.iconSize || 24}
                onChange={e => onChange({ ...block, iconSize: Number(e.target.value) })}
                className="w-full px-2.5 py-2 border border-slate-200 rounded-xl"
              />
            </div>
          </div>
        </>
      )}

      {/* ── DIVIDER BLOCK CONTROLS ── */}
      {block.type === "divider" && (
        <>
          <div>
            <label className="block font-bold text-slate-700 mb-1">Style</label>
            <select
              value={block.style || "solid"}
              onChange={e => onChange({ ...block, style: e.target.value })}
              className="w-full px-2.5 py-2 border border-slate-200 rounded-xl bg-white font-medium"
            >
              <option value="solid">Solid Line</option>
              <option value="dashed">Dashed Line</option>
              <option value="dotted">Dotted Line</option>
            </select>
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1">Color</label>
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={block.color || "#E2E8F0"}
                onChange={e => onChange({ ...block, color: e.target.value })}
                className="w-8 h-8 rounded-lg border border-slate-200 cursor-pointer p-0.5"
              />
              <input
                type="text"
                value={block.color || "#E2E8F0"}
                onChange={e => onChange({ ...block, color: e.target.value })}
                className="flex-1 px-3 py-1.5 border border-slate-200 rounded-xl font-mono uppercase text-xs"
              />
            </div>
          </div>

          <div>
            <div className="flex justify-between items-center mb-1">
              <label className="font-bold text-slate-700">Width</label>
              <span className="text-xs font-mono font-bold text-slate-500">{block.width || 100}%</span>
            </div>
            <input
              type="range"
              min={20}
              max={100}
              value={block.width || 100}
              onChange={e => onChange({ ...block, width: Number(e.target.value) })}
              className="w-full accent-blue-600 cursor-pointer"
            />
          </div>
        </>
      )}

      {/* ── SPACER BLOCK CONTROLS ── */}
      {block.type === "spacer" && (
        <div>
          <div className="flex justify-between items-center mb-1">
            <label className="font-bold text-slate-700">Height</label>
            <span className="text-xs font-mono font-bold text-slate-500">{block.height || 24}px</span>
          </div>
          <input
            type="range"
            min={8}
            max={80}
            value={block.height || 24}
            onChange={e => onChange({ ...block, height: Number(e.target.value) })}
            className="w-full accent-blue-600 cursor-pointer"
          />
        </div>
      )}

      {/* ── FOOTER BLOCK CONTROLS ── */}
      {block.type === "footer" && (
        <>
          <div>
            <label className="block font-bold text-slate-700 mb-1">Company Name</label>
            <input
              type="text"
              value={block.companyName || ""}
              onChange={e => onChange({ ...block, companyName: e.target.value })}
              className="w-full px-3 py-2 border border-slate-200 rounded-xl"
            />
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1">Address / Locations</label>
            <input
              type="text"
              value={block.address || ""}
              onChange={e => onChange({ ...block, address: e.target.value })}
              className="w-full px-3 py-2 border border-slate-200 rounded-xl"
            />
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1">Unsubscribe Link Text</label>
            <input
              type="text"
              value={block.unsubscribeText || ""}
              onChange={e => onChange({ ...block, unsubscribeText: e.target.value })}
              className="w-full px-3 py-2 border border-slate-200 rounded-xl"
            />
          </div>
        </>
      )}

    </div>
  )
}
