"""Shared test fixtures for playwright-based tests."""

import pathlib
import pytest
from playwright.sync_api import sync_playwright


GAME_PATH = pathlib.Path(__file__).parent.parent / "game" / "index.html"
GAME_URL = f"file://{GAME_PATH.resolve()}"


@pytest.fixture(scope="session")
def browser():
    """Launch browser once per test session."""
    with sync_playwright() as p:
        b = p.chromium.launch(headless=True)
        yield b
        b.close()


@pytest.fixture
def page(browser):
    """Fresh page per test, navigated to mock game."""
    p = browser.new_page()
    p.goto(GAME_URL)
    p.wait_for_selector("#map")
    yield p
    p.close()
