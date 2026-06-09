export default function Footer() {
  return (
    <footer
      style={{
        background: "#2346C8",
        padding: "18px 24px",
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        flexShrink: 0,
      }}
    >
      {/* Logo */}
      <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
        <div
          style={{
            width: 52,
            height: 52,
            background: "#fff",
            border: "2px solid #fff",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <span
            style={{
              fontFamily: "inherit",
              fontWeight: 700,
              fontSize: "1.8rem",
              color: "#1a1a1a",
              lineHeight: 1,
            }}
          >
            a
          </span>
        </div>
        <span
          style={{
            color: "#fff",
            fontWeight: 700,
            fontSize: "1rem",
            letterSpacing: "0.02em",
            fontFamily: "inherit",
          }}
        >
          artchitectours
        </span>
      </div>

      {/* Copyright */}
      <span
        style={{
          color: "#fff",
          fontSize: "0.68rem",
          letterSpacing: "0.06em",
          fontFamily: "inherit",
        }}
      >
        © Artchitectours. All rights reserved
      </span>
    </footer>
  )
}
