# KhouryConnect FastAPI backend — build plan

## Context

KhouryConnect is a forum for Khoury students. Each course is a **community**, and each community lists its **professors** and **course offerings**. Students post in communities, vote on posts and comment in threads. The schema now lives in plain SQL migrations under `supabase/migrations/` and is deployed to Supabase Postgres 17. The old `api/` code (the fake, Supabase-REST and psycopg repositories) has been deleted. Only an empty skeleton is left (`api/app/{repositories,routers,schemas}/__init__.py`, an empty `api/tests/`, and an outdated `api/README.md`).

**Goal:** build a FastAPI service in `api/` that sits between Next.js and Postgres and owns all authorization. It uses SQLAlchemy 2.x (async) models that mirror the SQL, plus separate Pydantic v2 schemas. You'll write the code yourself, one build step at a time (below), with a guide for each step.

## Settled decisions (from earlier sessions and the codebase)

- **Schema is owned by SQL migrations.** No Alembic and no `Base.metadata.create_all`. Models mirror `supabase/migrations/20261101000000_create_khouryconnect.sql`, and any schema change becomes a new timestamped `.sql` file.
- **Async SQLAlchemy + asyncpg.** asyncpg is chosen partly because teammates run native Windows. Install `sqlalchemy[asyncio]`: SQLAlchemy 2.1 no longer pulls in `greenlet` automatically, and the current `.venv` doesn't have it.
- **Separate layers:** `models/` (ORM) → `repositories/` (query functions) → `routers/` (HTTP). `schemas/` holds the Pydantic `XCreate` / `XUpdate` / `XOut` classes, with `from_attributes=True`.
- **The DB connection uses the table owner (`postgres`).** Nine tables have RLS turned on but no policies, so only the owner can read or write them. FastAPI enforces every rule itself, and `DATABASE_URL` is a server-only secret.
- **Auth is Supabase Auth only.** Next.js sends the user's Supabase `access_token` as `Authorization: Bearer …`. FastAPI checks it locally against the project's JWKS with `pyjwt[crypto]` (`SUPABASE_JWKS_URL` is already in `.env.db`), checks `aud == "authenticated"`, and treats `sub` as `users.user_id`. The auth migration's trigger creates the profile row. For local development, the `X-Dev-User: <uuid>` header is honored only when `APP_ENV=dev` and `DEV_AUTH_ENABLED=true`.
- **Reference data is read-only through the API.** There is no global admin role, so communities, professors, community_profs and course_offerings are filled by SQL seed or import scripts, not endpoints.
- **`posts.community_id` is authoritative.** The API never writes `community_posts`, and v1 doesn't model it. `users.comments_schema_note` is never exposed.
- **Downvotes come from a new migration** (your choice). `post_votes.value` is +1 or −1, and score = `SUM(value)`. The same migration adds `posts.updated_at` so edited posts can show "edited".
- **Any signed-in user can post, comment and vote in any community** (your choice). `community_members` only drives "my communities" and personalization. It is never a permission check.
- **Integration tests run on a local Postgres 17** (your choice) with both migrations applied, rolled back after each test. Never point them at the hosted project.

## Step 0 — schema migration (before any Python)

Create a new file, `supabase/migrations/20261101020000_post_vote_values_and_edits.sql`. Never edit the applied ones.

```sql
ALTER TABLE public.post_votes
  ADD COLUMN value SMALLINT NOT NULL DEFAULT 1 CHECK (value IN (-1, 1));
ALTER TABLE public.posts
  ADD COLUMN updated_at TIMESTAMPTZ NOT NULL DEFAULT now();
CREATE TRIGGER posts_touch_updated_at BEFORE UPDATE ON public.posts
  FOR EACH ROW EXECUTE FUNCTION app_private.touch_updated_at();
```

- `DEFAULT 1` keeps the meaning of existing rows (a row was an upvote). All tables are empty today anyway.
- The SQL reuses the existing `app_private.touch_updated_at()` trigger function.
- Apply it locally with the repo's migration runner, and to hosted Supabase with `supabase db push`.
- Then regenerate `utils/supabase/database.types.ts` so the frontend types stay in sync.
- Update `docs/database.md` ("No downvote field was added" is no longer true).

## Target layout (`api/`)

```
api/
  pyproject.toml          # pytest + ruff config (py312, line-length 100)
  requirements.txt        # fastapi[standard], sqlalchemy[asyncio]>=2.1, asyncpg, pydantic-settings, pyjwt[crypto]
  requirements-dev.txt    # -r requirements.txt, pytest, pytest-asyncio, ruff
  .env.example
  app/
    main.py               # create_app(): CORS, routers under /api/v1, exception handlers
    config.py             # Settings (pydantic-settings): database_url, app_env, cors_origins, supabase_jwks_url, dev_auth_enabled
    database.py           # engine, async_sessionmaker, get_session dependency
    auth.py               # JWKS verification + dev header → user_id
    deps.py               # Annotated aliases: SessionDep, CurrentUserId, OptionalUserId, Pagination
    errors.py             # IntegrityError / DB-unavailable → HTTP mapping
    models/               # base.py, user.py, community.py (+members, profs), professor.py,
                          # offering.py (+enrollments), post.py (+votes), comment.py; __init__ imports all
    schemas/              # common.py (ORMModel base, Page), users.py, communities.py, professors.py,
                          # offerings.py, posts.py, comments.py
    repositories/         # one module per aggregate: users, communities, professors, offerings,
                          # posts, votes, comments, memberships, enrollments
    routers/              # health, me, users, communities, professors, offerings, posts, comments
  tests/
    conftest.py           # engine, rolled-back transaction per test, AsyncClient, auth override
    test_*.py
```

The existing skeleton folders stay. `models/`, `errors.py` and the files listed above are new.

## Key implementation patterns

**config.py** normalizes `DATABASE_URL`: it rewrites `postgresql://` to `postgresql+asyncpg://` and `sslmode=require` to `ssl=require`, because asyncpg rejects `sslmode`. That way the same URL format used by `.env.db` and the Supabase dashboard works unchanged. For hosted Supabase, use the **session pooler** (port 5432) or a direct connection. The transaction pooler (6543) breaks asyncpg's prepared statements unless `statement_cache_size=0` and unique statement names are set.

**database.py**
- `create_async_engine(url, pool_pre_ping=True)`
- `async_sessionmaker(engine, expire_on_commit=False)`. `expire_on_commit=False` is required in async code; otherwise reading attributes after a commit triggers a lazy load and raises `MissingGreenlet`.
- `get_session()` yields a session. Write paths call `await session.commit()` explicitly, so a commit failure turns into an HTTP error instead of failing silently after the response is sent.

**Models (SQLAlchemy 2.x typed style)**
- Use `Mapped[...]` and `mapped_column(...)`, with `BigInteger` PKs for identities, `UUID(as_uuid=True)` for user ids and `Text` for prof_id.
- Mark DB-generated columns so SQLAlchemy reads them back with `RETURNING` instead of lazy-loading them later:
  - `created_at`: `server_default=func.now()`
  - `updated_at` (set by triggers): `server_onupdate=FetchedValue()`
  - every model: `__mapper_args__ = {"eager_defaults": True}`
- Relationships use `lazy="raise"`, so any implicit I/O in async code fails loudly. Queries load what they need explicitly with `selectinload` / `joinedload`.

**Schemas**
- `ORMModel(BaseModel)` with `model_config = ConfigDict(from_attributes=True)`.
- Input text fields use `Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=…)]`. This mirrors the `btrim(x) <> ''` CHECKs, so users get a clean 422 instead of a DB error.
- `PostOut` contains: `post_id`, `community_id`, `title`, `content`, `created_at`, `updated_at`, `author: UserSummary`, `score`, `comment_count` and `my_vote` (`1`, `-1` or null).
- `CommentOut` contains `parent_comment_id`, and the API returns comments as a **flat list** ordered by `created_at`. The frontend builds the tree.

**Repositories** are plain `async def fn(session, ...)` functions:
- The post list is one `select` that adds a correlated `score` subquery (`COALESCE(SUM(value), 0)`), a `comment_count` subquery and an outer-joined `my_vote`.
- `sort=new|top` orders by `(created_at DESC, post_id DESC)` or `(score DESC, created_at DESC)`. The `posts_community_created_idx` index supports `new`.
- Pagination uses `limit` (default 25, max 100) and `offset`.
- A vote is an upsert: `postgresql.insert(PostVote).on_conflict_do_update(index_elements=[user_id, post_id], set_={"value": ...})`.
- Creating a comment checks that the parent exists **on the same post** before inserting, which returns a 422 instead of a composite-FK error.

**Authorization rules**
- Reads are public. An optional user is used only to fill in `my_vote`.
- Creating posts, comments and votes requires a signed-in user.
- Only the author can edit or delete a post or comment (403 otherwise).
- `PATCH /me` may change only `first_name`, `last_name`, `year`, `major`, `minor`, `display_name`, `bio` and `avatar_url`. Email is managed by Supabase Auth.

**errors.py**
- `IntegrityError`: SQLSTATE 23505 → 409, 23503 → 404/422, 23514 → 422.
- DB connection errors (`OSError`, `asyncpg` connection errors, `sqlalchemy.exc.InterfaceError`) → 503.

## Endpoints (all under `/api/v1`)

| Method & path | Auth | Purpose |
| --- | --- | --- |
| `GET /health` | – | Liveness (no DB) |
| `GET /communities?q=` | – | List or search by course code/name, ordered by course_code |
| `GET /communities/{slug}` | – | One community |
| `GET /communities/{slug}/professors` | – | Via community_profs |
| `GET /communities/{slug}/offerings?term=` | – | Offerings with professor |
| `GET /communities/{slug}/posts?sort&limit&offset` | optional | Feed |
| `POST /communities/{slug}/posts` | ✓ | Create post |
| `PUT` / `DELETE /communities/{slug}/membership` | ✓ | Join / leave |
| `GET /posts/{id}` | optional | Post detail |
| `PATCH` / `DELETE /posts/{id}` | author | Edit / delete |
| `PUT /posts/{id}/vote` `{value: 1 \| -1}` · `DELETE /posts/{id}/vote` | ✓ | Vote / change vote / clear vote |
| `GET /posts/{id}/comments` | – | Flat thread |
| `POST /posts/{id}/comments` `{content, parent_comment_id?}` | ✓ | Comment / reply |
| `PATCH` / `DELETE /comments/{id}` | author | Edit / delete (deleting cascades to replies, per the schema) |
| `GET /professors/{prof_id}` | – | Professor + their offerings |
| `PUT` / `DELETE /offerings/{id}/enrollment` | ✓ | Mark yourself as enrolled |
| `GET /users/{user_id}` | – | Public profile (no email) |
| `GET` / `PATCH /me`, `GET /me/communities`, `GET /me/enrollments` | ✓ | Own profile & lists |

## Build order (one step per session or message, with tests added as you go)

1. **Packaging:** `requirements*.txt`, `pyproject.toml`, `.env.example`. Recreate the venv in `api/`.
2. **`config.py`** with URL normalization.
3. **`database.py` + `main.py`** with `/health`. Run with `uvicorn app.main:app --reload` and open `/docs`.
4. **Test harness:** `conftest.py` binds a session to a connection with an open transaction (`join_transaction_mode="create_savepoint"`), rolls it back after each test, and overrides `get_session` and the current-user dependency. `httpx.AsyncClient(transport=ASGITransport(app))`.
5. **Models** for all 10 tables (no `community_posts`). Smoke test: `select()` each table without errors.
6. **Schemas** (common, users, communities, professors, offerings, posts, comments).
7. **Read-only reference routes:** communities, professors and offerings.
8. **Auth:** `auth.py` (JWKS via `jwt.PyJWKClient`, cached) + `deps.py` + `/me` GET/PATCH + `/users/{id}`.
9. **Posts:** feed, create, detail, edit, delete.
10. **Votes:** upsert and clear, plus score and `my_vote` in the post queries.
11. **Comments:** list, create (with the parent check), edit, delete.
12. **Memberships and enrollments.**
13. **`errors.py`** handlers, CORS (`http://localhost:3000`), and a rewrite of `api/README.md`.
14. **Dev seed data** (a few communities, professors and offerings) as a SQL file applied only to dev databases.

## Verification

- **Test DB setup (one time, in WSL):**
  - Install PostgreSQL 17. Ubuntu's default package is older, so use the PGDG apt repo.
  - Set it to listen on 127.0.0.1:5433, create the `khouryconnect` DB, and point `DATABASE_URL` at it.
  - Apply the migrations with the repo runner. The Supabase-auth migration is skipped locally by design, so tests seed `users` rows directly.
- `ruff check app tests` and `pytest -q` from `api/`.
- Integration tests run against that local DB, rolled back after each test.
- Manual check: `uvicorn app.main:app --reload` → open `/docs`, then curl these with `X-Dev-User: <seeded uuid>`:
  - `POST /communities/cs3500/posts`
  - `PUT /posts/1/vote {"value": -1}`
  - `GET /communities/cs3500/posts?sort=top` (score and `my_vote` should reflect the vote)
  - a reply with a parent from a different post (expect 422)
  - editing someone else's post (expect 403)
- End-to-end with Supabase Auth: sign in through Next.js, read `session.access_token`, and call `GET /api/v1/me` with `Authorization: Bearer …` (expect 200 and your profile; a tampered token gets 401).
