"""Execution layer — sends keyboard events via Playwright."""

from playwright.sync_api import Page


class Executor:
    """Sends validated keyboard input to a Playwright page."""

    def __init__(self, allowed_keys: tuple[str, ...] = ("h", "j", "k", "l")):
        self._allowed_keys = allowed_keys

    def press_key(self, page: Page, key: str) -> None:
        """Press a single key on the page.

        Args:
            page: Playwright page instance.
            key: Single character key to press. Must be in allowed_keys.

        Raises:
            ValueError: If key is not in the allowed set.
        """
        if key not in self._allowed_keys:
            raise ValueError(
                f"Key '{key}' not in allowed keys: {self._allowed_keys}"
            )
        page.keyboard.press(key)
