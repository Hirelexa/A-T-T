import { Link, useNavigate, useLocation } from "@tanstack/react-router";
import { RequireAuth } from "@/components/auth/RequireAuth";
import { useAuth, getStoredUserInitials } from "@/lib/auth-store";
import { useState } from "react";

const SECONDARY_NAV = [
  { label: "My Trips", path: "/dashboard" },
  { label: "Itineraries", path: "/itineraries" },
  { label: "CRM", path: "/crm" },
  { label: "Payments", path: "/payments" },
  { label: "Reports", path: "/reports" },
  { label: "Inventory", path: "/inventory" },
  { label: "Network", path: "/network" },
  { label: "Account", path: "/account" },
];

export function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const displayName = user?.name?.trim() || user?.email?.split("@")[0] || "Guest";
  const initials = getStoredUserInitials(user);

  return (
    <RequireAuth>
      <div className="artch-dash-root">
        {/* Ticker */}
        <div className="artch-ticker">
          <div className="artch-ticker-track">
            {[0, 1].map((i) => (
              <span key={i} className="artch-ticker-text">
                TRAVEL AGENCY EXPERT IN ARCHITECTURAL TRIPS &nbsp;·&nbsp;
                CURATED BY ARCHITECTS &nbsp;·&nbsp;
                ARCHITECTURAL, URBANISM AND DESIGN FOCUS &nbsp;·&nbsp;
                TRAVEL : LIVE THE ARCHITECTURE &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;
              </span>
            ))}
          </div>
        </div>

        {/* Main header */}
        <header className="artch-dash-header">
          <Link to="/" className="artch-dash-logo">
            <div className="artch-dash-logo-box">a</div>
            <span className="artch-dash-brand">artchitectours</span>
          </Link>

          <div className="artch-dash-header-right">
            <span className="artch-dash-username">{displayName}</span>
            <button
              onClick={() => navigate({ to: "/create-trip" })}
              className="artch-dash-create-btn"
            >
              + CREATE TRIP
            </button>
            <button
              onClick={logout}
              title="Sign out"
              className="artch-dash-avatar"
            >
              {initials || "U"}
            </button>
            <button
              className="artch-dash-menu-btn"
              onClick={() => setMobileNavOpen((v) => !v)}
              aria-label="Toggle menu"
            >
              ☰
            </button>
          </div>
        </header>

        {/* Secondary nav */}
        <nav className={`artch-dash-nav ${mobileNavOpen ? "artch-dash-nav-open" : ""}`}>
          <ul className="artch-dash-nav-list">
            {SECONDARY_NAV.map((item) => {
              const active = location.pathname === item.path ||
                (item.path !== "/dashboard" && location.pathname.startsWith(item.path));
              return (
                <li key={item.label}>
                  <Link
                    to={item.path}
                    onClick={() => setMobileNavOpen(false)}
                    className={`artch-dash-nav-item ${active ? "artch-dash-nav-active" : ""}`}
                  >
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        {/* Body */}
        <div className="artch-dash-body">
          {children}
        </div>

        {/* Footer */}
        <footer className="artch-footer">
          <div className="artch-footer-logo">
            <div className="artch-logo-box">a</div>
            <span className="artch-brand">artchitectours</span>
          </div>
          <span className="artch-copy">© Artchitectours. All rights reserved</span>
        </footer>
      </div>
    </RequireAuth>
  );
}
