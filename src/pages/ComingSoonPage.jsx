import { useNavigate } from "react-router-dom"
import { motion } from "framer-motion"
import PageLayout from "../components/PageLayout"

export default function ComingSoonPage() {
  const navigate = useNavigate()

  return (
    <PageLayout>
      <div style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        height: "100%",
        background: "#fff",
        fontFamily: "'Space Mono','Courier New',monospace",
        padding: "40px",
      }}>
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          style={{ textAlign: "center" }}
        >
          <img
            src="/image.png"
            alt="Artchitectours"
            style={{ width: "200px", height: "65px", objectFit: "contain", margin: "0 auto 24px", display: "block" }}
          />

          <div style={{
            fontSize: "clamp(1.4rem, 3vw, 2.2rem)",
            fontWeight: 700,
            color: "#2346C8",
            letterSpacing: "0.08em",
            marginBottom: "16px",
          }}>
            COMING SOON
          </div>

          <div style={{
            width: "48px",
            height: "3px",
            background: "#E8554A",
            margin: "0 auto 20px",
          }} />

          <div style={{
            fontSize: "0.72rem",
            color: "#8899CC",
            letterSpacing: "0.1em",
            fontWeight: 400,
            marginBottom: "36px",
          }}>
            THIS PAGE IS UNDER CONSTRUCTION
          </div>

          <button
            onClick={() => navigate(-1)}
            style={{
              background: "transparent",
              border: "1.5px solid #C0CAEE",
              borderRadius: "999px",
              padding: "10px 28px",
              fontFamily: "inherit",
              fontSize: "0.65rem",
              fontWeight: 700,
              letterSpacing: "0.1em",
              textTransform: "uppercase",
              color: "#2346C8",
              cursor: "pointer",
            }}
          >
            ← BACK
          </button>
        </motion.div>
      </div>
    </PageLayout>
  )
}
