import pytest
from agent.controller import AgentController
from agent.models import Decision, Observation
from config.settings import Settings


class FakeDecisionEngine:
    """Returns a fixed sequence of decisions for testing."""
    def __init__(self, keys: list[str]):
        self._keys = iter(keys)

    def decide(self, observation: Observation) -> Decision:
        key = next(self._keys, "l")
        return Decision(action="press_key", key=key, reason=f"test: press {key}")


def test_controller_runs_n_steps(page, tmp_path):
    """Controller should execute exactly max_steps cycles."""
    settings = Settings(
        action_delay_ms=0,
        max_steps=5,
        screenshot_dir=str(tmp_path / "shots"),
        log_file=str(tmp_path / "run.jsonl"),
    )
    engine = FakeDecisionEngine(["l", "l", "l", "l", "l"])
    controller = AgentController(
        page=page,
        settings=settings,
        decision_engine=engine,
    )
    result = controller.run()
    assert result.steps_taken == 5


def test_controller_records_all_steps(page, tmp_path):
    """Each step must produce a recorded entry."""
    settings = Settings(
        action_delay_ms=0,
        max_steps=3,
        screenshot_dir=str(tmp_path / "shots"),
        log_file=str(tmp_path / "run.jsonl"),
    )
    engine = FakeDecisionEngine(["l", "l", "l"])
    controller = AgentController(
        page=page,
        settings=settings,
        decision_engine=engine,
    )
    result = controller.run()
    assert result.steps_taken == 3
    assert len(result.records) == 3
    # Check step numbers are sequential
    for i, rec in enumerate(result.records):
        assert rec.step_number == i


def test_controller_observe_decide_execute_order(page, tmp_path):
    """Verify the strict observe→decide→execute→record ordering."""
    call_order = []

    settings = Settings(
        action_delay_ms=0,
        max_steps=1,
        screenshot_dir=str(tmp_path / "shots"),
        log_file=str(tmp_path / "run.jsonl"),
    )

    class TrackedEngine:
        def decide(self, obs):
            call_order.append("decide")
            return Decision(action="press_key", key="l", reason="test")

    controller = AgentController(
        page=page,
        settings=settings,
        decision_engine=TrackedEngine(),
    )

    orig_observe = controller._observe
    orig_execute = controller._execute
    orig_record = controller._record

    def tracked_observe():
        call_order.append("observe")
        return orig_observe()

    def tracked_execute(decision):
        call_order.append("execute")
        return orig_execute(decision)

    def tracked_record(obs, dec):
        call_order.append("record")
        return orig_record(obs, dec)

    controller._observe = tracked_observe
    controller._execute = tracked_execute
    controller._record = tracked_record

    controller.run()
    assert call_order == ["observe", "decide", "execute", "record"]


def test_loop_detection_triggers_after_threshold(page, tmp_path):
    """Controller should detect stuck state after N identical hashes."""
    settings = Settings(
        action_delay_ms=0,
        max_steps=20,
        screenshot_dir=str(tmp_path / "shots"),
        log_file=str(tmp_path / "run.jsonl"),
        loop_detection_threshold=3,
    )

    class WallHugger:
        """Always presses into a wall, causing identical states."""
        def decide(self, obs):
            return Decision(action="press_key", key="k", reason="wall hug")

    controller = AgentController(
        page=page,
        settings=settings,
        decision_engine=WallHugger(),
    )
    result = controller.run()
    assert result.stopped_reason == "loop_detected"
    assert result.steps_taken < 20


def test_exploration_fallback_breaks_loop(page, tmp_path):
    """When stuck, controller should override AI with exploration."""
    settings = Settings(
        action_delay_ms=0,
        max_steps=15,
        screenshot_dir=str(tmp_path / "shots"),
        log_file=str(tmp_path / "run.jsonl"),
        loop_detection_threshold=3,
    )

    call_count = {"n": 0}

    class StuckThenUnstuck:
        """Returns 'k' (wall) for first 5 calls, then valid moves."""
        def decide(self, obs):
            call_count["n"] += 1
            if call_count["n"] <= 5:
                return Decision(action="press_key", key="k", reason="stuck")
            return Decision(action="press_key", key="l", reason="moving")

    controller = AgentController(
        page=page,
        settings=settings,
        decision_engine=StuckThenUnstuck(),
        enable_exploration_fallback=True,
    )
    result = controller.run()
    assert result.steps_taken == 15 or result.stopped_reason == "max_steps_reached"
