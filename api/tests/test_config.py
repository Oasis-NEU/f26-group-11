"""Tests for Settings validators."""

import pytest

from app.config import Settings

DEFAULTS = {"database_url": "postgresql://u@h/db", "supabase_url": "https://x.supabase.co"}


def make_settings(**values) -> Settings:
    """Build Settings from DEFAULTS plus overrides; _env_file=None keeps .env out of the test."""
    return Settings(_env_file=None, **(DEFAULTS | values))


def test_supabase_url_trailing_slash_is_stripped():
    settings = make_settings(supabase_url="https://x.supabase.co/")
    assert settings.supabase_url == "https://x.supabase.co"


@pytest.mark.parametrize("url", ["postgresql://u@h/db", "postgres://u@h/db"])
def test_database_url_uses_asyncpg(url):
    assert make_settings(database_url=url).database_url == "postgresql+asyncpg://u@h/db"
