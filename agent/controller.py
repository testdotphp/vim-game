"""Agent controller — the main decision loop."""

import hashlib
import random
import time
from dataclasses import dataclass, field

from playwright.sync_api import Page

from agent.executor import Executor
from agent.models import Decision, Observation, StepRecord
from agent.perception import Perception
from agent.recorder import Recorder
from config.settings import Settings


@dataclass
class RunResult:
    """Result of an agent run."""
    steps_taken: int = 0
    records: list[StepRecord] = field(default_factory=list)
    stopped_reason: str = ""


class AgentController:
    """Orchestrates the observe→decide→execute→record loop."""

    def __init__(
        self,
        page: Page,
        settings: Settings,
        decision_engine,
        enable_exploration_fallback: bool = False,
    ):
        self._page = page
        self._settings = settings
        self._decision_engine = decision_engine
        self._perception = Perception()
        self._executor = Executor(allowed_keys=settings.allowed_keys)
        self._recorder = Recorder(settings.log_file)
        self._step = 0
        self._recent_actions: list[str] = []
        self._records: list[StepRecord] = []
        self._hash_history: list[str] = []
        self._enable_exploration_fallback = enable_exploration_fallback

    def run(self) -> RunResult:
        """Execute the agent loop up to max_steps."""
        result = RunResult()

        for step in range(self._settings.max_steps):
            self._step = step

            # 1. Observe
            observation = self._observe()

            # 2. Decide
            decision = self._decision_engine.decide(observation)

            # 3. Execute
            self._execute(decision)

            # 4. Record
            record = self._record(observation, decision)
            result.records.append(record)

            # 5. Check for loops (use text hash — immune to animation)
            text_hash = hashlib.sha256(observation.visible_text.encode()).hexdigest()
            if self._check_loop(text_hash):
                if self._enable_exploration_fallback:
                    decision = self._exploration_override(decision)
                    self._execute(decision)
                    result.records[-1] = self._record(observation, decision)
                    self._hash_history.clear()
                else:
                    result.steps_taken = step + 1
                    result.stopped_reason = "loop_detected"
                    self._recorder.close()
                    return result

            # 6. Wait
            if self._settings.action_delay_ms > 0:
                time.sleep(self._settings.action_delay_ms / 1000.0)

            # Track recent actions
            self._recent_actions.append(decision.key)
            if len(self._recent_actions) > 20:
                self._recent_actions = self._recent_actions[-20:]

        result.steps_taken = self._step + 1
        result.stopped_reason = "max_steps_reached"
        self._recorder.close()
        return result

    def _observe(self) -> Observation:
        """Capture current game state."""
        screenshot_bytes = self._perception.capture_screenshot(self._page)
        screenshot_path = self._perception.save_screenshot(
            screenshot_bytes, self._step, self._settings.screenshot_dir
        )
        visible_text = self._perception.extract_text(
            self._page, screenshot_bytes
        )
        screen_hash = self._perception.compute_screen_hash(screenshot_bytes)

        return Observation(
            screenshot_path=screenshot_path,
            screenshot_bytes=screenshot_bytes,
            visible_text=visible_text,
            screen_hash=screen_hash,
            step_number=self._step,
            recent_actions=list(self._recent_actions),
        )

    def _execute(self, decision: Decision) -> None:
        """Send the decided key press."""
        self._executor.press_key(self._page, decision.key)

    def _record(self, observation: Observation, decision: Decision) -> StepRecord:
        """Create and store a step record."""
        record = StepRecord.from_step(self._step, decision, observation)
        self._records.append(record)
        self._recorder.record_step(record)
        return record

    def _check_loop(self, screen_hash: str) -> bool:
        """Detect if the agent is stuck in a loop.

        Returns True if the last N hashes are all identical,
        where N is loop_detection_threshold.
        """
        self._hash_history.append(screen_hash)
        threshold = self._settings.loop_detection_threshold
        if len(self._hash_history) < threshold:
            return False
        recent = self._hash_history[-threshold:]
        return len(set(recent)) == 1

    def _exploration_override(self, decision: Decision) -> Decision:
        """Override the AI decision with a random unexplored direction."""
        other_keys = [k for k in self._settings.allowed_keys if k != decision.key]
        key = random.choice(other_keys)
        return Decision(
            action="press_key",
            key=key,
            reason=f"exploration fallback (was: {decision.key} -> {decision.reason})",
        )
