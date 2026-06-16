import { useNavigate } from "react-router-dom"
import Logo from "./Logo"

export default function Footer() {
  const navigate = useNavigate()

  return (
    <footer
      style={{
        background: "#000",
        padding: "14px 24px",
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        flexShrink: 0,
        position: "relative",
        zIndex: 100,
      }}
    >
      {/* Logo — white version for black background */}
      <div style={{ cursor: "pointer", flexShrink: 0 }} onClick={() => navigate("/")}>
        <Logo inverted height={42} />
      </div>

      {/* Copyright */}
      <span
        style={{
          color: "#888",
          fontSize: "0.72rem",
          letterSpacing: "0.04em",
          fontFamily: "inherit",
          whiteSpace: "nowrap",
        }}
      >
        © Artchitectours. All rights reserved
      </span>
    </footer>
  )
}
