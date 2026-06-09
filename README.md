# Artchitectours

Pixel-faithful React clone of the Artchitectours website design system.

## Stack

- **React 18** + **React Router v6**
- **TailwindCSS v3**
- **Framer Motion** (page transitions + card animations)
- **Vite** (dev server + build)
- **Space Mono** via Google Fonts (closest freely available match to TT Interphases Mono)

> **To use the real TT Interphases Mono font:** Purchase it from [TypeType Foundry](https://typetype.org/fonts/tt-interphases/) and replace the Google Fonts import in `index.html` with a `@font-face` declaration pointing to your local font files.

---

## Quick Start

```bash
# 1. Install dependencies
npm install

# 2. Start dev server
npm run dev

# 3. Open http://localhost:5173
```

## Build for Production

```bash
npm run build
npm run preview
```

---

## Pages & Routes

| Route | Page | Screenshot |
|-------|------|-----------|
| `/` | **Home** — hero image + typography display + SIGN UP | Screenshot 1 |
| `/trips` | **Trips** — hero + 4-column trip card grid | Screenshots 2 & 5 |
| `/trips/:id` | **Trip Detail** — full detail with tabbed right panel | Screenshot 6 |
| `/about` | **About Us** — hero + dropdown nav (Our Mission, Reviews, CRS) | Screenshot 3 |
| `/contact` | **Contact** — hero + dropdown nav (Get In Touch, Social Media…) | Screenshot 4 |
| `/travel-services` | **Travel Services** | Navigation item |
| `/signup` | **Sign Up / Log In** — authentication page | New page |

---

## Project Structure

```
artchitectours/
├── index.html
├── package.json
├── vite.config.js
├── tailwind.config.js
├── postcss.config.js
└── src/
    ├── main.jsx          # Entry point
    ├── App.jsx           # Router setup + AnimatePresence
    ├── index.css         # Global styles, CSS utilities
    ├── data/
    │   └── trips.js      # Trip data (4 trips with full program/hotels/etc.)
    ├── components/
    │   ├── Ticker.jsx    # Scrolling top banner
    │   ├── Footer.jsx    # Blue footer with logo
    │   ├── NavRail.jsx   # Right-side vertical navigation columns
    │   └── PageLayout.jsx # Shared layout: Ticker + children + NavRail + Footer
    └── pages/
        ├── HomePage.jsx
        ├── TripsPage.jsx
        ├── TripDetailPage.jsx
        ├── AboutPage.jsx
        ├── ContactPage.jsx
        ├── TravelServicesPage.jsx
        └── SignUpPage.jsx
```

---

## Design System

### Colors
| Token | Hex | Usage |
|-------|-----|-------|
| `arch-blue` | `#2346C8` | Primary text, nav, footer bg |
| `arch-red` | `#E8554A` | Active nav, CTA buttons, price badges |
| `arch-border` | `#C0CAEE` | All borders and dividers |
| `arch-bg` | `#F0F2FA` | Page background |

### Typography
- **Font:** Space Mono (monospace) — matches the TT Interphases Mono aesthetic
- **Letter-spacing:** 0.06–0.12em across UI elements
- **Text transform:** `uppercase` throughout

### Key Components
- **Ticker** — `animation: ticker 35s linear infinite` — pauses on hover
- **NavRail** — vertical columns with `writing-mode: vertical-rl` + `rotate(180deg)`
- **Active state** — red `#E8554A` background on selected nav column
- **Pill buttons** — `border-radius: 999px`, red fill, uppercase mono text

---

## Features

- ✅ 6 pages matching all screenshots
- ✅ Vertical navigation rail (persistent, right-side)
- ✅ Dropdown sub-navigation per section
- ✅ Scrolling ticker (top + trip detail title)
- ✅ Trip card grid with price badges
- ✅ Trip detail page with tabbed content (Program / Highlights / Hotels / Price / Add Ons)
- ✅ Sign Up / Log In authentication page
- ✅ Framer Motion page transitions + card animations
- ✅ Responsive layout (desktop-first, scales to tablet/mobile)
- ✅ Component-based architecture

---

## Responsive Notes

The design is inherently desktop-first (vertical nav rail requires width). On mobile (`< 768px`) the nav rail collapses and items reflow horizontally at the bottom. Override in `index.css` as needed for your breakpoints.
