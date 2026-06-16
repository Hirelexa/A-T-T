export default function Logo({ inverted = false, showText = true, height = 50 }) {
  const fg = inverted ? "#fff" : "#000"

  return (
    <svg
      viewBox={`0 0 ${showText ? 280 : 72} 72`}
      height={height}
      style={{ display: "block" }}
      aria-label="Artchitectours"
    >
      {/* Outer rounded rectangle */}
      <rect x="3" y="3" width="66" height="66" rx="9" ry="9"
        fill={inverted ? "#000" : "#fff"}
        stroke={fg}
        strokeWidth="4"
      />
      {/* Inner border (double-border effect from logo) */}
      <rect x="10" y="10" width="52" height="52" rx="5" ry="5"
        fill="none"
        stroke={fg}
        strokeWidth="1.5"
      />
      {/* Lowercase "a" in serif */}
      <text
        x="36" y="57"
        textAnchor="middle"
        fontFamily="Georgia, 'Times New Roman', serif"
        fontSize="46"
        fontWeight="bold"
        fill={fg}
      >a</text>
      {/* Wordmark in Arial Black as requested */}
      {showText && (
        <text
          x="84" y="51"
          fontFamily="'Arial Black', 'Arial Bold', Arial, sans-serif"
          fontSize="22"
          fontWeight="900"
          fill={fg}
        >artchitectours</text>
      )}
    </svg>
  )
}
