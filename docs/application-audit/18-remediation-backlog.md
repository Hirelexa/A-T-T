# 18 — Remediation Backlog

## P0 — Cannot release

| Priority | Task ID | Problem | Required Fix | FE | BE | DB | QA | Dependency | Complexity | Acceptance Criteria |
|---|---|---|---|---|---|---|---|---|---|---|
| P0 | P0-01 | No backend exists anywhere accessible | Locate and restore the backend, or commission its rebuild against the contract in [06-api-traceability.md](06-api-traceability.md) | — | ✅ | ✅ | C | Unknown until located | Very High | **AC-001** |
| P0 | P0-02 | 5 Payments modals (Convert, Transfer, Add Supplier, Transfer Money wizard, Transfer to Account) have no working handlers, indistinguishable from real money-movement UI | Implement each against a real endpoint, or explicitly disable/remove the entry point until implemented | ✅ | ✅ | — | ✅ | P0-01 (to implement); none (to disable) | Medium (disable) / High (implement) | **AC-002** |
| P0 | P0-03 | `AccountPage.jsx:1679` fails open to admin permissions when no cached user exists | Default to least-privileged role; re-verify role server-side rather than trusting a stale/absent cache | ✅ | C | — | ✅ | None — fixable today | Low | **AC-003** |
| P0 | P0-04 | `useTripsStore` shows unconditional success toasts on save/publish/duplicate, and skips the delete API call for locally-created trips | Gate every success toast on the real awaited API result; remove the `TRP-`-prefix delete shortcut or make its meaning explicit to the user | ✅ | C | — | ✅ | None — fixable today (mockable API for testing) | Low-Medium | **AC-004** |
| P0 | P0-05 | Route guard (`ProtectedRoute.jsx`) trusts token presence only, bypassable via `localStorage` | Add client-side expiry validation as defense-in-depth; confirm real server-side enforcement exists once P0-01 lands | ✅ | C | — | ✅ | P0-01 for the server-side half | Low (client) / depends (server) | **AC-005** |

## P1 — Required before UAT/production

| Priority | Task ID | Problem | Required Fix | FE | BE | DB | QA | Dependency | Complexity | Acceptance Criteria |
|---|---|---|---|---|---|---|---|---|---|---|
| P1 | P1-01 | Zero automated test coverage | Stand up Vitest + React Testing Library; write regression tests for every confirmed defect in [13-defect-register.md](13-defect-register.md), starting with P0 items | ✅ | — | — | ✅ | None | Medium | **AC-006** |
| P1 | P1-02 | No visible distinction between "no data" and "backend unreachable" across most screens | Introduce a consistent loading/empty/error state pattern; apply to Dashboard, Library, Itineraries, Content at minimum | ✅ | — | — | ✅ | P0-01 to fully verify, but the pattern itself can be built now | Medium | **AC-007** |
| P1 | P1-03 | Network/Send-Message and Add-to-Supplier-List actions are fake (toast-only) | Implement real endpoints or remove the UI affordance | ✅ | ✅ | — | ✅ | P0-01 | Low-Medium | **AC-008** |
| P1 | P1-04 | Smart Import "Create Itinerary" button has no handler | Implement the import pipeline or remove the entry point | ✅ | ✅ | — | ✅ | P0-01 | Medium | **AC-009** |
| P1 | P1-05 | Payout/wire account data persisted only in `localStorage` | Move to real backend persistence | ✅ | ✅ | ✅ | ✅ | P0-01 | Low-Medium | **AC-010** |
| P1 | P1-06 | Stale backend `.env` with potentially live third-party credentials sitting in a backend-less frontend repo | Remove the file from this repo; rotate any credential confirmed to have been live | — | C | — | — | ASSUMP-05 confirmation | Low | **AC-011** |
| P1 | P1-07 | No "Forgot password?" entry point on the real login screen | Add the link + route on `LoginPage.jsx` | ✅ | C | — | ✅ | None (client), P0-01 (to actually complete a reset) | Low | **AC-012** |

## P2 — Important

| Priority | Task ID | Problem | Required Fix | Complexity |
|---|---|---|---|---|
| P2 | P2-01 | Decide the fate of the ~50 orphaned pages (public site) | Product decision, then either delete or re-integrate (with BUG-16/17 fixed first if re-integrating) | Low (delete) / High (re-integrate) |
| P2 | P2-02 | Decide the fate of `src/features/my-trips/index.jsx` and the 7 orphaned Brevo `*Tab.jsx` components | Product/tech-lead decision, then route or delete | Low |
| P2 | P2-03 | Bundle is a single 1.85 MB/397 KB gzip chunk, no code-splitting | Introduce `React.lazy()` per route | Low-Medium |
| P2 | P2-04 | No linting/formatting configured | Add ESLint + Prettier | Low |
| P2 | P2-05 | No CI/CD | Add a GitHub Actions workflow running build (then tests, once P1-01 lands) | Low |
| P2 | P2-06 | Inconsistent `alert()`/`window.confirm()` usage instead of the app's toast system | Standardize on the existing toast component | Medium (touches ~15 files) |
| P2 | P2-07 | No production error reporting | Integrate an error-reporting SDK | Low-Medium |
| P2 | P2-08 | `ItinerariesPage.jsx`/`LibraryPage.jsx` near-duplication | Extract shared logic once confirmed identical | Medium |
| P2 | P2-09 | Accessibility not assessed | Commission a dedicated accessibility pass | Unknown |

## P3 — Improvement

| Priority | Task ID | Problem | Required Fix |
|---|---|---|---|
| P3 | P3-01 | `dist/` build output tracked in git | `git rm -r --cached dist/` (coordinate with team — repo-history-affecting) |
| P3 | P3-02 | Broken root-level DB scripts (`query_enum.py`, `update_status.py`) | Remove, or relocate with the restored backend under real migration tooling |
| P3 | P3-03 | Dead `siteStatsApi` import in `CRMPage.jsx` | Remove, or finish the feature it implies |
| P3 | P3-04 | Malformed/misspelled routes in `App.jsx` | Clean up once confirmed unused |
| P3 | P3-05 | README describes a different, stale application | Rewrite README to match the actual admin-portal architecture, including the 3-frontend/1-backend system context |

## Acceptance criteria (P0/P1 items)

**AC-001** (P0-01)
Given the admin portal frontend as it exists in this repository
When `VITE_API_BASE_URL` points at a real, running backend implementing the contract in [06-api-traceability.md](06-api-traceability.md)
Then a user can log in, and at least one full CRUD flow (e.g., create → view → edit → delete a supplier) completes and persists across a page refresh.

**AC-002** (P0-02)
Given the Payments screen
When a staff member opens the Convert, Transfer, Add Supplier, Transfer Money, or Transfer to Account modal
Then either the action completes against a real backend call and is confirmed only on success, or the control is visibly disabled/removed with no implication that a transfer, conversion, or supplier creation occurred.

**AC-003** (P0-03)
Given a session where no user object is cached in `localStorage`
When that session attempts to access a `CATEGORY_ROLES`-gated Account category
Then access must be denied by default, not granted.

**AC-004** (P0-04)
Given a trip save, publish, or duplicate action
When the underlying API call fails or rejects
Then no success toast is shown, and a real error is surfaced to the user.
And given a trip deletion for a locally-created trip
When the deletion completes
Then the UI must not claim a server-side deletion occurred unless one was attempted and confirmed.

**AC-005** (P0-05)
Given a token stored in `localStorage` that is expired or otherwise invalid
When `ProtectedRoute` evaluates it
Then the user is redirected to login, not granted access to the protected route.

**AC-006** (P1-01)
Given the remediation of any P0 item above
When the fix is merged
Then at least one automated test exists that would fail on the original defect and passes after the fix.

**AC-007** (P1-02)
Given any screen that fetches data from the backend
When that fetch fails (network error, 500, timeout)
Then the screen shows a visibly distinct error state, not the same empty-state UI shown when there is genuinely no data.

Continue to: [00-executive-summary.md](00-executive-summary.md) · [19-final-audit-report.md](19-final-audit-report.md)
