# vim-game — Claude Brief

**Purpose**: AI agent that automates all 15 levels of Vim Adventures using Playwright, Claude API, and OCR. Demonstration/experiment project.

**Entry point**: `main.py`, `agent/controller.py` (orchestrator), `agent/decision_engine.py` (Claude calls), `agent/executor.py` (Playwright actions).

**How to run**:
```bash
python3 -m venv venv && source venv/bin/activate
pip install -r requirements.txt
python main.py
```

**Stack**: Python, Playwright, Anthropic SDK, pytesseract (OCR), Pillow.

**Gotchas**:
- Requires Vim Adventures account/login credentials.
- The `venv/` directory is local — not committed.
- Untracked screenshots in root are from browser sessions — safe to delete.
- `build/vim-game.html` is the complete pre-built solution artifact.
