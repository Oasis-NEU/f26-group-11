"""Tests for Supabase token verification, using a locally generated ES256 key."""

import time
from types import SimpleNamespace
from uuid import uuid4

import jwt
import pytest
from cryptography.hazmat.primitives.asymmetric import ec
from fastapi import HTTPException
from fastapi.security import HTTPAuthorizationCredentials

from app import auth

PRIVATE_KEY = ec.generate_private_key(ec.SECP256R1())
USER_ID = uuid4()


def make_token(key=PRIVATE_KEY, **overrides) -> str:
    """Sign a token shaped like a Supabase access token; overrides replace claims."""
    claims = {
        "sub": str(USER_ID),
        "aud": "authenticated",
        "iss": auth.ISSUER,
        "exp": int(time.time()) + 60,
        "email": "student@northeastern.edu",
    }
    return jwt.encode(claims | overrides, key, algorithm="ES256")


@pytest.fixture(autouse=True)
def fake_jwks(monkeypatch):
    """Serve the test public key instead of fetching Supabase's JWKS."""
    monkeypatch.setattr(
        auth._jwks,
        "get_signing_key_from_jwt",
        lambda token: SimpleNamespace(key=PRIVATE_KEY.public_key()),
    )


async def verify(token: str | None):
    """Call the dependency the way FastAPI would, with or without a bearer token."""
    creds = (
        None
        if token is None
        else HTTPAuthorizationCredentials(scheme="Bearer", credentials=token)
    )
    return await auth.get_current_user_id(creds)


async def test_valid_token_returns_user_id():
    assert await verify(make_token()) == USER_ID


@pytest.mark.parametrize(
    "token",
    [
        None,
        "not-a-jwt",
        make_token(exp=int(time.time()) - 60),
        make_token(aud="anon"),
        make_token(iss="https://evil.example/auth/v1"),
        make_token(key=ec.generate_private_key(ec.SECP256R1())),
    ],
    ids=["missing", "garbage", "expired", "wrong-audience", "wrong-issuer", "wrong-key"],
)
async def test_bad_token_returns_401(token):
    with pytest.raises(HTTPException) as exc:
        await verify(token)
    assert exc.value.status_code == 401
    assert exc.value.headers == {"WWW-Authenticate": "Bearer"}


@pytest.mark.parametrize("email", ["bob@gmail.com", "x@northeastern.edu.evil.com", None])
async def test_non_northeastern_email_returns_403(email):
    with pytest.raises(HTTPException) as exc:
        await verify(make_token(email=email))
    assert exc.value.status_code == 403


async def test_uppercase_northeastern_email_is_allowed():
    assert await verify(make_token(email="Student@Northeastern.EDU")) == USER_ID


async def test_jwks_unreachable_returns_503(monkeypatch):
    def down(token):
        raise jwt.PyJWKClientConnectionError("JWKS unreachable")

    monkeypatch.setattr(auth._jwks, "get_signing_key_from_jwt", down)
    with pytest.raises(HTTPException) as exc:
        await verify(make_token())
    assert exc.value.status_code == 503
