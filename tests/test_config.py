import os
import pytest
from config.settings import Settings


def test_default_settings():
    s = Settings()
    assert s.game_url == "https://vim-adventures.com/"
    assert s.action_delay_ms == 500
    assert s.max_steps == 1000
    assert s.screenshot_dir == "logs/screenshots"
    assert s.log_file == "logs/run.jsonl"
    assert s.model == "claude-sonnet-4-6"
    assert s.loop_detection_threshold == 5
    assert s.browser_headless is False
    assert s.allowed_keys == ("h", "j", "k", "l")


def test_custom_settings():
    s = Settings(game_url="http://localhost:8000", action_delay_ms=200, max_steps=50)
    assert s.game_url == "http://localhost:8000"
    assert s.action_delay_ms == 200
    assert s.max_steps == 50


def test_api_key_from_env(monkeypatch):
    monkeypatch.setenv("ANTHROPIC_API_KEY", "test-key-123")
    s = Settings()
    assert s.anthropic_api_key == "test-key-123"


def test_api_key_explicit_overrides_env(monkeypatch):
    monkeypatch.setenv("ANTHROPIC_API_KEY", "env-key")
    s = Settings(anthropic_api_key="explicit-key")
    assert s.anthropic_api_key == "explicit-key"


def test_local_game_url():
    s = Settings.for_local_game("/path/to/game/index.html")
    assert s.game_url.startswith("file://")
    assert "index.html" in s.game_url


def test_ensure_dirs_creates_screenshot_dir(tmp_path):
    s = Settings(screenshot_dir=str(tmp_path / "shots"), log_file=str(tmp_path / "run.jsonl"))
    s.ensure_dirs()
    assert (tmp_path / "shots").is_dir()
