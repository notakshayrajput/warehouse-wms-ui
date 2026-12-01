# Design

## Interpretation of the brief

A small warehouse management system for a 5×5 floor (columns A–E, rows 1–5). **A1 is the transfer point**; the other 24 cells are storage locations holding at most one pallet. A single shuttle moves pallets between A1 and storage instantly — there is no hardware, animation or battery simulation.

- **Load** = palletize at A1 and move the pallet to a chosen free storage location (one atomic operation).
- **Unload** = move a stored pallet back to A1; it immediately leaves warehouse stock (A1 is transient, no separate clear step).
- Three roles: **Admin** (everything), **Auditor** (read-only + dashboard), **Technician** (load/unload). Every authenticated user can see the map, pallet details and shuttle status.

## Architecture

```
React + TS (Vite, MUI, TanStack Query)  --HTTPS/JSON, Token auth-->  Django REST Framework  -->  SQLite (local and hosted on PythonAnywhere's persistent disk)
```

- **UI repo** (`warehouse-wms-ui`): pages (Login, Map, Pallets, Shuttle, Dashboard, Users), a typed API client, an auth context with role-guarded routes, and the Playwright suite.
- **API repo** (`warehouse-wms-api`): `accounts` (custom user with `role`, login/logout/me, admin user management) and `warehouse` (locations, pallets, movements, shuttle, dashboard, `seed_demo`). Business rules for load/unload live in `warehouse/services.py` and user rules in `accounts/services.py`, not in views.

### Data model

| Model | Purpose |
|---|---|
| `User` | Django `AbstractUser` + `role` (ADMIN / AUDITOR / TECHNICIAN). Deactivated rather than deleted. |
| `Location` | 25 fixed rows (`code`, `column`, `row`, `is_transfer_point`). |
| `Pallet` | One record **per stay in the warehouse**: number, barcode, product, quantity, `status` (IN_STOCK/UNLOADED), current `location` (null after unload), `stored_location`, loaded/unloaded timestamps and users. |
| `Movement` | Append-only audit log: LOAD/UNLOAD, pallet, location, user, time. |
| `Shuttle` | Identifier, status, battery %, stored in the DB (read-only in the UI). |

Database constraints (partial unique indexes on rows with `status = IN_STOCK`) guarantee: one pallet per location, and unique pallet number and barcode **among pallets currently in stock**. A pallet number/barcode may be reused after the pallet has left the warehouse — each load creates a new `Pallet` record, and history refers to the record id, so earlier movements stay unambiguous.

## Permissions

Enforced in the API with DRF permission classes; the UI hides controls and routes as a convenience, not as security.

| Capability | Admin | Auditor | Technician |
|---|---|---|---|
| Map, pallet details, pallets list, movements, shuttle | ✓ | ✓ | ✓ |
| Load / unload | ✓ | – (403) | ✓ |
| Dashboard (stats, 7-day history) | ✓ | ✓ | – (403) |
| User management | ✓ | – (403) | – (403) |

Authentication uses DRF tokens in an `Authorization: Token …` header. This avoids cross-site cookie/CSRF issues because the UI and API run on different origins. Trade-off: the token lives in `localStorage` (XSS exposure); acceptable for this exercise, documented as a limitation.

The Django admin (`/admin/`) is an inspection tool only:
- Django's `is_staff`/`is_superuser` flags are derived from `role` whenever a user is created, changed or seeded. Only ADMIN-role users can sign in there, and a demoted admin loses access at once.
- Users, locations, pallets and movements are read-only there. Every write goes through the API services, which enforce the A1 rule, the admin safeguards and the movement audit trail.

## Workflows and safeguards

**Load**: validated input (pallet number 1–32 `[A-Za-z0-9_-]`, barcode 4–64 `[A-Za-z0-9-]`, product 1–100 chars, quantity 1–100 000, destination must be a storage location). Inside a transaction the destination row is locked (`select_for_update`); if it is occupied → 409. Duplicate in-stock pallet number/barcode → 409. A `Movement` row is written in the same transaction.

**Concurrency**: what happens when two technicians race for the same cell depends on the database.
- **PostgreSQL:** the row lock serialises the two requests.
- **SQLite:** `SELECT … FOR UPDATE` is ignored, so transactions start in `IMMEDIATE` mode with a 20-second busy timeout. The second writer waits for the first to commit. It then sees the cell occupied and gets a normal 409, not a "database is locked" 500.
- **Both:** the partial unique constraints are the final safety net, and an `IntegrityError` from them is also returned as 409.

A threaded API test covers the SQLite case.

**Unload**: the location must be a storage location holding a pallet (otherwise 409 "empty"). The UI asks for confirmation because the action removes stock.

**Users**: admins create users, assign roles, reset passwords (12–128 chars, no whitespace), deactivate/reactivate. Deactivation and password reset revoke existing tokens. An admin cannot deactivate or demote themselves or the last active admin, so the system cannot be locked out.

**Live updates**: the map polls `/api/locations/` every 3 s and refreshes immediately after the user's own operation, so changes from other sessions appear within 5 s. Polling was chosen over WebSockets for simplicity and free-tier hosting compatibility.

**Errors**: the API returns 400 (validation), 401, 403, 404 or 409 (state conflict), with a `detail` message. The UI shows the message inline in the dialog and as a toast, then refetches so the map reflects the true state.

**Session restore**: on page load the UI checks the saved token with `GET /api/auth/me/`.
- A **401** clears the session and sends the user to the login page.
- **Any other failure** keeps the token and shows a Retry button. This covers being offline, a timeout, or a 5xx while a sleeping free-tier API starts up. Without this, a reload during a cold start would log the user out.

**Hosting**: the UI uses client-side routes. `public/_redirects` and `vercel.json` make the static host serve `index.html` for any path, so `/login` and refreshes work on a direct visit.

## Historical occupancy chart

For each of the last 7 calendar days (UTC), **occupied = number of pallets in stock at the end of that day** (for today: right now), computed from each pallet's `loaded_at`/`unloaded_at`. `free = 24 − occupied`. Load/unload counts per day come from `Movement`. Because history is derived from the same records as the map, today's bar always equals the live map and real operations change the chart immediately.

The chart is a stacked bar per day (occupied red + free green = 24). A table under it holds the same numbers as an accessible fallback. On phones the x-axis shows only the weekday so the labels do not overlap, and the tooltip still shows the full date.

`seed_demo` creates reproducible sample history (fixed random seed) of backdated loads and unloads over the previous 7 days, but **only when the pallet table is empty**, so rerunning setup never duplicates or destroys data. The sample dates are relative to the day the seed was run.

## Assumptions

- One warehouse, one shuttle, operations are instant and always succeed physically.
- Day boundaries are UTC.
- Shuttle status is display-only (brief: editing/simulation not required).
- "Remove user access" = deactivate (keeps audit history intact).

## Trade-offs and deferred work

- Polling instead of push; no optimistic UI.
- Token in localStorage; one token per user (logout signs out every session); no expiry policy.
- No pagination beyond simple limits (data is tiny: 24 locations).
- No pallet editing/moving between storage locations (not requested).
- Deferred: shuttle simulation, audit log UI filters, i18n, API rate limiting.
