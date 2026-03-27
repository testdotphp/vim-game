"""Shared data models for the agent pipeline."""

from dataclasses import dataclass, field
from datetime import datetime, timezone


@dataclass
class Observation:
    """What the agent perceives at each step."""
    screenshot_path: str
    screenshot_bytes: bytes
    visible_text: str
    screen_hash: str
    step_number: int
    recent_actions: list[str] = field(default_factory=list)


@dataclass
class Decision:
    """What the AI decides to do."""
    action: str   # always "press_key"
    key: str      # one of h, j, k, l
    reason: str   # explanation of why


@dataclass
class StepRecord:
    """Complete record of one agent step."""
    step_number: int
    key_pressed: str
    reasoning: str
    visible_text: str
    screen_hash: str
    timestamp: str
    screenshot_path: str

    @staticmethod
    def from_step(
        step_number: int,
        decision: "Decision",
        observation: "Observation",
    ) -> "StepRecord":
        return StepRecord(
            step_number=step_number,
            key_pressed=decision.key,
            reasoning=decision.reason,
            visible_text=observation.visible_text,
            screen_hash=observation.screen_hash,
            timestamp=datetime.now(timezone.utc).isoformat(),
            screenshot_path=observation.screenshot_path,
        )
