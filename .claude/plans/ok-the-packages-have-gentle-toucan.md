# Step 1: Infrastructure (config, DB session, health check, app wiring)

## Context
Packages are installed in `api/` (fastapi 0.162, SQLAlchemy 2.1, asyncpg 0.32, pydantic-settings 2.16, pyjwt 2.15).
`api/app/` is an empty skeleton (`main.py`, `routers/`, `schemas/`, `repositories/` with empty `__init__.py`).
Next step from the agreed build order: get the app booting, reading `.env`, and talking to Supabase Postgres,
proven by a health endpoint — before any models/repositories. The user writes the code; this plan is the per-file guide.

## 0. Cleanup + pyproject tool config
- Delete `api/src/` — leftover `uv init` scaffold (`src/api/__init__.py` just prints "Hello from api!"); the app lives in `api/app/`.
- Append to `api/pyproject.toml`:
```toml
[tool.pytest.ini_options]
asyncio_mode = "auto"
testpaths = ["tests"]

[tool.ruff]
line-length = 100
target-version = "py312"
```
- Make sure `.env` (root and `api/`) is gitignored.

## 1. `api/app/config.py` — typed settings
```python
from functools import lru_cache
from pathlib import Path

from pydantic import field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

API_DIR = Path(__file__).resolve().parents[1]
REPO_ROOT = API_DIR.parent


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=(REPO_ROOT / ".env", API_DIR / ".env"),  # later file wins; real env vars beat both
        extra="ignore",  # .env also holds NEXT_PUBLIC_* etc.
    )

    database_url: str                 # DATABASE_URL — Supabase "Connect" → session pooler string
    database_ssl: bool = True         # set DATABASE_SSL=false for local `supabase start`
    supabase_url: str                 # SUPABASE_URL — used in step 2 for JWKS
    cors_origins: list[str] = ["http://localhost:3000"]  # env: CORS_ORIGINS='["http://localhost:3000"]'

    @field_validator("database_url")
    @classmethod
    def use_asyncpg(cls, v: str) -> str:
        # Supabase gives postgresql://... ; SQLAlchemy needs the async driver
        for prefix in ("postgresql://", "postgres://"):
            if v.startswith(prefix):
                return "postgresql+asyncpg://" + v[len(prefix):]
        return v


@lru_cache
def get_settings() -> Settings:
    return Settings()
```
- If the `.env` uses different names (e.g. `NEXT_PUBLIC_SUPABASE_URL`), add
  `Field(validation_alias="NEXT_PUBLIC_SUPABASE_URL")` instead of renaming vars.
- If the URL contains `?sslmode=...`, remove it — asyncpg doesn't accept it; SSL is set via `database_ssl`.

## 2. `api/app/db.py` — engine + per-request transaction
```python
from collections.abc import AsyncIterator

from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine

from app.config import get_settings

settings = get_settings()

engine = create_async_engine(
    settings.database_url,
    pool_pre_ping=True,
    connect_args={"ssl": "require"} if settings.database_ssl else {},
    # Transaction pooler (port 6543) only: add
    #   "statement_cache_size": 0, "prepared_statement_cache_size": 0
)

SessionLocal = async_sessionmaker(engine, expire_on_commit=False)


async def get_session() -> AsyncIterator[AsyncSession]:
    async with SessionLocal() as session:
        try:
            yield session
            await session.commit()
        except Exception:
            await session.rollback()
            raise
```

## 3. `api/app/deps.py` — dependency aliases
```python
from typing import Annotated

from fastapi import Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.db import get_session

# scope="function": commit runs BEFORE the response is sent, so a failed commit
# returns an error instead of a false 200/201.
SessionDep = Annotated[AsyncSession, Depends(get_session, scope="function")]
```
(Repository providers like `PostRepoDep` get added here in later steps.)

## 4. `api/app/routers/health.py`
```python
from fastapi import APIRouter
from sqlalchemy import text

from app.deps import SessionDep

router = APIRouter(prefix="/health", tags=["health"])


@router.get("")
async def health() -> dict[str, str]:
    return {"status": "ok"}           # liveness: process is up


@router.get("/db")
async def health_db(session: SessionDep) -> dict[str, str]:
    await session.execute(text("SELECT 1"))
    return {"status": "ok", "database": "ok"}   # readiness: DB reachable
```

## 5. `api/app/routers/__init__.py` — aggregate router
```python
from fastapi import APIRouter

from app.routers import health

api_router = APIRouter(prefix="/api/v1")
api_router.include_router(health.router)
# later: communities, users, professors, posts
```

## 6. `api/app/main.py` — app factory
```python
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import get_settings
from app.db import engine
from app.routers import api_router


@asynccontextmanager
async def lifespan(app: FastAPI):
    yield
    await engine.dispose()            # close pooled connections on shutdown


def create_app() -> FastAPI:
    settings = get_settings()
    app = FastAPI(title="KhouryConnect API", lifespan=lifespan)
    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origins,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )
    app.include_router(api_router)
    return app


app = create_app()
```

## 7. `api/tests/conftest.py` + `api/tests/test_health.py`
```python
# conftest.py
import pytest
from httpx import ASGITransport, AsyncClient

from app.main import app


@pytest.fixture
async def client():
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as c:
        yield c
```
```python
# test_health.py
async def test_health(client):
    r = await client.get("/api/v1/health")
    assert r.status_code == 200
    assert r.json() == {"status": "ok"}
```

## Verification
From `api/`:
1. `uv run uvicorn app.main:app --reload` → starts without import/settings errors
   (a missing `DATABASE_URL`/`SUPABASE_URL` fails loudly here — that's the point of typed settings).
2. `curl localhost:8000/api/v1/health` → `{"status":"ok"}`
3. `curl localhost:8000/api/v1/health/db` → `{"status":"ok","database":"ok"}`
   - Connection refused / timeout → wrong host or using the IPv6-only direct URL; switch to session pooler.
   - SSL error against local Supabase → `DATABASE_SSL=false`.
   - `DuplicatePreparedStatementError` → you're on the transaction pooler; add the two cache=0 args.
4. Open `localhost:8000/docs` → both health routes listed.
5. `uv run pytest` → `test_health` passes. `uv run ruff check app tests` → clean.

## After this
Step 2: `errors.py`, `auth.py` (Supabase JWT via JWKS), `repositories/base.py`, `schemas/common.py`,
then the first resource (communities) end-to-end.
