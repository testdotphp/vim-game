"""CLI entry point for the vim-game AI agent."""

import argparse
import random
import sys
from pathlib import Path

from playwright.sync_api import sync_playwright

from agent.controller import AgentController
from agent.models import Decision, Observation
from agent.replay import ReplayGenerator
from config.settings import Settings


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="Vim Game AI Agent — autonomous browser game player"
    )
    parser.add_argument(
        "--url",
        default=None,
        help="Game URL to open (default: vim-adventures.com)"
    )
    parser.add_argument(
        "--local-game",
        default=None,
        help="Path to local game HTML file"
    )
    parser.add_argument(
        "--delay",
        type=int,
        default=500,
        help="Action delay in milliseconds (default: 500)"
    )
    parser.add_argument(
        "--max-steps",
        type=int,
        default=1000,
        help="Maximum steps before stopping (default: 1000)"
    )
    parser.add_argument(
        "--headless",
        action="store_true",
        help="Run browser in headless mode"
    )
    parser.add_argument(
        "--no-exploration",
        action="store_true",
        help="Disable exploration fallback when stuck"
    )
    return parser.parse_args()


class FallbackEngine:
    """Random decision engine when no API key is available."""

    def __init__(self, allowed_keys: tuple[str, ...]):
        self._keys = allowed_keys

    def decide(self, obs: Observation) -> Decision:
        key = random.choice(self._keys)
        return Decision(action="press_key", key=key, reason="random fallback (no API key)")


def main() -> None:
    args = parse_args()

    if args.local_game:
        settings = Settings.for_local_game(
            args.local_game,
            action_delay_ms=args.delay,
            max_steps=args.max_steps,
            browser_headless=args.headless,
        )
    else:
        settings = Settings(
            game_url=args.url or Settings.game_url,
            action_delay_ms=args.delay,
            max_steps=args.max_steps,
            browser_headless=args.headless,
        )

    settings.ensure_dirs()

    print(f"[vim-agent] Opening: {settings.game_url}")
    print(f"[vim-agent] Delay: {settings.action_delay_ms}ms | Max steps: {settings.max_steps}")

    with sync_playwright() as p:
        browser = p.chromium.launch(headless=settings.browser_headless)
        page = browser.new_page()
        page.goto(settings.game_url, wait_until="domcontentloaded")
        page.wait_for_timeout(1000)

        print(f"[vim-agent] Page loaded: {page.title()}")

        # Initialize decision engine
        if not settings.anthropic_api_key:
            print("[vim-agent] WARNING: No ANTHROPIC_API_KEY set.")
            print("[vim-agent] Using random fallback decisions.")
            engine = FallbackEngine(settings.allowed_keys)
        else:
            from agent.decision_engine import ClaudeDecisionEngine
            engine = ClaudeDecisionEngine(
                api_key=settings.anthropic_api_key,
                model=settings.model,
            )
            print(f"[vim-agent] Using Claude model: {settings.model}")

        # Run agent
        controller = AgentController(
            page=page,
            settings=settings,
            decision_engine=engine,
            enable_exploration_fallback=not args.no_exploration,
        )

        print(f"[vim-agent] Starting agent loop (max {settings.max_steps} steps)...")
        result = controller.run()

        print(f"[vim-agent] Run complete: {result.steps_taken} steps, reason: {result.stopped_reason}")
        print(f"[vim-agent] Log: {settings.log_file}")

        # Generate replay
        replay_path = settings.log_file.replace(".jsonl", "_replay.py")
        ReplayGenerator.generate_from_log(
            settings.log_file,
            settings.game_url,
            replay_path,
            delay_ms=settings.action_delay_ms,
        )
        print(f"[vim-agent] Replay script: {replay_path}")

        browser.close()


if __name__ == "__main__":
    main()
