"""Database engine"""

from collections.abc import AsyncIterator

from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine

from app.config import get_settings

settings = get_settings()

connect_args = dict()
if settings.database_ssl:
    connect_args["ssl"] = "require"

engine = create_async_engine(
    settings.database_url,
    pool_size=5,  # # of connections kept open
    max_overflow=5,  # extra connections allowed under burst load
    pool_pre_ping=True,  # meant to prevent Supabase's auto-close conns
    connect_args=connect_args,
)

SessionLocal = async_sessionmaker(
    engine,
    expire_on_commit=False,
)


async def get_session() -> AsyncIterator[AsyncSession]:
    """Yield one session per request. Commit if request succeeds, roll back if error"""
    async with SessionLocal() as session:  # returns connection to the pool
        try:
            yield session
            await session.commit()
        except Exception:
            await session.rollback()
            raise
