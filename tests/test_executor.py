import pytest
from agent.executor import Executor


ALLOWED_KEYS = ("h", "j", "k", "l")


def test_press_valid_key(page):
    """Pressing 'l' should move player right."""
    executor = Executor(allowed_keys=ALLOWED_KEYS)

    # Get initial state
    state_before = page.evaluate("window.VimGame.getState()")
    initial_col = state_before["playerCol"]

    # Press 'l' (right)
    executor.press_key(page, "l")

    state_after = page.evaluate("window.VimGame.getState()")
    assert state_after["playerCol"] == initial_col + 1
    assert state_after["steps"] == 1


def test_press_invalid_key_raises(page):
    """Keys outside allowed set must be rejected."""
    executor = Executor(allowed_keys=ALLOWED_KEYS)
    with pytest.raises(ValueError, match="not in allowed keys"):
        executor.press_key(page, "x")


def test_press_multiple_keys_sequentially(page):
    """Multiple valid keys move player correctly."""
    executor = Executor(allowed_keys=ALLOWED_KEYS)

    # Move right 4 times (row 1 is all open space)
    for key in ["l", "l", "l", "l"]:
        executor.press_key(page, key)

    state = page.evaluate("window.VimGame.getState()")
    assert state["steps"] == 4


def test_wall_collision_does_not_crash(page):
    """Pressing into a wall shouldn't error (game handles it)."""
    executor = Executor(allowed_keys=ALLOWED_KEYS)
    # Press 'k' (up) — player starts at row 1, row 0 is wall
    executor.press_key(page, "k")
    state = page.evaluate("window.VimGame.getState()")
    # No exception should occur
