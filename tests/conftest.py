"""Shared pytest fixtures for Nomos verification suite."""

from __future__ import annotations

from pathlib import Path

import pytest


@pytest.fixture
def repo_root() -> Path:
    """Return the Nomos repository root directory."""
    return Path(__file__).resolve().parent.parent


@pytest.fixture
def tmp_db_path(tmp_path: Path) -> Path:
    """Return an isolated temporary SQLite database path."""
    return tmp_path / "nomos_test.db"
