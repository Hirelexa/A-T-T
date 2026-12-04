// Rich text helpers for the trip wizard ("About this trip" + custom paragraphs)
// and for the CMS rich text fields of the Tours city pages.
//
// The editor (components/RichTextEditor.jsx) is a plain contentEditable, so
// whatever the browser or a paste produced must be cleaned before it is saved
// and rendered on a public website. Two profiles:
//
// - default (trip wizard → trip_metadata aboutHtml / customParagraphs[].contentHtml):
//     p, br, strong, b, em, i, u, ul, ol, li, a[href], h3, h4, blockquote
//   with no attributes except a safe href (http/https/mailto/tel, relative, #).
//   The translation pipeline works on plain text, so every HTML value is saved
//   together with a plain-text version (richHtmlToPlainText).
//
// - extended (`{ extended: true }`, CMS city pages — the Tours website's
//   sanitiser allows exactly this):
//     p, br, strong, em, u, s, a[href,target="_blank"], ul, ol, li, h3, h4,
//     blockquote, span.rt-upper
//   Alignment is ONLY a class on block elements (p, h3, h4, li, blockquote,
//   ul, ol): rt-left | rt-center | rt-right | rt-justify. Uppercase is ONLY
//   <span class="rt-upper">…</span>. No style attributes, no other classes.
//   b/i/strike/del are normalised to strong/em/s; `text-align` styles (what
//   execCommand('justifyCenter') produces) and `align` attributes become the
//   rt-* classes.

const ALLOWED_TAGS = new Set(['p', 'br', 'strong', 'b', 'em', 'i', 'u', 'ul', 'ol', 'li', 'a', 'h3', 'h4', 'blockquote'])

// Extended profile: source tag → output tag (everything else is handled below).
const EXTENDED_TAG_MAP = {
  p: 'p', br: 'br', strong: 'strong', b: 'strong', em: 'em', i: 'em', u: 'u',
  s: 's', strike: 's', del: 's', ul: 'ul', ol: 'ol', li: 'li', h3: 'h3', h4: 'h4', blockquote: 'blockquote',
}

export const RICH_ALIGN_CLASSES = ['rt-left', 'rt-center', 'rt-right', 'rt-justify']
export const RICH_UPPER_CLASS = 'rt-upper'
// Elements that may carry an rt-* alignment class (div only inside the editor;
// the sanitiser turns it into a <p>).
export const RICH_ALIGNABLE_TAGS = new Set(['p', 'h3', 'h4', 'li', 'blockquote', 'ul', 'ol', 'div'])

// Removed together with everything inside them.
const DROP_WITH_CONTENT = new Set([
  'script', 'style', 'iframe', 'object', 'embed', 'template', 'noscript', 'svg', 'math',
  'head', 'title', 'meta', 'link', 'button', 'input', 'select', 'option', 'textarea', 'form',
  'img', 'picture', 'video', 'audio', 'source', 'track', 'canvas', 'frame', 'frameset', 'applet',
])

// Container elements that become a paragraph (or are unwrapped when they hold blocks).
const BLOCK_CONTAINERS = new Set([
  'div', 'section', 'article', 'header', 'footer', 'main', 'aside', 'nav', 'address',
  'figure', 'figcaption', 'pre', 'dd', 'dt', 'dl', 'table', 'thead', 'tbody', 'tfoot', 'tr', 'center',
])

const HEADING_MAP = { h1: 'h3', h2: 'h3', h3: 'h3', h4: 'h4', h5: 'h4', h6: 'h4' }

const BLOCK_OUTPUT = new Set(['p', 'ul', 'ol', 'li', 'h3', 'h4', 'blockquote'])

export function escapeHtml(text) {
  return String(text ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

/**
 * Returns a safe href or '' when the value must not be used as a link.
 * Allowed: http(s), mailto, tel, relative paths and #anchors.
 */
export function sanitizeHref(value) {
  const raw = String(value ?? '').trim()
  if (!raw) return ''
  // Browsers ignore control characters/whitespace inside the scheme
  // ("java\tscript:"), so check the scheme on a stripped copy.
  const compact = Array.from(raw)
    .filter(ch => {
      const code = ch.charCodeAt(0)
      return code > 0x20 && !(code >= 0x7f && code <= 0x9f)
    })
    .join('')
  const scheme = compact.match(/^([a-z][a-z0-9+.-]*):/i)
  if (scheme) {
    const s = scheme[1].toLowerCase()
    return ['http', 'https', 'mailto', 'tel'].includes(s) ? raw : ''
  }
  return raw
}

/**
 * Normalises what an admin types in the "Link" prompt: "www.example.com" →
 * "https://www.example.com", "name@site.com" → "mailto:…". Returns '' when the
 * URL is not allowed.
 */
export function normalizeLinkInput(value) {
  let url = String(value ?? '').trim()
  if (!url) return ''
  if (/^[^\s@/:]+@[^\s@/:]+\.[^\s@/:]+$/.test(url)) url = `mailto:${url}`
  else if (/^www\./i.test(url) || /^[a-z0-9-]+(\.[a-z0-9-]+)+(\/|$)/i.test(url)) url = `https://${url}`
  return sanitizeHref(url)
}

/** CSS text-align value → rt-* class ('' when not an alignment we keep). */
export function alignClassFromValue(value) {
  const v = String(value ?? '').trim().toLowerCase()
  if (v === 'left' || v === 'start' || v === '-webkit-left') return 'rt-left'
  if (v === 'center' || v === '-webkit-center' || v === 'middle') return 'rt-center'
  if (v === 'right' || v === 'end' || v === '-webkit-right') return 'rt-right'
  if (v === 'justify') return 'rt-justify'
  return ''
}

/**
 * Alignment of an element as an rt-* class: an inline `text-align` style wins
 * (it is what the browser just applied), then the legacy `align` attribute,
 * then an existing rt-* class, then <center>.
 */
export function alignClassOf(el) {
  if (!el || el.nodeType !== 1) return ''
  const style = el.getAttribute('style') || ''
  const m = style.match(/(?:^|;)\s*text-align\s*:\s*([^;!]+)/i)
  if (m) {
    const fromStyle = alignClassFromValue(m[1])
    if (fromStyle) return fromStyle
  }
  const attr = el.getAttribute('align')
  if (attr) {
    const fromAttr = alignClassFromValue(attr)
    if (fromAttr) return fromAttr
  }
  const classes = (el.getAttribute('class') || '').split(/\s+/)
  for (let i = classes.length - 1; i >= 0; i--) {
    if (RICH_ALIGN_CLASSES.includes(classes[i])) return classes[i]
  }
  if (el.tagName.toLowerCase() === 'center') return 'rt-center'
  return ''
}

function isUpperElement(el) {
  if (!el || el.nodeType !== 1) return false
  const classes = (el.getAttribute('class') || '').split(/\s+/)
  if (classes.includes(RICH_UPPER_CLASS)) return true
  return /(?:^|;)\s*text-transform\s*:\s*uppercase/i.test(el.getAttribute('style') || '')
}

function styleFlags(el) {
  const style = (el.getAttribute && el.getAttribute('style')) || ''
  const weight = (style.match(/font-weight\s*:\s*([^;]+)/i) || [])[1]
  const fontStyle = (style.match(/font-style\s*:\s*([^;]+)/i) || [])[1]
  const deco = (style.match(/text-decoration(?:-line)?\s*:\s*([^;]+)/i) || [])[1]
  const w = weight ? weight.trim().toLowerCase() : ''
  return {
    bold: w === 'bold' || w === 'bolder' || (Number(w) >= 600),
    notBold: w === 'normal' || w === 'lighter' || (w !== '' && Number(w) > 0 && Number(w) < 600),
    italic: !!fontStyle && /italic|oblique/i.test(fontStyle),
    underline: !!deco && /underline/i.test(deco),
    strike: !!deco && /line-through/i.test(deco),
  }
}

function hasBlockDescendant(el) {
  const all = el.getElementsByTagName ? el.getElementsByTagName('*') : []
  for (const child of all) {
    const tag = child.tagName.toLowerCase()
    if (BLOCK_CONTAINERS.has(tag) || HEADING_MAP[tag] || ['p', 'ul', 'ol', 'li', 'blockquote'].includes(tag)) return true
  }
  return false
}

// Extended profile: puts the alignment (own, or inherited from an unwrapped
// container such as <div style="text-align:center"><p>…</p></div>) on a block.
function applyAlign(target, src, ctx) {
  if (!ctx.extended) return
  const tag = target.tagName.toLowerCase()
  if (!RICH_ALIGNABLE_TAGS.has(tag)) return
  const align = alignClassOf(src) || ctx.align || ''
  if (align) target.setAttribute('class', align)
}

const NO_ALIGN = (ctx) => (ctx.align ? { ...ctx, align: '' } : ctx)

function cleanChildren(src, out, doc, ctx) {
  for (const child of Array.from(src.childNodes)) cleanNode(child, out, doc, ctx)
}

function cleanNode(node, out, doc, ctx) {
  if (node.nodeType === 3) { // text
    out.appendChild(doc.createTextNode(node.nodeValue.replace(/ /g, ' ')))
    return
  }
  if (node.nodeType !== 1) return // comments, processing instructions…
  const tag = node.tagName.toLowerCase()
  if (DROP_WITH_CONTENT.has(tag)) return
  const ext = ctx.extended

  if (HEADING_MAP[tag]) {
    const h = doc.createElement(HEADING_MAP[tag])
    applyAlign(h, node, ctx)
    cleanChildren(node, h, doc, NO_ALIGN(ctx))
    out.appendChild(h)
    return
  }

  if (tag === 'a') {
    const href = sanitizeHref(node.getAttribute('href'))
    if (!href) { cleanChildren(node, out, doc, ctx); return }
    const a = doc.createElement('a')
    a.setAttribute('href', href)
    if (ext && String(node.getAttribute('target') || '').trim().toLowerCase() === '_blank') a.setAttribute('target', '_blank')
    cleanChildren(node, a, doc, NO_ALIGN(ctx))
    out.appendChild(a)
    return
  }

  if ((tag === 'b' || tag === 'strong') && styleFlags(node).notBold) {
    // Google Docs wraps whole pastes in <b style="font-weight:normal">.
    cleanChildren(node, out, doc, ctx)
    return
  }

  const allowedAs = ext ? EXTENDED_TAG_MAP[tag] : (ALLOWED_TAGS.has(tag) ? tag : null)
  if (allowedAs) {
    const el = doc.createElement(allowedAs)
    if (allowedAs !== 'br') {
      applyAlign(el, node, ctx)
      // Alignment of an unwrapped container reaches the items of a list too.
      const childCtx = (allowedAs === 'ul' || allowedAs === 'ol') ? ctx : NO_ALIGN(ctx)
      cleanChildren(node, el, doc, childCtx)
    }
    out.appendChild(el)
    return
  }

  if (BLOCK_CONTAINERS.has(tag)) {
    if (hasBlockDescendant(node)) {
      const align = ext ? (alignClassOf(node) || ctx.align || '') : ''
      cleanChildren(node, out, doc, ext ? { ...ctx, align } : ctx)
    } else {
      const p = doc.createElement('p')
      applyAlign(p, node, ctx)
      cleanChildren(node, p, doc, NO_ALIGN(ctx))
      out.appendChild(p)
    }
    return
  }

  if (tag === 'td' || tag === 'th') {
    cleanChildren(node, out, doc, ctx)
    out.appendChild(doc.createTextNode(' '))
    return
  }

  // span, font, mark, … → keep the text, keep bold/italic/underline (and, in
  // the extended profile, strikethrough + uppercase) from inline styles/classes.
  const flags = styleFlags(node)
  let target = out
  const wrappers = []
  if (ext && isUpperElement(node)) wrappers.push(['span', RICH_UPPER_CLASS])
  if (flags.bold) wrappers.push(['strong'])
  if (flags.italic) wrappers.push(['em'])
  if (flags.underline) wrappers.push(['u'])
  if (ext && flags.strike) wrappers.push(['s'])
  for (const [w, cls] of wrappers) {
    const el = doc.createElement(w)
    if (cls) el.setAttribute('class', cls)
    target.appendChild(el)
    target = el
  }
  cleanChildren(node, target, doc, NO_ALIGN(ctx))
}

function isBlankNode(node) {
  if (node.nodeType === 3) return !node.nodeValue.trim()
  if (node.nodeType !== 1) return true
  const tag = node.tagName.toLowerCase()
  if (tag === 'br') return true
  if (tag === 'li') return false
  return Array.from(node.childNodes).every(isBlankNode)
}

function unwrapElement(el) {
  const parent = el.parentNode
  if (!parent) return
  while (el.firstChild) parent.insertBefore(el.firstChild, el)
  parent.removeChild(el)
}

// Wraps loose top-level inline content in <p>, drops empty blocks and
// collapses runs of whitespace so the stored HTML is tidy.
function tidy(root, doc, ctx) {
  const result = doc.createElement('div')
  let pending = null
  const flush = () => {
    if (pending && !isBlankNode(pending)) result.appendChild(pending)
    pending = null
  }
  for (const child of Array.from(root.childNodes)) {
    const isBlock = child.nodeType === 1 && BLOCK_OUTPUT.has(child.tagName.toLowerCase())
    if (isBlock) {
      flush()
      if (!isBlankNode(child)) result.appendChild(child)
    } else {
      if (!pending) pending = doc.createElement('p')
      pending.appendChild(child)
    }
  }
  flush()
  if (ctx.extended) {
    // Empty inline wrappers are unwrapped (a lone space between two words must
    // survive); empty blocks are removed.
    for (const el of Array.from(result.querySelectorAll('strong, em, u, s, a, span'))) {
      if (isBlankNode(el)) unwrapElement(el)
    }
    for (const el of Array.from(result.querySelectorAll('p, h3, h4, blockquote'))) {
      if (isBlankNode(el) && !el.querySelector('li')) el.remove()
    }
  } else {
    // Empty paragraphs/inline wrappers left inside lists or quotes.
    for (const el of Array.from(result.querySelectorAll('p, h3, h4, strong, b, em, i, u, a, blockquote'))) {
      if (isBlankNode(el) && !el.querySelector('li')) el.remove()
    }
  }
  // Trailing <br> at the end of a block is invisible noise from contentEditable.
  for (const el of Array.from(result.querySelectorAll('p, li, h3, h4, blockquote'))) {
    while (el.lastChild && el.lastChild.nodeType === 1 && el.lastChild.tagName.toLowerCase() === 'br' && el.childNodes.length > 1) {
      el.removeChild(el.lastChild)
    }
  }
  return result.innerHTML
}

function getDomParser() {
  return typeof DOMParser !== 'undefined' ? new DOMParser() : null
}

/**
 * Cleans editor/pasted HTML down to the allowed subset. Returns '' when empty.
 * `options.extended` selects the CMS (city pages) profile described at the top.
 */
export function sanitizeRichHtml(html, options = {}) {
  const input = String(html ?? '')
  if (!input.trim()) return ''
  const ctx = { extended: !!options.extended, align: '' }
  const parser = getDomParser()
  if (!parser) {
    // Non-browser fallback: keep the text only.
    return plainTextToRichHtml(input.replace(/<[^>]*>/g, ' '))
  }
  const doc = parser.parseFromString(`<!doctype html><body>${input}</body>`, 'text/html')
  const out = doc.createElement('div')
  cleanChildren(doc.body, out, doc, ctx)
  return tidy(out, doc, ctx)
}

/** sanitizeRichHtml with the CMS / city pages profile. */
export function sanitizeCmsRichHtml(html) {
  return sanitizeRichHtml(html, { extended: true })
}

/** Plain text → simple paragraphs (blank line = new paragraph, single newline = <br>). */
export function plainTextToRichHtml(text) {
  const value = String(text ?? '').replace(/\r\n?/g, '\n').trim()
  if (!value) return ''
  return value
    .split(/\n\s*\n+/)
    .map(block => block.trim())
    .filter(Boolean)
    .map(block => `<p>${block.split('\n').map(line => escapeHtml(line.trim())).join('<br>')}</p>`)
    .join('')
}

// ── Legacy "markdown-ish" CMS text → HTML ───────────────────────────────────
// City page texts were typed (or imported) as plain text with a few marks —
// the same rules as the Tours website (src/lib/content/rich-text.ts):
// blank line = paragraph, single newline = <br>, "## " / "### " headings,
// lines starting with "- ", "* ", "· " or "• " = bulleted list,
// [label](url), bare https:// URLs, ***bold italic***, **bold**, *italic*.

const LEGACY_HTML_RE = /<\/?[a-z][\s\S]*?>/i

/** True when a stored CMS value is already HTML (not legacy plain text). */
export function isRichHtml(value) {
  return LEGACY_HTML_RE.test(String(value ?? ''))
}

function legacyInline(text) {
  const parked = []
  // Private-use characters as placeholders, so emphasis markers never break a URL.
  const park = (html) => `${parked.push(html) - 1}`
  let s = escapeHtml(text).replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_m, label, url) => {
    const href = sanitizeHref(url.replace(/&amp;/g, '&'))
    return href ? park(`<a href="${escapeHtml(href)}">${label}</a>`) : label
  })
  s = s.replace(/(^|[\s(])(https?:\/\/[^\s<()]*[^\s<().,;:!?])/g, (_m, pre, url) => `${pre}${park(`<a href="${url}">${url}</a>`)}`)
  s = s
    .replace(/\*\*\*(.+?)\*\*\*/g, '<strong><em>$1</em></strong>')
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/(^|[^*\w])\*(?!\s)(.+?)(?<!\s)\*(?![*\w])/g, '$1<em>$2</em>')
  return s.replace(/(\d+)/g, (_m, i) => parked[Number(i)])
}

/** Legacy plain/markdown-ish text → HTML (unsanitised string; '' when empty). */
export function legacyTextToRichHtml(text) {
  const value = String(text ?? '').replace(/\r\n?/g, '\n').trim()
  if (!value) return ''
  const out = []
  for (const block of value.split(/\n\s*\n/)) {
    const lines = block.split('\n').map(l => l.trim()).filter(Boolean)
    if (!lines.length) continue
    let list = []
    let para = []
    const flushList = () => {
      if (list.length) out.push(`<ul>${list.map(li => `<li>${legacyInline(li)}</li>`).join('')}</ul>`)
      list = []
    }
    const flushPara = () => {
      if (para.length) out.push(`<p>${para.map(legacyInline).join('<br>')}</p>`)
      para = []
    }
    for (const line of lines) {
      const heading = line.match(/^(#{2,4})\s+(.+)$/)
      const item = line.match(/^(?:[-*·•])\s+(.+)$/)
      if (heading) {
        flushList()
        flushPara()
        const level = Math.min(4, heading[1].length + 1) // "##" → h3 (the section owns the h2)
        out.push(`<h${level}>${legacyInline(heading[2])}</h${level}>`)
      } else if (item) {
        flushPara()
        list.push(item[1])
      } else {
        flushList()
        para.push(line)
      }
    }
    flushList()
    flushPara()
  }
  return out.join('')
}

/** Any stored CMS value (HTML or legacy text) → HTML for the editor. */
export function toRichEditorHtml(value) {
  const text = String(value ?? '')
  if (!text.trim()) return ''
  return isRichHtml(text) ? text : legacyTextToRichHtml(text)
}

function inlineText(node) {
  if (node.nodeType === 3) return node.nodeValue.replace(/ /g, ' ').replace(/[ \t\r\n\f]+/g, ' ')
  if (node.nodeType !== 1) return ''
  const tag = node.tagName.toLowerCase()
  if (tag === 'br') return '\n'
  return Array.from(node.childNodes).map(inlineText).join('')
}

function tidyLines(text) {
  return text.split('\n').map(line => line.replace(/\s+/g, ' ').trim()).filter(Boolean).join('\n')
}

/**
 * HTML → plain text for the translation pipeline and legacy readers:
 * paragraphs separated by a blank line, list items one per line.
 */
export function richHtmlToPlainText(html) {
  const input = String(html ?? '')
  if (!input.trim()) return ''
  const parser = getDomParser()
  if (!parser) {
    return input
      .replace(/<\s*br\s*\/?>/gi, '\n')
      .replace(/<\/(p|h3|h4|blockquote|ul|ol)>/gi, '\n\n')
      .replace(/<\/li>/gi, '\n')
      .replace(/<[^>]*>/g, '')
      .replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&')
      .replace(/\n{3,}/g, '\n\n')
      .trim()
  }
  const doc = parser.parseFromString(`<!doctype html><body>${input}</body>`, 'text/html')
  const blocks = []
  let inline = ''
  const flushInline = () => {
    const t = tidyLines(inline)
    if (t) blocks.push(t)
    inline = ''
  }
  const walk = (parent) => {
    for (const node of Array.from(parent.childNodes)) {
      const tag = node.nodeType === 1 ? node.tagName.toLowerCase() : ''
      if (tag === 'ul' || tag === 'ol') {
        flushInline()
        const items = Array.from(node.children)
          .filter(li => li.tagName.toLowerCase() === 'li')
          .map(li => tidyLines(inlineText(li)).replace(/\n/g, ' '))
          .filter(Boolean)
        if (items.length) blocks.push(items.join('\n'))
      } else if (tag && (BLOCK_OUTPUT.has(tag) || BLOCK_CONTAINERS.has(tag) || HEADING_MAP[tag])) {
        flushInline()
        if (Array.from(node.children).some(c => ['ul', 'ol', 'p', 'div', 'blockquote'].includes(c.tagName.toLowerCase()))) {
          walk(node)
        } else {
          const t = tidyLines(inlineText(node))
          if (t) blocks.push(t)
        }
      } else {
        inline += inlineText(node)
      }
    }
  }
  walk(doc.body)
  flushInline()
  return blocks.join('\n\n')
}
