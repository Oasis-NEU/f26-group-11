# Plan: review test refactor + mutation-test every file in api/tests

## Context
You refactored `test_auth.py` (and added `test_communities.py`, a communities router, repo, and `CommunityRepoDep`). You want to know (1) whether the tests are valid and (2) whether they catch real bugs. The way to answer (2) is mutation testing: plant one bug at a time in the app code, run the suite, and see whether some test fails. A mutant that survives marks a gap.

Current state: `uv run pytest` → 34 passed, 1 skipped (the RUN_DB_TESTS integration test).

## Validity review (done, read-only)
The new auth tests are sound:
- `make_token` dropping `None` claims is a clean way to test missing `exp`/`sub`/`aud`.
- Signing inside the test body fixes the old collection-time expiry race.
- `non-uuid-sub` really exercises the new `except (..., ValueError)`; `not-a-string` really exercises the new `isinstance` check.
- `no-aud` works: PyJWT raises `MissingRequiredClaimError("aud")` whenever `audience=` is set, even though `aud` is not in `require`.

Problems found:
1. `expired` now uses `exp=0` (1970). It no longer tests the 30 s leeway boundary, so `leeway=3600` would pass. The old `now - 60` was better; `now - 120` is clearer.
2. Nothing proves the leeway exists: deleting `leeway=30` passes.
3. `app/errors.py:14` still has the stale `TODO(human)` comment.
4. `app/routers/communities.py` is tab-indented with no final newline. `ruff format` fixes it.

## Mutation run (the execution step)
Steps:
1. Copy `api/` to the scratchpad. Your files stay untouched.
2. A short script applies one text substitution per mutant, runs `pytest -q -x`, records CAUGHT or SURVIVED, and restores the file.
3. Report the table below with real results instead of predictions.

Mutants, with predicted outcome:

| File | Mutant | Predicted |
|---|---|---|
| auth.py | delete `leeway=30` | SURVIVES |
| auth.py | `leeway=3600` | SURVIVES (exp=0 too far back) |
| auth.py | drop `"exp"` from require | caught (no-exp) |
| auth.py | drop `"sub"` from require | caught (KeyError escapes) |
| auth.py | delete `issuer=` | caught (wrong-issuer) |
| auth.py | `except jwt.PyJWTError` only | caught (non-uuid-sub) |
| auth.py | swap except order | caught (503 test) |
| auth.py | `endswith("northeastern.edu")` | caught (lookalike) |
| auth.py | drop `.lower()` | caught (uppercase test) |
| auth.py | 403 → 401 | caught |
| errors.py | 23502 → 409 | SURVIVES (`status in (409, 422)`) |
| errors.py | delete the 23505 entry | SURVIVES (test loops over the dict itself) |
| errors.py | change a detail string | SURVIVES |
| errors.py | add `"raw": str(exc.orig)` to body | SURVIVES (only `detail` checked) |
| main.py | delete `add_exception_handler` | SURVIVES (no test) |
| routers/communities.py | `return (await repo.list_all())[:1]` | SURVIVES (one-item list) |
| routers/communities.py | 404 → 400 / wrong detail | caught |
| schemas/communities.py | delete `created_at` or `community_id` | SURVIVES (fields not asserted) |
| repositories/communities.py | drop `order_by` / `==` → `!=` | SURVIVES (fake repo; SQL never runs) |
| routers/health.py | drop `OSError` from except | caught |
| routers/health.py | delete `asyncio.timeout(3)` | SURVIVES |
| db.py | delete `rollback()` / `commit()` | SURVIVES (no test) |
| config.py | delete `rstrip("/")` or asyncpg rewrite | SURVIVES (no test) |

## Test fixes to hand you (code shown in chat, you type it)
Ranked by value per line:
1. **test_errors.py**: replace the loop over `INTEGRITY_ERRORS` with an explicit table `{"23505": 409, "23503": 409, "23502": 422, "23514": 422}`. Assert the whole body equals `{"detail": ...}`. Add `assert app.exception_handlers[IntegrityError] is integrity_error_handler`.
2. **test_auth.py**: `expired` → `exp=now-120`; add `test_token_within_leeway_is_accepted` (`exp=now-10`).
3. **test_communities.py**: compare the full JSON for CS3200 (catches schema drops). List two communities and check both come back in order.
4. **New test_repositories.py**: compile the two `select()` statements and assert `ORDER BY communities.course_code` and `WHERE communities.slug = :slug_1`. No DB needed. The real check stays in the RUN_DB_TESTS integration test.
5. **New test_config.py**: two `Settings(database_url=..., supabase_url=...)` asserts.
6. Optional: a `get_session` commit/rollback test with a fake `SessionLocal`. Optional: a timeout test (costs 3 s per run unless you monkeypatch `asyncio.timeout`).

## Verification
- Run the mutation script again after you add the tests. Every mutant should be CAUGHT, except the optional timeout and db ones if you skip them.
- `uv run pytest -q` stays green on the unmutated code.
