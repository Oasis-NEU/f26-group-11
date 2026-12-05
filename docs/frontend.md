# KhouryConnect frontend

The `frontend` branch starts from `main` after the comments/professors merge (PR #9).
It uses the existing Next.js App Router, React, and Supabase dependencies.

Next.js and its ESLint config are pinned to the compatible `16.4.6` patch.
The original `16.4.3` build was blocked by its security advisory check; this
patch includes the fixes described in the [maintainer advisory](https://github.com/vercel/next.js/security/advisories/GHSA-pc58-hwjq-p385).
`npm audit --omit=dev` reports no production dependency vulnerabilities at verification.
Development-tool advisories remain outside this frontend change.

## Run

```powershell
npm ci
Copy-Item .env.example .env.local
# Set the Supabase project URL and publishable key in .env.local.
npm run dev
```

Open `http://localhost:3000`. The server forwards `/api/backend/*` to
`API_BASE_URL`, defaulting to `http://127.0.0.1:8000/api/v1`. Run FastAPI
separately. Its current configuration requires `DATABASE_URL` and `SUPABASE_URL`
in `api/.env`, uses asyncpg/SQLAlchemy, and loads `.env` rather than `.env.db`.
Set `DATABASE_SSL=false` only for a local database without TLS. The older API
README describes a previous backend implementation; use `api/pyproject.toml`:

```powershell
Set-Location api
uv sync --frozen
uv run uvicorn app.main:app --reload --port 8000
```

Apply all three SQL migrations before using posts or votes, including
`20261101020000_post_vote_values_and_edits.sql`. API and frontend must point to
the same Supabase project. The API requires ES256 Supabase access tokens and a
`@northeastern.edu` email. It accesses PostgreSQL directly, so browser table RLS
does not replace its route ownership and membership checks.

Supabase email/password sign-in, signup, sign-out, confirmation callbacks, and
password recovery are wired to the existing typed browser client. Configure
Supabase Auth's Site URL and redirect allowlist for your origin, including
`http://localhost:3000/auth/callback` and the callback with
`?next=/auth/reset`. Add the corresponding production URLs when deploying.
Password recovery and signup depend on the project's email delivery settings.
Only publishable keys belong in `NEXT_PUBLIC_*` settings. The server bridge
forwards the bearer token, not browser cookies or database credentials.

## Feature map

| Screen                 | Backend integration                                                                                              |
| ---------------------- | ---------------------------------------------------------------------------------------------------------------- |
| `/`                    | Public communities and professors; client-side search, subject filters, sorting                                  |
| `/my-courses`          | Signed-in user's joined communities                                                                              |
| `/courses/[slug]`      | Course details, professor list, join/leave, timestamp-paginated feed, post creation                              |
| `/posts/[id]`          | Single post, author-only edit/delete, vote/change/remove vote, threaded replies, author-only comment edit/delete |
| `/profile`             | Read/update allowed profile fields, sign out                                                                     |
| `/auth`, `/auth/reset` | Supabase account and password flows                                                                              |

Professor selection/enrollment is not in the backend contract, so the UI lists
professors without promising a saved selection. HTTPS avatar URLs are displayed
for the current user, with initials as the fallback if an image cannot load.
Post feeds use the backend's timestamp cursor and inherit its documented
limitation for posts with identical timestamps at a page boundary.

The UI includes loading, empty, unavailable, validation, signed-out, and
nonmember states; destructive actions use accessible native confirmation dialogs.
Navigation collapses to a mobile drawer; modal focus is contained by native
`dialog`. Reduced-motion preferences are respected.

## Interactive demo

Use **Explore the demo** on the sign-in page, or open `/?demo=1`. Sample courses,
professors, discussions, and a fictional student are explicitly marked as demo
content. Membership, profile, post, vote, and comment changes are stored only in
the browser. Demo requests never contact FastAPI or write to Supabase. Live API
errors are shown as errors and never silently replaced with sample records.
**Exit demo** returns to the real workspace. Clearing this site's local storage
resets the sample data.

## Verification

```powershell
npm run test:frontend
npx tsc --noEmit
npm run build
```

Frontend tests cover membership and authorship rules, vote replacement/removal,
thread deletion, cross-post reply rejection, local state round trips, pagination,
bearer forwarding, 204 responses, and readable API failures. They use isolated
objects and mocked HTTP, with no hosted writes. Live signup and recovery should
be verified with an authorized test account and configured email delivery.
