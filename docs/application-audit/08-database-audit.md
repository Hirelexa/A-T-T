# 08 — Database Audit

## Observed fact

There is no database schema, ORM model, migration, or seed file anywhere in this repository. The deleted backend commit (`0df2a8d`) shows a `backend/app/db_config.py`, `models.py`, `schemas.py`, and `crud.py` existed at one point (per `git show --stat`), but per explicit user decision this audit does not reconstruct or evaluate deleted historical code — only the current repository state is in scope.

Two standalone root-level Python scripts remain in the repo despite the backend's removal: `query_enum.py` and `update_status.py`. Both `import` from `backend.app.db_config` (a module that no longer exists) and use `sqlalchemy` to connect directly to a Postgres database (`DATABASE_URL`) to inspect/mutate a `trips` table's `status`/`tripstatus` enum column directly, bypassing any application layer entirely. These scripts:
- **Confirm the intended production database is PostgreSQL** (one-line piece of real evidence: `SELECT enumlabel FROM pg_enum JOIN pg_type ...WHERE pg_type.typname = 'tripstatus'`).
- **Cannot currently run** — they import a module (`backend.app.db_config`) that was deleted in the same commit that removed the backend, so these two scripts are themselves now broken, orphaned maintenance tooling.
- Represent a **data-integrity practice smell** independent of the backend's current absence: direct SQL scripts that mutate production-shaped data (`UPDATE trips SET status = lower(status)`) outside of any application/migration framework, committed to a frontend repository, is a workflow that bypasses whatever validation the (missing) application layer would otherwise enforce.

## What can and cannot be assessed

| Area | Status | Note |
|---|---|---|
| Entity/table definitions | **MISSING** | No models present in this repo |
| Relationships / foreign keys | **CANNOT VERIFY** | No schema present |
| Migrations | **MISSING** | None present; `query_enum.py`/`update_status.py` suggest ad hoc manual schema/data edits were part of the historical workflow rather than versioned migrations — this is an inference from the scripts' existence, not confirmed |
| Indexes / constraints | **CANNOT VERIFY** | No schema present |
| Seed data | **MISSING** | None present |
| Soft deletes / audit fields / timestamps | **CANNOT VERIFY** | No schema present |

## Entity-to-feature mapping (inferred from the frontend's data shapes, not verified against any real schema)

Since no backend schema exists, the best available proxy for expected data entities is what the frontend API client and component state model. This is **inference**, built by reading field names referenced across `src/lib/api.js` call sites and the pages that consume them — not a verified database structure:

| Inferred entity | Evidence source | Consuming features |
|---|---|---|
| `trips` (with a `status`/`tripstatus` enum) | `query_enum.py`, `tripsApi.*`, `useTripsStore.js` | Catalogue, Create/Edit Trip, Manage Trip, Reports |
| `tours`, `destinations` | `toursApi.*` | Catalogue, Create Tour/Destination, Calendar |
| `bookings` | `bookingsApi.updateStatus`, `ManageTripPage` Bookings tab | Manage Trip |
| `users` (with a `role` field) | `usersApi.*`, `isAdmin()`, `AccountPage` category gating | Users Admin, Account, all role-gated UI |
| `contacts`, `opportunities`, `inquiries` | `crmApi.*`, `inquiriesApi.*` | CRM, Manage Trip (CRM tab), enquiry forms |
| `payments`, `payouts`, `payout_accounts`, `virtual_cards`, `discounts` | `paymentsApi.*` | Payments |
| `suppliers`, `supplier_services` | `suppliersApi.*` | Suppliers |
| `guides`, `guide_assignments` | `guidesApi.*` | Guides |
| `content_pages` / `content_sections` | `contentApi.*` | Content |
| `news`, `reviews`, `blog_posts` | respective APIs | CRM sub-pages |
| `itinerary_docs`, `library_blocks` | respective APIs | Itineraries, Library |
| `network_partners`, `network_posts`, `connections` | `networkApi.*` | Network |
| Brevo-side entities (contacts, lists, segments, campaigns, templates, forms, automations) | `brevoApi.js` | Brevo suite |

**No frontend entity was found without a corresponding API client function**, and no backend model can be checked for the reverse (models without frontend use) since no backend model exists. This symmetry check is therefore only half-completable.

## Client-side "persistence" that should be, but currently is not, database-backed

Confirmed via the global grep sweep ([04-frontend-audit.md](04-frontend-audit.md), [07-fake-ui-register.md](07-fake-ui-register.md)): `payments_wire_accounts`, `payments_payout_accounts`, and `payments_active_currencies` are persisted **only** in browser `localStorage`, not via any API call. This is real financial configuration data (payout accounts, wire transfer details) living only in one browser's local storage — it will not sync across devices, will not survive a cleared browser profile, and is not what the audit brief means by "server persistence" for data of this sensitivity.

## Recommendation

This section cannot be meaningfully completed until backend/database source is made available to this audit, per [05-backend-audit.md](05-backend-audit.md). The entity list above should be treated as a starting checklist for the team to confirm or correct against the real schema, not as a verified data model.
