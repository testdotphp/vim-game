# Vim Game AI Agent — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a deterministic AI browser game agent that plays vim-movement games via Playwright, records every action, and produces standalone replay scripts — functioning as an AI-powered Tool-Assisted Speedrun recorder.

**Architecture:** Six-layer separation: Agent Controller (decision loop), Perception Module (screenshots + text + hashing), AI Decision Engine (Claude vision API), Execution Layer (Playwright keyboard), State Recorder (JSONL), and Replay Generator (standalone script). A strict observe→decide→execute→record→wait loop enforces one action per cycle with deterministic timing. A local mock game provides the test fixture and serves as an extensible local game.

**Tech Stack:** Python 3.11+, Playwright (sync API), Anthropic Claude API (vision), pytesseract, Pillow, pytest, JSONL logging

---

## File Structure

```
vim-game/
├── agent/
│   ├── __init__.py          # Package init, exports all modules
│   ├── controller.py        # Agent control loop, step management, timing
│   ├── perception.py        # Screenshot capture, text extraction, OCR, hashing
│   ├── decision_engine.py   # Claude vision API integration, structured decisions
│   ├── executor.py          # Playwright keyboard input, key validation
│   ├── recorder.py          # JSONL state recording, step serialization
│   └── replay.py            # Standalone replay script generator
├── config/
│   ├── __init__.py
│   └── settings.py          # Dataclass config, env var loading, defaults
├── game/
│   ├── index.html           # Local vim game (mock + extensible)
│   ├── game.js              # Game logic: grid, movement, levels, scoring
│   └── style.css            # Game styling
├── logs/                    # Runtime output (gitignored)
│   ├── screenshots/         # Per-step PNG captures
│   └── *.jsonl              # Run logs
├── tests/
│   ├── __init__.py
│   ├── conftest.py          # Shared fixtures: browser, page, mock game server
│   ├── test_config.py       # Settings tests
│   ├── test_executor.py     # Keyboard execution tests
│   ├── test_perception.py   # Screenshot, text, hash tests
│   ├── test_recorder.py     # JSONL recording tests
│   ├── test_replay.py       # Replay generation tests
│   ├── test_decision.py     # Decision engine tests (mocked API)
│   ├── test_controller.py   # Control loop tests
│   └── test_integration.py  # End-to-end with mock game
├── main.py                  # CLI entry point
├── requirements.txt         # Pinned dependencies
├── .gitignore
└── pytest.ini               # Pytest configuration
```

---

## PHASE 1: Project Scaffolding & Playwright Browser Control

### Task 1: Initialize Project Structure

**Files:**
- Create: `requirements.txt`
- Create: `.gitignore`
- Create: `pytest.ini`
- Create: `agent/__init__.py`
- Create: `config/__init__.py`
- Create: `tests/__init__.py`

- [ ] **Step 1: Initialize git repo**

```bash
cd /home/teedge/projects/vim-game
git init
```

- [ ] **Step 2: Create requirements.txt**

```text
playwright==1.52.0
anthropic==0.49.0
pytesseract==0.3.13
Pillow==11.2.1
pytest==8.3.5
pytest-asyncio==0.25.3
```

- [ ] **Step 3: Create .gitignore**

```text
__pycache__/
*.pyc
.pytest_cache/
logs/
*.egg-info/
dist/
build/
.env
venv/
```

- [ ] **Step 4: Create pytest.ini**

```ini
[pytest]
testpaths = tests
python_files = test_*.py
python_functions = test_*
```

- [ ] **Step 5: Create package init files**

`agent/__init__.py`:
```python
"""Vim Game AI Agent — modular autonomous game player."""
```

`config/__init__.py`:
```python
"""Configuration management."""
```

`tests/__init__.py`:
```python
"""Test suite for vim-game agent."""
```

- [ ] **Step 6: Create logs directories**

```bash
mkdir -p logs/screenshots
```

- [ ] **Step 7: Install dependencies**

```bash
pip install -r requirements.txt
playwright install chromium
```

- [ ] **Step 8: Commit**

```bash
git add requirements.txt .gitignore pytest.ini agent/__init__.py config/__init__.py tests/__init__.py
git commit -m "feat: initialize project structure with dependencies"
```

---

### Task 2: Local Mock Game Page

**Files:**
- Create: `game/index.html`
- Create: `game/game.js`
- Create: `game/style.css`

This mock game is also the local game the user will extend. It must be production-quality.

- [ ] **Step 1: Create game/style.css**

```css
* {
    margin: 0;
    padding: 0;
    box-sizing: border-box;
}

body {
    background: #1a1a2e;
    color: #e0e0e0;
    font-family: 'Courier New', monospace;
    display: flex;
    justify-content: center;
    align-items: center;
    min-height: 100vh;
}

#game-container {
    text-align: center;
}

#status {
    font-size: 18px;
    margin-bottom: 10px;
    color: #00ff88;
}

#map {
    font-size: 20px;
    line-height: 1.2;
    letter-spacing: 2px;
    background: #16213e;
    padding: 20px;
    border: 2px solid #0f3460;
    border-radius: 8px;
    display: inline-block;
    white-space: pre;
}

#message {
    font-size: 16px;
    margin-top: 10px;
    color: #e94560;
    min-height: 24px;
}

.player { color: #00ff88; }
.wall { color: #555; }
.goal { color: #ffd700; }
.coin { color: #ff6b6b; }
```

- [ ] **Step 2: Create game/game.js**

```javascript
(function() {
    "use strict";

    const LEVELS = [
        {
            map: [
                "##########",
                "#@.......#",
                "#..###...#",
                "#..#.....#",
                "#..#.###.#",
                "#........#",
                "#.###.#..#",
                "#.......G#",
                "##########"
            ],
            coins: [[2, 5], [4, 7], [6, 2]],
            name: "Level 1: The Basics"
        },
        {
            map: [
                "############",
                "#@.........#",
                "#.####.###.#",
                "#.#........#",
                "#.#.######.#",
                "#..........#",
                "#.######.#.#",
                "#........#.#",
                "#.########.#",
                "#.........G#",
                "############"
            ],
            coins: [[1, 5], [3, 8], [5, 3], [7, 6], [9, 2]],
            name: "Level 2: The Maze"
        },
        {
            map: [
                "##############",
                "#@...........#",
                "#.##.##.##.#.#",
                "#............#",
                "#.##.##.##.#.#",
                "#............#",
                "#.##.##.##.#.#",
                "#...........G#",
                "##############"
            ],
            coins: [[1, 4], [1, 8], [3, 2], [3, 6], [3, 10], [5, 4], [5, 8], [7, 2]],
            name: "Level 3: The Gauntlet"
        }
    ];

    const KEY_MAP = {
        "h": [0, -1],   // left
        "j": [1, 0],    // down
        "k": [-1, 0],   // up
        "l": [0, 1]     // right
    };

    let state = {
        level: 0,
        playerRow: 0,
        playerCol: 0,
        grid: [],
        coins: new Set(),
        coinsCollected: 0,
        totalCoins: 0,
        steps: 0,
        won: false,
        message: ""
    };

    function initLevel(levelIndex) {
        const level = LEVELS[levelIndex];
        if (!level) {
            state.won = true;
            state.message = "ALL LEVELS COMPLETE! Total steps: " + state.steps;
            render();
            return;
        }

        state.level = levelIndex;
        state.grid = level.map.map(row => row.split(""));
        state.coins = new Set();
        state.coinsCollected = 0;
        state.won = false;
        state.message = level.name;

        // Find player start position
        for (let r = 0; r < state.grid.length; r++) {
            for (let c = 0; c < state.grid[r].length; c++) {
                if (state.grid[r][c] === "@") {
                    state.playerRow = r;
                    state.playerCol = c;
                    state.grid[r][c] = ".";
                }
            }
        }

        // Place coins
        level.coins.forEach(([r, c]) => {
            if (state.grid[r] && state.grid[r][c] === ".") {
                state.coins.add(r + "," + c);
            }
        });
        state.totalCoins = state.coins.size;

        render();
    }

    function movePlayer(key) {
        if (state.won) return false;

        const delta = KEY_MAP[key];
        if (!delta) return false;

        const newRow = state.playerRow + delta[0];
        const newCol = state.playerCol + delta[1];

        // Bounds check
        if (newRow < 0 || newRow >= state.grid.length) return false;
        if (newCol < 0 || newCol >= state.grid[newRow].length) return false;

        // Wall check
        if (state.grid[newRow][newCol] === "#") {
            state.message = "Blocked by wall!";
            render();
            return false;
        }

        // Move
        state.playerRow = newRow;
        state.playerCol = newCol;
        state.steps++;

        // Coin collection
        const coinKey = newRow + "," + newCol;
        if (state.coins.has(coinKey)) {
            state.coins.delete(coinKey);
            state.coinsCollected++;
            state.message = "Coin collected! (" + state.coinsCollected + "/" + state.totalCoins + ")";
        } else {
            state.message = "";
        }

        // Goal check
        if (state.grid[newRow][newCol] === "G") {
            if (state.coins.size === 0) {
                state.message = "Level complete!";
                render();
                setTimeout(() => initLevel(state.level + 1), 500);
                return true;
            } else {
                state.message = "Collect all coins first! (" + state.coinsCollected + "/" + state.totalCoins + ")";
            }
        }

        render();
        return true;
    }

    function render() {
        const statusEl = document.getElementById("status");
        const mapEl = document.getElementById("map");
        const messageEl = document.getElementById("message");

        statusEl.textContent = "Level: " + (state.level + 1) +
            " | Steps: " + state.steps +
            " | Coins: " + state.coinsCollected + "/" + state.totalCoins;

        let display = "";
        for (let r = 0; r < state.grid.length; r++) {
            for (let c = 0; c < state.grid[r].length; c++) {
                if (r === state.playerRow && c === state.playerCol) {
                    display += "@";
                } else if (state.coins.has(r + "," + c)) {
                    display += "o";
                } else {
                    display += state.grid[r][c];
                }
            }
            display += "\n";
        }
        mapEl.textContent = display.trimEnd();

        messageEl.textContent = state.message;

        // Expose state for agent text extraction
        document.title = "VimGame | L" + (state.level + 1) +
            " S" + state.steps +
            " C" + state.coinsCollected + "/" + state.totalCoins +
            (state.won ? " | WON" : "");
    }

    function handleKeyDown(e) {
        const key = e.key.toLowerCase();
        if (key in KEY_MAP) {
            e.preventDefault();
            movePlayer(key);
        }
    }

    // Expose for programmatic control (agent testing)
    window.VimGame = {
        getState: () => ({...state, coins: Array.from(state.coins)}),
        reset: (levelIndex) => { state.steps = 0; state.coinsCollected = 0; initLevel(levelIndex || 0); },
        movePlayer: movePlayer
    };

    document.addEventListener("keydown", handleKeyDown);
    initLevel(0);
})();
```

- [ ] **Step 3: Create game/index.html**

```html
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>VimGame | L1 S0 C0/0</title>
    <link rel="stylesheet" href="style.css">
</head>
<body>
    <div id="game-container">
        <h1>Vim Game</h1>
        <div id="status">Level: 1 | Steps: 0 | Coins: 0/0</div>
        <div id="map"></div>
        <div id="message"></div>
        <div id="controls">
            <p style="color: #666; margin-top: 15px;">h=left  j=down  k=up  l=right</p>
        </div>
    </div>
    <script src="game.js"></script>
</body>
</html>
```

- [ ] **Step 4: Verify game loads in browser**

```bash
cd /home/teedge/projects/vim-game
python -c "
from playwright.sync_api import sync_playwright
import pathlib
with sync_playwright() as p:
    browser = p.chromium.launch(headless=True)
    page = browser.new_page()
    page.goto('file://' + str(pathlib.Path('game/index.html').resolve()))
    title = page.title()
    text = page.inner_text('#map')
    print('Title:', title)
    print('Map loaded:', '@' in text)
    print('Map text:')
    print(text)
    browser.close()
"
```

Expected: Title contains "VimGame", map contains `@` player character.

- [ ] **Step 5: Commit**

```bash
git add game/
git commit -m "feat: create local vim game with grid movement, coins, and levels"
```

---

### Task 3: Configuration Module

**Files:**
- Create: `config/settings.py`
- Create: `tests/test_config.py`

- [ ] **Step 1: Write the failing test**

`tests/test_config.py`:
```python
import os
import pytest
from config.settings import Settings


def test_default_settings():
    s = Settings()
    assert s.game_url == "https://vim-adventures.com/"
    assert s.action_delay_ms == 500
    assert s.max_steps == 1000
    assert s.screenshot_dir == "logs/screenshots"
    assert s.log_file == "logs/run.jsonl"
    assert s.model == "claude-sonnet-4-6"
    assert s.loop_detection_threshold == 5
    assert s.browser_headless is False
    assert s.allowed_keys == ("h", "j", "k", "l")


def test_custom_settings():
    s = Settings(game_url="http://localhost:8000", action_delay_ms=200, max_steps=50)
    assert s.game_url == "http://localhost:8000"
    assert s.action_delay_ms == 200
    assert s.max_steps == 50


def test_api_key_from_env(monkeypatch):
    monkeypatch.setenv("ANTHROPIC_API_KEY", "test-key-123")
    s = Settings()
    assert s.anthropic_api_key == "test-key-123"


def test_api_key_explicit_overrides_env(monkeypatch):
    monkeypatch.setenv("ANTHROPIC_API_KEY", "env-key")
    s = Settings(anthropic_api_key="explicit-key")
    assert s.anthropic_api_key == "explicit-key"


def test_local_game_url():
    s = Settings.for_local_game("/path/to/game/index.html")
    assert s.game_url.startswith("file://")
    assert "index.html" in s.game_url


def test_ensure_dirs_creates_screenshot_dir(tmp_path):
    s = Settings(screenshot_dir=str(tmp_path / "shots"), log_file=str(tmp_path / "run.jsonl"))
    s.ensure_dirs()
    assert (tmp_path / "shots").is_dir()
```

- [ ] **Step 2: Run test to verify it fails**

```bash
pytest tests/test_config.py -v
```

Expected: FAIL — `ModuleNotFoundError: No module named 'config.settings'`

- [ ] **Step 3: Write implementation**

`config/settings.py`:
```python
"""Agent configuration with sensible defaults and env var overrides."""

from dataclasses import dataclass, field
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
```

- [ ] **Step 4: Run test to verify it passes**

```bash
pytest tests/test_config.py -v
```

Expected: All 6 tests PASS.

- [ ] **Step 5: Commit**

```bash
git add config/settings.py tests/test_config.py
git commit -m "feat: add configuration module with env var support"
```

---

### Task 4: Executor Module (Playwright Keyboard)

**Files:**
- Create: `agent/executor.py`
- Create: `tests/test_executor.py`
- Create: `tests/conftest.py`

- [ ] **Step 1: Create shared test fixtures**

`tests/conftest.py`:
```python
"""Shared test fixtures for playwright-based tests."""

import pathlib
import pytest
from playwright.sync_api import sync_playwright


GAME_PATH = pathlib.Path(__file__).parent.parent / "game" / "index.html"
GAME_URL = f"file://{GAME_PATH.resolve()}"


@pytest.fixture(scope="session")
def browser():
    """Launch browser once per test session."""
    with sync_playwright() as p:
        b = p.chromium.launch(headless=True)
        yield b
        b.close()


@pytest.fixture
def page(browser):
    """Fresh page per test, navigated to mock game."""
    p = browser.new_page()
    p.goto(GAME_URL)
    p.wait_for_selector("#map")
    yield p
    p.close()
```

- [ ] **Step 2: Write the failing test**

`tests/test_executor.py`:
```python
import pytest
from agent.executor import Executor


ALLOWED_KEYS = ("h", "j", "k", "l")


def test_press_valid_key(page):
    """Pressing 'l' should move player right."""
    executor = Executor(allowed_keys=ALLOWED_KEYS)

    # Get initial state
    state_before = page.evaluate("window.VimGame.getState()")
    initial_col = state_before["playerCol"]

    # Press 'l' (right)
    executor.press_key(page, "l")

    state_after = page.evaluate("window.VimGame.getState()")
    assert state_after["playerCol"] == initial_col + 1
    assert state_after["steps"] == 1


def test_press_invalid_key_raises(page):
    """Keys outside allowed set must be rejected."""
    executor = Executor(allowed_keys=ALLOWED_KEYS)
    with pytest.raises(ValueError, match="not in allowed keys"):
        executor.press_key(page, "x")


def test_press_multiple_keys_sequentially(page):
    """Multiple valid keys move player correctly."""
    executor = Executor(allowed_keys=ALLOWED_KEYS)

    # Move right 3, down 1
    for key in ["l", "l", "l", "j"]:
        executor.press_key(page, key)

    state = page.evaluate("window.VimGame.getState()")
    assert state["steps"] == 4


def test_wall_collision_does_not_crash(page):
    """Pressing into a wall shouldn't error (game handles it)."""
    executor = Executor(allowed_keys=ALLOWED_KEYS)
    # Press 'k' (up) — player starts at row 1, row 0 is wall
    executor.press_key(page, "k")
    state = page.evaluate("window.VimGame.getState()")
    # Step count may or may not increase depending on game logic
    # But no exception should occur
```

- [ ] **Step 3: Run test to verify it fails**

```bash
pytest tests/test_executor.py -v
```

Expected: FAIL — `ModuleNotFoundError: No module named 'agent.executor'`

- [ ] **Step 4: Write implementation**

`agent/executor.py`:
```python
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
```

- [ ] **Step 5: Run test to verify it passes**

```bash
pytest tests/test_executor.py -v
```

Expected: All 4 tests PASS.

- [ ] **Step 6: Commit**

```bash
git add agent/executor.py tests/test_executor.py tests/conftest.py
git commit -m "feat: add executor module with key validation and Playwright input"
```

---

### Task 5: Basic main.py Entry Point

**Files:**
- Create: `main.py`

- [ ] **Step 1: Create main.py with argument parsing and browser launch**

`main.py`:
```python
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
```

- [ ] **Step 2: Verify it runs with local game**

```bash
python main.py --local-game game/index.html --headless
```

Expected output:
```
[vim-agent] Opening: file:///home/teedge/projects/vim-game/game/index.html
[vim-agent] Delay: 500ms | Max steps: 1000
[vim-agent] Page loaded: VimGame | L1 S0 C0/3
[vim-agent] Agent loop not yet implemented. Closing.
```

- [ ] **Step 3: Commit**

```bash
git add main.py
git commit -m "feat: add CLI entry point with argument parsing and browser launch"
```

---

**PHASE 1 CHECKPOINT:** Project scaffolding complete. We have: git repo, dependencies, local game with 3 levels, config module, executor module, basic CLI entry point. All tests pass. Ask whether to continue to Phase 2.

---

## PHASE 2: Observation System

### Task 6: Screenshot Capture

**Files:**
- Create: `agent/perception.py`
- Modify: `tests/test_perception.py`

- [ ] **Step 1: Write the failing test**

`tests/test_perception.py`:
```python
import os
import pytest
from pathlib import Path
from agent.perception import Perception


def test_capture_screenshot_returns_bytes(page):
    perc = Perception()
    data = perc.capture_screenshot(page)
    assert isinstance(data, bytes)
    assert len(data) > 0
    # PNG magic bytes
    assert data[:4] == b"\x89PNG"


def test_save_screenshot_creates_file(page, tmp_path):
    perc = Perception()
    data = perc.capture_screenshot(page)
    path = perc.save_screenshot(data, step=0, directory=str(tmp_path))
    assert Path(path).exists()
    assert Path(path).suffix == ".png"
    assert "step_000" in path
```

- [ ] **Step 2: Run test to verify it fails**

```bash
pytest tests/test_perception.py::test_capture_screenshot_returns_bytes -v
pytest tests/test_perception.py::test_save_screenshot_creates_file -v
```

Expected: FAIL — `ModuleNotFoundError: No module named 'agent.perception'`

- [ ] **Step 3: Write implementation**

`agent/perception.py`:
```python
"""Perception module — screenshot capture, text extraction, hashing."""

import hashlib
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
```

- [ ] **Step 4: Run test to verify it passes**

```bash
pytest tests/test_perception.py -v
```

Expected: Both tests PASS.

- [ ] **Step 5: Commit**

```bash
git add agent/perception.py tests/test_perception.py
git commit -m "feat: add perception module with screenshot capture and save"
```

---

### Task 7: Text Extraction (DOM + OCR Fallback)

**Files:**
- Modify: `agent/perception.py`
- Modify: `tests/test_perception.py`

- [ ] **Step 1: Write the failing tests**

Append to `tests/test_perception.py`:
```python
def test_extract_text_from_dom(page):
    """DOM extraction should return map and status text."""
    perc = Perception()
    text = perc.extract_text_dom(page)
    assert "@" in text  # player character
    assert "Level" in text
    assert "Steps" in text


def test_extract_text_ocr(page, tmp_path):
    """OCR should extract readable text from screenshot."""
    perc = Perception()
    screenshot = perc.capture_screenshot(page)
    text = perc.extract_text_ocr(screenshot)
    # OCR may be imperfect, but should get some content
    assert isinstance(text, str)
    assert len(text) > 0


def test_extract_text_with_fallback(page):
    """Combined extraction: DOM first, OCR fallback."""
    perc = Perception()
    text = perc.extract_text(page)
    assert "@" in text
    assert len(text) > 10
```

- [ ] **Step 2: Run tests to verify they fail**

```bash
pytest tests/test_perception.py::test_extract_text_from_dom -v
```

Expected: FAIL — `AttributeError: 'Perception' object has no attribute 'extract_text_dom'`

- [ ] **Step 3: Add text extraction to perception.py**

Add these methods to the `Perception` class in `agent/perception.py`:
```python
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
        import io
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
```

- [ ] **Step 4: Run tests to verify they pass**

```bash
pytest tests/test_perception.py -v
```

Expected: All 5 tests PASS.

- [ ] **Step 5: Commit**

```bash
git add agent/perception.py tests/test_perception.py
git commit -m "feat: add DOM and OCR text extraction with fallback"
```

---

### Task 8: Screen Hashing and State Change Detection

**Files:**
- Modify: `agent/perception.py`
- Modify: `tests/test_perception.py`

- [ ] **Step 1: Write the failing tests**

Append to `tests/test_perception.py`:
```python
def test_compute_screen_hash(page):
    perc = Perception()
    data = perc.capture_screenshot(page)
    h = perc.compute_screen_hash(data)
    assert isinstance(h, str)
    assert len(h) == 64  # SHA-256 hex


def test_same_state_same_hash(page):
    """Two screenshots of unchanged state should produce the same hash."""
    perc = Perception()
    h1 = perc.compute_screen_hash(perc.capture_screenshot(page))
    h2 = perc.compute_screen_hash(perc.capture_screenshot(page))
    assert h1 == h2


def test_different_state_different_hash(page):
    """Moving the player should change the hash."""
    from agent.executor import Executor
    perc = Perception()
    executor = Executor()

    h1 = perc.compute_screen_hash(perc.capture_screenshot(page))
    executor.press_key(page, "l")
    page.wait_for_timeout(100)
    h2 = perc.compute_screen_hash(perc.capture_screenshot(page))
    assert h1 != h2


def test_detect_state_change():
    perc = Perception()
    assert perc.detect_state_change("aaa", "bbb") is True
    assert perc.detect_state_change("aaa", "aaa") is False
```

- [ ] **Step 2: Run tests to verify they fail**

```bash
pytest tests/test_perception.py::test_compute_screen_hash -v
```

Expected: FAIL — `AttributeError: 'Perception' object has no attribute 'compute_screen_hash'`

- [ ] **Step 3: Add hashing methods to perception.py**

Add to `Perception` class:
```python
    def compute_screen_hash(self, screenshot_bytes: bytes) -> str:
        """Compute SHA-256 hash of screenshot bytes."""
        return hashlib.sha256(screenshot_bytes).hexdigest()

    def detect_state_change(self, prev_hash: str, curr_hash: str) -> bool:
        """Return True if the screen state has changed."""
        return prev_hash != curr_hash
```

- [ ] **Step 4: Run tests to verify they pass**

```bash
pytest tests/test_perception.py -v
```

Expected: All 9 tests PASS.

- [ ] **Step 5: Commit**

```bash
git add agent/perception.py tests/test_perception.py
git commit -m "feat: add screen hashing and state change detection"
```

---

**PHASE 2 CHECKPOINT:** Observation system complete. Perception module handles: screenshot capture/save, DOM text extraction, OCR fallback, SHA-256 hashing, state change detection. Ask whether to continue to Phase 3.

---

## PHASE 3: Agent Control Loop

### Task 9: Data Models

**Files:**
- Create: `agent/models.py`
- Modify: `agent/__init__.py`

- [ ] **Step 1: Create data models**

`agent/models.py`:
```python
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
        decision: Decision,
        observation: Observation,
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
```

- [ ] **Step 2: Verify models import cleanly**

```bash
python -c "from agent.models import Observation, Decision, StepRecord; print('OK')"
```

Expected: `OK`

- [ ] **Step 3: Commit**

```bash
git add agent/models.py
git commit -m "feat: add shared data models for observation, decision, and step records"
```

---

### Task 10: Controller Implementation

**Files:**
- Create: `agent/controller.py`
- Create: `tests/test_controller.py`

- [ ] **Step 1: Write the failing test**

`tests/test_controller.py`:
```python
import pytest
from unittest.mock import MagicMock, patch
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


def test_controller_runs_n_steps(page):
    """Controller should execute exactly max_steps cycles."""
    settings = Settings(
        action_delay_ms=0,
        max_steps=5,
        screenshot_dir="/tmp/vim-test-shots",
        log_file="/tmp/vim-test.jsonl",
    )
    engine = FakeDecisionEngine(["l", "l", "l", "j", "l"])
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
    engine = FakeDecisionEngine(["l", "l", "j"])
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
```

- [ ] **Step 2: Run tests to verify they fail**

```bash
pytest tests/test_controller.py -v
```

Expected: FAIL — `ModuleNotFoundError: No module named 'agent.controller'`

- [ ] **Step 3: Write implementation**

`agent/controller.py`:
```python
"""Agent controller — the main decision loop."""

import time
from dataclasses import dataclass, field

from playwright.sync_api import Page

from agent.executor import Executor
from agent.models import Decision, Observation, StepRecord
from agent.perception import Perception
from config.settings import Settings


@dataclass
class RunResult:
    """Result of an agent run."""
    steps_taken: int = 0
    records: list[StepRecord] = field(default_factory=list)
    stopped_reason: str = ""


class AgentController:
    """Orchestrates the observe→decide→execute→record loop."""

    def __init__(self, page: Page, settings: Settings, decision_engine):
        self._page = page
        self._settings = settings
        self._decision_engine = decision_engine
        self._perception = Perception()
        self._executor = Executor(allowed_keys=settings.allowed_keys)
        self._step = 0
        self._recent_actions: list[str] = []
        self._records: list[StepRecord] = []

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

            # 5. Wait
            if self._settings.action_delay_ms > 0:
                time.sleep(self._settings.action_delay_ms / 1000.0)

            # Track recent actions
            self._recent_actions.append(decision.key)
            if len(self._recent_actions) > 20:
                self._recent_actions = self._recent_actions[-20:]

        result.steps_taken = self._step + 1
        result.stopped_reason = "max_steps_reached"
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
        return record
```

- [ ] **Step 4: Run tests to verify they pass**

```bash
pytest tests/test_controller.py -v
```

Expected: All 3 tests PASS.

- [ ] **Step 5: Commit**

```bash
git add agent/controller.py agent/models.py tests/test_controller.py
git commit -m "feat: add agent controller with strict observe-decide-execute-record loop"
```

---

**PHASE 3 CHECKPOINT:** Control loop complete. AgentController orchestrates the strict cycle. Data models shared across all modules. Ask whether to continue to Phase 4.

---

## PHASE 4: AI Decision Integration

### Task 11: Decision Engine with Claude Vision API

**Files:**
- Create: `agent/decision_engine.py`
- Create: `tests/test_decision.py`

- [ ] **Step 1: Write the failing test (mocked API)**

`tests/test_decision.py`:
```python
import json
import base64
import pytest
from unittest.mock import MagicMock, patch
from agent.decision_engine import ClaudeDecisionEngine
from agent.models import Observation


def _make_observation(step: int = 0) -> Observation:
    """Create a minimal observation for testing."""
    # 1x1 white PNG (smallest valid PNG)
    png_bytes = (
        b"\x89PNG\r\n\x1a\n\x00\x00\x00\rIHDR\x00\x00\x00\x01"
        b"\x00\x00\x00\x01\x08\x02\x00\x00\x00\x90wS\xde\x00"
        b"\x00\x00\x0cIDATx\x9cc\xf8\x0f\x00\x00\x01\x01\x00"
        b"\x05\x18\xd8N\x00\x00\x00\x00IEND\xaeB`\x82"
    )
    return Observation(
        screenshot_path="/tmp/test.png",
        screenshot_bytes=png_bytes,
        visible_text="Level: 1 | Steps: 5 | Coins: 1/3\n##########\n#....@...#\n#..###...#\n#........G#\n##########",
        screen_hash="abc123",
        step_number=step,
        recent_actions=["l", "l", "j"],
    )


def test_decision_engine_returns_valid_decision():
    """Engine should return a Decision with valid key."""
    mock_response = MagicMock()
    mock_response.content = [
        MagicMock(text='{"action": "press_key", "key": "l", "reason": "moving right toward goal"}')
    ]

    mock_client = MagicMock()
    mock_client.messages.create.return_value = mock_response

    engine = ClaudeDecisionEngine(
        api_key="test-key",
        model="claude-sonnet-4-6",
    )
    engine._client = mock_client

    obs = _make_observation()
    decision = engine.decide(obs)

    assert decision.action == "press_key"
    assert decision.key in ("h", "j", "k", "l")
    assert len(decision.reason) > 0


def test_decision_engine_sends_screenshot():
    """Engine must include the screenshot in the API call."""
    mock_response = MagicMock()
    mock_response.content = [
        MagicMock(text='{"action": "press_key", "key": "j", "reason": "going down"}')
    ]

    mock_client = MagicMock()
    mock_client.messages.create.return_value = mock_response

    engine = ClaudeDecisionEngine(api_key="test-key", model="claude-sonnet-4-6")
    engine._client = mock_client

    obs = _make_observation()
    engine.decide(obs)

    call_args = mock_client.messages.create.call_args
    messages = call_args.kwargs.get("messages") or call_args[1].get("messages")
    content = messages[0]["content"]

    # Should have image block
    has_image = any(
        isinstance(block, dict) and block.get("type") == "image"
        for block in content
    )
    assert has_image


def test_decision_engine_handles_malformed_response():
    """Engine should handle non-JSON responses gracefully."""
    mock_response = MagicMock()
    mock_response.content = [MagicMock(text="I think you should go left")]

    mock_client = MagicMock()
    mock_client.messages.create.return_value = mock_response

    engine = ClaudeDecisionEngine(api_key="test-key", model="claude-sonnet-4-6")
    engine._client = mock_client

    obs = _make_observation()
    decision = engine.decide(obs)

    # Should still return a valid decision (fallback)
    assert decision.key in ("h", "j", "k", "l")


def test_decision_engine_validates_key():
    """Engine should reject keys outside the allowed set."""
    mock_response = MagicMock()
    mock_response.content = [
        MagicMock(text='{"action": "press_key", "key": "w", "reason": "invalid key"}')
    ]

    mock_client = MagicMock()
    mock_client.messages.create.return_value = mock_response

    engine = ClaudeDecisionEngine(api_key="test-key", model="claude-sonnet-4-6")
    engine._client = mock_client

    obs = _make_observation()
    decision = engine.decide(obs)

    # Should fallback to a valid key
    assert decision.key in ("h", "j", "k", "l")
```

- [ ] **Step 2: Run tests to verify they fail**

```bash
pytest tests/test_decision.py -v
```

Expected: FAIL — `ModuleNotFoundError: No module named 'agent.decision_engine'`

- [ ] **Step 3: Write implementation**

`agent/decision_engine.py`:
```python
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
        # Try to extract JSON from response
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
        # Avoid repeating the last action if possible
        avoid = recent_actions[-1] if recent_actions else None
        choices = [k for k in ALLOWED_KEYS if k != avoid] or list(ALLOWED_KEYS)
        key = random.choice(choices)
        return Decision(
            action="press_key",
            key=key,
            reason=f"fallback ({reason})",
        )
```

- [ ] **Step 4: Run tests to verify they pass**

```bash
pytest tests/test_decision.py -v
```

Expected: All 4 tests PASS.

- [ ] **Step 5: Commit**

```bash
git add agent/decision_engine.py tests/test_decision.py
git commit -m "feat: add Claude vision decision engine with structured JSON output"
```

---

**PHASE 4 CHECKPOINT:** AI decision engine integrated. Claude vision API sends screenshot + text, receives structured JSON action. Fallback handles malformed responses. Ask whether to continue to Phase 5.

---

## PHASE 5: State Recorder & Structured Logging

### Task 12: JSONL Recorder

**Files:**
- Create: `agent/recorder.py`
- Create: `tests/test_recorder.py`

- [ ] **Step 1: Write the failing test**

`tests/test_recorder.py`:
```python
import json
from pathlib import Path
from agent.recorder import Recorder
from agent.models import StepRecord


def _make_record(step: int = 0) -> StepRecord:
    return StepRecord(
        step_number=step,
        key_pressed="l",
        reasoning="moving right",
        visible_text="##\n#@#\n##",
        screen_hash="abc123def456",
        timestamp="2026-03-27T10:00:00+00:00",
        screenshot_path="/tmp/step_0000.png",
    )


def test_recorder_creates_file(tmp_path):
    log_file = str(tmp_path / "test.jsonl")
    recorder = Recorder(log_file)
    recorder.record_step(_make_record(0))
    recorder.close()
    assert Path(log_file).exists()


def test_recorder_writes_valid_jsonl(tmp_path):
    log_file = str(tmp_path / "test.jsonl")
    recorder = Recorder(log_file)
    recorder.record_step(_make_record(0))
    recorder.record_step(_make_record(1))
    recorder.close()

    lines = Path(log_file).read_text().strip().split("\n")
    assert len(lines) == 2

    for line in lines:
        data = json.loads(line)
        assert "step_number" in data
        assert "key_pressed" in data
        assert "reasoning" in data
        assert "visible_text" in data
        assert "screen_hash" in data
        assert "timestamp" in data
        assert "screenshot_path" in data


def test_recorder_step_numbers_sequential(tmp_path):
    log_file = str(tmp_path / "test.jsonl")
    recorder = Recorder(log_file)
    for i in range(5):
        recorder.record_step(_make_record(i))
    recorder.close()

    lines = Path(log_file).read_text().strip().split("\n")
    for i, line in enumerate(lines):
        data = json.loads(line)
        assert data["step_number"] == i


def test_recorder_load_records(tmp_path):
    log_file = str(tmp_path / "test.jsonl")
    recorder = Recorder(log_file)
    for i in range(3):
        recorder.record_step(_make_record(i))
    recorder.close()

    records = Recorder.load(log_file)
    assert len(records) == 3
    assert all(isinstance(r, StepRecord) for r in records)
```

- [ ] **Step 2: Run tests to verify they fail**

```bash
pytest tests/test_recorder.py -v
```

Expected: FAIL — `ModuleNotFoundError: No module named 'agent.recorder'`

- [ ] **Step 3: Write implementation**

`agent/recorder.py`:
```python
"""State recorder — JSONL structured logging for every agent step."""

import json
from dataclasses import asdict
from pathlib import Path

from agent.models import StepRecord


class Recorder:
    """Appends step records to a JSONL file."""

    def __init__(self, log_file: str):
        self._log_file = log_file
        Path(log_file).parent.mkdir(parents=True, exist_ok=True)
        self._file = open(log_file, "a", encoding="utf-8")

    def record_step(self, record: StepRecord) -> None:
        """Write a single step record as one JSON line."""
        line = json.dumps(asdict(record), ensure_ascii=False)
        self._file.write(line + "\n")
        self._file.flush()

    def close(self) -> None:
        """Close the log file."""
        self._file.close()

    @staticmethod
    def load(log_file: str) -> list[StepRecord]:
        """Load all step records from a JSONL file."""
        records = []
        with open(log_file, "r", encoding="utf-8") as f:
            for line in f:
                line = line.strip()
                if line:
                    data = json.loads(line)
                    records.append(StepRecord(**data))
        return records
```

- [ ] **Step 4: Run tests to verify they pass**

```bash
pytest tests/test_recorder.py -v
```

Expected: All 4 tests PASS.

- [ ] **Step 5: Integrate recorder into controller**

Modify `agent/controller.py` — update `__init__` and `run` to use Recorder:

In `__init__`, add after `self._records`:
```python
        self._recorder = Recorder(settings.log_file)
```

In `_record` method, add after `self._records.append(record)`:
```python
        self._recorder.record_step(record)
```

In `run` method, add before `return result`:
```python
        self._recorder.close()
```

Add import at top of `agent/controller.py`:
```python
from agent.recorder import Recorder
```

- [ ] **Step 6: Run all tests**

```bash
pytest -v
```

Expected: All tests PASS.

- [ ] **Step 7: Commit**

```bash
git add agent/recorder.py agent/controller.py tests/test_recorder.py
git commit -m "feat: add JSONL state recorder with per-step structured logging"
```

---

**PHASE 5 CHECKPOINT:** Recorder writes JSONL with every field per step. Integrated into controller loop. Logging never skipped. Ask whether to continue to Phase 6.

---

## PHASE 6: Replay Generator

### Task 13: Replay Script Generator

**Files:**
- Create: `agent/replay.py`
- Create: `tests/test_replay.py`

- [ ] **Step 1: Write the failing test**

`tests/test_replay.py`:
```python
import json
from pathlib import Path
from agent.replay import ReplayGenerator
from agent.models import StepRecord


def _make_records() -> list[StepRecord]:
    return [
        StepRecord(
            step_number=0,
            key_pressed="l",
            reasoning="go right",
            visible_text="map1",
            screen_hash="hash0",
            timestamp="2026-03-27T10:00:00.000+00:00",
            screenshot_path="logs/screenshots/step_0000.png",
        ),
        StepRecord(
            step_number=1,
            key_pressed="l",
            reasoning="continue right",
            visible_text="map2",
            screen_hash="hash1",
            timestamp="2026-03-27T10:00:00.500+00:00",
            screenshot_path="logs/screenshots/step_0001.png",
        ),
        StepRecord(
            step_number=2,
            key_pressed="j",
            reasoning="go down",
            visible_text="map3",
            screen_hash="hash2",
            timestamp="2026-03-27T10:00:01.000+00:00",
            screenshot_path="logs/screenshots/step_0002.png",
        ),
    ]


def test_generate_replay_script(tmp_path):
    records = _make_records()
    output = str(tmp_path / "replay.py")
    ReplayGenerator.generate(records, "http://example.com/game", output)
    assert Path(output).exists()
    content = Path(output).read_text()
    assert "playwright" in content
    assert '"l"' in content
    assert '"j"' in content


def test_replay_script_is_valid_python(tmp_path):
    records = _make_records()
    output = str(tmp_path / "replay.py")
    ReplayGenerator.generate(records, "http://example.com/game", output)
    content = Path(output).read_text()
    compile(content, output, "exec")  # Syntax check


def test_replay_script_contains_all_steps(tmp_path):
    records = _make_records()
    output = str(tmp_path / "replay.py")
    ReplayGenerator.generate(records, "http://example.com/game", output)
    content = Path(output).read_text()
    assert content.count("page.keyboard.press(") == 3


def test_generate_from_jsonl(tmp_path):
    records = _make_records()
    jsonl_file = str(tmp_path / "run.jsonl")
    from agent.recorder import Recorder
    rec = Recorder(jsonl_file)
    for r in records:
        rec.record_step(r)
    rec.close()

    output = str(tmp_path / "replay.py")
    ReplayGenerator.generate_from_log(jsonl_file, "http://example.com/game", output)
    assert Path(output).exists()
    content = Path(output).read_text()
    assert content.count("page.keyboard.press(") == 3


def test_replay_preserves_timing(tmp_path):
    records = _make_records()
    output = str(tmp_path / "replay.py")
    ReplayGenerator.generate(records, "http://example.com/game", output, delay_ms=500)
    content = Path(output).read_text()
    assert "page.wait_for_timeout(500)" in content
```

- [ ] **Step 2: Run tests to verify they fail**

```bash
pytest tests/test_replay.py -v
```

Expected: FAIL — `ModuleNotFoundError: No module named 'agent.replay'`

- [ ] **Step 3: Write implementation**

`agent/replay.py`:
```python
"""Replay generator — produces standalone Playwright scripts from run logs."""

import json
from pathlib import Path

from agent.models import StepRecord
from agent.recorder import Recorder


class ReplayGenerator:
    """Generates deterministic replay scripts from recorded runs."""

    @staticmethod
    def generate(
        records: list[StepRecord],
        game_url: str,
        output_path: str,
        delay_ms: int = 500,
    ) -> None:
        """Generate a standalone Python replay script.

        Args:
            records: Ordered list of step records.
            game_url: URL the game was played at.
            output_path: Path to write the replay script.
            delay_ms: Delay between actions in milliseconds.
        """
        key_sequence = [(r.step_number, r.key_pressed, r.reasoning) for r in records]

        lines = [
            '"""Deterministic replay — generated by vim-game agent."""',
            "",
            "from playwright.sync_api import sync_playwright",
            "",
            "",
            f'GAME_URL = "{game_url}"',
            f"DELAY_MS = {delay_ms}",
            "",
            "# Recorded action sequence",
            "ACTIONS = [",
        ]

        for step, key, reason in key_sequence:
            escaped_reason = reason.replace('"', '\\"')
            lines.append(f'    ({step}, "{key}", "{escaped_reason}"),')

        lines.extend([
            "]",
            "",
            "",
            "def main():",
            "    with sync_playwright() as p:",
            '        browser = p.chromium.launch(headless=False)',
            "        page = browser.new_page()",
            '        page.goto(GAME_URL, wait_until="domcontentloaded")',
            "        page.wait_for_timeout(1000)",
            "",
            '        print(f"Replaying {len(ACTIONS)} actions...")',
            "",
            "        for step, key, reason in ACTIONS:",
            '            print(f"  Step {step}: press {key} ({reason})")',
            "            page.keyboard.press(key)",
            f"            page.wait_for_timeout({delay_ms})",
            "",
            '        print("Replay complete.")',
            "        page.wait_for_timeout(3000)",
            "        browser.close()",
            "",
            "",
            'if __name__ == "__main__":',
            "    main()",
            "",
        ])

        Path(output_path).parent.mkdir(parents=True, exist_ok=True)
        Path(output_path).write_text("\n".join(lines), encoding="utf-8")

    @staticmethod
    def generate_from_log(
        log_file: str,
        game_url: str,
        output_path: str,
        delay_ms: int = 500,
    ) -> None:
        """Generate replay from a JSONL log file."""
        records = Recorder.load(log_file)
        ReplayGenerator.generate(records, game_url, output_path, delay_ms)
```

- [ ] **Step 4: Run tests to verify they pass**

```bash
pytest tests/test_replay.py -v
```

Expected: All 5 tests PASS.

- [ ] **Step 5: Commit**

```bash
git add agent/replay.py tests/test_replay.py
git commit -m "feat: add replay generator producing standalone Playwright scripts"
```

---

**PHASE 6 CHECKPOINT:** Replay generator creates standalone Python scripts from JSONL logs or StepRecord lists. Scripts reproduce exact keystrokes with configurable timing. Ask whether to continue to Phase 7.

---

## PHASE 7: Loop Detection & Stabilization

### Task 14: Loop Detection via Screen Hashing

**Files:**
- Modify: `agent/controller.py`
- Modify: `tests/test_controller.py`

- [ ] **Step 1: Write the failing test**

Append to `tests/test_controller.py`:
```python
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
```

- [ ] **Step 2: Run test to verify it fails**

```bash
pytest tests/test_controller.py::test_loop_detection_triggers_after_threshold -v
```

Expected: FAIL — loop detection not yet implemented, runs all 20 steps.

- [ ] **Step 3: Add loop detection to controller**

Modify `agent/controller.py`:

Add to `__init__`:
```python
        self._hash_history: list[str] = []
```

Add new method:
```python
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
```

Modify the `run` method loop body — add after the record step and before the wait:
```python
            # Check for loops
            if self._check_loop(observation.screen_hash):
                result.steps_taken = step + 1
                result.stopped_reason = "loop_detected"
                self._recorder.close()
                return result
```

Move the `result.steps_taken = self._step + 1` to before `self._recorder.close()` at the end.

- [ ] **Step 4: Run test to verify it passes**

```bash
pytest tests/test_controller.py -v
```

Expected: All 4 tests PASS.

- [ ] **Step 5: Commit**

```bash
git add agent/controller.py tests/test_controller.py
git commit -m "feat: add loop detection via screen hash history"
```

---

### Task 15: Exploration Fallback When Stuck

**Files:**
- Modify: `agent/decision_engine.py`
- Modify: `agent/controller.py`
- Modify: `tests/test_controller.py`

- [ ] **Step 1: Write the failing test**

Append to `tests/test_controller.py`:
```python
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
    # Should NOT stop at loop_detected because fallback kicked in
    assert result.steps_taken == 15 or result.stopped_reason == "max_steps_reached"
```

- [ ] **Step 2: Run test to verify it fails**

```bash
pytest tests/test_controller.py::test_exploration_fallback_breaks_loop -v
```

Expected: FAIL — `enable_exploration_fallback` parameter not supported.

- [ ] **Step 3: Add exploration fallback**

Modify `agent/controller.py`:

Update `__init__` signature:
```python
    def __init__(self, page, settings, decision_engine, enable_exploration_fallback: bool = False):
```

Add after `self._hash_history`:
```python
        self._enable_exploration_fallback = enable_exploration_fallback
        self._consecutive_same = 0
```

Add new method:
```python
    def _exploration_override(self, decision: Decision) -> Decision:
        """Override the AI decision with a random unexplored direction."""
        import random
        other_keys = [k for k in self._settings.allowed_keys if k != decision.key]
        key = random.choice(other_keys)
        return Decision(
            action="press_key",
            key=key,
            reason=f"exploration fallback (was: {decision.key} -> {decision.reason})",
        )
```

Modify the loop detection section in `run`:
```python
            # Check for loops
            if self._check_loop(observation.screen_hash):
                if self._enable_exploration_fallback:
                    # Override instead of stopping
                    decision = self._exploration_override(decision)
                    self._execute(decision)
                    # Re-record with overridden decision
                    result.records[-1] = self._record(observation, decision)
                    self._hash_history.clear()
                else:
                    result.steps_taken = step + 1
                    result.stopped_reason = "loop_detected"
                    self._recorder.close()
                    return result
```

- [ ] **Step 4: Run tests to verify they pass**

```bash
pytest tests/test_controller.py -v
```

Expected: All 5 tests PASS.

- [ ] **Step 5: Commit**

```bash
git add agent/controller.py tests/test_controller.py
git commit -m "feat: add exploration fallback to break loops"
```

---

**PHASE 7 CHECKPOINT:** Loop detection using screen hash history. Configurable threshold. Optional exploration fallback overrides AI when stuck. Ask whether to continue to Phase 8.

---

## PHASE 8: Integration Testing & Full Wiring

### Task 16: Integration Test with Mock Game

**Files:**
- Create: `tests/test_integration.py`

- [ ] **Step 1: Write integration test**

`tests/test_integration.py`:
```python
"""End-to-end integration test using the mock game."""

import json
from pathlib import Path
import pytest
from agent.controller import AgentController
from agent.models import Decision, Observation
from agent.recorder import Recorder
from agent.replay import ReplayGenerator
from config.settings import Settings


class ScriptedEngine:
    """Plays a known sequence of moves through Level 1."""
    def __init__(self):
        # Path that collects coins and reaches goal in mock game Level 1
        # Map:
        # ##########
        # #@.......#   player at (1,1)
        # #..###...#
        # #..#.....#
        # #..#.###.#
        # #........#   coins at (2,5), (4,7), (6,2)
        # #.###.#..#
        # #.......G#   goal at (7,8)
        # ##########
        self._moves = iter([
            # Move to coin at (2,5): down 1, right 4
            "j", "l", "l", "l", "l",
            # Move to coin at (4,7): down 2, right 2
            "j", "j", "l", "l",
            # Move down to row 5
            "j",
            # Move to coin at (6,2): down 1, left 5
            "j", "h", "h", "h", "h", "h",
            # Move to goal at (7,8): down 1, right 6
            "j", "l", "l", "l", "l", "l", "l",
        ])

    def decide(self, obs: Observation) -> Decision:
        key = next(self._moves, "l")
        return Decision(action="press_key", key=key, reason=f"scripted: {key}")


def test_full_run_produces_log_and_screenshots(page, tmp_path):
    """A full agent run should produce JSONL log and screenshots."""
    settings = Settings(
        action_delay_ms=0,
        max_steps=20,
        screenshot_dir=str(tmp_path / "shots"),
        log_file=str(tmp_path / "run.jsonl"),
    )

    controller = AgentController(
        page=page,
        settings=settings,
        decision_engine=ScriptedEngine(),
    )
    result = controller.run()

    # Check JSONL log exists and has entries
    log_path = Path(tmp_path / "run.jsonl")
    assert log_path.exists()
    records = Recorder.load(str(log_path))
    assert len(records) == result.steps_taken

    # Check screenshots exist
    shots_dir = tmp_path / "shots"
    assert shots_dir.is_dir()
    pngs = list(shots_dir.glob("*.png"))
    assert len(pngs) == result.steps_taken


def test_replay_from_run(page, tmp_path):
    """Generate a replay script from a completed run."""
    settings = Settings(
        action_delay_ms=0,
        max_steps=5,
        screenshot_dir=str(tmp_path / "shots"),
        log_file=str(tmp_path / "run.jsonl"),
    )

    engine = ScriptedEngine()
    controller = AgentController(
        page=page,
        settings=settings,
        decision_engine=engine,
    )
    result = controller.run()

    # Generate replay
    replay_path = str(tmp_path / "replay.py")
    ReplayGenerator.generate_from_log(
        str(tmp_path / "run.jsonl"),
        "file:///game/index.html",
        replay_path,
        delay_ms=100,
    )

    replay_content = Path(replay_path).read_text()
    assert "playwright" in replay_content
    compile(replay_content, replay_path, "exec")

    # Verify action count matches
    assert replay_content.count("page.keyboard.press(") == result.steps_taken


def test_step_records_are_deterministic(page, tmp_path):
    """Two runs with same inputs should produce same key sequences."""
    runs = []
    for i in range(2):
        settings = Settings(
            action_delay_ms=0,
            max_steps=5,
            screenshot_dir=str(tmp_path / f"shots_{i}"),
            log_file=str(tmp_path / f"run_{i}.jsonl"),
        )
        engine = ScriptedEngine()
        controller = AgentController(
            page=page,
            settings=settings,
            decision_engine=engine,
        )
        result = controller.run()
        runs.append([r.key_pressed for r in result.records])
        # Reset game for next run
        page.evaluate("window.VimGame.reset(0)")

    assert runs[0] == runs[1]
```

- [ ] **Step 2: Run integration tests**

```bash
pytest tests/test_integration.py -v
```

Expected: All 3 tests PASS.

- [ ] **Step 3: Commit**

```bash
git add tests/test_integration.py
git commit -m "feat: add end-to-end integration tests with mock game"
```

---

### Task 17: Wire Up main.py with Full Agent

**Files:**
- Modify: `main.py`

- [ ] **Step 1: Update main.py with full agent wiring**

Replace the placeholder section in `main.py` (everything in the `with sync_playwright()` block) with:

```python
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

            from agent.models import Decision, Observation
            import random

            class FallbackEngine:
                def decide(self, obs: Observation) -> Decision:
                    key = random.choice(list(settings.allowed_keys))
                    return Decision(action="press_key", key=key, reason="random fallback (no API key)")

            engine = FallbackEngine()
        else:
            from agent.decision_engine import ClaudeDecisionEngine
            engine = ClaudeDecisionEngine(
                api_key=settings.anthropic_api_key,
                model=settings.model,
            )
            print(f"[vim-agent] Using Claude model: {settings.model}")

        # Run agent
        from agent.controller import AgentController
        controller = AgentController(
            page=page,
            settings=settings,
            decision_engine=engine,
            enable_exploration_fallback=True,
        )

        print(f"[vim-agent] Starting agent loop (max {settings.max_steps} steps)...")
        result = controller.run()

        print(f"[vim-agent] Run complete: {result.steps_taken} steps, reason: {result.stopped_reason}")
        print(f"[vim-agent] Log: {settings.log_file}")

        # Generate replay
        from agent.replay import ReplayGenerator
        replay_path = settings.log_file.replace(".jsonl", "_replay.py")
        ReplayGenerator.generate_from_log(
            settings.log_file,
            settings.game_url,
            replay_path,
            delay_ms=settings.action_delay_ms,
        )
        print(f"[vim-agent] Replay script: {replay_path}")

        browser.close()
```

- [ ] **Step 2: Verify full pipeline with local game**

```bash
python main.py --local-game game/index.html --headless --max-steps 10 --delay 0
```

Expected: Runs 10 steps with random fallback (no API key), produces JSONL log and replay script.

- [ ] **Step 3: Run all tests**

```bash
pytest -v
```

Expected: All tests PASS.

- [ ] **Step 4: Commit**

```bash
git add main.py
git commit -m "feat: wire main.py with full agent pipeline, replay generation, and fallback engine"
```

---

### Task 18: Run Full Suite and Verify

- [ ] **Step 1: Run complete test suite**

```bash
pytest -v --tb=short
```

Expected: All tests across all modules PASS.

- [ ] **Step 2: Verify file structure**

```bash
find /home/teedge/projects/vim-game -type f -not -path '*/__pycache__/*' -not -path '*/.git/*' | sort
```

Expected output matches the planned file structure.

- [ ] **Step 3: Test a full run with the local game**

```bash
python main.py --local-game game/index.html --headless --max-steps 20 --delay 100
```

Verify: JSONL log created in `logs/`, screenshots in `logs/screenshots/`, replay script generated.

- [ ] **Step 4: Run the generated replay**

```bash
python logs/run_replay.py
```

Verify: Replay opens browser and presses keys in exact sequence.

- [ ] **Step 5: Final commit**

```bash
git add -A
git commit -m "feat: complete vim-game AI agent with all 8 phases"
```

---

**PHASE 8 CHECKPOINT:** Full system integrated and tested. Mock game serves as local game for extension. All modules: controller, perception, decision engine, executor, recorder, replay generator, loop detection. Ask whether to proceed with any modifications or extensions.

---

## Summary of Test Coverage

| Module | Test File | Tests |
|--------|-----------|-------|
| config/settings.py | tests/test_config.py | 6 tests: defaults, custom, env var, local game, ensure_dirs |
| agent/executor.py | tests/test_executor.py | 4 tests: valid key, invalid key, sequential, wall |
| agent/perception.py | tests/test_perception.py | 9 tests: screenshot, save, DOM text, OCR, fallback, hash, same/diff state, change detect |
| agent/decision_engine.py | tests/test_decision.py | 4 tests: valid decision, screenshot sent, malformed, invalid key |
| agent/recorder.py | tests/test_recorder.py | 4 tests: create, valid JSONL, sequential, load |
| agent/replay.py | tests/test_replay.py | 5 tests: generate, valid python, all steps, from JSONL, timing |
| agent/controller.py | tests/test_controller.py | 5 tests: n steps, records all, ordering, loop detection, exploration |
| integration | tests/test_integration.py | 3 tests: full run, replay from run, deterministic |

**Total: 40 tests across 8 test files**
