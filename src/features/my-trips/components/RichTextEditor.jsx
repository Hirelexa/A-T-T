import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Bold, Italic, Underline, List, ListOrdered, Link as LinkIcon, RemoveFormatting } from 'lucide-react'
import { sanitizeRichHtml, plainTextToRichHtml, normalizeLinkInput, escapeHtml } from '../utils/richText'

// Small dependency-free rich text editor (contentEditable + document.execCommand)
// used by the trip wizard for "About this trip" and custom paragraphs.
//
// It is deliberately uncontrolled: the DOM is only rewritten when `value`
// changes from the outside (e.g. the trip finished loading), never while the
// admin types — rewriting innerHTML on every keystroke would break the caret
// and IME composition (Japanese, Chinese, Korean input). The HTML it emits is
// raw editor output; it is sanitised again when the trip is saved
// (store/useTripsStore → buildTripPayload).

const CONTENT_CLASS = 'att-rte-content'

// Tailwind's preflight (and src/index.css) reset list bullets and margins
// globally, so the editor needs its own scoped styles to look like the page.
// Font styles are stylesheet rules on purpose: Chrome copies *inline* styles
// of the editing host and its ancestors onto pasted / moved nodes.
const SCOPED_CSS = `
.${CONTENT_CLASS} { outline: none; font-size: 0.8rem; line-height: 1.6; color: #111; overflow-wrap: break-word; cursor: text; }
.${CONTENT_CLASS} p { margin: 0 0 0.75em; }
.${CONTENT_CLASS} p:last-child { margin-bottom: 0; }
.${CONTENT_CLASS} ul { list-style: disc; padding-left: 1.5em; margin: 0 0 0.75em; }
.${CONTENT_CLASS} ol { list-style: decimal; padding-left: 1.5em; margin: 0 0 0.75em; }
.${CONTENT_CLASS} li { margin: 0.15em 0; }
.${CONTENT_CLASS} a { color: #2563EB; text-decoration: underline; }
.${CONTENT_CLASS} strong, .${CONTENT_CLASS} b { font-weight: 700; }
.${CONTENT_CLASS} em, .${CONTENT_CLASS} i { font-style: italic; }
.${CONTENT_CLASS} u { text-decoration: underline; }
.${CONTENT_CLASS} h3 { font-size: 1.05em; font-weight: 700; margin: 0 0 0.5em; }
.${CONTENT_CLASS} h4 { font-size: 0.95em; font-weight: 700; margin: 0 0 0.5em; }
.${CONTENT_CLASS} blockquote { border-left: 3px solid #E5E7EB; padding-left: 12px; color: #4B5563; margin: 0 0 0.75em; }
`

const TOOLS = [
  { key: 'bold', label: 'Bold', icon: Bold, command: 'bold', shortcut: 'Ctrl+B' },
  { key: 'italic', label: 'Italic', icon: Italic, command: 'italic', shortcut: 'Ctrl+I' },
  { key: 'underline', label: 'Underline', icon: Underline, command: 'underline', shortcut: 'Ctrl+U' },
  { key: 'ul', label: 'Bulleted list', icon: List, command: 'insertUnorderedList' },
  { key: 'ol', label: 'Numbered list', icon: ListOrdered, command: 'insertOrderedList' },
  { key: 'link', label: 'Link', icon: LinkIcon },
  { key: 'clear', label: 'Clear formatting', icon: RemoveFormatting },
]

function isEditorEmpty(el) {
  if (!el) return true
  return !el.textContent.replace(/ /g, ' ').trim() && !el.querySelector('li')
}

function closestLink(node, root) {
  let cur = node && node.nodeType === 3 ? node.parentNode : node
  while (cur && cur !== root) {
    if (cur.nodeType === 1 && cur.tagName.toLowerCase() === 'a') return cur
    cur = cur.parentNode
  }
  return null
}

export default function RichTextEditor({ value = '', onChange, placeholder = '', minHeight = 120, ariaLabel = 'Text editor' }) {
  const editorRef = useRef(null)
  const lastValueRef = useRef(null)
  const composingRef = useRef(false)
  const savedRangeRef = useRef(null)
  const onChangeRef = useRef(onChange)
  const [empty, setEmpty] = useState(true)
  const [active, setActive] = useState({})
  const [focused, setFocused] = useState(false)

  useEffect(() => { onChangeRef.current = onChange }, [onChange])

  // Load external values (initial value, trip loaded later, reordered paragraph).
  useLayoutEffect(() => {
    const el = editorRef.current
    if (!el) return
    const next = value || ''
    if (next === lastValueRef.current) return
    el.innerHTML = sanitizeRichHtml(next)
    lastValueRef.current = next
    setEmpty(isEditorEmpty(el))
  }, [value])

  const emit = () => {
    const el = editorRef.current
    if (!el) return
    // Chrome's execCommand (paste, lists, merging paragraphs…) adds inline
    // styles such as font-size/font-family copied from the page. Removing
    // attributes does not move nodes, so the caret is not disturbed.
    for (const node of el.querySelectorAll('[style], [class]')) {
      node.removeAttribute('style')
      node.removeAttribute('class')
    }
    const html = el.innerHTML
    setEmpty(isEditorEmpty(el))
    if (html === lastValueRef.current) return
    lastValueRef.current = html
    onChangeRef.current?.(html)
  }

  const selectionInside = () => {
    const el = editorRef.current
    const sel = typeof window !== 'undefined' ? window.getSelection() : null
    if (!el || !sel || sel.rangeCount === 0) return false
    return el.contains(sel.anchorNode)
  }

  const refreshActive = () => {
    if (!selectionInside()) return
    try {
      setActive({
        bold: document.queryCommandState('bold'),
        italic: document.queryCommandState('italic'),
        underline: document.queryCommandState('underline'),
        ul: document.queryCommandState('insertUnorderedList'),
        ol: document.queryCommandState('insertOrderedList'),
      })
    } catch { /* queryCommandState unsupported — no active highlighting */ }
  }

  useEffect(() => {
    const onSelectionChange = () => {
      if (selectionInside()) {
        const sel = window.getSelection()
        savedRangeRef.current = sel.getRangeAt(0).cloneRange()
        refreshActive()
      }
    }
    document.addEventListener('selectionchange', onSelectionChange)
    return () => document.removeEventListener('selectionchange', onSelectionChange)
  }, [])

  // Make sure commands act on this editor: restore the last selection made in
  // it, or put the caret at the end when it was never focused.
  const ensureSelection = () => {
    const el = editorRef.current
    if (!el) return false
    const wasFocused = document.activeElement === el
    if (!wasFocused) el.focus()
    if (wasFocused && selectionInside()) return true
    const sel = window.getSelection()
    sel.removeAllRanges()
    if (savedRangeRef.current && el.contains(savedRangeRef.current.startContainer)) {
      sel.addRange(savedRangeRef.current)
    } else {
      const range = document.createRange()
      range.selectNodeContents(el)
      range.collapse(false)
      sel.addRange(range)
    }
    return true
  }

  const exec = (command, arg = null) => {
    try {
      document.execCommand(command, false, arg)
    } catch (err) {
      console.warn(`RichTextEditor: ${command} failed`, err)
    }
  }

  const prepareCommands = () => {
    // Produce <b>/<i>/<u> and <p> instead of inline styles and <div>s.
    exec('styleWithCSS', false)
    exec('defaultParagraphSeparator', 'p')
  }

  const insertHtml = (html) => {
    if (!html) return
    // A single pasted paragraph is inserted inline instead of splitting the
    // paragraph the caret is in.
    const single = html.match(/^<p>([\s\S]*)<\/p>$/)
    const inner = single && !single[1].includes('<p>') ? single[1] : html
    exec('insertHTML', inner)
  }

  const handleLink = () => {
    const el = editorRef.current
    const sel = window.getSelection()
    const existing = sel && sel.rangeCount ? closestLink(sel.anchorNode, el) : null
    const range = sel && sel.rangeCount ? sel.getRangeAt(0).cloneRange() : null
    const input = window.prompt(
      existing ? 'Edit the link URL (leave empty to remove the link):' : 'Link URL (https://…, mailto:… or /page):',
      existing ? existing.getAttribute('href') || '' : 'https://'
    )
    // prompt() moves the focus away — put the selection back first.
    el.focus()
    if (range) {
      sel.removeAllRanges()
      sel.addRange(range)
    }
    if (input === null) return
    if (!input.trim() || input.trim() === 'https://') {
      if (existing) exec('unlink')
      return
    }
    const url = normalizeLinkInput(input)
    if (!url) {
      window.alert('That link is not allowed. Use an http(s)://, mailto: or tel: address, or a relative path.')
      return
    }
    if (existing && range && range.collapsed) {
      existing.setAttribute('href', url)
    } else if (range && !range.collapsed) {
      exec('createLink', url)
    } else {
      exec('insertHTML', `<a href="${escapeHtml(url)}">${escapeHtml(url)}</a>`)
    }
  }

  const handleClear = () => {
    exec('removeFormat')
    exec('unlink')
    try {
      if (document.queryCommandState('insertUnorderedList')) exec('insertUnorderedList')
      if (document.queryCommandState('insertOrderedList')) exec('insertOrderedList')
    } catch { /* ignore */ }
    exec('formatBlock', 'p')
  }

  const runTool = (tool) => {
    if (!ensureSelection()) return
    prepareCommands()
    if (tool.key === 'link') handleLink()
    else if (tool.key === 'clear') handleClear()
    else exec(tool.command)
    emit()
    refreshActive()
  }

  const handlePaste = (e) => {
    const data = e.clipboardData
    if (!data) return
    const html = data.getData('text/html')
    const text = data.getData('text/plain')
    e.preventDefault()
    prepareCommands()
    if (html && html.trim()) {
      const clean = sanitizeRichHtml(html)
      if (clean) insertHtml(clean)
      else if (text) exec('insertText', text)
    } else if (text) {
      if (/\n/.test(text)) insertHtml(plainTextToRichHtml(text))
      else exec('insertText', text)
    }
    // Images and other files are ignored (photos are managed in Trip Basics).
    emit()
  }

  const handleDrop = (e) => {
    // Dropped files would be inserted as <img>/blobs — not supported here.
    if (e.dataTransfer?.files?.length) e.preventDefault()
  }

  return (
    <div>
      <style>{SCOPED_CSS}</style>
      <div role="toolbar" aria-label={`${ariaLabel} formatting`} style={{ display: 'flex', flexWrap: 'wrap', gap: 4, padding: '6px 10px', background: '#F9FAFB', borderBottom: '1px solid #E5E7EB' }}>
        {TOOLS.map(tool => {
          const Icon = tool.icon
          const isOn = !!active[tool.key] && focused
          const title = tool.shortcut ? `${tool.label} (${tool.shortcut})` : tool.label
          return (
            <button
              key={tool.key}
              type="button"
              title={title}
              aria-label={tool.label}
              aria-pressed={['bold', 'italic', 'underline', 'ul', 'ol'].includes(tool.key) ? isOn : undefined}
              onMouseDown={e => e.preventDefault()}
              onClick={() => runTool(tool)}
              style={{ width: 30, height: 28, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', borderRadius: 4, border: 'none', cursor: 'pointer', background: isOn ? '#DBEAFE' : 'transparent', color: isOn ? '#2563EB' : '#6B7280', marginLeft: tool.key === 'ul' || tool.key === 'link' ? 6 : 0 }}
            >
              <Icon size={15} />
            </button>
          )
        })}
      </div>
      <div style={{ position: 'relative' }}>
        {empty && placeholder && (
          <span aria-hidden="true" style={{ position: 'absolute', top: 14, left: 14, right: 14, color: '#9CA3AF', fontSize: '0.8rem', pointerEvents: 'none', lineHeight: 1.6 }}>
            {placeholder}
          </span>
        )}
        <div
          ref={editorRef}
          className={CONTENT_CLASS}
          contentEditable
          suppressContentEditableWarning
          role="textbox"
          aria-multiline="true"
          aria-label={ariaLabel}
          spellCheck
          onInput={() => { if (!composingRef.current) emit() }}
          onCompositionStart={() => { composingRef.current = true }}
          onCompositionEnd={() => { composingRef.current = false; emit() }}
          onPaste={handlePaste}
          onDrop={handleDrop}
          onFocus={() => { setFocused(true); prepareCommands(); refreshActive() }}
          onBlur={() => { setFocused(false); emit() }}
          onKeyUp={refreshActive}
          onMouseUp={refreshActive}
          style={{ minHeight, padding: 14, boxSizing: 'border-box' }}
        />
      </div>
    </div>
  )
}
