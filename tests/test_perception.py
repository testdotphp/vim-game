import pytest
from pathlib import Path
from agent.perception import Perception
from agent.executor import Executor


def test_capture_screenshot_returns_bytes(page):
    perc = Perception()
    data = perc.capture_screenshot(page)
    assert isinstance(data, bytes)
    assert len(data) > 0
    # PNG magic bytes
    assert data[:4] == b"\x89PNG"


def test_save_screenshot_creates_file(page, tmp_path):
    perc = Perception()
    data = perc.capture_screenshot(page)
    path = perc.save_screenshot(data, step=0, directory=str(tmp_path))
    assert Path(path).exists()
    assert Path(path).suffix == ".png"
    assert "step_0000" in path


def test_extract_text_from_dom(page):
    """DOM extraction should return map and status text."""
    perc = Perception()
    text = perc.extract_text_dom(page)
    assert "@" in text  # player character
    assert "Level" in text
    assert "Steps" in text


def test_extract_text_ocr(page):
    """OCR should extract readable text from screenshot."""
    perc = Perception()
    screenshot = perc.capture_screenshot(page)
    text = perc.extract_text_ocr(screenshot)
    assert isinstance(text, str)
    assert len(text) > 0


def test_extract_text_with_fallback(page):
    """Combined extraction: DOM first, OCR fallback."""
    perc = Perception()
    text = perc.extract_text(page)
    assert "@" in text
    assert len(text) > 10


def test_compute_screen_hash(page):
    perc = Perception()
    data = perc.capture_screenshot(page)
    h = perc.compute_screen_hash(data)
    assert isinstance(h, str)
    assert len(h) == 64  # SHA-256 hex


def test_same_state_same_hash(page):
    """Two screenshots of unchanged state should produce the same hash."""
    perc = Perception()
    h1 = perc.compute_screen_hash(perc.capture_screenshot(page))
    h2 = perc.compute_screen_hash(perc.capture_screenshot(page))
    assert h1 == h2


def test_different_state_different_hash(page):
    """Moving the player should change the hash."""
    perc = Perception()
    executor = Executor()

    h1 = perc.compute_screen_hash(perc.capture_screenshot(page))
    executor.press_key(page, "l")
    page.wait_for_timeout(100)
    h2 = perc.compute_screen_hash(perc.capture_screenshot(page))
    assert h1 != h2


def test_detect_state_change():
    perc = Perception()
    assert perc.detect_state_change("aaa", "bbb") is True
    assert perc.detect_state_change("aaa", "aaa") is False
