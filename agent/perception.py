"""Perception module — screenshot capture, text extraction, hashing."""

import hashlib
import io
from pathlib import Path

from PIL import Image
import pytesseract
from playwright.sync_api import Page


class Perception:
    """Captures and analyzes game state from a Playwright page."""

    def capture_screenshot(self, page: Page) -> bytes:
        """Capture a full-page screenshot as PNG bytes."""
        return page.screenshot(type="png")

    def save_screenshot(self, data: bytes, step: int, directory: str) -> str:
        """Save screenshot bytes to disk.

        Returns:
            Absolute path to the saved file.
        """
        Path(directory).mkdir(parents=True, exist_ok=True)
        filename = f"step_{step:04d}.png"
        filepath = str(Path(directory) / filename)
        with open(filepath, "wb") as f:
            f.write(data)
        return filepath

    def extract_text_dom(self, page: Page) -> str:
        """Extract visible text from DOM elements."""
        parts = []
        for selector in ["#status", "#map", "#message"]:
            try:
                el = page.query_selector(selector)
                if el:
                    text = el.inner_text()
                    if text.strip():
                        parts.append(text.strip())
            except Exception:
                continue
        return "\n".join(parts)

    def extract_text_ocr(self, screenshot_bytes: bytes) -> str:
        """Extract text from screenshot using OCR (pytesseract)."""
        image = Image.open(io.BytesIO(screenshot_bytes))
        return pytesseract.image_to_string(image)

    def extract_text(self, page: Page, screenshot_bytes: bytes | None = None) -> str:
        """Extract text with DOM-first, OCR-fallback strategy."""
        dom_text = self.extract_text_dom(page)
        if len(dom_text.strip()) > 10:
            return dom_text

        # Fallback to OCR
        if screenshot_bytes is None:
            screenshot_bytes = self.capture_screenshot(page)
        return self.extract_text_ocr(screenshot_bytes)

    def compute_screen_hash(self, screenshot_bytes: bytes) -> str:
        """Compute SHA-256 hash of screenshot bytes."""
        return hashlib.sha256(screenshot_bytes).hexdigest()

    def detect_state_change(self, prev_hash: str, curr_hash: str) -> bool:
        """Return True if the screen state has changed."""
        return prev_hash != curr_hash
