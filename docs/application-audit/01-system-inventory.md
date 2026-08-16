# 01 — System Inventory

**Repo audited:** `/Users/hirelexainfotech/Documents/GitHub/A-T-T` (branch `main`, HEAD `c444384`)
**Audit date:** 2026-08-16

## A. What this application actually is

The repository's `README.md` describes a public marketing site clone ("Artchitectours") with routes like `/`, `/trips`, `/about`, `/contact`. **That README is stale.** The live `src/App.jsx` router contains none of those routes. Evidence:

- `vite.config.js:1-9` (comment): *"Pinned to 5175 (admin portal). trips uses 5173 and tours uses 5174 — see ATAT_backend .env CORS_ORIGINS / we_travel_service CORS allow-list."*

This confirms the real architecture is **three separate frontends + one backend**:

| Component | Port | Location found | Status |
|---|---|---|---|
| Admin portal (this repo) | 5175 | `~/Documents/GitHub/A-T-T` | Frontend present, backend absent |
| Trips site | 5173 | Not found on this machine | Unknown — possibly `artchitectours-grid-journey` or `architectural-canvas` (both unrelated TanStack Start apps with no matching evidence) |
| Tours site | 5174 | Not found on this machine | Unknown |
| `ATAT_backend` / `we_travel_service` (FastAPI) | 8000 | **Not found anywhere on this machine** | **Deleted from this repo in commit `0df2a8d`, "removed backend in we travel", 2026-07-17, author NagaSaiAkarsh. Not present on any of this repo's branches, and not found in any other repo under `~/Documents/GitHub`.** |

**This audit covers the admin portal repo only**, per explicit user decision: audit the repository as-is, with backend classified as MISSING everywhere it is required, since no backend source could be located on this machine (checked: `backend/` in this repo — contains only `.env` + `venv/`; every branch of this repo; `artchitectours-grid-journey`; `architectural-canvas` — none contain backend code).

## B. Route inventory — routed vs. orphaned

`src/App.jsx` imports and routes **23 of the 73** page components under `src/pages/`. The remaining **50 (68%)** exist in the codebase but are never imported by `App.jsx` or by any routed component — they are unreachable dead code.

### B.1 — Routed pages (reachable via React Router)

| # | Route | Component | Protected? |
|---|---|---|---|
| 1 | `/` | `LoginPage` | No |
| 2 | `/signup` | → redirects to `/` | No |
| 3 | `/dashboard` | `DashboardPage` | Yes |
| 4 | `/library/library` | `LibraryPage` | Yes |
| 5 | `/library/itineraries`, `/library/archived`, `/library/:tab?` | `ItinerariesPage` | Yes |
| 6 | `/i/editor/library/:id` (and malformed `//i/editor/library/:id`) | `LibraryPage` | Yes |
| 7 | `/i/editor/itenary/:id` *(sic — typo'd path segment)*, `/i/editor/itinerary/:id` | `ItinerariesPage` | Yes |
| 8 | `/itineraries` | → redirects to `/library/itineraries` | Yes |
| 9 | `/crm/news` | `NewsPage` | Yes |
| 10 | `/crm/reviews` | `ReviewsPage` | Yes |
| 11 | `/crm/blog-posts` | `BlogPostsPage` | Yes |
| 12 | `/crm/:tab?` | `CRMPage` | Yes |
| 13 | `/payments` | `PaymentsPage` | Yes |
| 14 | `/reports/:tab?` | `ReportsPage` | Yes |
| 15 | `/network/:tab?` | `NetworkPage` | Yes |
| 16 | `/brevo/:section?/:tab?` | `BrevoPage` (routes internally to 9 `src/pages/brevo/*` sub-pages) | Yes |
| 17 | `/account` | `AccountPage` | Yes |
| 18 | `/guides` | `GuidesPage` | Yes |
| 19 | `/suppliers` | `SuppliersPage` | Yes |
| 20 | `/content/:tab?` | `ContentPage` | Yes |
| 21 | `/users` | `UsersAdminPage` | Yes |
| 22 | `/create-trip`, `/edit-trip/:id` | `CreateTripPage` | Yes |
| 23 | `/create-options` | `CreateOptionsPage` | Yes |
| 24 | `/create-destination` | `CreateDestinationPage` | Yes |
| 25 | `/create-tour` | `CreateTourPage` | Yes |
| 26 | `/catalogue/:tab?` | `CataloguePage` | Yes |
| 27 | `/manage-trip/:id/:tab?` | `ManageTripPage` | Yes |
| — | `*` (any unmatched path) | → redirects to `/` | No |

Note: routes 4–8 both point at `ItinerariesPage`/`LibraryPage`, which per the grep sweep are large near-duplicate files (18 `console.log` calls each, nearly identical structure) — a maintainability concern, see [14-gap-analysis.md](14-gap-analysis.md).

### B.2 — Orphaned pages (exist in `src/pages/`, imported by nothing reachable)

**Observed fact**, not inference — confirmed by diffing `src/pages/*.jsx` filenames against every `from "./pages/X"` import in `App.jsx`, then spot-checking that these files aren't pulled in transitively by any routed component:

Public marketing/content pages (the entire former public site implied by the README):
`HomePage`, `TripsPage`, `TripDetailPage`, `AboutPage`, `ContactPage`, `TravelServicesPage`, `CompanyPage`, `ClientsPage`, `SuppliersPage` *(note: distinct from routed `SuppliersPage` — confirm no name collision; see [04-frontend-audit.md](04-frontend-audit.md))*, `TailorMadePage`, `ComingSoonPage`, `BookingConditionsPage`, `CO2FootprintPage`, `PassportPage`, `NextDeparturesPage`, `NewsletterPage`, `AIAssistantPage`, `InventoryPage`, `StudentTripsPage`, `ProfessionalsTripsPage`, `UnicefPymasAmigasPage`.

40 destination/architecture landing pages (all orphaned): `JapaneseArchitecturePage`, `IndianArchitecturePage`, `NewYorkArchitecturePage`, `DutchArchitecturePage`, `DanishSwedishPage`, `ItalianArchitecturePage`, `ChinaBeijingShanghaiPage`, `LondonOlympicsPage`, `AfricaMiddleEastPage`, `MediterraneanPage`, `FrenchArchitecturePage`, `SpanishArchitecturePage`, `GermanBauhausPage`, `MexicanArchitectureBarraganPage`, `ChicagoArchitecturePage`, `GreekArchitecturePage`, `GlasgowEdinburghPage`, `FinlandAlvarAaltoPage`, `DubaiAbuDhabiPage`, `EuropeanArchitecturePage`, `PeruArchitecturePage`, `ChileLandscapeArchitecturePage`, `BrazilOscarNiemeyerPage`, `AsiaOceaniaPage`, `SwitzerlandPeterZumthorPage`, `FranceSwitzerlandLeCorbusierPage`, `PortugalAlvaroSizaPage`, `BaselArchitecturePage`, `CulturalActivitiesSpainPage`, `AmericaPage`.

Also orphaned: `ItinerariesPage.jsx.bak` (a stray backup file committed to the repo).

Also orphaned/unreachable: `src/features/my-trips/` (the entire feature — `index.jsx`, `store/useTripsStore.js` usages aside — see note below), `src/data/trips.js`, and 7 legacy components under `src/pages/brevo/` (`ContactsTab.jsx`, `SegmentsTab.jsx`, `ListsTab.jsx`, `AutomationsTab.jsx`, `FormsTemplatesTab.jsx`, `CampaignsTab.jsx`, `TransactionalTab.jsx`) which call an **older, differently-shaped** `brevoApi` object still defined in `src/lib/api.js:787`, superseded by `src/lib/brevoApi.js` used by the routed `Brevo*Page.jsx` files.

**Important nuance:** `src/features/my-trips/index.jsx` itself is unreachable, but its Zustand store (`store/useTripsStore.js`) **is** actively used by routed pages (`CreateTripPage`, `CreateOptionsPage`, `CataloguePage`, `CRMPage`, `ManageTripPage` via `tripUtils`). So the store is live infrastructure; only the standalone trip-management screen built on top of it is dead.

**Inference (not fact):** this pattern — a large abandoned "public site" tree living alongside a distinct "admin portal" — is consistent with the repo having been repurposed mid-project from a public marketing site clone into an internal ops tool, without deleting the earlier work. This should be confirmed with the team, not assumed.

## C. Feature inventory (routed features only)

| ID | Module | Feature | Frontend | Backend | API | Database | External Integration | Auth | Status |
|---|---|---|---|---|---|---|---|---|---|
| FEAT-01 | Auth | Login | ✅ `LoginPage.jsx` | ❌ deleted | Real client code → dead host | Unknown (backend gone) | — | N/A | **BROKEN** |
| FEAT-02 | Auth | Logout | ✅ `api.js` | ❌ | Real → dead host, errors swallowed | — | — | — | **PARTIALLY WORKING** (local-only in practice) |
| FEAT-03 | Auth | Forgot/Reset password | ✅ code exists, only on orphaned `HomePage` | ❌ | Real → dead host | — | — | — | **NOT CONNECTED** (unreachable UI) |
| FEAT-04 | Auth | Registration | ⚠️ API client method exists, no UI, `/signup` redirects away | ❌ | Real → dead host | — | — | — | **MISSING** |
| FEAT-05 | Auth | Route protection | ✅ `ProtectedRoute.jsx` | ❌ (cannot verify server-side enforcement) | — | — | — | Client-only token-presence check | **MOCKED / bypassable** |
| FEAT-06 | Auth | Role-based access (admin) | ✅ `isAdmin()`, `AccountPage` category gating | ❌ cannot verify | — | — | — | Client-only, fail-open bug | **MOCKED**, see [09](09-security-auth-audit.md) |
| FEAT-07 | Dashboard | KPI/analytics overview | ✅ `DashboardPage.jsx` | ❌ | Real, 8 parallel calls | — | — | Protected | **BROKEN** |
| FEAT-08 | Library | Content block library | ✅ `LibraryPage.jsx` | ❌ | Real `libraryBlocksApi` | — | — | Protected | **BROKEN** |
| FEAT-09 | Itineraries | Itinerary CRUD + visual editor | ✅ `ItinerariesPage.jsx`, `ItineraryEditor.jsx` | ❌ | Real `itineraryDocsApi`, debounced autosave | — | — | Protected | **BROKEN** |
| FEAT-10 | Itineraries | Smart import (PDF/URL) | ✅ `SmartImportModal.jsx` | ❌ | **None — no API call exists** | — | — | Protected | **FAKE UI** |
| FEAT-11 | CRM | Contacts/pipeline/opportunities | ✅ `CRMPage.jsx` | ❌ | Real `crmApi`, `tripsApi`, `inquiriesApi` | — | — | Protected | **BROKEN** |
| FEAT-12 | CRM | News / Reviews / Blog posts | ✅ 3 pages | ❌ | Real CRUD each | — | — | Protected | **BROKEN** |
| FEAT-13 | Brevo | Email marketing suite (contacts, segments, campaigns, templates, forms, automations, transactional email/SMS, dashboard) | ✅ 9 routed sub-pages | ❌ | Real, ~50 endpoints in `brevoApi.js` | — | Brevo (3rd party) | Protected | **BROKEN** |
| FEAT-14 | Payments | Balances / payout accounts / virtual cards | ✅ `PaymentsPage.jsx` | ❌ | Real `paymentsApi` | — | Stripe, PayPal | Protected | **BROKEN** |
| FEAT-15 | Payments | Stripe charge / refund | ✅ | ❌ | Real | — | Stripe | Protected | **BROKEN** (correctly wired) |
| FEAT-16 | Payments | PayPal order/capture | ✅ | ❌ | Real | — | PayPal | Protected | **BROKEN** (correctly wired) |
| FEAT-17 | Payments | Convert currency | ✅ modal UI | ❌ | **None — Continue button has no handler** | — | — | Protected | **FAKE UI — HIGH SEVERITY** |
| FEAT-18 | Payments | Transfer money (wizard) | ✅ modal UI | ❌ | **None — step 2 always errors, never completes** | — | — | Protected | **FAKE UI — HIGH SEVERITY** |
| FEAT-19 | Payments | Add supplier (from Payments) | ✅ modal UI | ❌ | **None — no handler** | — | — | Protected | **FAKE UI — HIGH SEVERITY** |
| FEAT-20 | Payments | Add payout account / wire transfer | ✅ modal UI | ❌ | **None — localStorage only, fake success toast** | — | — | Protected | **MOCKED** |
| FEAT-21 | Reports | Trips/Bookings/Payments/Cash-flow reports + CSV export | ✅ `ReportsPage.jsx` | ❌ | Real, `Promise.allSettled` batch | — | — | Protected | **BROKEN** (correct pipeline) |
| FEAT-22 | Network | Partner hub, marketplace, connections | ✅ `NetworkPage.jsx` | ❌ | Real `networkApi` | — | — | Protected | **BROKEN** |
| FEAT-23 | Network | Send message to partner | ✅ modal UI | ❌ | **None — toast only, message discarded** | — | — | Protected | **FAKE UI** |
| FEAT-24 | Suppliers | Supplier + service CRUD | ✅ `SuppliersPage.jsx` | ❌ | Real `suppliersApi` | — | — | Protected | **BROKEN** |
| FEAT-25 | Guides | Guide CRUD + assignments | ✅ `GuidesPage.jsx` | ❌ | Real `guidesApi` | — | — | Protected | **BROKEN** |
| FEAT-26 | Content | Site content/page section CMS | ✅ `ContentPage.jsx` | ❌ | Real `contentApi`/`api.*` | — | — | Protected | **BROKEN** |
| FEAT-27 | Users | User admin (invite/edit/delete/roles) | ✅ `UsersAdminPage.jsx` | ❌ | Real `usersApi` | — | — | Protected, cosmetic gate only | **BROKEN** |
| FEAT-28 | Catalogue | Destinations/trips/tours catalogue | ✅ `CataloguePage.jsx` | ❌ | Real `toursApi`/`tripsApi`, real image upload | — | — | Protected | **BROKEN** |
| FEAT-29 | Create flows | Create Trip/Destination/Tour, Manage Trip | ✅ 4 pages | ❌ | Real, via `useTripsStore`/`tripsApi`/`toursApi` | — | — | Protected | **BROKEN** |
| FEAT-30 | Create flows | "Create Payment Link" / "Create Request" | ✅ buttons on `CreateOptionsPage` | ❌ | **None — no onClick at all** | — | — | Protected | **FAKE UI** |
| FEAT-31 | Realtime | Live update stream (SSE) | ✅ `src/lib/realtime.js` | ❌ | Real endpoint, auto-reconnect w/ backoff, no fallback | — | — | — | **BROKEN**, silent (no connection-status UI) |
| FEAT-32 | i18n | Multi-language UI (en/es/fr/pt/ca) | ✅ `src/i18n.jsx`, 4297 lines | N/A (client-only) | N/A | localStorage only | — | — | **WORKING** |

Legend for Status column follows the taxonomy required by the audit brief: WORKING / PARTIALLY WORKING / FAKE UI / MOCKED / NOT CONNECTED / BROKEN / MISSING / CANNOT VERIFY. "BROKEN" here specifically means: *real, correctly-written client code targeting a real endpoint contract, currently non-functional solely because the backend does not exist* — this is the dominant status across the app, distinct from the smaller set of genuinely fake/no-op UI elements listed in [07-fake-ui-register.md](07-fake-ui-register.md).

## D. Non-functional / infrastructure inventory

| Item | Present? | Evidence |
|---|---|---|
| Test framework (unit/integration) | ❌ No | `package.json` scripts: only `dev`, `build`, `preview`. No vitest/jest/testing-library in dependencies. Zero `*.test.*`/`*.spec.*` files repo-wide. |
| E2E test framework | ❌ No | No Playwright/Cypress config or dependency. |
| Linting | ❌ No | No `.eslintrc*` / `eslint.config.*` anywhere. |
| Formatting | ❌ No | No `.prettierrc*`. |
| TypeScript | ❌ No | No `tsconfig.json`/`jsconfig.json`, zero `.ts`/`.tsx` files. Pure JS/JSX. |
| CI/CD | ❌ No | No `.github/workflows/`, no other CI config found. |
| Containerization | ❌ No | No `Dockerfile` anywhere in the repo. |
| Deployment config | ✅ Yes | `vercel.json` — static Vite build, SPA rewrite to `index.html`. |
| Build | ✅ Executes successfully | `npm run build` → success in 2.26s, but emits a single 1.85 MB (397 KB gzip) JS chunk with no code-splitting — see [17-production-readiness.md](17-production-readiness.md). |
| Environment config | ⚠️ Partial | `backend/.env` contains DB/Stripe/PayPal/Brevo/OpenAI/Redis secrets for the **deleted** backend — irrelevant to this frontend repo and arguably shouldn't live here. Frontend itself reads only `VITE_API_BASE_URL`, with no committed `.env.example`. |
| Git hygiene | ⚠️ Partial | `dist/` (build output) is git-tracked despite `.gitignore` listing `/dist/` — legacy tracked files never removed. Stray backup file `ItinerariesPage.jsx.bak` committed. |

Continue to: [02-requirements-specification.md](02-requirements-specification.md) · [07-fake-ui-register.md](07-fake-ui-register.md) · [00-executive-summary.md](00-executive-summary.md)
