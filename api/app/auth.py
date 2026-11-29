"""Verify Supabase access tokens (ES256, checked against the project's JWKS)."""

import asyncio
from typing import Annotated
from uuid import UUID

import jwt
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from app.config import get_settings

ISSUER = f"{get_settings().supabase_url}/auth/v1"
# Caches the public keys; fetches again only for an unknown key id or after 5 minutes.
_jwks = jwt.PyJWKClient(f"{ISSUER}/.well-known/jwks.json", cache_keys=True, timeout=5)
_bearer = HTTPBearer(auto_error=False)


def _unauthorized(detail: str) -> HTTPException:
    return HTTPException(
        status.HTTP_401_UNAUTHORIZED, detail, headers={"WWW-Authenticate": "Bearer"}
    )


async def get_current_user_id(
    creds: Annotated[HTTPAuthorizationCredentials | None, Depends(_bearer)],
) -> UUID:
    """Return the verified user's id (the token's `sub` claim), or raise 401/403/503."""
    if creds is None:
        raise _unauthorized("Not authenticated")
    token = creds.credentials
    try:
        # PyJWKClient fetches keys over blocking HTTP, so keep it off the event loop.
        signing_key = await asyncio.to_thread(_jwks.get_signing_key_from_jwt, token)
        claims = jwt.decode(
            token,
            signing_key.key,
            algorithms=["ES256"],
            audience="authenticated",
            issuer=ISSUER,
            leeway=30,  # allow small clock skew between Supabase and this server
            options={"require": ["exp", "sub"]},
        )
        user_id = UUID(claims["sub"])
    except jwt.PyJWKClientConnectionError as exc:
        raise HTTPException(
            status.HTTP_503_SERVICE_UNAVAILABLE, "Auth service unavailable"
        ) from exc
    except (jwt.PyJWTError, ValueError) as exc:
        raise _unauthorized("Invalid or expired token") from exc

    # small domain check to ensure it is a Northeastern email; no confirmation feature added yet
    email = claims.get("email")
    if not isinstance(email, str) or not email.lower().endswith("@northeastern.edu"):
        raise HTTPException(status.HTTP_403_FORBIDDEN, "A Northeastern email is required")

    return user_id
