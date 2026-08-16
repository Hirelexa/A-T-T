# 10 — Test Strategy

## Current state (observed fact)

This repository has **zero automated test tooling**: no `vitest`/`jest`/`@testing-library/*`/`mocha`/`playwright`/`cypress` in `package.json`, no `*.test.*`/`*.spec.*` files anywhere, no CI to run tests even if they existed. `package.json`'s `scripts` block contains only `dev`, `build`, `preview`. This strategy therefore describes the testing program that **should** exist, calibrated to what this specific app needs, not a description of anything currently running.

## Strategy by test type

### Functional Testing
Priority: every screen listed in [04-frontend-audit.md](04-frontend-audit.md) with a BROKEN or FAKE UI classification, once a backend is available. Until then, functional testing is limited to verifying frontend behavior against a mocked/stubbed API (see "What can be tested today" below).

### UI Testing
Component-level tests (React Testing Library recommended, matching the existing React 18 + Vite stack with minimal new tooling) for: `ProtectedRoute` (auth gating logic), `AccountPage` category permission logic (to catch regressions of the fail-open bug), `PaymentsPage` modals (to lock in real handlers once implemented), `useTripsStore` (to lock in correct success/failure toast behavior once fixed).

### API Testing
Cannot be executed against this repo (no backend). Once backend access exists, contract tests should verify every endpoint inventoried in [06-api-traceability.md](06-api-traceability.md) against the frontend's actual request/response assumptions — this inventory doubles as the starting test plan.

### Integration Testing
End-to-end flows spanning frontend → API → DB, once available: FLOW-01 through FLOW-07 in [06-api-traceability.md](06-api-traceability.md) are the highest-value starting set.

### Database Testing
Not executable — no schema is present in this repo ([08-database-audit.md](08-database-audit.md)).

### Authentication Testing
See [09-security-auth-audit.md](09-security-auth-audit.md) — priority: confirm server-side token validation and role enforcement exist and cannot be bypassed by client-side tampering (SEC-01, SEC-02), and regression-test the `AccountPage.jsx:1679` fail-open default (SEC-03/BUG-01).

### Authorization Testing
Verify every mutating endpoint in [06-api-traceability.md](06-api-traceability.md) independently rejects requests from a token lacking the required role — this cannot be inferred from frontend code and must be tested against the real backend directly (e.g., via direct API calls bypassing the UI), not just through the UI.

### Negative Testing
Invalid credentials, expired/tampered tokens, malformed payloads, duplicate entity creation (e.g., duplicate supplier/guide/user), oversized file uploads.

### Boundary Testing
Empty lists/zero-state rendering (already observable today, see [12-test-execution-report.md](12-test-execution-report.md)), very long text fields in CMS/CRM notes, large CSV export data volumes, pagination edges in Contacts/Reports lists.

### Error Handling
Every network-dependent screen should be tested with a simulated backend outage and a simulated slow/timeout response, checking that a real, visible error state renders — this is a known current gap ([04-frontend-audit.md](04-frontend-audit.md) cross-cutting notes) and should be a named acceptance criterion in the remediation, not just a test.

### Regression Testing
Once tests exist at all, regression coverage should specifically pin: the `AccountPage` fail-open bug, the `useTripsStore` unconditional-success-toast bug, and the five non-functional Payments modals (FAKE-01 through FAKE-05) — these are the highest-severity confirmed defects and the easiest to silently reintroduce.

### Smoke Testing
A minimal "does the app boot and can an authenticated user reach `/dashboard`" check should run on every deploy, once CI exists.

### End-to-End Testing
Recommend Playwright (works well with Vite) for: login → dashboard, create-and-verify-persisted-itinerary, process a real Stripe payment in test mode, send a real Brevo campaign in a sandbox account.

### Security-Oriented Testing
Priority items directly derived from this audit: (1) confirm `ProtectedRoute`-guarded pages actually reject an invalid/expired token server-side even if the client believes it's authenticated; (2) confirm role-gated actions (Users Admin CRUD, Account Payment Settings) are independently enforced server-side; (3) confirm the deleted-backend credentials in `backend/.env` have been rotated if they were ever live, since that file's continued presence in a now-backend-less repo has no functional purpose (see [09-security-auth-audit.md](09-security-auth-audit.md) SEC-08).

### Accessibility Testing
Not executed in this audit (outside the scope of the research passes run). One specific pattern flagged for follow-up: `alert()`/`window.confirm()` are used for ~39 error/success/confirmation flows across ~15 files, including payment-adjacent flows — these are known accessibility and UX anti-patterns and should be replaced with the toast/modal system already used elsewhere in the app.

### Responsive / Cross-Browser Testing
Not executed in this audit — no evidence either way was gathered; flagged as **CANNOT VERIFY**, not assumed working or broken.

### Performance Testing
One concrete, executed data point exists: `npm run build` succeeds but emits a single 1.85 MB (397 KB gzip) JS bundle with Vite's own built-in warning about chunks over 500 KB, and zero dynamic `import()` usage was found anywhere in `src/`. See [17-production-readiness.md](17-production-readiness.md).

## What can actually be tested today, without a backend

A meaningful subset of this audit's findings are **backend-independent frontend defects** that can and should be covered by tests immediately, without waiting for backend access:
1. `AccountPage.jsx` permission-gating logic (pure function of `user`/`role` input — no network needed).
2. `ProtectedRoute.jsx` token-presence logic.
3. `useTripsStore.js` toast-firing logic (can be tested by mocking `tripsApi` to reject and asserting no success toast fires).
4. Every FAKE UI item in [07-fake-ui-register.md](07-fake-ui-register.md) — these are testable today as "button X does nothing" regression tests, and should be written *before* the fix, so the test currently fails, proving the defect, then passes once fixed.
5. `npm run build` itself, as a CI smoke check, given it currently has no CI at all.

This is the fastest path to a non-zero test count and should not wait on backend restoration.
