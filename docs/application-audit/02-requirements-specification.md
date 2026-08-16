# 02 — Software Requirements Specification

## 1. Purpose

This SRS documents the requirements implied by the admin-portal application in this repository (`A-T-T`), so that its current implementation can be traced against a stable baseline. It is derived primarily from **implementation evidence** (source code, routing, API client contracts) rather than from a pre-existing product requirements document, because no such document exists inside this repository or was made available to this audit. See §5 and §12 for the explicit limitations that follow from that.

## 2. Scope

In scope: the React/Vite admin portal in this repository, covering authentication, dashboard, itinerary/library content management, CRM, Brevo email marketing, payments, reports, network/partner management, suppliers, guides, content CMS, user administration, and catalogue/trip/tour/destination creation.

Out of scope (per explicit user decision during this audit): the deleted backend service, the sibling "trips" and "tours" frontends referenced in `vite.config.js`, and any database schema — none of which exist in a location accessible to this audit. Where these are referenced below it is to record an **inferred** requirement or an **open question**, never as verified fact.

## 3. Actors / User Roles

Inferred from `AccountPage.jsx`'s `CATEGORY_ROLES` map and `isAdmin()` usage across the codebase — **no formal role documentation exists**, so this list is best-effort:

| Actor | Evidence | Confidence |
|---|---|---|
| Admin | `isAdmin()` checks throughout; unrestricted access to all `CATEGORY_ROLES` categories | High — directly observed in code |
| Manager | Appears in `CATEGORY_ROLES` alongside `admin` for `team`, `payment-settings` (`AccountPage.jsx:20-33`) | Medium — role name observed, but no screen enumerates what a manager can/cannot do beyond these two categories |
| Standard/other authenticated user (implicit) | Anyone who is not admin/manager falls through `CATEGORY_ROLES` checks to "not permitted" for gated categories | Low — inferred by exclusion, not directly documented |
| Public/unauthenticated visitor | Only reaches `LoginPage.jsx` (`/`); no other public-facing screens are currently routed (the entire orphaned "public site" tree in `src/pages/` implies this role existed for a different, currently-unrouted, product surface) | Medium — inferred from orphaned code, not confirmed as an active requirement |

## 4. System Overview

The application is the **admin/operations portal** of a larger, multi-frontend travel-industry platform (see [01-system-inventory.md §A](01-system-inventory.md)). It is intended to let staff manage trips, tours, destinations, bookings, payments, CRM contacts/opportunities, email marketing campaigns (via Brevo), guides, suppliers, partner network relationships, site content, and user accounts — all backed by a REST API and (inferred) PostgreSQL database that do not currently exist in any location accessible to this audit.

## 5. Assumptions

- The deleted backend (`ATAT_backend`/`we_travel_service`) once matched the API surface the frontend client code expects; this cannot be verified and is treated as an assumption, not fact, throughout this SRS.
- The three-frontend/one-backend architecture described in `vite.config.js`'s comments (admin :5175, trips :5173, tours :5174) is assumed accurate; no independent confirmation of the trips/tours frontends' current state was possible from this repo.
- "Manager" and other non-admin roles are assumed to exist as real, distinct roles server-side, based on their appearance in frontend permission maps — this cannot be confirmed without backend/DB access.

## 6. Functional Requirements

Requirements below are marked **Explicit** where drawn from something documented (README, code comments stating clear intent) or **Inferred** where derived from observed implementation behavior with no separate documentation confirming intent — per the audit brief's requirement to keep these categories distinct.

### FR-01 — User Login *(Inferred)*

**Description:** An admin-portal user authenticates with email/password to obtain a session.
**Actor:** Admin, Manager, other authenticated staff.
**Preconditions:** User has valid credentials (in a real backend, not currently verifiable).
**Trigger:** User submits the login form on `/`.
**Main Flow:** Submit credentials → `POST /auth/login` → receive access/refresh tokens → `GET /auth/me` → cache tokens + user → redirect to `/dashboard` (or a saved redirect target).
**Alternate Flow:** Invalid credentials → real error message shown, user remains on login screen.
**Validation Rules:** Not independently verifiable — client sends raw email/password with no visible client-side complexity/format validation beyond basic required-field checks (not confirmed in detail).
**Expected Result:** Authenticated session established, protected routes become reachable.
**Current Implementation Status:** **BROKEN** (real client code, dead backend).
**Implementation Evidence:** `src/pages/LoginPage.jsx:30-38`, `src/lib/api.js:95`.

### FR-02 — Session Route Protection *(Inferred)*

**Description:** Unauthenticated users must be redirected away from protected admin screens.
**Actor:** All actors.
**Preconditions:** None.
**Trigger:** Navigation to any protected route.
**Main Flow:** `ProtectedRoute` checks for token presence; if present, renders the child route.
**Alternate Flow:** No token → redirect to `/`.
**Validation Rules:** **Token presence only — no expiry or signature validation** (see [09-security-auth-audit.md](09-security-auth-audit.md) SEC-01).
**Expected Result:** Only genuinely authenticated sessions reach protected screens.
**Current Implementation Status:** **MOCKED** — trivially bypassable client-side; server-side enforcement CANNOT VERIFY.
**Implementation Evidence:** `src/components/ProtectedRoute.jsx:1-7`.

### FR-03 — Role-Based Feature Access *(Inferred)*

**Description:** Certain Account-page categories (Team, Payment Settings, Discounts, Widgets) and the Users Admin screen should be restricted to admin/manager roles.
**Actor:** Admin, Manager.
**Preconditions:** User is authenticated.
**Trigger:** Navigation to a gated category or the Users Admin screen.
**Main Flow:** Client checks cached `user.role` against a permission map.
**Alternate Flow:** Role not permitted → category/screen hidden or replaced with an "Admins only" message.
**Validation Rules:** **Bug found:** if no cached user object exists, the code defaults to `"admin"` (fail-open), granting access rather than denying it.
**Expected Result:** Non-privileged users cannot reach restricted functionality, in the UI or on the server.
**Current Implementation Status:** **BROKEN / MOCKED**, with a confirmed fail-open defect.
**Implementation Evidence:** `src/pages/AccountPage.jsx:1677-1686`, `src/pages/UsersAdminPage.jsx:40-71,132-143`. See [13-defect-register.md](13-defect-register.md) BUG-01.

### FR-04 — Itinerary Document CRUD *(Inferred)*

**Description:** Staff create, edit, archive, duplicate, and delete itinerary documents via a visual editor.
**Actor:** Admin/Manager/staff with access.
**Preconditions:** Authenticated session.
**Trigger:** Actions on `/library/itineraries` and the itinerary editor.
**Main Flow:** List loads from `itineraryDocsApi.list()`; create/update/delete/duplicate call matching endpoints; the editor autosaves edits with a 1000ms debounce.
**Alternate Flow:** Status change/archive/delete apply **optimistically** to local state before the network call resolves; on failure the code attempts to "revert" by re-fetching, which itself silently fails against the dead backend — so failed mutations currently appear to succeed within a session.
**Validation Rules:** Not independently confirmed beyond required-field checks in the editor.
**Expected Result:** Itinerary changes are durably persisted server-side and reflected correctly after a refresh.
**Current Implementation Status:** **BROKEN / PARTIALLY WORKING** (optimistic UI can mask failure).
**Implementation Evidence:** `src/pages/ItinerariesPage.jsx:3162-3220`, `src/components/ItineraryEditor.jsx:288-303`.

### FR-05 — Smart Import of Itineraries *(Inferred, from UI presence only)*

**Description:** A "Smart Import" flow appears to let staff import an itinerary from a PDF or URL.
**Actor:** Admin/Manager/staff.
**Preconditions:** None found.
**Trigger:** Opening the Smart Import modal from Itineraries/Library.
**Main Flow:** **None implemented** — no API call, no file processing.
**Alternate Flow:** N/A.
**Validation Rules:** N/A.
**Expected Result:** An itinerary is created from imported content.
**Current Implementation Status:** **FAKE UI** — "Create Itinerary" button has no handler at all.
**Implementation Evidence:** `src/features/itineraries/components/SmartImportModal.jsx:45-75`. See [07-fake-ui-register.md](07-fake-ui-register.md) FAKE-07.

### FR-06 — CRM Contact & Pipeline Management *(Inferred)*

**Description:** Staff manage contacts, sales pipeline/opportunities, notes, tasks, and a timeline per contact.
**Actor:** Admin/Manager/sales staff.
**Trigger:** Navigation to `/crm/:tab?`.
**Main Flow:** Real `crmApi`/`tripsApi`/`inquiriesApi`/`websiteTripsApi`/`toursApi` calls back the whole page.
**Expected Result:** Contacts and pipeline stages persist and update in real time.
**Current Implementation Status:** **BROKEN**.
**Implementation Evidence:** `src/pages/CRMPage.jsx:333-738`.

### FR-07 — Email Marketing Suite (Brevo Integration) *(Inferred)*

**Description:** Staff manage Brevo contacts/lists/segments, send campaigns, manage templates/forms/automations, and send transactional email/SMS, viewing a stats dashboard.
**Actor:** Admin/Manager/marketing staff.
**Trigger:** Navigation to `/brevo/:section?/:tab?`.
**Main Flow:** ~50 real endpoint calls across 8 client API objects in `src/lib/brevoApi.js`, each screen awaiting the network call before showing success.
**Expected Result:** Campaigns/segments/automations reflect real Brevo account state.
**Current Implementation Status:** **BROKEN**, uniformly — no fabricated statistics found anywhere in this suite.
**Implementation Evidence:** [06-api-traceability.md](06-api-traceability.md).

### FR-08 — Payment Processing (Stripe/PayPal) *(Inferred, business-critical)*

**Description:** Staff view balances/payouts and process charges/refunds via Stripe, and orders/captures via PayPal.
**Actor:** Admin/Manager with payments access.
**Trigger:** Actions on `/payments`.
**Main Flow:** Real `paymentsApi.stripeCreateIntent/stripeRefund/paypalCreateOrder/paypalCapture` calls, correctly `.then()`-gated before any success UI.
**Expected Result:** Real charges/refunds are processed and reflected in balances.
**Current Implementation Status:** **BROKEN, correctly wired** — this part of Payments is implemented soundly; the defect is elsewhere on the same page (see FR-09).
**Implementation Evidence:** `src/pages/PaymentsPage.jsx:307-388`.

### FR-09 — Currency Conversion, Money Transfer, In-Page Supplier Creation *(Inferred, business-critical)*

**Description:** Staff should be able to convert balances between currencies, transfer money to another account, and add a supplier directly from the Payments screen.
**Actor:** Admin/Manager.
**Trigger:** Opening the respective modals on `/payments`.
**Main Flow:** **None of the three flows call any API** — buttons either have no handler or the wizard is coded to always show a validation error and never complete.
**Expected Result:** Funds move / a supplier is created and this is confirmed only after a real backend response.
**Current Implementation Status:** **FAKE UI — HIGH SEVERITY**. This is the single highest-risk finding in this audit: a money-movement UI that looks fully built but does nothing.
**Implementation Evidence:** `src/pages/PaymentsPage.jsx:1259-1613`. See [07-fake-ui-register.md](07-fake-ui-register.md) FAKE-01 through FAKE-05, [13-defect-register.md](13-defect-register.md) BUG-05.

### FR-10 — Reports & Analytics *(Inferred)*

**Description:** Staff view Trips/Bookings/Travelers/Payments/Transactions/Cash-Flow reports and export them to CSV.
**Actor:** Admin/Manager.
**Trigger:** Navigation to `/reports/:tab?`.
**Main Flow:** Real `Promise.allSettled` batch fetch across 5+ API modules; charts and CSV export computed via `useMemo` from live data.
**Expected Result:** Reports reflect real business data and export correctly.
**Current Implementation Status:** **BROKEN** (correct pipeline, currently renders "No data available" everywhere).
**Implementation Evidence:** `src/pages/ReportsPage.jsx:734-753`.

### FR-11 — Partner Network *(Inferred)*

**Description:** Staff manage a partner hub, marketplace posts, and connection requests; can message partners; can add a partner to the supplier list.
**Main Flow:** Partner Hub/Marketplace/Connections use real `networkApi`; **Send Message and Add-to-Supplier-List do not call any API**.
**Current Implementation Status:** **BROKEN** for the real portion; **FAKE UI** for messaging and add-to-supplier.
**Implementation Evidence:** `src/pages/NetworkPage.jsx:148-234, 894-921`.

### FR-12 — Suppliers & Guides Management *(Inferred)*

**Description:** Staff maintain supplier and guide records, guide assignments.
**Main Flow:** Real, properly-controlled CRUD forms with refetch-on-success.
**Current Implementation Status:** **BROKEN**.
**Implementation Evidence:** `src/pages/SuppliersPage.jsx:52-129`, `src/pages/GuidesPage.jsx:64-133`.

### FR-13 — Site Content Management (CMS) *(Inferred)*

**Description:** Staff edit page sections, blog posts, images across the (presumably public-facing, currently orphaned) site content.
**Main Flow:** Real `contentApi`/`api.*` CRUD, real image uploads via `FormData`.
**Current Implementation Status:** **BROKEN**. Load failure silently falls back to an empty page.
**Implementation Evidence:** `src/pages/ContentPage.jsx:683-1059`.

### FR-14 — User Administration *(Inferred)*

**Description:** Admins invite/edit/delete users and manage roles.
**Main Flow:** Real `usersApi.list/create/update/delete`, with a confirm dialog before delete.
**Current Implementation Status:** **BROKEN**. Access gate is cosmetic only (see FR-03).
**Implementation Evidence:** `src/pages/UsersAdminPage.jsx:63-143`.

### FR-15 — Catalogue & Trip/Tour/Destination Creation *(Inferred)*

**Description:** Staff manage a catalogue of destinations/trips/tours, and create new trips, destinations, and tours, including image uploads.
**Main Flow:** Real `toursApi`/`tripsApi` CRUD plus real multi-file uploads (not simulated) across `CataloguePage`, `CreateTripPage` (via `useTripsStore`), `CreateDestinationPage`, `CreateTourPage`.
**Current Implementation Status:** **BROKEN**, plus a distinct defect: `useTripsStore`'s save/publish/duplicate/delete actions show **unconditional success toasts independent of the real API outcome**, and skip the delete API call entirely for locally-only-created trips.
**Implementation Evidence:** [06-api-traceability.md](06-api-traceability.md) FLOW-04; [07-fake-ui-register.md](07-fake-ui-register.md) FAKE-12.

### FR-16 — Trip Enquiry / Contact Forms *(Inferred, currently unreachable)*

**Description:** Public visitors submit an enquiry from a trip or destination page.
**Main Flow (as implemented in the reference component):** `ContactSidebarForm.jsx` correctly awaits `inquiriesApi.create` before showing success.
**Main Flow (as implemented in the two template components):** `TripPageTemplate.jsx`/`DestinationPageTemplate.jsx` set a "sent" flag with **no API call at all**.
**Current Implementation Status:** **BROKEN** (reference component) vs. **FAKE UI** (both templates) — and moot today since none of the pages using these templates are currently routed.
**Implementation Evidence:** `src/components/ContactSidebarForm.jsx:29-88` vs. `src/components/TripPageTemplate.jsx:81`, `src/components/DestinationPageTemplate.jsx:17-20`.

### FR-17 through FR-19 — Password Reset, Registration, Logout *(Inferred)*

Condensed given shared status: password reset (FR-17) client code exists but is only reachable from an unrouted page and has no link from the actual login screen (**NOT CONNECTED**); registration (FR-18) has a client method with zero UI consumer (**MISSING**); logout (FR-19) clears local session state before attempting a server call whose failure is swallowed (**PARTIALLY WORKING**). Evidence: [09-security-auth-audit.md](09-security-auth-audit.md) SEC-05/SEC-06/SEC-07.

### FR-20 — Real-Time Update Stream *(Inferred)*

**Description:** Several screens (News, Brevo Contacts, Trip Calendar) subscribe to a live update stream so changes made elsewhere appear without a manual refresh.
**Main Flow:** Native `EventSource` SSE connection with exponential-backoff auto-reconnect.
**Alternate Flow:** On persistent failure, it retries indefinitely with no fallback (e.g., polling) and no visible connection-status indicator to the user.
**Current Implementation Status:** **BROKEN**, silently.
**Implementation Evidence:** `src/lib/realtime.js` (56 lines, full file reviewed).

## 7. Non-Functional Requirements

| ID | Area | Requirement (inferred from context/industry norm, not documented) | Current Status | Evidence |
|---|---|---|---|---|
| NFR-01 | Reliability | The app should surface a clear error state when backend calls fail, distinct from "no data yet" | **NOT MET** in most screens (Dashboard, Library/Itineraries initial load, Content) — failures are silently swallowed | [04-frontend-audit.md](04-frontend-audit.md) cross-cutting notes |
| NFR-02 | Performance | Initial bundle should be reasonably code-split for a 70+ page SPA | **NOT MET** — single 1.85 MB (397 KB gzip) JS chunk, no dynamic `import()` anywhere, `vite build` explicitly warns about this | `npm run build` output, see [17-production-readiness.md](17-production-readiness.md) |
| NFR-03 | Maintainability | Automated test coverage for critical flows (auth, payments) | **NOT MET** — zero test files, no test framework configured at all | `package.json`, repo-wide file search |
| NFR-04 | Maintainability | Static analysis / linting to catch defects like FR-03's fail-open bug before merge | **NOT MET** — no ESLint/Prettier config anywhere | Repo-wide file search |
| NFR-05 | Security | Client-side authorization checks should be defense-in-depth, not the sole boundary | **CANNOT VERIFY server-side; frontend alone is insufficient today** | [09-security-auth-audit.md](09-security-auth-audit.md) |
| NFR-06 | Observability | Production error reporting (e.g., Sentry-style) for silently-swallowed failures | **NOT MET** — only ad hoc `console.log`/`console.error`/`alert()` found, no error-reporting SDK/integration | Global grep sweep results |
| NFR-07 | Internationalization | Multi-language support for the admin UI | **MET** — real, hand-rolled i18n system covering en/es/fr/pt/ca across hundreds of keys | `src/i18n.jsx` (4297 lines) |
| NFR-08 | Accessibility | Not independently audited (out of scope for the research passes run); native `alert()`/`window.confirm` usage for critical flows (payments, delete) is a known accessibility and UX anti-pattern worth flagging | **CANNOT VERIFY** beyond this specific pattern | Global grep sweep |
| NFR-09 | Deployability | Static hosting config present and consistent with a Vite SPA | **MET** | `vercel.json` |
| NFR-10 | Scalability | N/A to a static frontend directly; entirely dependent on the (absent) backend | **CANNOT VERIFY** | — |

## 8. Business Rules

Inferred from code, not documented anywhere explicitly:
- Only admins (and, for two specific categories, managers) may access Team management, Payment Settings, Discounts, and Widgets on the Account page (`AccountPage.jsx` `CATEGORY_ROLES`).
- Only admins may access the Users Admin screen.
- Trips carry a `status`/`tripstatus` enum value, evidenced by `query_enum.py`/`update_status.py` — the exact set of valid statuses could not be determined without backend/DB access.
- Payment discount codes are validated server-side before use (`paymentsApi.discounts.validate`) — business rule content of that validation is unknown without backend access.

## 9. Data Requirements

See the full entity-to-feature mapping in [08-database-audit.md](08-database-audit.md). No schema exists to verify field-level constraints, so this SRS cannot specify data types, required fields, or validation rules with confidence beyond what's visible in frontend form code.

## 10. Integration Requirements

| ID | Integration | Evidence | Status |
|---|---|---|---|
| INT-01 | Stripe (payments) | `paymentsApi.stripeCreateIntent/stripeRefund`, `backend/.env` `STRIPE_SECRET_KEY`/`STRIPE_WEBHOOK_SECRET` (env vars for the deleted backend, unusable now) | Client-side wiring real; server-side integration **CANNOT VERIFY** (backend gone) |
| INT-02 | PayPal (payments) | `paymentsApi.paypalCreateOrder/paypalCapture`, `backend/.env` `PAYPAL_CLIENT_ID`/`PAYPAL_CLIENT_SECRET`/`PAYPAL_MODE=sandbox` | Same as above — also confirms the intended environment was **sandbox**, not production, as of the last known backend config |
| INT-03 | Brevo (email/SMS marketing) | `src/lib/brevoApi.js`, `backend/.env` `BREVO_API_KEY`/`BREVO_FROM_EMAIL`/`BREVO_FROM_NAME` | Same pattern |
| INT-04 | OpenAI | `backend/.env` `OPENAI_API_KEY`/`OPENAI_MODEL`; no frontend consumer of an AI feature was found in the routed screens (the orphaned `AIAssistantPage.jsx` is the only trace of this integration in the frontend) | **MISSING/orphaned** — an AI feature was clearly planned but its only frontend surface is unrouted |
| INT-05 | Redis (background workers) | `backend/.env` `REDIS_URL` | Backend-only concern, **CANNOT VERIFY** — no worker code present anywhere |
| INT-06 | Google Translate API / DB fallback caching for CMS translations | Referenced in git commit message `64883d2` ("central translation engine integration (Google Translate API + DB fallback caching)") — **this commit message describes backend-dependent functionality that has since been deleted along with the backend** | **MISSING** — the frontend's actual i18n (`src/i18n.jsx`) is a static hand-rolled dictionary, not the dynamic translation engine described in that commit |

## 11. Error Handling Requirements

- Every network-dependent action should surface a distinguishable error state to the user (loading / empty / error must be visually distinct). **Currently inconsistent** — see [04-frontend-audit.md](04-frontend-audit.md) cross-cutting notes.
- Success confirmations must only be shown after a real backend response confirms success. **Violated** in `useTripsStore` (FR-15/FAKE-12) and the two enquiry-form templates (FR-16/FAKE-13/14).
- Money-movement actions must never present a "Continue"/"Confirm" control that performs no action. **Violated** across the Payments Convert/Transfer/Add-Supplier/Transfer-Money/Transfer-to-Account modals (FR-09).

## 12. Open Questions / Requirement Gaps

1. Where does the actual backend service (`ATAT_backend`/`we_travel_service`) live today, and can this audit be extended to cover it?
2. Are the "trips" (:5173) and "tours" (:5174) sibling frontends referenced in `vite.config.js` located somewhere accessible, and should they be in scope for a follow-up audit given they likely share the same backend contract?
3. Is the large orphaned "public site" page tree (`HomePage`, `TripsPage`, ~40 destination pages, etc.) still an active requirement to be re-wired into routing, or is it intentionally abandoned and safe to delete?
4. What are the actual valid values of the trip `status` enum referenced by `query_enum.py`?
5. What is the intended scope of the "Manager" role beyond the two `CATEGORY_ROLES` entries where it currently appears?
6. Was the AI Assistant feature (`OPENAI_API_KEY` in `backend/.env`, orphaned `AIAssistantPage.jsx`) meant to ship in this admin portal, or was it scoped to one of the sibling frontends?
7. Is the Google Translate–based dynamic translation engine (referenced in commit `64883d2`) still a requirement, given the current i18n implementation is a static dictionary instead?

Continue to: [03-requirement-traceability-matrix.md](03-requirement-traceability-matrix.md)
