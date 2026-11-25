import { useEffect, useRef, useState } from "react"

// Horizontally scrollable area with a second, synced scrollbar above it
// (client feedback 26/11, B4: the wide contacts table looked cut off because
// its scrollbar was hidden). Both bars stay visible and scroll together.
export default function HorizontalScroll({ children, className = "" }) {
  const topRef = useRef(null)
  const bodyRef = useRef(null)
  const [scrollWidth, setScrollWidth] = useState(0)
  const [overflowing, setOverflowing] = useState(false)

  useEffect(() => {
    const body = bodyRef.current
    if (!body) return
    const measure = () => {
      setScrollWidth(body.scrollWidth)
      setOverflowing(body.scrollWidth > body.clientWidth + 1)
    }
    measure()
    if (typeof ResizeObserver === "undefined") {
      window.addEventListener("resize", measure)
      return () => window.removeEventListener("resize", measure)
    }
    const ro = new ResizeObserver(measure)
    ro.observe(body)
    if (body.firstElementChild) ro.observe(body.firstElementChild)
    return () => ro.disconnect()
  }, [])

  // The echo event from the programmatic update finds both positions equal,
  // so the two handlers never ping-pong.
  const sync = (from, to) => {
    if (from && to && to.scrollLeft !== from.scrollLeft) to.scrollLeft = from.scrollLeft
  }

  return (
    <div className={className}>
      <div
        ref={topRef}
        onScroll={() => sync(topRef.current, bodyRef.current)}
        className={`overflow-x-auto overflow-y-hidden border-b border-gray-100 ${overflowing ? "" : "hidden"}`}
        style={{ height: 14 }}
        aria-hidden="true"
      >
        <div style={{ width: scrollWidth, height: 1 }} />
      </div>
      <div ref={bodyRef} onScroll={() => sync(bodyRef.current, topRef.current)} className="overflow-x-auto">
        {children}
      </div>
    </div>
  )
}
