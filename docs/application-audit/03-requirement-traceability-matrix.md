# 03 — Requirement Traceability Matrix (RTM)

Test Case IDs reference [11-test-cases.md](11-test-cases.md). Implementation Status values: COMPLETE / PARTIAL / MISSING / FAKE UI / MOCKED / BROKEN / CANNOT VERIFY. Test Status values: PASS / FAIL / BLOCKED / NOT TESTED / NO TEST EXISTS. Every automated Test Status below is **NO TEST EXISTS**, because this repository has zero configured test framework ([12-test-execution-report.md](12-test-execution-report.md)) — this is stated once here rather than repeated as a caveat in every row.

| Req ID | Requirement | Source | UI | Frontend Code | API | Backend Code | Database | Test Case IDs | Implementation Status | Test Status | Gap |
|---|---|---|---|---|---|---|---|---|---|---|---|
| FR-01 | User login | Inferred | ✅ | ✅ `LoginPage.jsx:30-38` | ✅ (client) | ❌ | ❌ | TC-AUTH-001..004 | **BROKEN** | NO TEST EXISTS | Missing backend |
| FR-02 | Session route protection | Inferred | ✅ | ⚠️ `ProtectedRoute.jsx:1-7` | N/A | ❌ (cannot verify) | ❌ | TC-SEC-001 | **MOCKED** | NO TEST EXISTS | Client-only enforcement; missing backend verification |
| FR-03 | Role-based feature access | Inferred | ✅ | ⚠️ `AccountPage.jsx:1677-1686` (fail-open bug) | N/A | ❌ (cannot verify) | ❌ | TC-SEC-002..003 | **BROKEN / MOCKED** | NO TEST EXISTS | Frontend logic bug + missing backend enforcement |
| FR-04 | Itinerary document CRUD | Inferred | ✅ | ✅ `ItinerariesPage.jsx`, `ItineraryEditor.jsx` | ✅ (client) | ❌ | ❌ | TC-ITIN-001..006 | **BROKEN / PARTIAL** | NO TEST EXISTS | Missing backend; optimistic-revert masking gap |
| FR-05 | Smart import of itineraries | Inferred (UI only) | ✅ | ❌ no handler | ❌ none | ❌ | ❌ | TC-ITIN-007 | **FAKE UI** | NO TEST EXISTS | Not implemented at all |
| FR-06 | CRM contact/pipeline management | Inferred | ✅ | ✅ `CRMPage.jsx` | ✅ (client) | ❌ | ❌ | TC-CRM-001..004 | **BROKEN** | NO TEST EXISTS | Missing backend |
| FR-07 | Brevo email marketing suite | Inferred | ✅ | ✅ 9 sub-pages | ✅ ~50 endpoints | ❌ | ❌ | TC-BREVO-001..005 | **BROKEN** | NO TEST EXISTS | Missing backend |
| FR-08 | Stripe/PayPal payment processing | Inferred | ✅ | ✅ `PaymentsPage.jsx:307-388` | ✅ (client) | ❌ | ❌ | TC-PAY-001..004 | **BROKEN (correctly wired)** | NO TEST EXISTS | Missing backend only |
| FR-09 | Currency conversion / money transfer / in-page supplier add | Inferred | ✅ | ❌ no handlers / dead-end wizard | ❌ none | ❌ | ❌ | TC-PAY-005..009 | **FAKE UI — HIGH SEVERITY** | NO TEST EXISTS | Not implemented; highest-priority gap in the app |
| FR-10 | Reports & analytics + CSV export | Inferred | ✅ | ✅ `ReportsPage.jsx:734-753` | ✅ (client) | ❌ | ❌ | TC-RPT-001..003 | **BROKEN (correct pipeline)** | NO TEST EXISTS | Missing backend |
| FR-11 | Partner network (hub/marketplace/connections/messaging) | Inferred | ✅ | ✅ (partial: messaging is fake) | ⚠️ partial | ❌ | ❌ | TC-NET-001..005 | **BROKEN / FAKE UI (mixed)** | NO TEST EXISTS | Missing backend + unimplemented messaging |
| FR-12 | Suppliers & guides management | Inferred | ✅ | ✅ `SuppliersPage.jsx`, `GuidesPage.jsx` | ✅ (client) | ❌ | ❌ | TC-SUP-001..002, TC-GUIDE-001..002 | **BROKEN** | NO TEST EXISTS | Missing backend |
| FR-13 | Site content management (CMS) | Inferred | ✅ | ✅ `ContentPage.jsx:683-1059` | ✅ (client) | ❌ | ❌ | TC-CONTENT-001..003 | **BROKEN** | NO TEST EXISTS | Missing backend |
| FR-14 | User administration | Inferred | ✅ | ✅ `UsersAdminPage.jsx:63-143` | ✅ (client) | ❌ | ❌ | TC-USR-001..004 | **BROKEN** | NO TEST EXISTS | Missing backend; access gate cosmetic (see FR-03) |
| FR-15 | Catalogue & trip/tour/destination creation | Inferred | ✅ | ✅ 4 pages + `useTripsStore` | ✅ (client) | ❌ | ❌ | TC-CAT-001..006 | **BROKEN + toast-integrity bug** | NO TEST EXISTS | Missing backend + `useTripsStore` fake-success bug |
| FR-16 | Trip/destination enquiry forms | Inferred | ⚠️ (2 orphaned pages + 1 routed component) | ⚠️ mixed (1 correct, 2 fake) | ⚠️ mixed | ❌ | ❌ | TC-CONTACT-001..002 | **BROKEN (reference impl.) / FAKE UI (2 templates)** | NO TEST EXISTS | Currently unreachable (orphaned pages) + fake submit logic |
| FR-17 | Forgot/reset password | Inferred | ⚠️ only on orphaned `HomePage` | ✅ (client) | ✅ (client) | ❌ | ❌ | TC-AUTH-005 | **NOT CONNECTED** | NO TEST EXISTS | No link from actual login screen |
| FR-18 | User self-registration | Inferred | ❌ no UI | ⚠️ client method exists, unused | ✅ (client, unused) | ❌ | ❌ | — | **MISSING** | NO TEST EXISTS | No consumer; unclear if still required |
| FR-19 | Logout | Inferred | ✅ | ⚠️ `api.js:97-104` (clears local state before server call; failure swallowed) | ✅ (client) | ❌ | ❌ | TC-AUTH-006 | **PARTIALLY WORKING** | NO TEST EXISTS | Missing backend; local-only in practice today |
| FR-20 | Real-time update stream (SSE) | Inferred | ✅ (implicit — no visible connection-status UI) | ✅ `src/lib/realtime.js` | ✅ (client) | ❌ | ❌ | TC-RT-001 | **BROKEN** | NO TEST EXISTS | Missing backend; no fallback/indicator UX |
| NFR-01 | Error states distinct from empty states | Inferred (UX norm) | ⚠️ inconsistent | ⚠️ inconsistent across screens | N/A | N/A | N/A | TC-DASH-002 | **PARTIAL** | NO TEST EXISTS | Needs a consistent error-handling pattern |
| NFR-02 | Reasonable bundle size / code-splitting | Inferred (perf norm for 70+ page SPA) | N/A | ❌ | N/A | N/A | N/A | TC-BUILD-001 | **MISSING** | **PASS** (build itself succeeds; code-splitting absent) | Single 1.85 MB JS chunk |
| NFR-03 | Automated test coverage | Inferred (delivery norm) | N/A | ❌ | N/A | N/A | N/A | — | **MISSING** | NO TEST EXISTS | Zero test framework configured |
| NFR-04 | Static analysis / linting | Inferred | N/A | ❌ | N/A | N/A | N/A | — | **MISSING** | NO TEST EXISTS | No ESLint/Prettier config |
| NFR-06 | Production error reporting | Inferred | N/A | ❌ | N/A | N/A | N/A | — | **MISSING** | NO TEST EXISTS | Only `console.*`/`alert()` found |
| NFR-07 | Multi-language UI | Inferred | ✅ | ✅ `src/i18n.jsx` | N/A (client-only) | N/A | N/A | TC-I18N-001 | **COMPLETE** | NO TEST EXISTS | None — working as designed |
| SEC-01 | Enforce authenticated-only access to protected routes | Inferred | ✅ (UI-level) | ⚠️ token-presence-only | N/A | ❌ cannot verify | N/A | TC-SEC-001 | **MOCKED** | NO TEST EXISTS | No expiry check; no server verification |
| SEC-02 | Enforce admin-only access to admin screens/actions | Inferred | ✅ (UI-level) | ⚠️ role-from-cache only | N/A | ❌ cannot verify | N/A | TC-SEC-002 | **MOCKED** | NO TEST EXISTS | Same as SEC-01 |
| SEC-03 | Fail-closed default when role/user is unknown | Inferred (security norm) | ❌ | ❌ fail-open bug found | N/A | N/A | N/A | TC-SEC-003 | **BROKEN** | NO TEST EXISTS | Confirmed defect, see [13-defect-register.md](13-defect-register.md) BUG-01 |
| INT-01 | Stripe integration | `backend/.env` keys | ✅ | ✅ (client) | ✅ (client) | ❌ | ❌ | TC-PAY-002..003 | **BROKEN (client correct)** | NO TEST EXISTS | Missing backend |
| INT-02 | PayPal integration | `backend/.env` keys (sandbox mode) | ✅ | ✅ (client) | ✅ (client) | ❌ | ❌ | TC-PAY-004 | **BROKEN (client correct)** | NO TEST EXISTS | Missing backend |
| INT-03 | Brevo integration | `backend/.env` keys, `src/lib/brevoApi.js` | ✅ | ✅ | ✅ | ❌ | ❌ | TC-BREVO-001..005 | **BROKEN (client correct)** | NO TEST EXISTS | Missing backend |
| INT-04 | OpenAI / AI Assistant feature | `backend/.env` key, orphaned page only | ❌ not routed | ⚠️ orphaned `AIAssistantPage.jsx` | ❌ unknown | ❌ | ❌ | — | **MISSING / orphaned** | NO TEST EXISTS | Unclear if still required — see open question in [02](02-requirements-specification.md) |
| INT-06 | Dynamic translation engine (Google Translate + DB cache) | Commit message `64883d2` | N/A | ❌ (superseded by static dictionary) | ❌ | ❌ | ❌ | — | **MISSING** | NO TEST EXISTS | Described functionality not present in current `src/i18n.jsx` |

## Notable RTM patterns worth calling out explicitly

- **UI-but-no-verifiable-backend is the dominant pattern** (18 of 20 FRs) — this is a single root cause (missing backend), not 18 independent defects. Fixing it doesn't require 18 separate remediation efforts; see [18-remediation-backlog.md](18-remediation-backlog.md) P0-01.
- **UI-with-code-but-zero-backend-call** (FR-05, FR-09, half of FR-16) is the smaller, more urgent category — these need real feature work, not just backend restoration, and won't be fixed merely by bringing a backend back online.
- **Implementation-but-no-test** applies to all 20 functional requirements without exception — there is no partial test coverage anywhere to trace.
- **Backend-and-database columns are ❌ across every single row** — this is the single largest structural gap in the RTM and the reason most "Implementation Status" values above are BROKEN rather than COMPLETE despite genuinely correct frontend code.

Continue to: [10-test-strategy.md](10-test-strategy.md) · [13-defect-register.md](13-defect-register.md) · [14-gap-analysis.md](14-gap-analysis.md)
