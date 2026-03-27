import json
import base64
import pytest
from unittest.mock import MagicMock
from agent.decision_engine import ClaudeDecisionEngine
from agent.models import Observation


def _make_observation(step: int = 0) -> Observation:
    """Create a minimal observation for testing."""
    # 1x1 white PNG (smallest valid PNG)
    png_bytes = (
        b"\x89PNG\r\n\x1a\n\x00\x00\x00\rIHDR\x00\x00\x00\x01"
        b"\x00\x00\x00\x01\x08\x02\x00\x00\x00\x90wS\xde\x00"
        b"\x00\x00\x0cIDATx\x9cc\xf8\x0f\x00\x00\x01\x01\x00"
        b"\x05\x18\xd8N\x00\x00\x00\x00IEND\xaeB`\x82"
    )
    return Observation(
        screenshot_path="/tmp/test.png",
        screenshot_bytes=png_bytes,
        visible_text="Level: 1 | Steps: 5 | Coins: 1/3\n##########\n#....@...#\n#..###...#\n#........G#\n##########",
        screen_hash="abc123",
        step_number=step,
        recent_actions=["l", "l", "j"],
    )


def test_decision_engine_returns_valid_decision():
    """Engine should return a Decision with valid key."""
    mock_response = MagicMock()
    mock_response.content = [
        MagicMock(text='{"action": "press_key", "key": "l", "reason": "moving right toward goal"}')
    ]

    mock_client = MagicMock()
    mock_client.messages.create.return_value = mock_response

    engine = ClaudeDecisionEngine(
        api_key="test-key",
        model="claude-sonnet-4-6",
    )
    engine._client = mock_client

    obs = _make_observation()
    decision = engine.decide(obs)

    assert decision.action == "press_key"
    assert decision.key in ("h", "j", "k", "l")
    assert len(decision.reason) > 0


def test_decision_engine_sends_screenshot():
    """Engine must include the screenshot in the API call."""
    mock_response = MagicMock()
    mock_response.content = [
        MagicMock(text='{"action": "press_key", "key": "j", "reason": "going down"}')
    ]

    mock_client = MagicMock()
    mock_client.messages.create.return_value = mock_response

    engine = ClaudeDecisionEngine(api_key="test-key", model="claude-sonnet-4-6")
    engine._client = mock_client

    obs = _make_observation()
    engine.decide(obs)

    call_args = mock_client.messages.create.call_args
    messages = call_args.kwargs.get("messages") or call_args[1].get("messages")
    content = messages[0]["content"]

    # Should have image block
    has_image = any(
        isinstance(block, dict) and block.get("type") == "image"
        for block in content
    )
    assert has_image


def test_decision_engine_handles_malformed_response():
    """Engine should handle non-JSON responses gracefully."""
    mock_response = MagicMock()
    mock_response.content = [MagicMock(text="I think you should go left")]

    mock_client = MagicMock()
    mock_client.messages.create.return_value = mock_response

    engine = ClaudeDecisionEngine(api_key="test-key", model="claude-sonnet-4-6")
    engine._client = mock_client

    obs = _make_observation()
    decision = engine.decide(obs)

    # Should still return a valid decision (fallback)
    assert decision.key in ("h", "j", "k", "l")


def test_decision_engine_validates_key():
    """Engine should reject keys outside the allowed set."""
    mock_response = MagicMock()
    mock_response.content = [
        MagicMock(text='{"action": "press_key", "key": "w", "reason": "invalid key"}')
    ]

    mock_client = MagicMock()
    mock_client.messages.create.return_value = mock_response

    engine = ClaudeDecisionEngine(api_key="test-key", model="claude-sonnet-4-6")
    engine._client = mock_client

    obs = _make_observation()
    decision = engine.decide(obs)

    # Should fallback to a valid key
    assert decision.key in ("h", "j", "k", "l")
