# 15 — RACI Matrix (Remediation & Delivery)

Roles adapted to what's evidenced in this repo's git history (a small team shipping via PR merges, e.g. "NagaSaiAkarsh" authoring the backend-removal commit) plus the standard roles the audit brief requests. R = Responsible, A = Accountable, C = Consulted, I = Informed.

| Activity | Product Owner | Business Analyst | Frontend Eng | Backend Eng | QA Eng | DevOps | Security Eng | Tech Lead |
|---|---|---|---|---|---|---|---|---|
| Locate/restore backend service (GAP-01) | A | I | I | R | I | C | I | C |
| Decide fate of orphaned public-site pages (GAP-06) | A | R | C | I | I | I | I | C |
| Fix fail-open permission bug (BUG-01) | I | I | R | I | C | I | A | C |
| Fix bypassable route guard (BUG-02) | I | I | R | C | C | I | A | C |
| Fix Payments fake-modal defects (BUG-05–09) | A | C | R | C | R | I | I | C |
| Fix `useTripsStore` false-success toasts (BUG-03/04) | C | I | R | C | R | I | I | A |
| Stand up test framework + first regression tests (GAP-03) | I | I | R | I | R/A | I | I | C |
| Stand up CI/CD (GAP-04) | I | I | C | C | C | R/A | I | C |
| Add linting (GAP-05) | I | I | R | I | C | I | I | A |
| Rotate/remove stale backend secrets (BUG-23) | I | I | I | C | I | C | R/A | C |
| Requirements clarification workshop (open questions in [02](02-requirements-specification.md) §12) | A | R | C | C | C | I | I | C |
| Backend authorization audit (once backend located) | I | I | I | R | C | I | A | C |
| Bundle/code-splitting fix (GAP-14) | I | I | R/A | I | C | I | I | C |
| Accessibility audit (GAP-15) | C | I | R | I | C | I | I | A |
| Cross-browser/responsive testing (GAP-16) | I | I | C | I | R/A | I | I | C |
| Production readiness sign-off | A | C | C | C | R | R | C | A |

Note: this repository shows no dedicated Product Owner/BA/Security Engineer/DevOps role evidenced in commit history — actual role assignment should be confirmed with the team; this matrix is a template calibrated to the findings, not a claim about who currently holds these titles.
