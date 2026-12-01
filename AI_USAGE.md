# AI usage

## Tools

- **Claude Code** (Anthropic, Claude Opus model) on Windows 11, run as a scripted
  workflow of several agents. Commits written with it carry a
  `Co-Authored-By: Claude` trailer.
- The libraries listed in `package.json` and the API's `requirements.txt` are
  third-party open-source packages, used as published.

## How the work was split

1. **Contract first.** A shared spec (`SPEC.md`, kept outside the repositories) fixed
   the domain rules, data model, endpoint shapes, error codes, seed behaviour and the
   UI's `data-testid` hooks. A short UI design brief set the visual direction. The API
   and the UI were then built against the same document.
2. **Build.** One agent built the Django/DRF API and its test suite. Another built the
   React UI and the Playwright suite. Both worked in small commits.
3. **Integration.** An agent ran the whole stack locally, in the same way the brief
   says the evaluator will:
   - fresh SQLite file from `SQLITE_PATH`, then `migrate`, then `seed_demo` run twice to
     prove it is idempotent;
   - `runserver --noreload` for the API and `npm start` for the UI;
   - the full Playwright suite and the API tests.
4. **Review, then fixes.** A separate review pass read both repositories against the
   brief and listed findings. Each finding was reproduced before it was fixed (details
   below).

## How outputs were checked

- **Automated tests.** The API has 58 Django tests and the UI has 19 Playwright tests;
  both suites were re-run after every fix. Before the review fixes, the suite (then 17
  tests) passed four times in a row on two databases, one of them freshly seeded with
  the Vite cache cleared. It leaves occupancy as it found it.
- **Manual role checks with curl.** Every role was tried against the API:
  - anonymous requests get 401;
  - an auditor gets 403 on load, unload and user management;
  - a technician gets 403 on the dashboard and users;
  - unloading A1 gives 400, and a wrong password gives the generic 400 message.
- **Startup check.** The API was restarted with a CORS origin ending in `/` (what
  `{ui_url}` could expand to), and a CORS preflight from the UI origin returned 200.

## Corrections made after checking

Each of these was found by running or reviewing the code, then fixed with a test
where one was practical.

- **CORS origin with a trailing slash stopped the API from starting.**
  - Cause: `evaluation.json` sets `CORS_ALLOWED_ORIGINS` to `{ui_url}`. A value
    ending in `/` failed django-cors-headers' system check.
  - Fix: origins are now normalised in settings. Unit tests were added.
- **Concurrent writes on SQLite returned HTTP 500.**
  - Cause: SQLite ignores `select_for_update()`, and Django opens transactions as
    `DEFERRED`. Two simultaneous loads both took read locks, so one INSERT failed with
    "database is locked". This was reproduced with two threads and a barrier.
  - Fix: SQLite transactions now use `IMMEDIATE` mode with a busy timeout. A
    threaded regression test fails without the setting and passes with it.
- **A demoted admin kept Django admin access.**
  - Cause: role changes did not update `is_staff`/`is_superuser`, so a demoted admin
    could still use `/admin/`. From there it could write pallets that skipped the A1
    rule and the audit trail.
  - Fix: the staff flags are now derived from `role`. The admin site is read-only for
    users, locations, pallets and movements. Tests were added.
- **A page reload during an API cold start logged the user out.**
  - Cause: any failure of the session check cleared the saved token.
  - Fix: only a 401 clears it now. Other failures show a Retry button. A Playwright
    test simulates the network failure.
- **The history chart's date labels overlapped at 375px.**
  - How it was confirmed: a new Playwright check measured the overlap and failed.
  - Fix: on phones the axis shows weekdays only, and the check now passes.
- **Hosting fallback and documentation were missing.**
  - Added a static-host fallback for client-side routes (`public/_redirects`,
    `vercel.json`).
  - Moved this documentation set into the UI repository root.

## Remaining uncertainty

- **Concurrency on PostgreSQL.** The concurrency fix is tested on SQLite only. On
  PostgreSQL the protection comes from `select_for_update()` plus the unique
  constraints, which no automated test exercises.
- **Hosted deployment.** The Playwright suite runs against the local stack only. The
  hosted deployment (Vercel UI and PythonAnywhere API) was checked by hand: the health
  check, a direct visit to `/login`, and signing in.
- **Browser coverage.** The UI was tested only in Chromium, as the brief requires.
  Other browsers are untested.
