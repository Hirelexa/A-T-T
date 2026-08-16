# 17 — Production Readiness

| Area | Assessment | Status | Evidence |
|---|---|---|---|
| Build | Succeeds cleanly | **READY** | `npm run build` executed, PASS, 2.26s ([12-test-execution-report.md](12-test-execution-report.md) RUN-01) |
| Deployment config | Present, consistent with a Vite SPA | **READY** | `vercel.json` — static build, SPA rewrite |
| Configuration | Frontend reads one env var (`VITE_API_BASE_URL`) with a hardcoded `localhost` fallback baked into 3 separate files | **PARTIAL** | `src/lib/api.js:1`, `src/lib/brevoApi.js:4`, `src/lib/realtime.js:5` each independently hardcode the same fallback — should be a single shared constant, and the fallback itself should probably not be `localhost:8000` in a production build |
| Secrets | A stale backend `.env` sits in the repo with no code left to consume it | **NOT READY** | `backend/.env` — see BUG-23; should be removed and any live credentials rotated |
| Database migrations | N/A — no database access in this repo | **UNKNOWN** | [08-database-audit.md](08-database-audit.md) |
| Logging | Only `console.*` calls (72 occurrences) and `alert()` (39 occurrences); no structured logging or log aggregation | **NOT READY** | Global grep sweep results |
| Monitoring | None found | **NOT READY** | No monitoring config/SDK found anywhere in `src/` or root config files |
| Error reporting | None found (no Sentry or equivalent) | **NOT READY** | Global grep sweep results; GAP-13 |
| Authentication | Real client implementation exists; server-side enforcement unverifiable | **NOT READY** | [09-security-auth-audit.md](09-security-auth-audit.md) |
| Authorization | Client-only gates, one confirmed fail-open bug (BUG-01) | **NOT READY** | [09-security-auth-audit.md](09-security-auth-audit.md), [13-defect-register.md](13-defect-register.md) |
| Data integrity | Confirmed false-success UX in trip save/publish/delete (BUG-03/04) and 5 non-functional Payments modals (BUG-05–09) | **NOT READY** | [13-defect-register.md](13-defect-register.md) |
| Backup/recovery | N/A — no database access in this repo | **UNKNOWN** | — |
| Rate limiting | N/A to a static frontend; backend-side status **CANNOT VERIFY** | **UNKNOWN** | — |
| Security headers | Not configurable from a static Vercel SPA deploy without explicit `vercel.json` header rules, and none are present | **NOT READY** | `vercel.json` (no `headers` block) |
| CORS | Referenced in `vite.config.js` comments as a backend-side concern; cannot verify | **UNKNOWN** | `vite.config.js:1-9` |
| Input validation | Present in some forms (controlled inputs with basic required-field patterns), but not systematically verified across the app, and several fake-UI forms have no validation because they have no handler at all | **PARTIAL** | [04-frontend-audit.md](04-frontend-audit.md) |
| Dependency vulnerabilities | Not scanned as part of this audit (no `npm audit` run — out of scope for a code-reading audit, and would need to be re-run close to any real release rather than reported stale here) | **NOT EXECUTED** | — |
| Performance | Build succeeds but produces a single 1.85 MB (397 KB gzip) chunk with no code-splitting, flagged by Vite's own build output | **PARTIAL** | RUN-01 output; GAP-14 |
| Scalability | Entirely dependent on the (absent) backend; no evidence available either way from this repo | **UNKNOWN** | — |
| Tests | Zero automated test coverage of any kind | **NOT READY** | [12-test-execution-report.md](12-test-execution-report.md) |
| CI/CD | None configured | **NOT READY** | GAP-04 |

## Overall

**NOT READY.** Of the 20 areas assessed, 3 are READY, 4 are PARTIAL, 8 are explicitly NOT READY, and 5 are UNKNOWN/CANNOT VERIFY (mostly backend/database-dependent areas this audit had no access to evaluate). No single area assessment here should be read in isolation — the NOT READY items in Authentication, Authorization, and Data Integrity are the ones that matter most for a go/no-go decision, because they represent real security and business-integrity exposure independent of whether the backend gets restored. See [00-executive-summary.md](00-executive-summary.md) for the overall release recommendation.
