"""CLI entry point for the vim-game AI agent."""

import argparse
import sys
from pathlib import Path

from playwright.sync_api import sync_playwright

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
    return parser.parse_args()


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
        print("[vim-agent] Agent loop not yet implemented. Closing.")

        browser.close()


if __name__ == "__main__":
    main()
