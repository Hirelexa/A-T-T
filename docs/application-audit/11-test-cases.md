# 11 — Test Cases

These are **designed, not executed**, test cases (see [12-test-execution-report.md](12-test-execution-report.md) for what was actually run). They are a representative set covering happy paths, negative scenarios, boundaries, and the specific defects this audit found — not an exhaustive enumeration of every possible input across a 70+ page application, per the audit brief's instruction to prefer measurable findings over padding. "Actual Result" is filled in only where this audit could determine it from static code reading without a live backend; everywhere else it is marked "NOT EXECUTED — no backend available."

## Auth (TC-AUTH)

| Test ID | Req ID | Scenario | Preconditions | Steps | Test Data | Expected Result | Actual Result | Status | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| TC-AUTH-001 | FR-01 | Valid login | None | 1. Go to `/`. 2. Enter valid credentials. 3. Submit. | Valid email/password | Redirect to `/dashboard`, tokens cached | Cannot complete — network request to dead backend fails at the fetch layer | **BLOCKED** | `src/pages/LoginPage.jsx:30-38` |
| TC-AUTH-002 | FR-01 | Invalid credentials | None | Submit wrong password | Invalid password | Real error message shown, stays on `/` | Code confirmed to show `err.message \|\| "Invalid email or password."` on any request failure — behaves identically whether credentials are wrong or the server is unreachable, so this specific negative case can't be distinguished from TC-AUTH-001's failure today | **BLOCKED** (same root cause, distinguishable only once backend exists) | `src/pages/LoginPage.jsx:37-38` |
| TC-AUTH-003 | FR-02 | Direct URL access to protected route while unauthenticated | No token in localStorage | Navigate directly to `/dashboard` | — | Redirect to `/` | **PASS (verified by code read)** — `ProtectedRoute.jsx:1-7` unconditionally redirects when no token key exists | **PASS** | `src/components/ProtectedRoute.jsx:1-7` |
| TC-AUTH-004 | FR-02 | Bypass route protection via localStorage tampering | Browser devtools access | `localStorage.setItem("artch.access_token","x")`, navigate to `/users` | Fabricated token string | Should be rejected | **FAIL (confirmed by code read)** — any non-empty string passes the guard; page renders, only the subsequent data fetch fails | **FAIL** | `src/components/ProtectedRoute.jsx:1-7`; see [13-defect-register.md](13-defect-register.md) BUG-02 |
| TC-AUTH-005 | FR-17 | Password reset from login screen | None | Look for a "Forgot password?" link on `/` | — | Link present, leads to a working reset flow | **FAIL (confirmed by code read)** — no such link exists on `LoginPage.jsx`; the reset flow only exists on the unrouted `HomePage.jsx` | **FAIL** | `src/pages/LoginPage.jsx` (absence confirmed), `src/pages/HomePage.jsx:44-69,141-255` |
| TC-AUTH-006 | FR-19 | Logout clears session even if server call fails | Authenticated session, backend unreachable | Click Logout | — | Local session cleared; ideally, real server-side revocation confirmed | **PARTIAL (confirmed by code read)** — local storage is cleared unconditionally; server call failure is caught and ignored, so success is reported regardless | **PARTIAL** | `src/lib/api.js:97-104` |

## Security / Authorization (TC-SEC)

| Test ID | Req ID | Scenario | Steps | Expected Result | Actual Result | Status |
|---|---|---|---|---|---|---|
| TC-SEC-001 | SEC-01 | Protected API calls rejected without a valid token | Call any `xxxApi.*` endpoint directly (e.g., via curl) with no/garbage token | 401/403 response | **CANNOT VERIFY** — no backend to test against | **BLOCKED** |
| TC-SEC-002 | SEC-02 | Non-admin cannot perform admin actions even if UI is bypassed | Tamper `artch.user.role` to non-admin, attempt `usersApi.delete` directly | Rejected server-side | **CANNOT VERIFY** — no backend to test against | **BLOCKED** |
| TC-SEC-003 | SEC-03 | Fail-closed default when no cached user exists | Clear `artch.user`, navigate to `/account`, open a `CATEGORY_ROLES`-gated category | Category should be **denied** | **FAIL (confirmed by code read)** — `userRole = (user?.role \|\| "admin").toLowerCase()` grants access by defaulting to admin | **FAIL** | `src/pages/AccountPage.jsx:1679`; [13-defect-register.md](13-defect-register.md) BUG-01 |

## Itineraries / Library (TC-ITIN)

| Test ID | Req ID | Scenario | Expected Result | Actual Result | Status |
|---|---|---|---|---|---|
| TC-ITIN-001 | FR-04 | Create a new itinerary document | Document persists, appears in list after refresh | NOT EXECUTED — no backend available | **BLOCKED** |
| TC-ITIN-002 | FR-04 | Edit itinerary in visual editor, wait for autosave | Save-status shows "Saved"; change persists after refresh | NOT EXECUTED, but code confirms the failure path correctly shows "Error" instead of a false "Saved" | **BLOCKED (partial code verification)** |
| TC-ITIN-003 | FR-04 | Delete an itinerary, then refresh the page | Item should be gone; if deletion failed, item should reappear on refresh | **FAIL by design today** — `fetchDocs()` (the "revert" mechanism) itself silently fails against the dead backend, so a failed delete's optimistic removal is never reverted within the session, and a refresh would show the original list state again (since nothing ever loads) — inconsistent either way | **FAIL** |
| TC-ITIN-004 | FR-04 | Archive/unarchive an itinerary | Status change persists | NOT EXECUTED — same optimistic-masking pattern as TC-ITIN-003 applies | **BLOCKED** |
| TC-ITIN-005 | FR-04 | Duplicate an itinerary | New copy created server-side | NOT EXECUTED | **BLOCKED** |
| TC-ITIN-006 | FR-04 | Upload a cover image in the editor | Image uploads and displays | NOT EXECUTED, but code confirms a real `FormData` upload + `alert()` on failure (not silently swallowed) | **BLOCKED (partial code verification)** |
| TC-ITIN-007 | FR-05 | Use Smart Import "Create Itinerary" button | Itinerary created from imported source | **FAIL (confirmed by code read)** — button has no `onClick` handler; nothing happens | **FAIL** |

## CRM (TC-CRM)

| Test ID | Req ID | Scenario | Expected Result | Actual Result | Status |
|---|---|---|---|---|---|
| TC-CRM-001 | FR-06 | Create a new contact | Persists, appears in list | NOT EXECUTED — no backend available | **BLOCKED** |
| TC-CRM-002 | FR-06 | Move an opportunity between pipeline stages | Stage change persists | NOT EXECUTED | **BLOCKED** |
| TC-CRM-003 | FR-06 | Add a note/task to a contact timeline | Persists and displays in order | NOT EXECUTED | **BLOCKED** |
| TC-CRM-004 | FR-06 | View CRM stats widget (if any) | Numbers reflect real data | **N/A** — `siteStatsApi` is imported but never called; no stats widget exists to test | **NO TEST EXISTS** |

## Brevo email marketing (TC-BREVO)

| Test ID | Req ID | Scenario | Expected Result | Actual Result | Status |
|---|---|---|---|---|---|
| TC-BREVO-001 | FR-07 | View Brevo dashboard stats | Real numbers from Brevo account | NOT EXECUTED — code confirms all figures are computed from the live API response, none hardcoded | **BLOCKED (partial code verification)** |
| TC-BREVO-002 | FR-07 | Create a contact segment | Persists in Brevo | NOT EXECUTED | **BLOCKED** |
| TC-BREVO-003 | FR-07 | Send an email campaign | Campaign actually sends via Brevo | NOT EXECUTED — code confirms the send button awaits the real API call before any success UI | **BLOCKED (partial code verification)** |
| TC-BREVO-004 | FR-07 | Send transactional SMS | SMS sends, appears in logs | NOT EXECUTED | **BLOCKED** |
| TC-BREVO-005 | FR-07 | Attempt to reach the 7 orphaned legacy Brevo tab components | Should be unreachable if superseded | **PASS (confirmed by code read)** — confirmed not imported by any route or router | **PASS** (confirms they are correctly dead, i.e., candidates for deletion — see [14-gap-analysis.md](14-gap-analysis.md)) |

## Payments (TC-PAY) — highest priority given business-integrity risk

| Test ID | Req ID | Scenario | Expected Result | Actual Result | Status |
|---|---|---|---|---|---|
| TC-PAY-001 | FR-08 | View balance / payout accounts / virtual cards lists | Real data displayed | NOT EXECUTED — no backend | **BLOCKED** |
| TC-PAY-002 | FR-08 | Process a Stripe charge | Real charge created, confirmed only on success | NOT EXECUTED — code confirms correct `.then()`-gated success UI | **BLOCKED (partial code verification)** |
| TC-PAY-003 | FR-08 | Process a Stripe refund | Real refund issued | NOT EXECUTED | **BLOCKED** |
| TC-PAY-004 | FR-08 | Create + capture a PayPal order | Real order processed | NOT EXECUTED | **BLOCKED** |
| TC-PAY-005 | FR-09 | Click "Continue" in the Convert-currency modal | Currency conversion is processed, balance updates | **FAIL (confirmed by code read)** — button has no `onClick` at all | **FAIL** |
| TC-PAY-006 | FR-09 | Complete the Transfer Money wizard | Transfer completes with confirmation | **FAIL (confirmed by code read)** — step 2 "Continue" always sets a permanent validation error; the wizard cannot be completed under any input | **FAIL** |
| TC-PAY-007 | FR-09 | Add a supplier from the Payments "Add Supplier" modal | Supplier created via `suppliersApi` | **FAIL (confirmed by code read)** — "Continue" has no handler, inputs are uncontrolled | **FAIL** |
| TC-PAY-008 | FR-09 | Add a Local Payout Account | Persisted server-side, retrievable from any device/session | **FAIL (confirmed by code read)** — persisted only to `localStorage`, with a fake success toast | **FAIL** |
| TC-PAY-009 | FR-09 | Add a Wire Transfer account | Same as TC-PAY-008 | **FAIL (confirmed by code read)** — same `localStorage`-only pattern | **FAIL** |

## Reports (TC-RPT)

| Test ID | Req ID | Scenario | Expected Result | Actual Result | Status |
|---|---|---|---|---|---|
| TC-RPT-001 | FR-10 | Generate a Trips report | Real trip data shown | NOT EXECUTED — code confirms an "empty" fallback state renders correctly on fetch failure (no fabricated data) | **BLOCKED (partial code verification)** |
| TC-RPT-002 | FR-10 | Export a report to CSV | Real CSV downloads with correct data | NOT EXECUTED — code confirms a real `Blob`-based download mechanism, not simulated | **BLOCKED (partial code verification)** |
| TC-RPT-003 | FR-10 | View Cash Flow report with zero underlying data | "No data available" shown, not a crash or fabricated chart | **PASS (confirmed by code read)** — `EmptyRow` component handles this correctly | **PASS** |

## Network (TC-NET)

| Test ID | Req ID | Scenario | Expected Result | Actual Result | Status |
|---|---|---|---|---|---|
| TC-NET-001 | FR-11 | Browse Partner Hub / Marketplace | Real partner/post data shown | NOT EXECUTED | **BLOCKED** |
| TC-NET-002 | FR-11 | Send a connection request and accept/reject it | Persists correctly | NOT EXECUTED | **BLOCKED** |
| TC-NET-003 | FR-11 | Send a message to a partner via the Send Message modal | Message actually delivered | **FAIL (confirmed by code read)** — only shows a toast, message text is discarded, no API call exists | **FAIL** |
| TC-NET-004 | FR-11 | Add a partner to the Supplier list | Supplier created | **FAIL (confirmed by code read)** — toast only, no persistence | **FAIL** |
| TC-NET-005 | FR-11 | Create a marketplace post | Persists via `networkApi.createPost` | NOT EXECUTED — code confirms a real call exists | **BLOCKED (partial code verification)** |

## Suppliers / Guides (TC-SUP / TC-GUIDE)

| Test ID | Req ID | Scenario | Expected Result | Actual Result | Status |
|---|---|---|---|---|---|
| TC-SUP-001 | FR-12 | Create a supplier with a service | Persists, appears in list | NOT EXECUTED | **BLOCKED** |
| TC-SUP-002 | FR-12 | Attempt supplier creation with a missing required field | Inline validation error, no API call | NOT EXECUTED | **BLOCKED** |
| TC-GUIDE-001 | FR-12 | Create a guide, assign to a trip | Persists | NOT EXECUTED | **BLOCKED** |
| TC-GUIDE-002 | FR-12 | Update an assignment's status | Persists | NOT EXECUTED | **BLOCKED** |

## Content / Users / Catalogue (TC-CONTENT / TC-USR / TC-CAT)

| Test ID | Req ID | Scenario | Expected Result | Actual Result | Status |
|---|---|---|---|---|---|
| TC-CONTENT-001 | FR-13 | Edit a content page section | Persists | NOT EXECUTED | **BLOCKED** |
| TC-CONTENT-002 | FR-13 | Upload an image to a content section | Real upload succeeds | NOT EXECUTED — code confirms a real upload call | **BLOCKED (partial code verification)** |
| TC-CONTENT-003 | FR-13 | Load a content page that fails to fetch | Error shown | **FAIL (confirmed by code read)** — falls back silently to an empty page instead of an error | **FAIL** |
| TC-USR-001 | FR-14 | Invite/create a new user | Persists, user appears in list | NOT EXECUTED | **BLOCKED** |
| TC-USR-002 | FR-14 | Change a user's role | Persists | NOT EXECUTED | **BLOCKED** |
| TC-USR-003 | FR-14 | Delete a user | Confirm dialog shown, then deletion persists | NOT EXECUTED — code confirms a real `window.confirm` gate exists | **BLOCKED (partial code verification)** |
| TC-USR-004 | FR-14 | Non-admin attempts to view `/users` directly | Blocked, "Admins only" (client) **and** rejected server-side | Client gate confirmed **bypassable** (see TC-AUTH-004); server-side rejection **CANNOT VERIFY** | **BLOCKED / FAIL (client half)** |
| TC-CAT-001 | FR-15 | Create a new destination with photos | Persists with real uploaded images | NOT EXECUTED — code confirms real multi-file upload | **BLOCKED (partial code verification)** |
| TC-CAT-002 | FR-15 | Create a new tour, select category from a failed-to-load category list | Falls back to a sane default list, not a crash | **PASS (confirmed by code read)** — hardcoded fallback array used only when `listCategories()` fails | **PASS** |
| TC-CAT-003 | FR-15 | Save a new trip as draft | Success message shown **only if** the trip was actually persisted | **FAIL (confirmed by code read)** — success toast fires unconditionally, independent of the real API outcome | **FAIL** — see [13-defect-register.md](13-defect-register.md) BUG-03 |
| TC-CAT-004 | FR-15 | Publish a trip | Same integrity requirement as TC-CAT-003 | **FAIL (confirmed by code read)** — same unconditional-success pattern in `publishTrip()` | **FAIL** |
| TC-CAT-005 | FR-15 | Delete a trip that was created while the backend was unreachable (a `TRP-`-prefixed local id) | Either a real delete occurs, or the user is told persistence was never confirmed | **FAIL (confirmed by code read)** — `deleteTrip()` skips the API call entirely for these ids and still reports "Trip deleted." | **FAIL** |
| TC-CAT-006 | FR-15 | Edit an existing (already-persisted) trip | Changes persist after refresh | NOT EXECUTED | **BLOCKED** |

## Enquiry forms (TC-CONTACT)

| Test ID | Req ID | Scenario | Expected Result | Actual Result | Status |
|---|---|---|---|---|---|
| TC-CONTACT-001 | FR-16 | Submit the sidebar contact form (`ContactSidebarForm`) | Real inquiry created, success shown only after confirmation | NOT EXECUTED — code confirms correct await-then-confirm pattern | **BLOCKED (partial code verification)** |
| TC-CONTACT-002 | FR-16 | Submit a trip/destination page enquiry form (`TripPageTemplate`/`DestinationPageTemplate`) | Real inquiry created | **FAIL (confirmed by code read)** — no API call exists at all; "MESSAGE SENT!" shown regardless. Currently moot since these pages are unrouted, but must be fixed before routing them | **FAIL** |

## Realtime / Dashboard / i18n / Build (misc)

| Test ID | Req ID | Scenario | Expected Result | Actual Result | Status |
|---|---|---|---|---|---|
| TC-RT-001 | FR-20 | Backend becomes unreachable while an SSE-subscribed screen is open | Reconnects with backoff; ideally a visible "reconnecting" indicator | **PARTIAL (confirmed by code read)** — reconnect logic is real and correct; no visible indicator exists | **PARTIAL** |
| TC-DASH-001 | FR-06/FR-10 | Load Dashboard with backend fully unreachable | Zero/empty state renders, ideally with a visible error banner | **PARTIAL (confirmed by code read)** — renders empty correctly but with **no error banner**, indistinguishable from "no data yet" | **PARTIAL** |
| TC-DASH-002 | NFR-01 | Compare "no data" vs "backend down" across 3+ screens | Should be visually distinguishable | **FAIL (confirmed by code read)** — they are not, in most screens | **FAIL** |
| TC-I18N-001 | NFR-07 | Switch UI language between en/es/fr/pt/ca | UI text updates, persists across reload | **PASS (confirmed by code read)** — `LanguageProvider` persists to `localStorage["app_lang"]` and syncs across tabs | **PASS** |
| TC-BUILD-001 | NFR-02 | Run `npm run build` | Succeeds; ideally with reasonable code-splitting | **PASS (executed)** — build succeeds in 2.26s, but emits one 1.85 MB/397 KB gzip chunk with Vite's own oversized-chunk warning | **PASS (build) / FAIL (code-splitting NFR)** |

Continue to: [12-test-execution-report.md](12-test-execution-report.md)
