"""
Pytest configuration for VitaVerse.
Uses an isolated temporary SQLite database for automated tests so tests never
pollute the production PostgreSQL `vitaverse` database.
"""

import os
import tempfile
import pytest

_TEST_DB_FILE = os.path.join(tempfile.gettempdir(), "vitaverse_pytest.db")
if os.path.exists(_TEST_DB_FILE):
    try:
        os.remove(_TEST_DB_FILE)
    except OSError:
        pass

os.environ["DATABASE_URL"] = f"sqlite:///{_TEST_DB_FILE}"


@pytest.fixture(scope="session", autouse=True)
def cleanup_test_db():
    yield
    from backend.database import engine
    engine.dispose()
    if os.path.exists(_TEST_DB_FILE):
        try:
            os.remove(_TEST_DB_FILE)
        except OSError:
            pass
