import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import {
  Bold, Italic, Underline, Strikethrough, CaseUpper,
  AlignLeft, AlignCenter, AlignRight, AlignJustify,
  List, ListOrdered, Link as LinkIcon, RemoveFormatting,
} from 'lucide-react'
import {
  sanitizeRichHtml, plainTextToRichHtml, normalizeLinkInput, escapeHtml,
  alignClassOf, alignClassFromValue, RICH_ALIGN_CLASSES, RICH_UPPER_CLASS, RICH_ALIGNABLE_TAGS,
} from '../utils/richText'

// Small dependency-free rich text editor (contentEditable + document.execCommand)
// used by the trip wizard for "About this trip" and custom paragraphs, and —
// with `extended` — by the CMS city page fields (ContentPage → City Pages).
//
// It is deliberately uncontrolled: the DOM is only rewritten when `value`
// changes from the outside (e.g. the trip finished loading), never while the
// admin types — rewriting innerHTML on every keystroke would break the caret
// and IME composition (Japanese, Chinese, Korean input).
//
// Default mode (trip wizard): emits the raw editor HTML; it is sanitised again
// when the trip is saved (store/useTripsStore → buildTripPayload).
//
// `extended` mode (CMS): extra tools (strikethrough, UPPERCASE, alignment) and
// it emits HTML already cleaned to the CMS contract (sanitizeRichHtml with
// `{ extended: true }`): alignment only as rt-left/center/right/justify classes
// on blocks, uppercase only as <span class="rt-upper">, no style attributes.
// An empty editor emits ''.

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
.${CONTENT_CLASS} s, .${CONTENT_CLASS} strike, .${CONTENT_CLASS} del { text-decoration: line-through; }
.${CONTENT_CLASS} h3 { font-size: 1.05em; font-weight: 700; margin: 0 0 0.5em; }
.${CONTENT_CLASS} h4 { font-size: 0.95em; font-weight: 700; margin: 0 0 0.5em; }
.${CONTENT_CLASS} blockquote { border-left: 3px solid #E5E7EB; padding-left: 12px; color: #4B5563; margin: 0 0 0.75em; }
.${CONTENT_CLASS} .rt-left { text-align: left; }
.${CONTENT_CLASS} .rt-center { text-align: center; }
.${CONTENT_CLASS} .rt-right { text-align: right; }
.${CONTENT_CLASS} .rt-justify { text-align: justify; }
.${CONTENT_CLASS} .${RICH_UPPER_CLASS} { text-transform: uppercase; }
`

const BOLD = { key: 'bold', label: 'Bold', icon: Bold, command: 'bold', shortcut: 'Ctrl+B', toggle: true }
const ITALIC = { key: 'italic', label: 'Italic', icon: Italic, command: 'italic', shortcut: 'Ctrl+I', toggle: true }
const UNDERLINE = { key: 'underline', label: 'Underline', icon: Underline, command: 'underline', shortcut: 'Ctrl+U', toggle: true }
const UL = { key: 'ul', label: 'Bulleted list', icon: List, command: 'insertUnorderedList', toggle: true, gap: true }
const OL = { key: 'ol', label: 'Numbered list', icon: ListOrdered, command: 'insertOrderedList', toggle: true }
const LINK = { key: 'link', label: 'Link', icon: LinkIcon, gap: true }
const CLEAR = { key: 'clear', label: 'Clear formatting', icon: RemoveFormatting }

const TOOLS = [BOLD, ITALIC, UNDERLINE, UL, OL, LINK, CLEAR]

const EXTENDED_TOOLS = [
  BOLD, ITALIC, UNDERLINE,
  { key: 'strike', label: 'Strikethrough', icon: Strikethrough, command: 'strikeThrough', toggle: true },
  { key: 'upper', label: 'UPPERCASE (select text, click again to undo)', icon: CaseUpper, toggle: true },
  { key: 'rt-left', label: 'Align left', icon: AlignLeft, command: 'justifyLeft', align: 'rt-left', toggle: true, gap: true },
  { key: 'rt-center', label: 'Align center', icon: AlignCenter, command: 'justifyCenter', align: 'rt-center', toggle: true },
  { key: 'rt-right', label: 'Align right', icon: AlignRight, command: 'justifyRight', align: 'rt-right', toggle: true },
  { key: 'rt-justify', label: 'Justify', icon: AlignJustify, command: 'justifyFull', align: 'rt-justify', toggle: true },
  UL, OL, LINK, CLEAR,
]

const BLOCK_SELECTOR = 'p, h3, h4, li, blockquote, div'

function isEditorEmpty(el) {
  if (!el) return true
  return !el.textContent.replace(/ /g, ' ').trim() && !el.querySelector('li')
}

function closestWithin(node, root, test) {
  let cur = node && node.nodeType === 3 ? node.parentNode : node
  while (cur && cur !== root) {
    if (cur.nodeType === 1 && test(cur)) return cur
    cur = cur.parentNode
  }
  return null
}

function closestLink(node, root) {
  return closestWithin(node, root, el => el.tagName.toLowerCase() === 'a')
}

const isUpperSpan = (el) => el.tagName.toLowerCase() === 'span' && el.classList.contains(RICH_UPPER_CLASS)

function unwrap(el) {
  const parent = el.parentNode
  if (!parent) return
  while (el.firstChild) parent.insertBefore(el.firstChild, el)
  parent.removeChild(el)
}

// Extended mode: keep the editor's alignment inside the contract while the
// admin types. execCommand('justifyCenter') writes style="text-align:center"
// (Firefox: align="center") — it becomes the rt-center class, and classes other
// than rt-* are dropped. Other inline styles stay in the editor so what it shows
// matches the emitted value (the sanitiser turns style-based bold/italic/…
// into tags and drops the rest). Only attributes change, so the caret is not
// disturbed.
function normalizeExtendedDom(root) {
  for (const node of Array.from(root.querySelectorAll('[style], [class], [align]'))) {
    const tag = node.tagName.toLowerCase()
    const align = RICH_ALIGNABLE_TAGS.has(tag) ? alignClassOf(node) : ''
    const upper = tag === 'span' && node.classList.contains(RICH_UPPER_CLASS)
    if (node.style && node.style.textAlign) node.style.removeProperty('text-align')
    if (node.hasAttribute('style') && !String(node.getAttribute('style')).trim()) node.removeAttribute('style')
    node.removeAttribute('align')
    const keep = []
    if (align) keep.push(align)
    if (upper) keep.push(RICH_UPPER_CLASS)
    if (keep.length) {
      if (node.getAttribute('class') !== keep.join(' ')) node.setAttribute('class', keep.join(' '))
    } else {
      node.removeAttribute('class')
    }
  }
}

export default function RichTextEditor({
  value = '',
  onChange,
  placeholder = '',
  minHeight,
  ariaLabel = 'Text editor',
  compact = false,
  extended = false,
  // Extra toolbar buttons that insert a text at the caret (QA 12/12 #8, e.g.
  // the "Click to download the Programme" phrase): [{ key, label, text, icon, insertText }].
  extraTools = [],
}) {
  const editorRef = useRef(null)
  const lastValueRef = useRef(null) // last `value` loaded or emitted
  const lastHtmlRef = useRef(null) // editor innerHTML at that moment
  const composingRef = useRef(false)
  const savedRangeRef = useRef(null)
  const onChangeRef = useRef(onChange)
  const [empty, setEmpty] = useState(true)
  const [active, setActive] = useState({})
  const [focused, setFocused] = useState(false)

  const pad = compact ? 10 : 14
  const height = minHeight ?? (compact ? 64 : 120)
  const tools = extended ? EXTENDED_TOOLS : TOOLS

  useEffect(() => { onChangeRef.current = onChange }, [onChange])

  // Load external values (initial value, trip loaded later, reordered paragraph).
  useLayoutEffect(() => {
    const el = editorRef.current
    if (!el) return
    const next = value || ''
    if (next === lastValueRef.current) return
    el.innerHTML = sanitizeRichHtml(next, { extended })
    lastValueRef.current = next
    lastHtmlRef.current = el.innerHTML
    setEmpty(isEditorEmpty(el))
  }, [value, extended])

  const emit = () => {
    const el = editorRef.current
    if (!el) return
    if (extended) {
      normalizeExtendedDom(el)
    } else {
      // Chrome's execCommand (paste, lists, merging paragraphs…) adds inline
      // styles such as font-size/font-family copied from the page. Removing
      // attributes does not move nodes, so the caret is not disturbed.
      for (const node of el.querySelectorAll('[style], [class]')) {
        node.removeAttribute('style')
        node.removeAttribute('class')
      }
    }
    const html = el.innerHTML
    setEmpty(isEditorEmpty(el))
    // Only a real change is emitted (focus + blur without typing is not one).
    if (html === lastHtmlRef.current) return
    lastHtmlRef.current = html
    const out = extended ? sanitizeRichHtml(html, { extended: true }) : html
    if (out === lastValueRef.current) return
    lastValueRef.current = out
    onChangeRef.current?.(out)
  }

  const selectionInside = () => {
    const el = editorRef.current
    const sel = typeof window !== 'undefined' ? window.getSelection() : null
    if (!el || !sel || sel.rangeCount === 0) return false
    return el.contains(sel.anchorNode)
  }

  const currentAlign = () => {
    const el = editorRef.current
    const sel = window.getSelection()
    const block = closestWithin(sel.anchorNode, el, n => n.matches(BLOCK_SELECTOR))
    if (!block) return 'rt-left'
    return alignClassOf(block) || alignClassFromValue(window.getComputedStyle(block).textAlign) || 'rt-left'
  }

  const refreshActive = () => {
    if (!selectionInside()) return
    try {
      const next = {
        bold: document.queryCommandState('bold'),
        italic: document.queryCommandState('italic'),
        underline: document.queryCommandState('underline'),
        ul: document.queryCommandState('insertUnorderedList'),
        ol: document.queryCommandState('insertOrderedList'),
      }
      if (extended) {
        next.strike = document.queryCommandState('strikeThrough')
        next.upper = !!closestWithin(window.getSelection().anchorNode, editorRef.current, isUpperSpan)
        next[currentAlign()] = true
      }
      setActive(next)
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
      return document.execCommand(command, false, arg)
    } catch (err) {
      console.warn(`RichTextEditor: ${command} failed`, err)
      return false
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

  // Selects from the start of `first` to the end of `last` (text-level
  // boundaries when they are text nodes, so a second click finds them).
  const selectBetween = (first, last) => {
    if (!first || !last) return
    const sel = window.getSelection()
    const range = document.createRange()
    if (first.nodeType === 3) range.setStart(first, 0)
    else range.setStartBefore(first)
    if (last.nodeType === 3) range.setEnd(last, last.nodeValue.length)
    else range.setEndAfter(last)
    sel.removeAllRanges()
    sel.addRange(range)
  }

  // UPPERCASE has no execCommand: wrap the selected text in
  // <span class="rt-upper">, or unwrap when the caret/selection is inside one
  // (or everything selected is already uppercase).
  const handleUpper = () => {
    const el = editorRef.current
    const sel = window.getSelection()
    if (!sel || !sel.rangeCount) return
    const range = sel.getRangeAt(0)
    const inside = closestWithin(range.commonAncestorContainer, el, isUpperSpan)
    if (inside) {
      const first = inside.firstChild
      const last = inside.lastChild
      unwrap(inside)
      selectBetween(first, last)
      return
    }
    if (range.collapsed) return
    // Text nodes touched by the selection (split at the selection edges below).
    const container = range.commonAncestorContainer.nodeType === 3 ? range.commonAncestorContainer.parentNode : range.commonAncestorContainer
    const walker = document.createTreeWalker(container, NodeFilter.SHOW_TEXT)
    const parts = []
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      if (!range.intersectsNode(node)) continue
      const start = node === range.startContainer ? range.startOffset : 0
      const end = node === range.endContainer ? range.endOffset : node.nodeValue.length
      if (start >= end) continue
      const parentTag = node.parentNode.nodeType === 1 ? node.parentNode.tagName.toLowerCase() : ''
      if (!node.nodeValue.trim() && (node.parentNode === el || parentTag === 'ul' || parentTag === 'ol')) continue
      parts.push({ node, start, end, upper: closestWithin(node, el, isUpperSpan) })
    }
    if (!parts.length) return
    const plain = parts.filter(p => !p.upper)
    if (!plain.length) {
      // Everything selected is already UPPERCASE → back to normal.
      const spans = Array.from(new Set(parts.map(p => p.upper)))
      const first = spans[0].firstChild
      const last = spans[spans.length - 1].lastChild
      spans.forEach(unwrap)
      selectBetween(first, last)
      return
    }
    const wrapped = []
    for (const { node, start, end } of plain) {
      let target = node
      if (end < target.nodeValue.length) target.splitText(end)
      if (start > 0) target = target.splitText(start)
      const span = document.createElement('span')
      span.className = RICH_UPPER_CLASS
      target.parentNode.insertBefore(span, target)
      span.appendChild(target)
      wrapped.push(target)
    }
    selectBetween(wrapped[0], wrapped[wrapped.length - 1])
  }

  // execCommand alignment; if the browser refuses it, set the class directly
  // on the blocks touched by the selection.
  const handleAlign = (tool) => {
    if (exec(tool.command)) return
    const el = editorRef.current
    const sel = window.getSelection()
    if (!sel || !sel.rangeCount) return
    const range = sel.getRangeAt(0)
    let blocks = Array.from(el.querySelectorAll('p, h3, h4, li')).filter(b => range.intersectsNode(b))
    if (!blocks.length) {
      exec('formatBlock', 'p')
      const block = closestWithin(window.getSelection().anchorNode, el, n => n.matches(BLOCK_SELECTOR))
      blocks = block ? [block] : []
    }
    for (const b of blocks) {
      b.classList.remove(...RICH_ALIGN_CLASSES)
      b.classList.add(tool.align)
    }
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
    if (extended) {
      // CMS pages: links to other websites open in a new tab.
      const external = /^https?:\/\//i.test(url)
      for (const a of el.querySelectorAll('a[href]')) {
        if (a.getAttribute('href') !== url) continue
        if (external) a.setAttribute('target', '_blank')
        else a.removeAttribute('target')
      }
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
    if (extended) {
      // removeFormat does not know our classes: drop UPPERCASE and alignment
      // from the selected text too.
      const el = editorRef.current
      const sel = window.getSelection()
      if (!sel || !sel.rangeCount) return
      const range = sel.getRangeAt(0)
      const { startContainer, startOffset, endContainer, endOffset } = range
      for (const span of Array.from(el.querySelectorAll(`span.${RICH_UPPER_CLASS}`))) {
        if (range.intersectsNode(span)) unwrap(span)
      }
      for (const block of Array.from(el.querySelectorAll(BLOCK_SELECTOR))) {
        if (range.intersectsNode(block)) {
          block.classList.remove(...RICH_ALIGN_CLASSES)
          block.style.removeProperty('text-align')
        }
      }
      try {
        if (el.contains(startContainer) && el.contains(endContainer)) {
          const restored = document.createRange()
          restored.setStart(startContainer, startOffset)
          restored.setEnd(endContainer, endOffset)
          sel.removeAllRanges()
          sel.addRange(restored)
        }
      } catch { /* the selection moved with the unwrapped nodes — leave it */ }
    }
  }

  const runTool = (tool) => {
    if (!ensureSelection()) return
    prepareCommands()
    if (tool.insertText) exec('insertText', tool.insertText)
    else if (tool.key === 'link') handleLink()
    else if (tool.key === 'clear') handleClear()
    else if (tool.key === 'upper') handleUpper()
    else if (tool.align) handleAlign(tool)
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
      const clean = sanitizeRichHtml(html, { extended })
      if (clean) insertHtml(clean)
      else if (text) exec('insertText', text)
    } else if (text) {
      if (/\n/.test(text)) insertHtml(plainTextToRichHtml(text))
      else exec('insertText', text)
    }
    // Images and other files are ignored (photos are managed elsewhere).
    emit()
  }

  const handleDrop = (e) => {
    // Dropped files would be inserted as <img>/blobs — not supported here.
    if (e.dataTransfer?.files?.length) e.preventDefault()
  }

  return (
    <div>
      <style>{SCOPED_CSS}</style>
      <div role="toolbar" aria-label={`${ariaLabel} formatting`} style={{ display: 'flex', flexWrap: 'wrap', gap: compact ? 2 : 4, padding: compact ? '4px 8px' : '6px 10px', background: '#F9FAFB', borderBottom: '1px solid #E5E7EB' }}>
        {tools.map(tool => {
          const Icon = tool.icon
          const isOn = !!active[tool.key] && focused
          const title = tool.shortcut ? `${tool.label} (${tool.shortcut})` : tool.label
          return (
            <button
              key={tool.key}
              type="button"
              title={title}
              aria-label={tool.label}
              aria-pressed={tool.toggle ? isOn : undefined}
              onMouseDown={e => e.preventDefault()}
              onClick={() => runTool(tool)}
              style={{ width: compact ? 26 : 30, height: compact ? 24 : 28, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', borderRadius: 4, border: 'none', cursor: 'pointer', background: isOn ? '#DBEAFE' : 'transparent', color: isOn ? '#2563EB' : '#6B7280', marginLeft: tool.gap ? 6 : 0 }}
            >
              <Icon size={compact ? 14 : 15} />
            </button>
          )
        })}
        {extraTools.map(tool => {
          const Icon = tool.icon
          return (
            <button
              key={tool.key}
              type="button"
              title={tool.label}
              aria-label={tool.label}
              onMouseDown={e => e.preventDefault()}
              onClick={() => runTool(tool)}
              style={{ height: compact ? 24 : 28, display: 'inline-flex', alignItems: 'center', gap: 5, padding: '0 8px', marginLeft: 6, borderRadius: 4, border: '1px solid #E5E7EB', cursor: 'pointer', background: '#fff', color: '#374151', fontFamily: 'inherit', fontSize: '0.72rem', fontWeight: 600 }}
            >
              {Icon ? <Icon size={14} /> : null}
              {tool.text || tool.label}
            </button>
          )
        })}
      </div>
      <div style={{ position: 'relative' }}>
        {empty && placeholder && (
          <span aria-hidden="true" style={{ position: 'absolute', top: pad, left: pad, right: pad, bottom: pad, overflow: 'hidden', color: '#9CA3AF', fontSize: '0.8rem', pointerEvents: 'none', lineHeight: 1.6 }}>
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
          style={{ minHeight: height, padding: pad, boxSizing: 'border-box' }}
        />
      </div>
    </div>
  )
}
