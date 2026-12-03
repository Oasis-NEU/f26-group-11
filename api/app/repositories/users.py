"""DB queries for users."""

from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from app.models.user import User


class UserRepository:
    """Read queries for public.users."""

    def __init__(self, session: AsyncSession):
        self.session = session

    async def get_by_id(self, user_id: UUID) -> User | None:
        """Return the user with this id, else None."""
        return await self.session.get(User, user_id)

    async def update(self, user: User, changes: dict[str, object]) -> User:
        """Set the given fields on user and send the UPDATE. The request's session commits it."""
        for field, value in changes.items():
            setattr(user, field, value)
        await self.session.flush()
        return user