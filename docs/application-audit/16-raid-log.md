# 16 — RAID Log

## Risks

| ID | Risk | Probability | Impact | Severity | Mitigation | Owner |
|---|---|---|---|---|---|---|
| RISK-01 | The deleted backend cannot be located/restored, forcing a full rebuild | Medium (unknown until searched for outside this machine — e.g., a teammate's local copy, a deployment server, a separate cloud repo) | Very High — most of this application is unusable without it | **High** | Ask the team directly (starting with the commit author) where the backend currently lives or whether it was intentionally retired; check deployment platforms (the app was clearly deployed at some point, per `backend/.env`'s `APP_ENV`/sandbox config) for a running instance whose source might be recoverable | Backend Eng / Tech Lead |
| RISK-02 | The fail-open permission bug (BUG-01) or bypassable route guard (BUG-02) is exploited before a backend with real server-side enforcement exists | Low today (no live deployment with real data, per available evidence) but rises sharply the moment a backend is restored, if these frontend bugs aren't fixed first | High — could expose Payment Settings, user data, or admin actions to an unauthorized session | **High** | Fix BUG-01/BUG-02 as part of the same effort that restores the backend, not after | Frontend Eng / Security Eng |
| RISK-03 | The five non-functional Payments modals (BUG-05–09) are mistaken for working features and relied upon operationally once "the app works again" | Medium — they are visually indistinguishable from the working Stripe/PayPal flows on the same page | High — real money-movement decisions could be made assuming a transfer/conversion happened when it didn't | **High** | Fix or clearly disable these specific modals before any staff training/rollout, independent of backend restoration timing | Frontend Eng / Product Owner |
| RISK-04 | Continuing to build new features on top of `ItinerariesPage.jsx`/`LibraryPage.jsx` duplication increases future maintenance cost | Medium | Medium | **Medium** | Consolidate before further feature work lands on either file | Tech Lead |
| RISK-05 | Zero test coverage means any of the above fixes could regress silently | High (no safety net exists at all today) | Medium-High, compounding over time | **High** | Stand up GAP-03 (test framework) in parallel with, not after, the defect fixes | QA Eng |
| RISK-06 | The orphaned 50-page public site represents either wasted sunk cost (if abandoned) or a stalled launch (if still intended) — the longer it sits undecided, the more it drifts from the live design system in `ItineraryEditor.jsx`/current components | Medium | Low-Medium | **Low-Medium** | Get an explicit product decision (GAP-06) rather than letting it age further | Product Owner |
| RISK-07 | Stale credentials in `backend/.env` (Stripe/PayPal/Brevo/OpenAI/DB/Redis) may still be live and are sitting in a repo that no longer has code to use them safely | Unknown — could not be verified whether these are sandbox-only or production values | Medium-High if any are production-live | **Medium** | Rotate any credential in this file that was ever used in a real environment, and remove the file from this repo regardless | Security Eng |

## Assumptions

| ID | Assumption | Validation Needed | Owner | Status |
|---|---|---|---|---|
| ASSUMP-01 | The deleted backend's API contract still matches what the current frontend client code expects | Compare against the real backend's actual routes once located | Backend Eng | Open |
| ASSUMP-02 | "Manager" is a real, distinct server-side role, not just a frontend permission-map entry with no backend counterpart | Confirm against backend role definitions once available | Backend Eng | Open |
| ASSUMP-03 | The three-frontend architecture (admin :5175 / trips :5173 / tours :5174) described in `vite.config.js` comments is current, not stale | Confirm with the team; locate the other two frontends | Tech Lead | Open |
| ASSUMP-04 | The orphaned "public site" page tree was intentionally superseded by the admin-portal focus, not accidentally left behind | Confirm with Product Owner | Product Owner | Open |
| ASSUMP-05 | `backend/.env`'s `PAYPAL_MODE=sandbox` reflects the current/last-known intended environment, i.e., this was never live in production with real payments | Confirm with whoever managed the deleted backend's deployment | Security Eng | Open |

## Issues

| ID | Issue | Impact | Priority | Owner | Resolution |
|---|---|---|---|---|---|
| ISSUE-01 | No backend exists anywhere accessible to this audit | Blocks verification of ~90% of functional requirements | P0 | Backend Eng / Tech Lead | Open — see [18-remediation-backlog.md](18-remediation-backlog.md) P0-01 |
| ISSUE-02 | Zero automated test coverage | Every fix ships without a regression safety net | P0/P1 | QA Eng | Open — see [18-remediation-backlog.md](18-remediation-backlog.md) P1-01 |
| ISSUE-03 | Five Payments modals are non-functional and visually indistinguishable from working ones | Business-integrity/trust risk if relied upon | P0 | Frontend Eng | Open — see [18-remediation-backlog.md](18-remediation-backlog.md) P0-02 |
| ISSUE-04 | Fail-open permission default | Security exposure once real data/backend exists | P0 | Frontend Eng / Security Eng | Open — see [18-remediation-backlog.md](18-remediation-backlog.md) P0-03 |

## Dependencies

| ID | Dependency | Required For | Owner | Status | Risk |
|---|---|---|---|---|---|
| DEP-01 | Backend service restored or rebuilt | Nearly every functional requirement's true verification | Backend Eng | **Blocking, unresolved** | High (RISK-01) |
| DEP-02 | Product decision on the orphaned public site | GAP-06 remediation scope | Product Owner | **Blocking that specific decision only** | Low-Medium (RISK-06) |
| DEP-03 | Test framework stood up | Any regression-safe remediation of the defect register | QA Eng | Not started, but unblocked — can begin immediately | High if skipped (RISK-05) |
| DEP-04 | Confirmation of live vs. sandbox status of third-party credentials | Whether BUG-23/SEC-08 is urgent-rotate or routine-cleanup | Security Eng | Not started | Medium (RISK-07) |

Continue to: [17-production-readiness.md](17-production-readiness.md) · [18-remediation-backlog.md](18-remediation-backlog.md)
