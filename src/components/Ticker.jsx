export default function Ticker() {
  const text = "TRAVEL AGENCY EXPERT IN ARTCHITECTURAL TRIPS · CURATED BY ARCHITECTS · ARCHITECTURAL, URBANISM AND DESIGN FOCUS · TRAVEL : LIVE THE ARCHITECTURE · "
  return (
    <div
      style={{
        borderBottom: "1.5px solid #E2E5F0",
        borderTop: "1.5px solid #E2E5F0",
        overflow: "hidden",
        background: "transparent",
        padding: "7px 0",
        flexShrink: 0,
      }}
    >
      <div className="ticker-inner" style={{ color: "#000", fontSize: "0.9rem", fontWeight: 700, letterSpacing: "0.08em" }}>
        <span style={{ paddingRight: "4rem" }}>{text}</span>
        <span style={{ paddingRight: "4rem" }}>{text}</span>
        <span style={{ paddingRight: "4rem" }}>{text}</span>
      </div>
    </div>
  )
}
