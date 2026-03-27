"""Agent configuration with sensible defaults and env var overrides."""

from dataclasses import dataclass
import os
from pathlib import Path


@dataclass
class Settings:
    """All configuration for the vim-game agent."""

    game_url: str = "https://vim-adventures.com/"
    action_delay_ms: int = 500
    max_steps: int = 1000
    screenshot_dir: str = "logs/screenshots"
    log_file: str = "logs/run.jsonl"
    anthropic_api_key: str = ""
    model: str = "claude-sonnet-4-6"
    loop_detection_threshold: int = 5
    browser_headless: bool = False
    allowed_keys: tuple = ("h", "j", "k", "l")

    def __post_init__(self):
        if not self.anthropic_api_key:
            self.anthropic_api_key = os.environ.get("ANTHROPIC_API_KEY", "")

    @classmethod
    def for_local_game(cls, html_path: str, **kwargs) -> "Settings":
        """Create settings pointing to a local game file."""
        abs_path = Path(html_path).resolve()
        return cls(game_url=f"file://{abs_path}", **kwargs)

    def ensure_dirs(self) -> None:
        """Create output directories if they don't exist."""
        Path(self.screenshot_dir).mkdir(parents=True, exist_ok=True)
        Path(self.log_file).parent.mkdir(parents=True, exist_ok=True)
