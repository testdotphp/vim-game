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
