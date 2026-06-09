export default function Ticker() {
  const text = "TRAVEL AGENCY EXPERT IN ARTCHITECTURAL TRIPS · CURATED BY ARCHITECTS · ARCHITECTURAL, URBANISM AND DESIGN FOCUS · TRAVEL : LIVE THE ARCHITECTURE · "
  return (
    <div
      style={{
        borderBottom: "1.5px solid #C0CAEE",
        borderTop: "1.5px solid #C0CAEE",
        overflow: "hidden",
        background: "#2346C8",
        padding: "7px 0",
        flexShrink: 0,
      }}
    >
      <div className="ticker-inner" style={{ color: "#fff", fontSize: "calc(0.68rem + 10px)", fontWeight: 700, letterSpacing: "0.08em" }}>
        <span style={{ paddingRight: "4rem" }}>{text}</span>
        <span style={{ paddingRight: "4rem" }}>{text}</span>
        <span style={{ paddingRight: "4rem" }}>{text}</span>
      </div>
    </div>
  )
}
