import { useState } from "react"
import { useNavigate } from "react-router-dom"
import { motion } from "framer-motion"
import PageLayout from "../components/PageLayout"

const BENEFITS = [
  {
    icon: "✦",
    title: "PRIORITY ACCESS",
    desc: "First access to new trip announcements and limited-seat departures before public release.",
  },
  {
    icon: "◈",
    title: "EXCLUSIVE DISCOUNTS",
    desc: "Up to 15% off all scheduled architectural trips for passport holders.",
  },
  {
    icon: "⬡",
    title: "ARCHITECT-LED TOURS",
    desc: "Private guided visits with practicing architects not available on standard itineraries.",
  },
  {
    icon: "▲",
    title: "CULTURAL EVENTS",
    desc: "Invitations to architecture lectures, openings, and Biennale events worldwide.",
  },
  {
    icon: "◉",
    title: "DIGITAL ARCHIVE",
    desc: "Access to our full library of trip documentation, photography, and architectural essays.",
  },
  {
    icon: "⬦",
    title: "COMMUNITY",
    desc: "Join a global network of architects, designers, and cultural travellers.",
  },
]

const TIERS = [
  {
    name: "STANDARD",
    price: "€ 49",
    period: "/ year",
    color: "#C0CAEE",
    textColor: "#2346C8",
    features: [
      "Priority booking access",
      "5% trip discount",
      "Digital archive access",
      "Community membership",
    ],
  },
  {
    name: "PROFESSIONAL",
    price: "€ 99",
    period: "/ year",
    color: "#2346C8",
    textColor: "#fff",
    features: [
      "All Standard benefits",
      "10% trip discount",
      "Architect-led private tours",
      "Cultural event invitations",
      "Exclusive trip previews",
    ],
  },
  {
    name: "STUDIO",
    price: "€ 199",
    period: "/ year",
    color: "#E8554A",
    textColor: "#fff",
    features: [
      "All Professional benefits",
      "15% trip discount",
      "Group booking for up to 5",
      "Tailor-made trip consultations",
      "VIP Biennale access",
      "Annual architecture publication",
    ],
  },
]

export default function PassportPage() {
  const navigate = useNavigate()
  const [activeTab, setActiveTab] = useState("TRIPS")
  const [selectedTier, setSelectedTier] = useState("PROFESSIONAL")

  return (
    <PageLayout
      activeTab={activeTab}
      onTabChange={(tab) => {
        setActiveTab(tab)
        if (tab === "TRIPS") navigate("/trips")
        if (tab === "ABOUT US") navigate("/about")
        if (tab === "CONTACT") navigate("/contact")
        if (tab === "TRAVEL SERVICES") navigate("/travel-services")
      }}
    >
      <div style={{ height: "100%", overflowY: "auto", background: "#fff" }}>

        {/* ── Hero ── */}
        <div style={{ position: "relative", height: "44vh", minHeight: "280px", flexShrink: 0 }}>
          <img
            src="https://images.unsplash.com/photo-1488085061387-422e29b40080?w=1400&q=80"
            alt="Passport Artchitectours"
            style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}
          />
          <div style={{
            position: "absolute",
            inset: 0,
            background: "linear-gradient(to bottom, rgba(35,70,200,0.3) 0%, rgba(10,20,60,0.72) 100%)",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "flex-end",
            paddingBottom: "40px",
            textAlign: "center",
            gap: "12px",
          }}>
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
            >
              <div style={{
                display: "inline-block",
                border: "1.5px solid rgba(255,255,255,0.6)",
                padding: "4px 16px",
                fontSize: "0.6rem",
                fontWeight: 700,
                letterSpacing: "0.2em",
                color: "rgba(255,255,255,0.8)",
                fontFamily: "inherit",
                marginBottom: "10px",
              }}>
                ARTCHITECTOURS MEMBERSHIP
              </div>
              <div style={{
                color: "#fff",
                fontWeight: 700,
                fontSize: "clamp(1.8rem, 4vw, 3rem)",
                letterSpacing: "0.06em",
                textShadow: "0 2px 12px rgba(0,0,0,0.4)",
                fontFamily: "inherit",
                lineHeight: 1.1,
              }}>
                PASSPORT ARTCHITECTOURS
              </div>
            </motion.div>
          </div>
        </div>

        {/* ── Intro ── */}
        <div style={{ background: "#2346C8", padding: "36px 48px", textAlign: "center" }}>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.3, duration: 0.6 }}
          >
            <div style={{
              color: "#fff",
              fontSize: "clamp(0.85rem, 1.4vw, 1.1rem)",
              fontWeight: 700,
              letterSpacing: "0.04em",
              lineHeight: 1.6,
              maxWidth: "680px",
              margin: "0 auto",
              fontFamily: "inherit",
            }}>
              Your key to the world of architectural travel.
              <br />
              <span style={{ fontWeight: 400, opacity: 0.85, fontSize: "0.85em" }}>
                Join thousands of architects and cultural travellers who explore the built world with Artchitectours.
              </span>
            </div>
          </motion.div>
        </div>

        {/* ── Benefits grid ── */}
        <div style={{ padding: "56px 48px", background: "#f8f9fd" }}>
          <div style={{ textAlign: "center", marginBottom: "40px" }}>
            <div style={{
              fontSize: "0.62rem",
              fontWeight: 700,
              letterSpacing: "0.2em",
              color: "#E8554A",
              fontFamily: "inherit",
              marginBottom: "10px",
            }}>
              PASSPORT BENEFITS
            </div>
            <div style={{
              fontSize: "clamp(1rem, 2vw, 1.4rem)",
              fontWeight: 700,
              color: "#2346C8",
              letterSpacing: "0.04em",
              fontFamily: "inherit",
            }}>
              WHAT YOU GET
            </div>
            <div style={{ width: "40px", height: "3px", background: "#E8554A", margin: "14px auto 0" }} />
          </div>

          <div style={{
            display: "grid",
            gridTemplateColumns: "repeat(3, 1fr)",
            gap: "0",
            border: "1.5px solid #C0CAEE",
            maxWidth: "820px",
            margin: "0 auto",
          }}>
            {BENEFITS.map((b, i) => (
              <motion.div
                key={b.title}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 * i, duration: 0.4 }}
                style={{
                  padding: "28px 24px",
                  borderRight: (i + 1) % 3 !== 0 ? "1.5px solid #C0CAEE" : "none",
                  borderBottom: i < 3 ? "1.5px solid #C0CAEE" : "none",
                  background: "#fff",
                }}
              >
                <div style={{
                  fontSize: "1.4rem",
                  color: "#2346C8",
                  marginBottom: "12px",
                }}>
                  {b.icon}
                </div>
                <div style={{
                  fontSize: "0.62rem",
                  fontWeight: 700,
                  letterSpacing: "0.12em",
                  color: "#2346C8",
                  fontFamily: "inherit",
                  marginBottom: "8px",
                }}>
                  {b.title}
                </div>
                <div style={{
                  fontSize: "0.65rem",
                  color: "#556080",
                  lineHeight: 1.6,
                  fontFamily: "inherit",
                  fontWeight: 400,
                }}>
                  {b.desc}
                </div>
              </motion.div>
            ))}
          </div>
        </div>

        {/* ── Membership tiers ── */}
        <div style={{ padding: "56px 48px", background: "#fff" }}>
          <div style={{ textAlign: "center", marginBottom: "40px" }}>
            <div style={{
              fontSize: "0.62rem",
              fontWeight: 700,
              letterSpacing: "0.2em",
              color: "#E8554A",
              fontFamily: "inherit",
              marginBottom: "10px",
            }}>
              MEMBERSHIP PLANS
            </div>
            <div style={{
              fontSize: "clamp(1rem, 2vw, 1.4rem)",
              fontWeight: 700,
              color: "#2346C8",
              letterSpacing: "0.04em",
              fontFamily: "inherit",
            }}>
              CHOOSE YOUR PASSPORT
            </div>
            <div style={{ width: "40px", height: "3px", background: "#E8554A", margin: "14px auto 0" }} />
          </div>

          <div style={{
            display: "grid",
            gridTemplateColumns: "repeat(3, 1fr)",
            gap: "0",
            border: "1.5px solid #C0CAEE",
            maxWidth: "820px",
            margin: "0 auto",
          }}>
            {TIERS.map((tier, i) => (
              <motion.div
                key={tier.name}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.15 * i, duration: 0.5 }}
                onClick={() => setSelectedTier(tier.name)}
                style={{
                  cursor: "pointer",
                  borderRight: i < 2 ? "1.5px solid #C0CAEE" : "none",
                  display: "flex",
                  flexDirection: "column",
                  outline: selectedTier === tier.name ? `3px solid ${tier.color}` : "none",
                  outlineOffset: "-3px",
                }}
              >
                {/* Tier header */}
                <div style={{
                  background: tier.color,
                  color: tier.textColor,
                  padding: "20px 24px",
                  textAlign: "center",
                }}>
                  <div style={{
                    fontSize: "0.62rem",
                    fontWeight: 700,
                    letterSpacing: "0.18em",
                    fontFamily: "inherit",
                    marginBottom: "10px",
                    opacity: tier.textColor === "#fff" ? 0.75 : 0.65,
                  }}>
                    {tier.name}
                  </div>
                  <div style={{
                    fontSize: "clamp(1.4rem, 2vw, 2rem)",
                    fontWeight: 700,
                    fontFamily: "inherit",
                    letterSpacing: "0.04em",
                    lineHeight: 1,
                  }}>
                    {tier.price}
                    <span style={{ fontSize: "0.55em", fontWeight: 400, opacity: 0.75 }}>{tier.period}</span>
                  </div>
                </div>

                {/* Features */}
                <div style={{ padding: "24px", flex: 1, background: "#fff" }}>
                  {tier.features.map((f) => (
                    <div key={f} style={{
                      display: "flex",
                      alignItems: "flex-start",
                      gap: "8px",
                      marginBottom: "10px",
                      fontSize: "0.62rem",
                      color: "#2346C8",
                      fontFamily: "inherit",
                      lineHeight: 1.5,
                    }}>
                      <span style={{ color: "#E8554A", flexShrink: 0, marginTop: "1px" }}>▸</span>
                      {f}
                    </div>
                  ))}
                </div>

                {/* CTA */}
                <div style={{ padding: "0 24px 24px" }}>
                  <button
                    onClick={(e) => { e.stopPropagation(); navigate("/signup") }}
                    style={{
                      width: "100%",
                      padding: "10px",
                      background: tier.color,
                      color: tier.textColor,
                      border: "none",
                      fontFamily: "inherit",
                      fontSize: "0.6rem",
                      fontWeight: 700,
                      letterSpacing: "0.12em",
                      textTransform: "uppercase",
                      cursor: "pointer",
                      borderRadius: "2px",
                    }}
                  >
                    GET THIS PASSPORT
                  </button>
                </div>
              </motion.div>
            ))}
          </div>
        </div>

        {/* ── Footer strip ── */}
        <div style={{
          background: "#2346C8",
          padding: "32px 48px",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          flexWrap: "wrap",
          gap: "16px",
        }}>
          <div style={{
            color: "#fff",
            fontFamily: "inherit",
            fontSize: "0.75rem",
            fontWeight: 700,
            letterSpacing: "0.06em",
          }}>
            ALREADY A MEMBER?
          </div>
          <button
            onClick={() => navigate("/signup")}
            style={{
              background: "#E8554A",
              color: "#fff",
              border: "none",
              borderRadius: "999px",
              padding: "10px 28px",
              fontFamily: "inherit",
              fontSize: "0.62rem",
              fontWeight: 700,
              letterSpacing: "0.12em",
              textTransform: "uppercase",
              cursor: "pointer",
            }}
          >
            SIGN IN TO MY PASSPORT
          </button>
        </div>

      </div>
    </PageLayout>
  )
}
