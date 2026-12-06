import { forwardRef, useCallback, useLayoutEffect, useRef } from 'react'

/**
 * A textarea that grows with its text (no inner scrollbar, nothing cut off),
 * re-measured when the text or the available width changes.
 * `singleLine`: Enter does not add a line break and pasted line breaks become
 * spaces — the text still wraps visually (list item titles, inclusions).
 */
const AutoGrowTextarea = forwardRef(function AutoGrowTextarea(
  { value, onChange, onKeyDown, singleLine = false, minRows = 1, style, ...rest },
  forwardedRef,
) {
  const innerRef = useRef(null)

  const setRef = useCallback((node) => {
    innerRef.current = node
    if (typeof forwardedRef === 'function') forwardedRef(node)
    else if (forwardedRef) forwardedRef.current = node
  }, [forwardedRef])

  const resize = useCallback(() => {
    const el = innerRef.current
    if (!el) return
    el.style.height = 'auto'
    // scrollHeight has the padding but not the borders (box-sizing: border-box).
    const borders = el.offsetHeight - el.clientHeight
    el.style.height = `${el.scrollHeight + Math.max(0, borders)}px`
  }, [])

  useLayoutEffect(() => {
    resize()
  }, [value, resize])

  useLayoutEffect(() => {
    const el = innerRef.current
    if (!el || typeof ResizeObserver === 'undefined') return undefined
    let lastWidth = el.clientWidth
    const observer = new ResizeObserver(() => {
      if (el.clientWidth !== lastWidth) {
        lastWidth = el.clientWidth
        resize()
      }
    })
    observer.observe(el)
    return () => observer.disconnect()
  }, [resize])

  const handleChange = (e) => {
    if (singleLine && /[\r\n]/.test(e.target.value)) {
      e.target.value = e.target.value.replace(/\s*[\r\n]+\s*/g, ' ')
    }
    onChange?.(e)
  }

  const handleKeyDown = (e) => {
    if (singleLine && e.key === 'Enter') e.preventDefault()
    onKeyDown?.(e)
  }

  return (
    <textarea
      ref={setRef}
      value={value}
      rows={minRows}
      onChange={handleChange}
      onKeyDown={handleKeyDown}
      style={{
        display: 'block',
        resize: 'none',
        overflow: 'hidden',
        boxSizing: 'border-box',
        lineHeight: 1.45,
        ...style,
      }}
      {...rest}
    />
  )
})

export default AutoGrowTextarea
