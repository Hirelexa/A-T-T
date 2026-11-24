// Rich text helpers for the trip wizard ("About this trip" + custom paragraphs).
//
// The editor (components/RichTextEditor.jsx) is a plain contentEditable, so
// whatever the browser or a paste produced must be cleaned before it is saved
// in trip_metadata (aboutHtml / customParagraphs[].contentHtml) and rendered
// on the public trips site. Only a small, safe subset survives:
//   p, br, strong, b, em, i, u, ul, ol, li, a[href], h3, h4, blockquote
// with no attributes except a safe href (http/https/mailto/tel, relative, #).
// The translation pipeline works on plain text, so every HTML value is saved
// together with a plain-text version (richHtmlToPlainText).

const ALLOWED_TAGS = new Set(['p', 'br', 'strong', 'b', 'em', 'i', 'u', 'ul', 'ol', 'li', 'a', 'h3', 'h4', 'blockquote'])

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

function cleanChildren(src, out, doc) {
  for (const child of Array.from(src.childNodes)) cleanNode(child, out, doc)
}

function cleanNode(node, out, doc) {
  if (node.nodeType === 3) { // text
    out.appendChild(doc.createTextNode(node.nodeValue.replace(/ /g, ' ')))
    return
  }
  if (node.nodeType !== 1) return // comments, processing instructions…
  const tag = node.tagName.toLowerCase()
  if (DROP_WITH_CONTENT.has(tag)) return

  if (HEADING_MAP[tag]) {
    const h = doc.createElement(HEADING_MAP[tag])
    cleanChildren(node, h, doc)
    out.appendChild(h)
    return
  }

  if (tag === 'a') {
    const href = sanitizeHref(node.getAttribute('href'))
    if (!href) { cleanChildren(node, out, doc); return }
    const a = doc.createElement('a')
    a.setAttribute('href', href)
    cleanChildren(node, a, doc)
    out.appendChild(a)
    return
  }

  if ((tag === 'b' || tag === 'strong') && styleFlags(node).notBold) {
    // Google Docs wraps whole pastes in <b style="font-weight:normal">.
    cleanChildren(node, out, doc)
    return
  }

  if (ALLOWED_TAGS.has(tag)) {
    const el = doc.createElement(tag)
    if (tag !== 'br') cleanChildren(node, el, doc)
    out.appendChild(el)
    return
  }

  if (BLOCK_CONTAINERS.has(tag)) {
    if (hasBlockDescendant(node)) {
      cleanChildren(node, out, doc)
    } else {
      const p = doc.createElement('p')
      cleanChildren(node, p, doc)
      out.appendChild(p)
    }
    return
  }

  if (tag === 'td' || tag === 'th') {
    cleanChildren(node, out, doc)
    out.appendChild(doc.createTextNode(' '))
    return
  }

  // span, font, mark, … → keep the text, keep bold/italic/underline from inline styles.
  const flags = styleFlags(node)
  let target = out
  const wrappers = []
  if (flags.bold) wrappers.push('strong')
  if (flags.italic) wrappers.push('em')
  if (flags.underline) wrappers.push('u')
  for (const w of wrappers) {
    const el = doc.createElement(w)
    target.appendChild(el)
    target = el
  }
  cleanChildren(node, target, doc)
}

function isBlankNode(node) {
  if (node.nodeType === 3) return !node.nodeValue.trim()
  if (node.nodeType !== 1) return true
  const tag = node.tagName.toLowerCase()
  if (tag === 'br') return true
  if (tag === 'li') return false
  return Array.from(node.childNodes).every(isBlankNode)
}

// Wraps loose top-level inline content in <p>, drops empty blocks and
// collapses runs of whitespace so the stored HTML is tidy.
function tidy(root, doc) {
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
  // Empty paragraphs/inline wrappers left inside lists or quotes.
  for (const el of Array.from(result.querySelectorAll('p, h3, h4, strong, b, em, i, u, a, blockquote'))) {
    if (isBlankNode(el) && !el.querySelector('li')) el.remove()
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

/** Cleans editor/pasted HTML down to the allowed subset. Returns '' when empty. */
export function sanitizeRichHtml(html) {
  const input = String(html ?? '')
  if (!input.trim()) return ''
  const parser = getDomParser()
  if (!parser) {
    // Non-browser fallback: keep the text only.
    return plainTextToRichHtml(input.replace(/<[^>]*>/g, ' '))
  }
  const doc = parser.parseFromString(`<!doctype html><body>${input}</body>`, 'text/html')
  const out = doc.createElement('div')
  cleanChildren(doc.body, out, doc)
  return tidy(out, doc)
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
