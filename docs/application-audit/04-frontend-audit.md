# 04 — Frontend Audit

Scope: every routed screen (23 pages + 9 Brevo sub-pages), reachable modals, and shared components. Orphaned pages are covered separately in [01-system-inventory.md §B.2](01-system-inventory.md). Classification taxonomy: WORKING / PARTIALLY WORKING / FAKE UI / MOCKED / HARDCODED / NOT CONNECTED / BROKEN / MISSING / CANNOT VERIFY. "BROKEN" = real, correctly-written client code targeting a real (currently dead) backend endpoint. See [07-fake-ui-register.md](07-fake-ui-register.md) for the smaller set of genuinely fake elements found within these screens.

## Auth

| Screen | Renders? | Reachable? | Real action on submit? | Data source | Loading/error/empty states | Classification |
|---|---|---|---|---|---|---|
| `LoginPage.jsx` | Yes | Yes (`/`) | Yes — real `POST /auth/login` + `GET /auth/me` | API | Real error message shown on failure (not fake) | **BROKEN** |
| `ProtectedRoute.jsx` | N/A (guard) | Wraps 24 routes | N/A | `localStorage` token presence only | No expiry/validity check | **MOCKED** (bypassable, see [09](09-security-auth-audit.md)) |

## Dashboard, Library, Itineraries

| Screen | Data source | CRUD → real API? | Empty/loading/error states | Classification |
|---|---|---|---|---|
| `DashboardPage.jsx` | 8 parallel real API calls (`analyticsApi`, `toursApi`, `tripsApi`, `paymentsApi`, `crmApi`, `inquiriesApi`, `itineraryDocsApi`, `libraryBlocksApi`), each independently `.catch()`-guarded | Read-only | Failures are **swallowed silently** — dashboard just renders permanently-empty KPIs/charts with no error banner | **BROKEN**, plus a UX defect: a real outage looks identical to "no data yet" |
| `LibraryPage.jsx` | Real `libraryBlocksApi` | Yes, CRUD real | `fetchDocs()` failure only `console.error`'s — list silently stays empty forever | **BROKEN** |
| `ItinerariesPage.jsx` | Real `itineraryDocsApi` | Yes, CRUD real, **with optimistic local mutation before the network call resolves** (status change, archive, unarchive, delete all update local state first) | On failure the code calls `fetchDocs()` to "revert" — but that call also silently fails against the dead backend, so **the optimistic change never actually reverts**; a deleted-looking item just stays gone from the UI with zero real deletion | **BROKEN / PARTIALLY WORKING** — optimistic UI can mask failure within a session |
| `ItineraryEditor.jsx` | Real `itineraryDocsApi.update`, debounced autosave (1000ms) | Yes | **The one clean example in this audit**: save-status indicator correctly shows "Saving…" → "Saved" or **"Error"** based on the real outcome, not faked | **BROKEN, but honestly reported** |
| `SmartImportModal.jsx` (Itineraries/Library import) | None | **No** — "Create Itinerary" button has no `onClick` at all | N/A — nothing happens on any interaction | **FAKE UI** (see [07](07-fake-ui-register.md) FAKE-07) |

## CRM, Brevo, News/Reviews/BlogPosts

| Screen | Data source | CRUD → real API? | Classification |
|---|---|---|---|
| `CRMPage.jsx` (2796 lines) | Real `crmApi`, `tripsApi`, `inquiriesApi`, `websiteTripsApi`, `toursApi` | Yes, extensive (contacts, pipeline, opportunities, notes/tasks/timeline) | **BROKEN**. Note: imports `siteStatsApi` but never calls it anywhere — dead import |
| `BrevoPage.jsx` | None (pure router to 9 sub-pages by `:section?/:tab?`) | N/A | **WORKING** as a router |
| `BrevoDashboard.jsx` | Real `brevoDashboardApi.get()`; all stat tiles and open/click rates computed from the live response, none hardcoded | Read-only + local widget-layout toggle (`localStorage`, by design) | **BROKEN** |
| `BrevoContactsPage.jsx` (1475 lines) | Real `brevoContactsApi` full CRUD + SSE live refresh | Yes | **BROKEN** |
| `BrevoContactsListsPage.jsx` | Real `brevoContactsApi` (lists/folders) | Yes | **BROKEN** |
| `BrevoSegmentsPage.jsx`, `BrevoCampaignsPage.jsx`, `BrevoTemplatesFormsPage.jsx`, `BrevoWorkflowsPage.jsx`, `BrevoMessagesPage.jsx`, `BrevoAutomationLogsPage.jsx`, `BrevoInquiriesPage.jsx`, `BrevoTransactionalEmailPage.jsx`, `BrevoTransactionalSmsPage.jsx` | Real, grep-verified — every "Send"/"Create"/"Trigger" action `await`s the network call before any success UI fires | Yes, all real | **BROKEN**, uniformly. No fabricated statistics or fake "sent" confirmations found in any of the 9 sub-pages |
| `NewsPage.jsx`, `ReviewsPage.jsx`, `BlogPostsPage.jsx` | Real `newsApi`/`reviewsApi`/`blogPostsApi`; state starts empty, populated only from API responses; only static content is a fallback Unsplash placeholder image URL (cosmetic default, not fake data) | Yes, identical CRUD pattern across all three | **BROKEN** |

**Dead code found in this cluster:** 7 legacy components in `src/pages/brevo/` (`ContactsTab.jsx`, `SegmentsTab.jsx`, `ListsTab.jsx`, `AutomationsTab.jsx`, `FormsTemplatesTab.jsx`, `CampaignsTab.jsx`, `TransactionalTab.jsx`) call an older, differently-shaped `brevoApi` object still defined at `src/lib/api.js:787`, but are not imported by `BrevoPage.jsx`'s router or any route — **NOT CONNECTED**, superseded dead code.

## Payments, Reports, Network, Suppliers, Guides

| Screen | Data source | CRUD → real API? | Classification |
|---|---|---|---|
| `PaymentsPage.jsx` — balances/lists (Business Payments, Suppliers tab, Payout Accounts, Virtual Cards) | Real `paymentsApi` | Read-only lists real | **BROKEN** |
| `PaymentsPage.jsx` — Stripe charge/refund, PayPal order/capture | Real `paymentsApi.stripe*`/`paypal*` | Yes, correctly `.then()`-gated | **BROKEN, correctly wired** |
| `PaymentsPage.jsx` — Convert / Transfer / Add Supplier / Transfer Money wizard / Transfer to Account modals | None | **No — see [07-fake-ui-register.md](07-fake-ui-register.md) FAKE-01 through FAKE-05** | **FAKE UI — HIGH SEVERITY** |
| `PaymentsPage.jsx` — Add Local Payout Account / Add Wire Transfer | `localStorage` only | Fake success toast, no backend call | **MOCKED** (see FAKE-06) |
| `PaymentsPage.jsx` — Discount validation | Real `paymentsApi.discounts.validate` | Yes | **BROKEN** |
| `ReportsPage.jsx` | Real `Promise.allSettled` batch across `tripsApi`, `toursApi`, `bookingsApi`, `paymentsApi`, `analyticsApi`; charts/CSV export computed via `useMemo` from that data, real `Blob`-based download, not fabricated | Read-only | **BROKEN** (correct pipeline; renders "No data available" everywhere) |
| `NetworkPage.jsx` — Partner Hub / Marketplace / Connections | Real `networkApi` | Yes | **BROKEN** |
| `NetworkPage.jsx` — Send Message modal, Add-to-Supplier-List action | None | **No — see FAKE-08, FAKE-09** | **FAKE UI** |
| `SuppliersPage.jsx` | Real `suppliersApi` | Yes, properly controlled forms, refetch on success | **BROKEN** |
| `GuidesPage.jsx` | Real `guidesApi`, `usersApi.list` | Yes | **BROKEN** |
| `CalendarSection.jsx`, `TripCalendarModal.jsx` | Real `toursApi.create/delete`, latter also uses SSE | Yes | **BROKEN** |

## Content, Users, Catalogue, Create flows

| Screen | Data source | CRUD → real API? | Classification |
|---|---|---|---|
| `ContentPage.jsx` | Real `api.getPage/updateSection/createItem/updateItem/deleteItem`, `blogPostsApi`, `contentApi` | Yes | **BROKEN**. Load failure falls back to an empty page silently |
| `UsersAdminPage.jsx` | Real `usersApi.list/create/update/delete` | Yes, incl. a real `window.confirm` before delete | **BROKEN**. Admin-only gate is cosmetic (`isAdmin()`, see [09](09-security-auth-audit.md)) |
| `CataloguePage.jsx` | Real `toursApi`, `tripsApi`, real multi-file upload via `uploadsApi.upload` | Yes | **BROKEN**. One hardcoded fallback category array used only if `tripsApi.listCategories()` fails — minor, honest fallback, not deceptive |
| `CreateOptionsPage.jsx` | None (pure nav menu) | "Create Trip/Tour/Destination" navigate correctly; "Create Payment Link" and "Create Request" have **no `onClick` at all** | **Mostly WORKING as navigation, 2 buttons FAKE UI** (see FAKE-10, FAKE-11) |
| `CreateTripPage.jsx` | Delegates to `useTripsStore` → real `tripsApi.*` | Yes, real calls | **BROKEN**, plus the store's own success-toast bug (see FAKE-12) |
| `CreateDestinationPage.jsx` | Real `toursApi`, real multi-file upload | Yes | **BROKEN** |
| `CreateTourPage.jsx` | Real `tripsApi`, `toursApi`, real upload | Yes | **BROKEN** |
| `ManageTripPage.jsx` | Real `tripsApi` (bookings, participants w/ debounced search, summary), `bookingsApi`, `crmApi`, `brevoTransactionalApi` (email tab) | Yes, extensive | **BROKEN** |
| `TripPageTemplate.jsx` (orphaned) | None | `handleSubmit` is `preventDefault(); setSent(true)` — **no API call** | **FAKE UI** (see FAKE-13; currently unreachable, must be fixed before ever routing this page) |
| `DestinationPageTemplate.jsx` (orphaned) | None | Same pattern | **FAKE UI** (FAKE-14; same caveat) |
| `ContactSidebarForm.jsx` | Real `inquiriesApi.create` | Yes — **the correct reference implementation** the two templates above should have copied | **BROKEN, correctly wired** |

## Cross-cutting frontend observations

- **No dead links/buttons beyond those cataloged in [07-fake-ui-register.md](07-fake-ui-register.md).** Every other interactive control checked across the 6 research passes either performs a real (if currently failing) API call or a real client-side navigation.
- **Error surfacing is inconsistent.** Some flows show a real inline error (`ItineraryEditor.jsx` save status, `LoginPage.jsx`, `ContactSidebarForm.jsx`, `CalendarSection.jsx` via `alert()`); others silently swallow failures and just render empty state (`DashboardPage.jsx`, `LibraryPage.jsx`/`ItinerariesPage.jsx` initial load, `ContentPage.jsx`). This inconsistency will make the app hard to debug even once a backend exists, because "no data" and "backend is down" currently look identical in most screens.
- **`alert()` is used as a primary error/success mechanism in ~15 files** (e.g., `CalendarSection.jsx`, `BlogPostsPage.jsx`, `BrevoContactsPage.jsx`, and notably `ItinerariesPage.jsx:3248`/`LibraryPage.jsx:3243` use `alert("Payment recorded successfully! Redirecting to Payments portal...")`) despite a working toast system existing elsewhere in the app — a UX consistency defect, not a functional one.
- **`ItinerariesPage.jsx` and `LibraryPage.jsx` are near-duplicate files** (18 `console.log` calls each, structurally parallel) — a maintainability concern worth consolidating, see [14-gap-analysis.md](14-gap-analysis.md).
- **Refresh/persistence check:** because every screen's real data flows through the (dead) API rather than `localStorage`, nothing meaningfully "persists after refresh" today except auth tokens, UI prefs (`app_lang`, sidebar collapsed state, selected content-module tab, Brevo dashboard widget layout) and the flagged Payments `localStorage`-only account data. This will need re-verification once a backend exists — this audit cannot confirm real persistence behavior against a live server.
- **No dead/unreachable route paths** other than the wildcard fallback, but two malformed route definitions exist in `App.jsx` (`//i/editor/library/:id` — double leading slash, and `/i/editor/itenary/:id` — misspelled "itenary" alongside the correctly-spelled `/i/editor/itinerary/:id`), which look like accumulated copy/paste artifacts rather than intentional aliases.

Continue to: [06-api-traceability.md](06-api-traceability.md) · [07-fake-ui-register.md](07-fake-ui-register.md) · [13-defect-register.md](13-defect-register.md)
