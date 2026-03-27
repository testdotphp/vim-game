"""AI decision engine — Claude vision API integration."""

import base64
import json
import random

import anthropic

from agent.models import Decision, Observation


SYSTEM_PROMPT = """You are an AI game agent controlling a character in a grid-based game using Vim movement keys.

You can ONLY output one of these four keys per turn:
- h = move left
- j = move down
- k = move up
- l = move right

Your goal: navigate the map, collect all coins (shown as 'o'), then reach the goal (shown as 'G').
The player is shown as '@'. Walls are '#'. Open space is '.'.

You will receive:
1. A screenshot of the current game state
2. The visible text from the game (map, status, messages)
3. Your recent actions

Respond ONLY with valid JSON in this exact format:
{"action": "press_key", "key": "<h|j|k|l>", "reason": "<brief explanation>"}

Do NOT include any other text. JSON only."""

ALLOWED_KEYS = {"h", "j", "k", "l"}


class ClaudeDecisionEngine:
    """Makes game decisions using Claude's vision capabilities."""

    def __init__(self, api_key: str, model: str = "claude-sonnet-4-6"):
        self._client = anthropic.Anthropic(api_key=api_key)
        self._model = model

    def decide(self, observation: Observation) -> Decision:
        """Analyze observation and return a single action decision."""
        screenshot_b64 = base64.b64encode(observation.screenshot_bytes).decode("utf-8")

        user_content = [
            {
                "type": "image",
                "source": {
                    "type": "base64",
                    "media_type": "image/png",
                    "data": screenshot_b64,
                },
            },
            {
                "type": "text",
                "text": (
                    f"Step: {observation.step_number}\n"
                    f"Recent actions: {observation.recent_actions[-10:]}\n\n"
                    f"Visible game text:\n{observation.visible_text}"
                ),
            },
        ]

        try:
            response = self._client.messages.create(
                model=self._model,
                max_tokens=150,
                system=SYSTEM_PROMPT,
                messages=[{"role": "user", "content": user_content}],
            )
            raw_text = response.content[0].text.strip()
            return self._parse_response(raw_text)
        except Exception as e:
            return self._fallback_decision(
                f"API error: {e}", observation.recent_actions
            )

    def _parse_response(self, raw: str) -> Decision:
        """Parse JSON response from Claude, with fallback."""
        try:
            # Handle possible markdown code blocks
            if "```" in raw:
                raw = raw.split("```")[1]
                if raw.startswith("json"):
                    raw = raw[4:]
                raw = raw.strip()

            data = json.loads(raw)
            key = data.get("key", "")
            reason = data.get("reason", "no reason given")

            if key in ALLOWED_KEYS:
                return Decision(action="press_key", key=key, reason=reason)
            else:
                return self._fallback_decision(
                    f"invalid key '{key}' in response", []
                )
        except (json.JSONDecodeError, KeyError, IndexError):
            return self._fallback_decision(f"malformed response: {raw[:100]}", [])

    def _fallback_decision(
        self, reason: str, recent_actions: list[str]
    ) -> Decision:
        """Pick a random valid key when the AI response is unusable."""
        avoid = recent_actions[-1] if recent_actions else None
        choices = [k for k in ALLOWED_KEYS if k != avoid] or list(ALLOWED_KEYS)
        key = random.choice(choices)
        return Decision(
            action="press_key",
            key=key,
            reason=f"fallback ({reason})",
        )
