# 06 — API Contract & Frontend↔Backend Traceability

## Method

Since no backend exists to inspect directly, this inventory was built by reading the frontend's own API client modules — `src/lib/api.js` and `src/lib/brevoApi.js` — which contain real `fetch()` wrapper functions, not mocks. Function names, call sites, and consumer pages are **observed fact** (read directly from source). HTTP verbs are shown where the agents that read these files confirmed them directly; elsewhere the verb implied by REST convention and the function name (`list`→GET, `create`→POST, `update`→PUT/PATCH, `delete`→DELETE) is marked **(inferred)**. **Every single endpoint below currently resolves to nothing** — `BASE = "http://localhost:8000/we-travel/api/v1"` (`src/lib/api.js:1`) points at a host with no server behind it in this environment.

## Endpoint inventory by domain

| API ID | Client method | Endpoint (inferred path from client base + method name) | Frontend Consumer | Status |
|---|---|---|---|---|
| API-AUTH-01 | `authApi.login` | `POST /auth/login` | `LoginPage.jsx` | BROKEN |
| API-AUTH-02 | `authApi.me` | `GET /auth/me` | `LoginPage.jsx`, `ProtectedRoute.jsx` (indirectly via cached user) | BROKEN |
| API-AUTH-03 | `authApi.refresh` | `POST /auth/refresh` | `api.js` internal (401 interceptor) | BROKEN / effectively dead code today (see [09](09-security-auth-audit.md)) |
| API-AUTH-04 | `authApi.logout` | `POST /auth/logout` | `api.js` (called from account/nav logout action) | BROKEN (local clear still "succeeds") |
| API-AUTH-05 | `authApi.register` | `POST /auth/register` (inferred) | Defined, **not called by any UI** | MISSING (no consumer) |
| API-AUTH-06 | `authApi.forgotPassword` | `POST /auth/forgot-password` (inferred) | `HomePage.jsx` (orphaned, unrouted) | NOT CONNECTED |
| API-AUTH-07 | `authApi.resetPassword` | `POST /auth/reset-password` (inferred) | `HomePage.jsx` (orphaned, unrouted) | NOT CONNECTED |
| API-USR-01..04 | `usersApi.list/create/update/delete` | `GET/POST/PUT/DELETE /users*` (inferred) | `UsersAdminPage.jsx` | BROKEN |
| API-TRIP-01..08 | `tripsApi.list/get/create/update/delete/publish` + `getBookings/getParticipants/getSummary/listCategories/addPackage/addTask/listItinerary/addItineraryDay` | `/trips*` family (inferred) | `CataloguePage.jsx`, `CreateTripPage.jsx` (via `useTripsStore`), `ManageTripPage.jsx`, `CreateTourPage.jsx` | BROKEN |
| API-TOUR-01..07 | `toursApi.list/listDestinations/createDestination/updateDestination/deleteDestination/create/update/delete` | `/tours*`, `/destinations*` (inferred) | `CataloguePage.jsx`, `CreateDestinationPage.jsx`, `CreateTourPage.jsx`, `CalendarSection.jsx`, `TripCalendarModal.jsx` | BROKEN |
| API-BOOK-01 | `bookingsApi.updateStatus` | `PATCH /bookings/:id/status` (inferred) | `ManageTripPage.jsx` (Bookings tab) | BROKEN |
| API-PAY-01..10 | `paymentsApi.list/listPayouts/listBusinessPayments/listPayoutAccounts/listVirtualCards/getBalance/stripeCreateIntent/stripeRefund/paypalCreateOrder/paypalCapture/discounts.validate` | `/payments*`, `/payments/stripe/*`, `/payments/paypal/*`, `/payments/discounts/validate` | `PaymentsPage.jsx` | BROKEN (correctly wired) |
| API-CRM-01..05 | `crmApi.listContacts` + pipeline/opportunities + `listTripOpportunities/addOppTrip/removeOppTrip` + notes/tasks/timeline | `/crm/*` (inferred) | `CRMPage.jsx`, `ManageTripPage.jsx` (CRM tab) | BROKEN |
| API-INQ-01..03 | `inquiriesApi.create/list/byContact` | `POST /inquiries`, `GET /inquiries*` (inferred) | `ContactSidebarForm.jsx` (correctly), `CRMPage.jsx`, `BrevoContactsPage.jsx` | BROKEN (client code correct) |
| API-CONTENT-01..05 | `contentApi`/`api.getPage/updateSection/createItem/updateItem/deleteItem/createPost/updatePost/deletePost` | `/content/*` (inferred) | `ContentPage.jsx` | BROKEN |
| API-NEWS-01..03 | `newsApi.list/create/update/delete` | `/news*` (inferred) | `NewsPage.jsx` | BROKEN |
| API-REV-01..03 | `reviewsApi.list/create/update/delete` | `/reviews*` (inferred) | `ReviewsPage.jsx` | BROKEN |
| API-BLOG-01..03 | `blogPostsApi.list/create/update/delete` | `/blog-posts*` (inferred) | `BlogPostsPage.jsx`, `ContentPage.jsx` | BROKEN |
| API-SUP-01..04 | `suppliersApi.list/listServices/create/addService` | `/suppliers*` (inferred) | `SuppliersPage.jsx`, (should be, but isn't, consumed by `PaymentsPage.jsx`'s fake add-supplier modal and `NetworkPage.jsx`'s fake add-to-supplier action — see [07](07-fake-ui-register.md) FAKE-03, FAKE-09) | BROKEN where actually wired; **not called at all** from the two fake-UI sites |
| API-GUIDE-01..04 | `guidesApi.list/getAssignments/create/updateAssignmentStatus`, `usersApi.list` | `/guides*` (inferred) | `GuidesPage.jsx` | BROKEN |
| API-NET-01..06 | `networkApi.listPartners/listPosts/getSent/getReceived/createPost/connectViaPost/acceptConnection/rejectConnection` | `/network*` (inferred) | `NetworkPage.jsx` | BROKEN |
| API-ANLY-01..02 | `analyticsApi.dashboard/revenue` | `/analytics/dashboard`, `/analytics/revenue` (inferred) | `DashboardPage.jsx`, `ReportsPage.jsx` | BROKEN |
| API-UPL-01 | `uploadsApi.upload` | `POST /uploads/image` | `CataloguePage.jsx`, `CreateDestinationPage.jsx`, `CreateTourPage.jsx`, `ItineraryEditor.jsx` | BROKEN (real `FormData` upload, not simulated) |
| API-ITIN-01..06 | `itineraryDocsApi.list/get/create/update/delete/duplicate/upload` | `/itinerary-docs*` (inferred) | `ItinerariesPage.jsx`, `ItineraryEditor.jsx` | BROKEN |
| API-LIB-01..05 | `libraryBlocksApi.list/get/create/update/delete/duplicate` | `/library-blocks*` (inferred) | `LibraryPage.jsx` | BROKEN |
| API-RT-01 | `subscribeRealtime` (SSE) | `GET /realtime/stream` | `NewsPage.jsx`, `BrevoContactsPage.jsx`, `TripCalendarModal.jsx` | BROKEN, silent (auto-retries with exponential backoff, no UI connection-status indicator, no fallback polling) |
| API-STATS-01 | `siteStatsApi` (imported in `CRMPage.jsx:7`) | Unknown | **Never called anywhere** | DEAD IMPORT — imported but unused |

## Brevo integration (`src/lib/brevoApi.js`, separate base URL/config)

~50 endpoints across 8 exported API objects, all real `fetch()` wrappers, all confirmed consumed by the 9 routed `src/pages/brevo/*Page.jsx` files:

| Domain | Client object | Consumer |
|---|---|---|
| Dashboard | `brevoDashboardApi.get` | `BrevoDashboard.jsx` |
| Contacts / folders / attributes / lists | `brevoContactsApi.*` | `BrevoContactsPage.jsx`, `BrevoContactsListsPage.jsx` |
| Segments | `brevoSegmentsApi.*` | `BrevoSegmentsPage.jsx` |
| Campaigns | `brevoCampaignsApi.list/send/duplicate/uploadAttachments/create` | `BrevoCampaignsPage.jsx` |
| Templates | `brevoTemplatesApi.list/duplicate/upload/create` | `BrevoTemplatesFormsPage.jsx` |
| Forms | `brevoFormsApi.*` | `BrevoTemplatesFormsPage.jsx` |
| Automations / workflows | `brevoAutomationsApi.list/update/trigger/create` | `BrevoWorkflowsPage.jsx`, `BrevoAutomationLogsPage.jsx`, `BrevoMessagesPage.jsx` |
| Transactional email/SMS | `brevoTransactionalApi.sendEmail/sendSms/statistics/logs/templates` | `BrevoTransactionalEmailPage.jsx`, `BrevoTransactionalSmsPage.jsx` |

**Superseded/duplicate contract found:** `src/lib/api.js:787` defines an **older `brevoApi` object** with different endpoint shapes (e.g. `/lists/folders` vs. the current `brevoContactsApi`'s `/contacts/folders`), consumed only by 7 orphaned legacy components under `src/pages/brevo/` (`ContactsTab.jsx`, `SegmentsTab.jsx`, `ListsTab.jsx`, `AutomationsTab.jsx`, `FormsTemplatesTab.jsx`, `CampaignsTab.jsx`, `TransactionalTab.jsx`) that are not reachable from any route. This is dead code and should be removed rather than fixed — see [14-gap-analysis.md](14-gap-analysis.md).

## Frontend calls to endpoints that may not exist server-side

Because the server-side contract cannot be inspected (no backend code available), this audit **cannot confirm** that every path/verb the frontend assumes actually matches what any real or future backend implements — every row above marked "(inferred)" is a best-effort reconstruction from client naming conventions, not a verified contract. This is flagged as an explicit **open question** for the team in [02-requirements-specification.md §12](02-requirements-specification.md), not asserted as fact.

## Frontend↔Backend traceability — example full-chain flows

| Flow ID | User Action | Frontend | API Call | Backend | Persistence | Result | Status | Broken At |
|---|---|---|---|---|---|---|---|---|
| FLOW-01 | Admin logs in | `LoginPage.jsx:30-38` | `POST /auth/login` → `GET /auth/me` | N/A — deleted | N/A | Network error → real error message shown, no dashboard access | **BROKEN** | Backend (missing entirely) |
| FLOW-02 | Admin creates a new itinerary | `ItinerariesPage.jsx` "Create" → `itineraryDocsApi.create` | `POST /itinerary-docs` (inferred) | N/A | N/A | Call throws, caught, only `console.error`'d — **no error shown to the user**, modal appears to silently do nothing | **BROKEN**, additionally a **UX defect** (silent failure) | Backend (missing) + frontend error-handling gap |
| FLOW-03 | Admin edits an itinerary section in the visual editor | `ItineraryEditor.jsx` autosave (debounced 1000ms) → `itineraryDocsApi.update` | `PUT /itinerary-docs/:id` (inferred) | N/A | N/A | Save-status indicator correctly shows **"Error"** | **BROKEN, but honestly reported** — the one clean failure-handling example found in this audit | Backend (missing) |
| FLOW-04 | Admin saves a trip as draft (My Trips feature, `useTripsStore`) | `CreateTripPage.jsx` → `useTripsStore.saveDraft()` | `POST /trips` or `PUT /trips/:id` (inferred) | N/A | Local Zustand state only | **Success toast shown regardless of API outcome** — see [07-fake-ui-register.md](07-fake-ui-register.md) FAKE-12 | **BROKEN + FAKE SUCCESS** | Backend (missing) **and** a frontend logic bug (unconditional toast) that will persist even once backend exists |
| FLOW-05 | Admin charges a card via Stripe on the Payments page | `PaymentsPage.jsx:307-321` → `paymentsApi.stripeCreateIntent` | `POST /payments/stripe/create-intent` (inferred) | N/A | N/A | Result panel only renders on `.then()` — correctly shows nothing / an error on failure | **BROKEN, correctly wired** | Backend (missing) |
| FLOW-06 | Admin clicks "Continue" to convert currency on the Payments page | `PaymentsPage.jsx:1259-1313` | **None** | N/A | N/A | Nothing happens — button has no handler | **FAKE UI**, not a backend problem at all | Frontend — the handler was never implemented |
| FLOW-07 | Admin sends an email campaign via Brevo | `BrevoCampaignsPage.jsx:97` → `brevoCampaignsApi.send` | `POST /brevo/campaigns/:id/send` (inferred) | N/A | N/A | Awaits real call before any success UI | **BROKEN, correctly wired** | Backend (missing) |

See [04-frontend-audit.md](04-frontend-audit.md) for the complete per-screen breakdown behind this table.
