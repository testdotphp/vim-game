"""End-to-end integration test using the mock game."""

import json
from pathlib import Path
import pytest
from agent.controller import AgentController
from agent.models import Decision, Observation
from agent.recorder import Recorder
from agent.replay import ReplayGenerator
from config.settings import Settings


class ScriptedEngine:
    """Plays a known sequence of moves for testing."""
    def __init__(self):
        # Simple right-then-down path that stays on open space
        self._moves = iter([
            "l", "l", "l", "l", "l",  # right across row 1
            "j",                        # down to row 2 col 6 (open)
            "l", "l",                  # right to col 8
            "j",                        # down to row 3
            "j",                        # down to row 4
        ])

    def decide(self, obs: Observation) -> Decision:
        key = next(self._moves, "l")
        return Decision(action="press_key", key=key, reason=f"scripted: {key}")


def test_full_run_produces_log_and_screenshots(page, tmp_path):
    """A full agent run should produce JSONL log and screenshots."""
    settings = Settings(
        action_delay_ms=0,
        max_steps=10,
        screenshot_dir=str(tmp_path / "shots"),
        log_file=str(tmp_path / "run.jsonl"),
    )

    controller = AgentController(
        page=page,
        settings=settings,
        decision_engine=ScriptedEngine(),
    )
    result = controller.run()

    # Check JSONL log exists and has entries
    log_path = Path(tmp_path / "run.jsonl")
    assert log_path.exists()
    records = Recorder.load(str(log_path))
    assert len(records) == result.steps_taken

    # Check screenshots exist
    shots_dir = tmp_path / "shots"
    assert shots_dir.is_dir()
    pngs = list(shots_dir.glob("*.png"))
    assert len(pngs) == result.steps_taken


def test_replay_from_run(page, tmp_path):
    """Generate a replay script from a completed run."""
    settings = Settings(
        action_delay_ms=0,
        max_steps=5,
        screenshot_dir=str(tmp_path / "shots"),
        log_file=str(tmp_path / "run.jsonl"),
    )

    engine = ScriptedEngine()
    controller = AgentController(
        page=page,
        settings=settings,
        decision_engine=engine,
    )
    result = controller.run()

    # Generate replay
    replay_path = str(tmp_path / "replay.py")
    ReplayGenerator.generate_from_log(
        str(tmp_path / "run.jsonl"),
        "file:///game/index.html",
        replay_path,
        delay_ms=100,
    )

    replay_content = Path(replay_path).read_text()
    assert "playwright" in replay_content
    compile(replay_content, replay_path, "exec")


def test_step_records_are_deterministic(page, tmp_path):
    """Two runs with same inputs should produce same key sequences."""
    runs = []
    for i in range(2):
        settings = Settings(
            action_delay_ms=0,
            max_steps=5,
            screenshot_dir=str(tmp_path / f"shots_{i}"),
            log_file=str(tmp_path / f"run_{i}.jsonl"),
        )
        engine = ScriptedEngine()
        controller = AgentController(
            page=page,
            settings=settings,
            decision_engine=engine,
        )
        result = controller.run()
        runs.append([r.key_pressed for r in result.records])
        # Reset game for next run
        page.evaluate("window.VimGame.reset(0)")

    assert runs[0] == runs[1]
