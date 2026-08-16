# 05 — Backend Audit

## Observed fact

There is no backend source code anywhere in scope for this audit.

- `backend/` in this repo contains exactly two things: `.env` (secrets for a now-deleted service) and `venv/` (a Python virtual environment directory, itself gitignored). No `.py` files, no `app/` package, nothing executable.
- `git log --oneline --all -- backend/` shows the backend existed and was deleted in commit `0df2a8d` ("removed backend in we travel", 2026-07-17, author NagaSaiAkarsh), which is an ancestor of the current `main` HEAD.
- `git show --stat 0df2a8d` shows the deleted tree included `backend/app/app.py`, `crud.py`, `config.py`, `db_config.py`, integrations for Stripe/PayPal/Brevo/OpenAI/PDF, a `middleware/auth.py`, and routers under `backend/app/routers/v1/` for `auth`, `bookings`, `content`, `crm`, `guides`, `payments`, `portal`, `network`, `itinerary_docs`, `library_blocks`, `uploads`, `users`, `analytics`, `ai` — i.e., a reasonably complete FastAPI application matching the frontend's expected surface.
- Every other branch in this repository (`development`, `Feature_we_travel_changes`, `feature/missing`, `feature/check`, `feature/email_integration`, `content/lang`) was checked via `git ls-tree` and **none contain `backend/app/`** either.
- Two other, unrelated frontend repositories on this machine (`artchitectours-grid-journey`, `architectural-canvas`) were checked for backend code and neither contains any.
- Per explicit user decision during this audit, no attempt was made to reconstruct the deleted backend from git history for evaluation purposes — the repository is audited exactly as it stands.

## What this means for the rest of the audit

Every section of this report that would normally cover controller logic, service-layer business rules, request validation, transaction handling, database queries, authorization enforcement, or backend error handling reports **MISSING** with the same root cause: the code does not exist in any location available to this audit. This is not a defect in the traditional sense (nothing is "broken" in code that isn't there) — it is a **completeness gap that blocks verification of nearly every backend-dependent requirement** in [02-requirements-specification.md](02-requirements-specification.md) and [03-requirement-traceability-matrix.md](03-requirement-traceability-matrix.md).

## What can be inferred about the intended backend (inference, not fact)

The frontend's API client code (`src/lib/api.js`, `src/lib/brevoApi.js`) is real, consistent, and detailed enough to reconstruct the **shape** of the API contract the backend was meant to fulfill — see [06-api-traceability.md](06-api-traceability.md) for the full endpoint inventory derived this way. This is an inference from client-side evidence only: the actual request/response schemas, validation rules, and authorization logic on the server side cannot be confirmed to match what the frontend assumes, since none of that code is available.

`vite.config.js`'s comments additionally reference two named backend services — `ATAT_backend` and `we_travel_service` — with a CORS allow-list spanning three frontend ports (5173 trips, 5174 tours, 5175 this admin portal). Neither service was found on this machine under any name. **Open question for the team:** are these the same service under two names across different points in the project's history, or two distinct services? This audit could not determine that from available evidence.

## Recommendation

Before any further audit work on backend correctness, database integrity, or true authorization enforcement can proceed, the team needs to either (a) restore the backend service to a location this audit can access, or (b) provide a live/staging URL for the actual running backend so its behavior can be probed as a black box. Until then, every backend-dependent finding in this report should be read as "cannot verify, pending backend access" rather than "confirmed working" or "confirmed broken."
