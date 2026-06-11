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
      <img
        src="/image.png"
        alt="Artchitectours"
        style={{
          width: "200px",
          height: "65px",
          display: "block",
          background: "#fff",
          padding: "4px 8px",
          borderRadius: "4px",
          boxSizing: "border-box"
        }}
      />

      {/* Copyright */}
      <span
        style={{
          color: "#fff",
          fontSize: "calc(0.68rem + 10px)",
          letterSpacing: "0.06em",
          fontFamily: "inherit",
        }}
      >
        © Artchitectours. All rights reserved
      </span>
    </footer>
  )
}
