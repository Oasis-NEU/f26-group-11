# Course catalog frontend

This frontend increment includes the approved **Find courses** (`/`) and
**My courses** (`/my-courses`) screens. It includes the shared responsive
layout, search, subject filtering, sorting, professor lists, and join/leave
controls that those screens need.

## Run

```powershell
npm ci
Copy-Item .env.example .env.local
# Set the Supabase URL and publishable key for live data.
npm run dev -- --hostname localhost
```

Open `http://localhost:3000/?demo=1` to explore sample courses. The demo stores
course memberships in this browser only; it never writes to hosted data.
**Exit demo** returns to live mode. Sample records are never substituted for
live errors.

For live data, run FastAPI separately and set server-only `API_BASE_URL` in
`.env.local` (default: `http://127.0.0.1:8000/api/v1`). The browser calls a
same-origin bridge that forwards the current Supabase access token. Account screens now provide Supabase email/password sign-in, signup, sign-out,
email confirmation callbacks, and password recovery. Signed-out visitors can browse public courses or explore
the demo. Joining and leaving in live mode requires a signed-in session.

The bridge is limited to community and professor reads, the current user's
profile/memberships, and membership changes. Course discussion, post/reply
editors remain separate local work and
are not part of this increment. Community navigation is deferred until
those screens are approved. No backend or database files are changed.

Next.js and its ESLint configuration are pinned to the compatible `16.4.6`
patch, including the previously identified framework security fixes.

## Check

```powershell
npm run test:frontend
npm run build
```

## Accounts

`/auth` contains sign-in, signup, and recovery email forms; `/auth/reset`
contains the new-password form. Configure Supabase Auth’s Site URL and redirect
allowlist for `/auth/callback` and `/auth/callback?next=/auth/reset` on the app
origin. Signup and recovery email delivery depend on the hosted Auth settings.
The backend requires a verified access token with a Northeastern email address.

## Profile

`/profile` lets a signed-in student edit their name, display name, year, major,
minor, bio, and HTTPS avatar URL. The demo persists these changes locally.
Identity and email fields cannot be edited through the profile API.
