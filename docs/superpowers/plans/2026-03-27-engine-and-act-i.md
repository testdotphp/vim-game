# Engine Rewrite + Act I Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Rewrite the game engine to support text-based vim navigation and build 5 playable levels teaching movement commands (hjkl, web, WEB, 0^$, fFtT;,).

**Architecture:** The game is split into focused JS source files during development, concatenated into a single HTML file for distribution. The core abstraction is a `TextBuffer` (lines of text + cursor) with vim commands implemented as pure functions. A `World` layer adds game entities (keystones, NPCs, coins, portals) on top. A multi-key `Input` state machine handles sequences like `f{char}`. The canvas `Renderer` draws text-as-terrain with tile-based pixel art.

**Tech Stack:** Vanilla JS (ES2020+), HTML5 Canvas, no dependencies. Build via shell script concatenation. Tests via browser test page + existing pytest/Playwright integration.

---

## File Structure

```
game/
  index.html              — development HTML shell (loads src/ files via script tags)
  style.css               — styles (keep existing, extend)
  src/
    config.js             — constants, color palette, tile size
    text-buffer.js        — TextBuffer class: lines, cursor, command implementations
    input.js              — InputHandler: multi-key state machine
    world.js              — World class: entities, level loading, win conditions, scoring
    renderer.js           — Renderer: canvas tile drawing, text-as-terrain, entities
    ui.js                 — UI: status bar, inventory bar, dialogue box, keystroke counter
    levels.js             — Level 1-5 data definitions
    main.js               — init, game loop, glue, VimGame API
  tests/
    test-commands.html    — browser-based test runner for TextBuffer commands
    test-commands.js      — test cases for all vim commands
build.sh                  — concatenate src/ into single vim-game.html
```

**Responsibilities:**

| File | Responsibility | Dependencies |
|------|---------------|--------------|
| `config.js` | Constants only. No logic. | None |
| `text-buffer.js` | Text document model + all vim cursor commands. Pure logic, no DOM. | `config.js` |
| `input.js` | Keyboard event to command dispatch. Manages pending state (e.g., waiting for char after `f`). | `config.js` |
| `world.js` | Game state: entities, items, level init, win conditions, keystroke tracking, star scoring. | `config.js`, `text-buffer.js` |
| `renderer.js` | Canvas drawing. Tiles, player, entities, text-as-terrain, animations. | `config.js` |
| `ui.js` | DOM status bar, inventory display, dialogue overlay, keystroke counter. | `config.js` |
| `levels.js` | Level data objects (map, text, entities, par, win conditions). | None |
| `main.js` | Creates instances, wires events, runs game loop, exposes `window.VimGame`. | All above |

---

## Task 1: Project Structure + Build Script

**Files:**
- Create: `game/src/config.js`
- Create: `game/src/main.js` (stub)
- Create: `game/index-dev.html` (development shell)
- Create: `build.sh`
- Keep: `game/index.html` (will become build output)

- [ ] **Step 1: Create config.js with constants and color palette**

```js
// game/src/config.js
var VG = window.VG || {};
(function(ns) {
    "use strict";

    ns.TILE_SIZE = 32;
    ns.ANIM_FRAME_MS = 150;
    ns.FONT = "bold 16px monospace";
    ns.CHAR_WIDTH = 16;
    ns.LINE_HEIGHT = 32;

    ns.COLORS = {
        grass:      "#5b8c3e",
        grassAlt:   "#528236",
        grassLight: "#6b9c4e",
        wall:       "#5a5a6e",
        wallLight:  "#7a7a8e",
        wallDark:   "#3a3a4e",
        wallLine:   "#4a4a5e",
        void:       "#111122",
        voidGrid:   "#1a1a33",
        textBg:     "#2a2a3e",
        textChar:   "#c8c8d8",
        textCharHl: "#ffd700",
        player:     "#f0c040",
        playerBody: "#e8a020",
        playerSkin: "#fdd",
        playerEye:  "#222",
        coin:       "#ffd700",
        coinShine:  "#fff8b0",
        coinShadow: "#cc9900",
        keystone:   "#44ddff",
        keystoneGlow: "#88eeff",
        portal:     "#4488ff",
        portalGlow: "#88bbff",
        portalDark: "#2255aa",
        npc:        "#cc88ff",
        npcSkin:    "#ffe0c0",
        bush:       "#3a6e2a",
        bushLight:  "#4a8e3a",
        statusBg:   "#1a1a2e",
        statusText: "#88cc66",
        modeText:   "#f0c040",
        msgWarn:    "#e94560",
        msgGood:    "#00ff88",
        invBg:      "#1a1a2e",
        invBorder:  "#3a3a5e",
        invKey:     "#88cc66",
        starGold:   "#ffd700",
        starEmpty:  "#333355"
    };

    ns.TILE = {
        VOID:      0,
        FLOOR:     1,
        WALL:      2,
        TEXT:       3,
        TEXT_VOID:  4,
        BUSH:      5,
        PORTAL:    6
    };

})(VG);
```

- [ ] **Step 2: Create development HTML shell**

```html
<!-- game/index-dev.html -->
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>VIM GAME Dev</title>
    <link rel="stylesheet" href="style.css">
</head>
<body>
    <h1>VIM GAME</h1>
    <p class="subtitle">The Buffer Wars</p>

    <div id="game-area">
        <canvas id="game-canvas" width="640" height="480"></canvas>
        <div id="inventory-bar"></div>
        <div id="vim-statusbar">
            <div id="status-row-1">
                <span id="mode-indicator">-- NORMAL --</span>
                <span id="status-line">Level 1 | Steps: 0</span>
            </div>
            <div id="status-row-2">
                <span id="message"></span>
                <span id="input-display"></span>
                <span id="file-info">[1,1]</span>
            </div>
        </div>
    </div>

    <div id="key-hints"></div>

    <div id="status" aria-hidden="true"></div>
    <div id="map" aria-hidden="true"></div>
    <div id="map-text" aria-hidden="true"></div>

    <div id="dialogue-overlay" style="display:none">
        <div id="dialogue-box">
            <div id="dialogue-speaker"></div>
            <div id="dialogue-text"></div>
            <div id="dialogue-hint">Press any key to continue</div>
        </div>
    </div>

    <script src="src/config.js"></script>
    <script src="src/text-buffer.js"></script>
    <script src="src/input.js"></script>
    <script src="src/world.js"></script>
    <script src="src/renderer.js"></script>
    <script src="src/ui.js"></script>
    <script src="src/levels.js"></script>
    <script src="src/main.js"></script>
</body>
</html>
```

- [ ] **Step 3: Create main.js stub**

```js
// game/src/main.js
(function(ns) {
    "use strict";

    function init() {
        console.log("VimGame engine initialized");
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", init);
    } else {
        init();
    }

    window.VimGame = {
        getState: function() { return {}; }
    };

})(VG);
```

- [ ] **Step 4: Create build script**

```bash
#!/usr/bin/env bash
# build.sh - concatenate game/src/ into a single vim-game.html
set -euo pipefail

OUT="vim-game.html"
CSS=$(cat game/style.css)
JS=""
for f in game/src/config.js \
         game/src/text-buffer.js \
         game/src/input.js \
         game/src/world.js \
         game/src/renderer.js \
         game/src/ui.js \
         game/src/levels.js \
         game/src/main.js; do
    JS+="$(cat "$f")"$'\n'
done

cat > "$OUT" <<HTMLSTART
<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>VIM GAME - The Buffer Wars</title>
<style>
${CSS}
</style>
</head>
<body>
<h1>VIM GAME</h1>
<p class="subtitle">The Buffer Wars</p>
<div id="game-area">
<canvas id="game-canvas" width="640" height="480"></canvas>
<div id="inventory-bar"></div>
<div id="vim-statusbar">
<div id="status-row-1">
<span id="mode-indicator">-- NORMAL --</span>
<span id="status-line">Level 1 | Steps: 0</span>
</div>
<div id="status-row-2">
<span id="message"></span>
<span id="input-display"></span>
<span id="file-info">[1,1]</span>
</div>
</div>
</div>
<div id="key-hints"></div>
<div id="status" aria-hidden="true"></div>
<div id="map" aria-hidden="true"></div>
<div id="map-text" aria-hidden="true"></div>
<div id="dialogue-overlay" style="display:none">
<div id="dialogue-box">
<div id="dialogue-speaker"></div>
<div id="dialogue-text"></div>
<div id="dialogue-hint">Press any key to continue</div>
</div>
</div>
<script>
(function(){
"use strict";
${JS}
})();
</script>
</body>
</html>
HTMLSTART

echo "Built $OUT ($(wc -c < "$OUT") bytes)"
```

- [ ] **Step 5: Verify dev HTML loads in browser**

Run: `cd game && python3 -m http.server 8080 &`
Open: `http://localhost:8080/index-dev.html`
Expected: Page loads, console shows "VimGame engine initialized"

- [ ] **Step 6: Commit**

```bash
git add game/src/ game/index-dev.html build.sh
git commit -m "feat: project structure - src/ modules, dev HTML, build script"
```

---

## Task 2: TextBuffer Core Model + hjkl Movement

**Files:**
- Create: `game/src/text-buffer.js`
- Create: `game/tests/test-commands.html`
- Create: `game/tests/test-commands.js`

This is the foundational data structure. A TextBuffer holds lines of text and a cursor position. Commands move the cursor. The buffer also tracks a walkability function to check what's passable.

- [ ] **Step 1: Write test file for TextBuffer + hjkl**

```js
// game/tests/test-commands.js
(function() {
    "use strict";

    var passed = 0, failed = 0;
    function assert(condition, msg) {
        if (condition) { passed++; }
        else { failed++; console.error("FAIL: " + msg); }
    }

    function runTests() {
        var buf = new VG.TextBuffer([
            "##########",
            "#........#",
            "#..###...#",
            "#........#",
            "##########"
        ]);
        buf.setCursor(1, 1);

        assert(buf.lines.length === 5, "buffer has 5 lines");
        assert(buf.cursorRow === 1, "cursor row is 1");
        assert(buf.cursorCol === 1, "cursor col is 1");

        // l = move right
        buf.setCursor(1, 1);
        var moved = buf.execCommand("l");
        assert(moved && buf.cursorCol === 2, "l moves right to col 2");

        // h = move left
        buf.setCursor(1, 2);
        moved = buf.execCommand("h");
        assert(moved && buf.cursorCol === 1, "h moves left to col 1");

        // j = move down
        buf.setCursor(1, 1);
        moved = buf.execCommand("j");
        assert(moved && buf.cursorRow === 2, "j moves down to row 2");

        // k = move up
        buf.setCursor(2, 1);
        moved = buf.execCommand("k");
        assert(moved && buf.cursorRow === 1, "k moves up to row 1");

        // blocked by wall
        buf.setCursor(1, 1);
        moved = buf.execCommand("h");
        assert(!moved, "h blocked by wall at col 0");

        buf.setCursor(1, 1);
        moved = buf.execCommand("k");
        assert(!moved, "k blocked by wall at row 0");

        buf.setCursor(2, 2);
        moved = buf.execCommand("l");
        assert(!moved, "l blocked by wall in maze");

        // --- Results ---
        var el = document.getElementById("results");
        el.textContent = passed + " passed, " + failed + " failed";
        el.style.color = failed === 0 ? "#00ff88" : "#e94560";
        console.log(passed + " passed, " + failed + " failed");
    }

    window.addEventListener("DOMContentLoaded", runTests);
})();
```

- [ ] **Step 2: Create test HTML runner**

```html
<!-- game/tests/test-commands.html -->
<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <title>VimGame Command Tests</title>
    <style>
        body { background: #111; color: #ccc; font-family: monospace; padding: 20px; }
        #results { font-size: 24px; margin-top: 20px; }
    </style>
</head>
<body>
    <h1>VimGame Command Tests</h1>
    <div id="results">Running...</div>
    <script src="../src/config.js"></script>
    <script src="../src/text-buffer.js"></script>
    <script src="../src/world.js"></script>
    <script src="test-commands.js"></script>
</body>
</html>
```

- [ ] **Step 3: Run tests to verify they fail**

Open `game/tests/test-commands.html` in browser.
Expected: Errors because `VG.TextBuffer` is not defined yet.

- [ ] **Step 4: Implement TextBuffer with hjkl**

```js
// game/src/text-buffer.js
(function(ns) {
    "use strict";

    function TextBuffer(lines, opts) {
        opts = opts || {};
        this.lines = lines.map(function(l) { return l; });
        this.cursorRow = 0;
        this.cursorCol = 0;
        this.lastFind = null;
        this.unlockedCommands = {};

        this.isWalkable = opts.isWalkable || function(row, col, ch) {
            return ch !== "#" && ch !== undefined;
        };
    }

    TextBuffer.prototype.setCursor = function(row, col) {
        this.cursorRow = row;
        this.cursorCol = col;
    };

    TextBuffer.prototype.charAt = function(row, col) {
        if (row < 0 || row >= this.lines.length) return undefined;
        if (col < 0 || col >= this.lines[row].length) return undefined;
        return this.lines[row][col];
    };

    TextBuffer.prototype.lineLen = function(row) {
        if (row < 0 || row >= this.lines.length) return 0;
        return this.lines[row].length;
    };

    TextBuffer.prototype.moveTo = function(row, col) {
        var ch = this.charAt(row, col);
        if (ch === undefined) return false;
        if (!this.isWalkable(row, col, ch)) return false;
        this.cursorRow = row;
        this.cursorCol = col;
        return true;
    };

    var commands = {};

    commands.h = function(buf) {
        return buf.moveTo(buf.cursorRow, buf.cursorCol - 1);
    };

    commands.l = function(buf) {
        return buf.moveTo(buf.cursorRow, buf.cursorCol + 1);
    };

    commands.j = function(buf) {
        return buf.moveTo(buf.cursorRow + 1, buf.cursorCol);
    };

    commands.k = function(buf) {
        return buf.moveTo(buf.cursorRow - 1, buf.cursorCol);
    };

    TextBuffer.prototype.execCommand = function(name, arg) {
        var fn = commands[name];
        if (!fn) return false;
        return fn(this, arg);
    };

    ns.TextBuffer = TextBuffer;
    ns._commands = commands;

})(VG);
```

- [ ] **Step 5: Run tests to verify they pass**

Open `game/tests/test-commands.html` in browser.
Expected: "7 passed, 0 failed" (green text)

- [ ] **Step 6: Commit**

```bash
git add game/src/text-buffer.js game/tests/
git commit -m "feat: TextBuffer core model with hjkl movement + test runner"
```

---

## Task 3: Word Motions (w, e, b, W, E, B)

**Files:**
- Modify: `game/src/text-buffer.js`
- Modify: `game/tests/test-commands.js`

Word motions jump the cursor forward/backward by word boundaries. `w`/`e`/`b` use vim's word definition (alphanumeric+underscore vs punctuation vs whitespace). `W`/`E`/`B` use WORD definition (only whitespace is a delimiter).

- [ ] **Step 1: Add word motion tests**

Append to `game/tests/test-commands.js`, inside `runTests()` before the results section:

```js
        // --- Word motions ---
        var textBuf = new VG.TextBuffer([
            "hello world foo",
            "bar.baz-qux end",
            "   indented line"
        ]);
        textBuf.isWalkable = function() { return true; };

        textBuf.setCursor(0, 0);
        textBuf.execCommand("w");
        assert(textBuf.cursorCol === 6, "w: hello->world, col=6 got=" + textBuf.cursorCol);

        textBuf.setCursor(0, 6);
        textBuf.execCommand("w");
        assert(textBuf.cursorCol === 12, "w: world->foo, col=12 got=" + textBuf.cursorCol);

        textBuf.setCursor(0, 12);
        textBuf.execCommand("w");
        assert(textBuf.cursorRow === 1 && textBuf.cursorCol === 0,
            "w: foo->bar (next line) row=" + textBuf.cursorRow + " col=" + textBuf.cursorCol);

        textBuf.setCursor(1, 0);
        textBuf.execCommand("w");
        assert(textBuf.cursorCol === 3, "w: bar->. col=3 got=" + textBuf.cursorCol);
        textBuf.execCommand("w");
        assert(textBuf.cursorCol === 4, "w: .->baz col=4 got=" + textBuf.cursorCol);

        textBuf.setCursor(0, 0);
        textBuf.execCommand("e");
        assert(textBuf.cursorCol === 4, "e: hello end, col=4 got=" + textBuf.cursorCol);

        textBuf.setCursor(0, 4);
        textBuf.execCommand("e");
        assert(textBuf.cursorCol === 10, "e: hello->world end, col=10 got=" + textBuf.cursorCol);

        textBuf.setCursor(0, 10);
        textBuf.execCommand("b");
        assert(textBuf.cursorCol === 6, "b: world end->world start, col=6 got=" + textBuf.cursorCol);

        textBuf.setCursor(0, 6);
        textBuf.execCommand("b");
        assert(textBuf.cursorCol === 0, "b: world->hello, col=0 got=" + textBuf.cursorCol);

        textBuf.setCursor(1, 0);
        textBuf.execCommand("W");
        assert(textBuf.cursorCol === 12, "W: bar.baz-qux->end col=12 got=" + textBuf.cursorCol);

        textBuf.setCursor(1, 0);
        textBuf.execCommand("E");
        assert(textBuf.cursorCol === 10, "E: bar.baz-qux end col=10 got=" + textBuf.cursorCol);

        textBuf.setCursor(1, 12);
        textBuf.execCommand("B");
        assert(textBuf.cursorCol === 0, "B: end->bar.baz-qux col=0 got=" + textBuf.cursorCol);
```

- [ ] **Step 2: Run tests to verify new tests fail**

- [ ] **Step 3: Implement word boundary helpers + w/e/b/W/E/B commands**

Add to `game/src/text-buffer.js`, inside the IIFE, before the export:

```js
    function isWordChar(ch) { return /[a-zA-Z0-9_]/.test(ch); }
    function isWhitespace(ch) { return ch !== undefined && /\s/.test(ch); }
    function charClass(ch) {
        if (ch === undefined) return -1;
        if (isWhitespace(ch)) return 0;
        if (isWordChar(ch)) return 1;
        return 2;
    }

    function linearize(buf) {
        var chars = [], positions = [];
        for (var r = 0; r < buf.lines.length; r++) {
            for (var c = 0; c < buf.lines[r].length; c++) {
                chars.push(buf.lines[r][c]);
                positions.push({row: r, col: c});
            }
            if (r < buf.lines.length - 1) {
                chars.push("\n");
                positions.push({row: r, col: buf.lines[r].length});
            }
        }
        return {chars: chars, positions: positions};
    }

    function linearIndex(buf) {
        var idx = 0;
        for (var r = 0; r < buf.cursorRow; r++) {
            idx += buf.lines[r].length + 1;
        }
        idx += buf.cursorCol;
        return idx;
    }

    commands.w = function(buf) {
        var lin = linearize(buf);
        var i = linearIndex(buf), len = lin.chars.length;
        if (i >= len - 1) return false;
        var startClass = charClass(lin.chars[i]);
        while (i < len - 1 && charClass(lin.chars[i]) === startClass) i++;
        while (i < len - 1 && isWhitespace(lin.chars[i])) i++;
        if (i < len && lin.positions[i]) {
            buf.cursorRow = lin.positions[i].row;
            buf.cursorCol = lin.positions[i].col;
            return true;
        }
        return false;
    };

    commands.e = function(buf) {
        var lin = linearize(buf);
        var i = linearIndex(buf), len = lin.chars.length;
        if (i >= len - 1) return false;
        i++;
        while (i < len && isWhitespace(lin.chars[i])) i++;
        var cls = charClass(lin.chars[i]);
        while (i + 1 < len && charClass(lin.chars[i + 1]) === cls) i++;
        if (i < len && lin.positions[i]) {
            buf.cursorRow = lin.positions[i].row;
            buf.cursorCol = lin.positions[i].col;
            return true;
        }
        return false;
    };

    commands.b = function(buf) {
        var lin = linearize(buf);
        var i = linearIndex(buf);
        if (i <= 0) return false;
        i--;
        while (i > 0 && isWhitespace(lin.chars[i])) i--;
        var cls = charClass(lin.chars[i]);
        while (i > 0 && charClass(lin.chars[i - 1]) === cls) i--;
        if (lin.positions[i]) {
            buf.cursorRow = lin.positions[i].row;
            buf.cursorCol = lin.positions[i].col;
            return true;
        }
        return false;
    };

    commands.W = function(buf) {
        var lin = linearize(buf);
        var i = linearIndex(buf), len = lin.chars.length;
        if (i >= len - 1) return false;
        while (i < len - 1 && !isWhitespace(lin.chars[i])) i++;
        while (i < len - 1 && isWhitespace(lin.chars[i])) i++;
        if (i < len && lin.positions[i]) {
            buf.cursorRow = lin.positions[i].row;
            buf.cursorCol = lin.positions[i].col;
            return true;
        }
        return false;
    };

    commands.E = function(buf) {
        var lin = linearize(buf);
        var i = linearIndex(buf), len = lin.chars.length;
        if (i >= len - 1) return false;
        i++;
        while (i < len && isWhitespace(lin.chars[i])) i++;
        while (i + 1 < len && !isWhitespace(lin.chars[i + 1])) i++;
        if (i < len && lin.positions[i]) {
            buf.cursorRow = lin.positions[i].row;
            buf.cursorCol = lin.positions[i].col;
            return true;
        }
        return false;
    };

    commands.B = function(buf) {
        var lin = linearize(buf);
        var i = linearIndex(buf);
        if (i <= 0) return false;
        i--;
        while (i > 0 && isWhitespace(lin.chars[i])) i--;
        while (i > 0 && !isWhitespace(lin.chars[i - 1])) i--;
        if (lin.positions[i]) {
            buf.cursorRow = lin.positions[i].row;
            buf.cursorCol = lin.positions[i].col;
            return true;
        }
        return false;
    };
```

- [ ] **Step 4: Run tests to verify they pass**

- [ ] **Step 5: Commit**

```bash
git add game/src/text-buffer.js game/tests/test-commands.js
git commit -m "feat: word motions w/e/b/W/E/B with linearized text scanning"
```

---

## Task 4: Line Motions (0, ^, $)

**Files:**
- Modify: `game/src/text-buffer.js`
- Modify: `game/tests/test-commands.js`

- [ ] **Step 1: Add line motion tests**

Append to `game/tests/test-commands.js`:

```js
        var lineBuf = new VG.TextBuffer([
            "    hello world  ",
            "foo bar"
        ]);
        lineBuf.isWalkable = function() { return true; };

        lineBuf.setCursor(0, 8);
        lineBuf.execCommand("0");
        assert(lineBuf.cursorCol === 0, "0: jump to col 0, got=" + lineBuf.cursorCol);

        lineBuf.setCursor(0, 8);
        lineBuf.execCommand("^");
        assert(lineBuf.cursorCol === 4, "^: first non-blank col=4, got=" + lineBuf.cursorCol);

        lineBuf.setCursor(0, 0);
        lineBuf.execCommand("$");
        assert(lineBuf.cursorCol === 16, "$: end of line col=16, got=" + lineBuf.cursorCol);

        lineBuf.setCursor(1, 0);
        lineBuf.execCommand("$");
        assert(lineBuf.cursorCol === 6, "$: end of 'foo bar' col=6, got=" + lineBuf.cursorCol);

        lineBuf.setCursor(1, 3);
        lineBuf.execCommand("^");
        assert(lineBuf.cursorCol === 0, "^: no indent, col=0, got=" + lineBuf.cursorCol);
```

- [ ] **Step 2: Run tests to verify new tests fail**

- [ ] **Step 3: Implement 0, ^, $ commands**

Add to `game/src/text-buffer.js`:

```js
    commands["0"] = function(buf) {
        if (buf.cursorCol === 0) return false;
        buf.cursorCol = 0;
        return true;
    };

    commands["^"] = function(buf) {
        var line = buf.lines[buf.cursorRow];
        var col = 0;
        while (col < line.length && /\s/.test(line[col])) col++;
        if (col === buf.cursorCol) return false;
        buf.cursorCol = col;
        return true;
    };

    commands["$"] = function(buf) {
        var line = buf.lines[buf.cursorRow];
        var col = line.length - 1;
        if (col < 0) col = 0;
        if (col === buf.cursorCol) return false;
        buf.cursorCol = col;
        return true;
    };
```

- [ ] **Step 4: Run tests to verify they pass**

- [ ] **Step 5: Commit**

```bash
git add game/src/text-buffer.js game/tests/test-commands.js
git commit -m "feat: line motions 0/^/$"
```

---

## Task 5: Inline Search (f, F, t, T, ;, ,)

**Files:**
- Modify: `game/src/text-buffer.js`
- Modify: `game/tests/test-commands.js`

These commands take a character argument: `f{char}` finds the next occurrence of `{char}` on the current line.

- [ ] **Step 1: Add inline search tests**

```js
        var findBuf = new VG.TextBuffer(["abcdefgabcdefg"]);
        findBuf.isWalkable = function() { return true; };

        findBuf.setCursor(0, 0);
        findBuf.execCommand("f", "d");
        assert(findBuf.cursorCol === 3, "f d: col=3, got=" + findBuf.cursorCol);

        findBuf.setCursor(0, 10);
        findBuf.execCommand("F", "a");
        assert(findBuf.cursorCol === 7, "F a: col=7, got=" + findBuf.cursorCol);

        findBuf.setCursor(0, 0);
        findBuf.execCommand("t", "d");
        assert(findBuf.cursorCol === 2, "t d: col=2, got=" + findBuf.cursorCol);

        findBuf.setCursor(0, 10);
        findBuf.execCommand("T", "a");
        assert(findBuf.cursorCol === 8, "T a: col=8, got=" + findBuf.cursorCol);

        findBuf.setCursor(0, 0);
        findBuf.execCommand("f", "c");
        assert(findBuf.cursorCol === 2, "f c: col=2");
        findBuf.execCommand(";");
        assert(findBuf.cursorCol === 9, "; repeat f c: col=9, got=" + findBuf.cursorCol);

        findBuf.execCommand(",");
        assert(findBuf.cursorCol === 2, ", reverse: col=2, got=" + findBuf.cursorCol);

        findBuf.setCursor(0, 0);
        var fMoved = findBuf.execCommand("f", "z");
        assert(!fMoved && findBuf.cursorCol === 0, "f z: no match, stays at col 0");
```

- [ ] **Step 2: Run tests to verify new tests fail**

- [ ] **Step 3: Implement f/F/t/T/;/, commands**

Add to `game/src/text-buffer.js`:

```js
    commands.f = function(buf, ch) {
        if (!ch) return false;
        var line = buf.lines[buf.cursorRow];
        for (var c = buf.cursorCol + 1; c < line.length; c++) {
            if (line[c] === ch) {
                buf.cursorCol = c;
                buf.lastFind = {char: ch, cmd: "f"};
                return true;
            }
        }
        return false;
    };

    commands.F = function(buf, ch) {
        if (!ch) return false;
        var line = buf.lines[buf.cursorRow];
        for (var c = buf.cursorCol - 1; c >= 0; c--) {
            if (line[c] === ch) {
                buf.cursorCol = c;
                buf.lastFind = {char: ch, cmd: "F"};
                return true;
            }
        }
        return false;
    };

    commands.t = function(buf, ch) {
        if (!ch) return false;
        var line = buf.lines[buf.cursorRow];
        for (var c = buf.cursorCol + 1; c < line.length; c++) {
            if (line[c] === ch) {
                var target = c - 1;
                if (target <= buf.cursorCol) return false;
                buf.cursorCol = target;
                buf.lastFind = {char: ch, cmd: "t"};
                return true;
            }
        }
        return false;
    };

    commands.T = function(buf, ch) {
        if (!ch) return false;
        var line = buf.lines[buf.cursorRow];
        for (var c = buf.cursorCol - 1; c >= 0; c--) {
            if (line[c] === ch) {
                var target = c + 1;
                if (target >= buf.cursorCol) return false;
                buf.cursorCol = target;
                buf.lastFind = {char: ch, cmd: "T"};
                return true;
            }
        }
        return false;
    };

    commands[";"] = function(buf) {
        if (!buf.lastFind) return false;
        return commands[buf.lastFind.cmd](buf, buf.lastFind.char);
    };

    commands[","] = function(buf) {
        if (!buf.lastFind) return false;
        var opposite = {f: "F", F: "f", t: "T", T: "t"};
        var oppCmd = opposite[buf.lastFind.cmd];
        var saved = buf.lastFind;
        var result = commands[oppCmd](buf, buf.lastFind.char);
        buf.lastFind = saved;
        return result;
    };
```

- [ ] **Step 4: Run tests to verify all pass**

- [ ] **Step 5: Commit**

```bash
git add game/src/text-buffer.js game/tests/test-commands.js
git commit -m "feat: inline search f/F/t/T/;/,"
```

---

## Task 6: Multi-Key Input System

**Files:**
- Create: `game/src/input.js`
- Modify: `game/tests/test-commands.js`

- [ ] **Step 1: Write input system tests**

```js
        var inputLog = [];
        var handler = new VG.InputHandler({
            onCommand: function(cmd, arg) { inputLog.push({cmd: cmd, arg: arg}); },
            isUnlocked: function() { return true; }
        });

        inputLog = [];
        handler.handleKey("l");
        assert(inputLog.length === 1 && inputLog[0].cmd === "l", "input: l dispatches immediately");

        inputLog = [];
        handler.handleKey("f");
        assert(inputLog.length === 0, "input: f alone does not dispatch");
        assert(handler.getPending() === "f", "input: pending is 'f'");
        handler.handleKey("x");
        assert(inputLog.length === 1 && inputLog[0].cmd === "f" && inputLog[0].arg === "x",
            "input: f then x dispatches f with arg x");

        inputLog = [];
        handler.handleKey("f");
        handler.handleKey("Escape");
        assert(inputLog.length === 0, "input: Escape cancels pending f");
        assert(handler.getPending() === null, "input: pending cleared after Escape");
```

- [ ] **Step 2: Run tests to verify they fail**

- [ ] **Step 3: Implement InputHandler**

```js
// game/src/input.js
(function(ns) {
    "use strict";

    var CHAR_ARG_CMDS = {f: true, F: true, t: true, T: true, r: true};

    var SIMPLE_CMDS = {
        h: true, j: true, k: true, l: true,
        w: true, e: true, b: true,
        W: true, E: true, B: true,
        "0": true, "^": true, "$": true,
        ";": true, ",": true,
        x: true, "~": true
    };

    function InputHandler(opts) {
        this.onCommand = opts.onCommand;
        this.isUnlocked = opts.isUnlocked || function() { return true; };
        this.onPendingChange = opts.onPendingChange || function() {};
        this.pending = null;
    }

    InputHandler.prototype.getPending = function() {
        return this.pending;
    };

    InputHandler.prototype.reset = function() {
        this.pending = null;
        this.onPendingChange(null);
    };

    InputHandler.prototype.handleKey = function(key) {
        if (key === "Escape") {
            this.reset();
            return;
        }

        if (this.pending) {
            var cmd = this.pending;
            this.pending = null;
            this.onPendingChange(null);
            this.onCommand(cmd, key);
            return;
        }

        if (CHAR_ARG_CMDS[key] && this.isUnlocked(key)) {
            this.pending = key;
            this.onPendingChange(key);
            return;
        }

        if ((SIMPLE_CMDS[key] || CHAR_ARG_CMDS[key]) && this.isUnlocked(key)) {
            this.onCommand(key, null);
            return;
        }
    };

    ns.InputHandler = InputHandler;

})(VG);
```

- [ ] **Step 4: Run tests to verify they pass**

- [ ] **Step 5: Commit**

```bash
git add game/src/input.js game/tests/test-commands.js
git commit -m "feat: multi-key input state machine with char-arg commands"
```

---

## Task 7: World Model

**Files:**
- Create: `game/src/world.js`

The World wraps a TextBuffer and adds game entities, keystroke tracking, star scoring, and level progression.

- [ ] **Step 1: Implement World class**

Full implementation in `game/src/world.js`. Key methods:

- `loadLevel(index, levelDefs)` — parse level data, create TextBuffer, place entities
- `execCommand(cmd, arg)` — delegate to buffer, track steps, check tile for pickups/portal
- `isCommandUnlocked(cmd)` — hjkl always available, others need keystone collection
- `_checkTile()` — coin pickup, keystone collection, NPC dialogue, portal win check
- `_calcStars()` — 3 stars at/under par, 2 within 1.5x, 1 for completion
- `getState()` — return serializable state for agent extraction

See full code in the reference implementation section below. The World uses `this.inventory` (object mapping command name to true) for keystone gating, `this.coins` (Set of "row,col" strings) for coin tracking, and `this.entities` (array of {type, row, col, data}) for all entities.

```js
// game/src/world.js
(function(ns) {
    "use strict";

    function World() {
        this.buffer = null;
        this.levelIndex = 0;
        this.levelData = null;
        this.entities = [];
        this.coins = new Set();
        this.keystones = new Set();
        this.collectedKeys = [];
        this.inventory = {};
        this.coinsCollected = 0;
        this.totalCoins = 0;
        this.steps = 0;
        this.par = 0;
        this.keystrokeLimit = 0;
        this.sectionSteps = 0;
        this.won = false;
        this.message = "";
        this.messageType = "info";
        this.dialogue = null;
        this.stars = 0;
    }

    World.prototype.loadLevel = function(levelIndex, levelDefs) {
        var level = levelDefs[levelIndex];
        if (!level) {
            this.won = true;
            this.message = "ALL LEVELS COMPLETE! Total steps: " + this.steps;
            return;
        }

        this.levelIndex = levelIndex;
        this.levelData = level;
        this.par = level.par || 0;
        this.keystrokeLimit = level.keystrokeLimit || 0;
        this.sectionSteps = 0;
        this.coinsCollected = 0;
        this.won = false;
        this.dialogue = null;
        this.collectedKeys = [];

        var lines = level.map.map(function(row) { return row; });
        var startRow = level.startRow || 0;
        var startCol = level.startCol || 0;

        for (var r = 0; r < lines.length; r++) {
            var idx = lines[r].indexOf("@");
            if (idx !== -1) {
                startRow = r;
                startCol = idx;
                lines[r] = lines[r].substring(0, idx) + "." + lines[r].substring(idx + 1);
            }
        }

        var walkableChars = level.walkableChars || ".Go@";
        this.buffer = new ns.TextBuffer(lines, {
            isWalkable: function(row, col, ch) {
                return walkableChars.indexOf(ch) !== -1;
            }
        });
        this.buffer.setCursor(startRow, startCol);

        this.entities = [];
        this.coins = new Set();
        this.keystones = new Set();

        if (level.coins) {
            level.coins.forEach(function(pos) {
                this.coins.add(pos[0] + "," + pos[1]);
            }.bind(this));
        }
        this.totalCoins = this.coins.size;

        if (level.keystones) {
            level.keystones.forEach(function(ks) {
                this.keystones.add(ks.row + "," + ks.col);
                this.entities.push({
                    type: "keystone", row: ks.row, col: ks.col,
                    data: {command: ks.command, label: ks.label || ks.command}
                });
            }.bind(this));
        }

        if (level.npcs) {
            level.npcs.forEach(function(npc) {
                this.entities.push({
                    type: "npc", row: npc.row, col: npc.col,
                    data: {speaker: npc.speaker || "NPC", text: npc.text}
                });
            }.bind(this));
        }

        this.message = level.name || "Level " + (levelIndex + 1);
        this.messageType = "info";
    };

    World.prototype.execCommand = function(cmdName, arg) {
        if (this.won) return {moved: false};
        if (this.dialogue) return {moved: false};
        if (!this.isCommandUnlocked(cmdName)) {
            return {moved: false, message: "Command not yet unlocked!", messageType: "warn"};
        }
        var moved = this.buffer.execCommand(cmdName, arg);
        if (moved) {
            this.steps++;
            this.sectionSteps++;
            this._checkTile();
        }
        if (this.keystrokeLimit > 0 && this.sectionSteps > this.keystrokeLimit) {
            this.message = "Keystroke limit exceeded! Section reset.";
            this.messageType = "warn";
        }
        return {moved: moved, message: this.message, messageType: this.messageType};
    };

    World.prototype.isCommandUnlocked = function(cmdName) {
        if (cmdName === "h" || cmdName === "j" || cmdName === "k" || cmdName === "l") return true;
        return !!this.inventory[cmdName];
    };

    World.prototype._checkTile = function() {
        var r = this.buffer.cursorRow, c = this.buffer.cursorCol;
        var key = r + "," + c;

        if (this.coins.has(key)) {
            this.coins.delete(key);
            this.coinsCollected++;
            this.message = "Coin collected! (" + this.coinsCollected + "/" + this.totalCoins + ")";
            this.messageType = "good";
        }

        if (this.keystones.has(key)) {
            this.keystones.delete(key);
            var entity = this._findEntity("keystone", r, c);
            if (entity) {
                var cmd = entity.data.command;
                this.inventory[cmd] = true;
                this.collectedKeys.push(cmd);
                this.message = "Keystone: " + entity.data.label + " unlocked!";
                this.messageType = "good";
                this._removeEntity(entity);
            }
        }

        var npc = this._findEntity("npc", r, c);
        if (npc) {
            this.dialogue = {speaker: npc.data.speaker, text: npc.data.text};
        }

        var ch = this.buffer.charAt(r, c);
        if (ch === "G") {
            if (this.coins.size === 0 && this.keystones.size === 0) {
                this.message = "Level complete!";
                this.messageType = "good";
                this._calcStars();
                this.won = true;
            } else {
                var remaining = [];
                if (this.coins.size > 0) remaining.push(this.coins.size + " coins");
                if (this.keystones.size > 0) remaining.push(this.keystones.size + " keystones");
                this.message = "Collect all items first! (" + remaining.join(", ") + " remaining)";
                this.messageType = "warn";
            }
        }
    };

    World.prototype._findEntity = function(type, row, col) {
        for (var i = 0; i < this.entities.length; i++) {
            if (this.entities[i].type === type && this.entities[i].row === row && this.entities[i].col === col)
                return this.entities[i];
        }
        return null;
    };

    World.prototype._removeEntity = function(entity) {
        var idx = this.entities.indexOf(entity);
        if (idx !== -1) this.entities.splice(idx, 1);
    };

    World.prototype.dismissDialogue = function() { this.dialogue = null; };

    World.prototype._calcStars = function() {
        if (this.par <= 0) { this.stars = 1; return; }
        if (this.steps <= this.par) this.stars = 3;
        else if (this.steps <= this.par * 1.5) this.stars = 2;
        else this.stars = 1;
    };

    World.prototype.getState = function() {
        return {
            level: this.levelIndex,
            playerRow: this.buffer ? this.buffer.cursorRow : 0,
            playerCol: this.buffer ? this.buffer.cursorCol : 0,
            steps: this.steps, coins: Array.from(this.coins),
            coinsCollected: this.coinsCollected, totalCoins: this.totalCoins,
            inventory: Object.keys(this.inventory), message: this.message,
            won: this.won, stars: this.stars, par: this.par
        };
    };

    ns.World = World;
})(VG);
```

- [ ] **Step 2: Add World integration tests to test-commands.js**

```js
        var testLevel = {
            name: "Test", par: 10, keystrokeLimit: 0,
            map: ["######", "#@...#", "#....#", "#...G#", "######"],
            walkableChars: ".Go@",
            coins: [[2, 2]],
            keystones: [{row: 1, col: 3, command: "w", label: "w"}],
            npcs: []
        };

        var w = new VG.World();
        w.loadLevel(0, [testLevel]);

        assert(w.buffer.cursorRow === 1, "world: player starts at row 1");
        assert(w.buffer.cursorCol === 1, "world: player starts at col 1");
        assert(w.totalCoins === 1, "world: 1 coin");
        assert(w.keystones.size === 1, "world: 1 keystone");

        w.execCommand("l");
        assert(w.buffer.cursorCol === 2, "world: l moves to col 2");
        assert(w.steps === 1, "world: 1 step");

        var wResult = w.execCommand("w");
        assert(!wResult.moved, "world: w blocked, not unlocked");

        w.execCommand("l");
        assert(w.inventory["w"] === true, "world: w keystone collected");

        w.execCommand("j");
        w.execCommand("h");
        assert(w.coinsCollected === 1, "world: coin collected");

        w.execCommand("l");
        w.execCommand("j");
        w.execCommand("l");
        assert(w.won === true, "world: level complete");
        assert(w.stars > 0, "world: stars awarded");
```

- [ ] **Step 3: Run tests to verify all pass**

- [ ] **Step 4: Commit**

```bash
git add game/src/world.js game/tests/test-commands.js
git commit -m "feat: World model with entities, keystones, scoring, level loading"
```

---

## Task 8: Renderer

**Files:**
- Create: `game/src/renderer.js`

Reuse existing pixel art tile renderers (wall, floor, player, coin, portal) and add keystones, NPCs, bushes, text-as-terrain, and void. Full implementation is ~250 lines of canvas drawing code. Key methods:

- `render(world)` — main draw call: clear, draw tiles, draw entities, draw player
- `drawWall/drawFloor/drawVoid/drawTextTile/drawPlayer/drawCoin/drawPortal/drawKeystone/drawNPC/drawBush` — individual tile renderers
- `tick()` — advance animation frame counter

The renderer reads `world.buffer.lines` for tile data, `world.coins` for coin positions, `world.entities` for keystones/NPCs, and `world.levelData.textTerrain` to determine text-as-terrain mode.

- [ ] **Step 1: Create renderer.js with all tile renderers**

(Full implementation as described in the file structure section. Port existing drawWall, drawFloor, drawPlayer, drawCoin, drawPortal from current game.js. Add new drawVoid, drawTextTile, drawKeystone, drawNPC, drawBush methods.)

- [ ] **Step 2: Commit**

```bash
git add game/src/renderer.js
git commit -m "feat: Renderer with tiles, player, entities, text-as-terrain"
```

---

## Task 9: UI Module

**Files:**
- Create: `game/src/ui.js`

Status bar, inventory bar, dialogue overlay, pending input display, agent extraction elements. Uses `textContent` for all DOM updates (no raw HTML insertion). Inventory keys rendered by creating span elements via `document.createElement`.

- [ ] **Step 1: Implement UI module**

Key methods:
- `init()` — cache DOM element references
- `update(world)` — refresh all display elements from world state
- `showPending(pending)` — show pending input key (e.g., "f_")
- `_updateAgentElements(world)` — update hidden elements for AI agent DOM extraction
- `_renderInventory(inventory)` — create key badge elements using `document.createElement`

- [ ] **Step 2: Commit**

```bash
git add game/src/ui.js
git commit -m "feat: UI module with status bar, inventory, dialogue, agent extraction"
```

---

## Task 10: Level 1-5 Data Definitions

**Files:**
- Create: `game/src/levels.js`

5 level objects defining: map lines, coins, keystones, NPCs, par, keystroke limit, walkable chars, text-terrain flag.

- [ ] **Step 1: Define all 5 levels as detailed in the spec**

Level 1 (Hello World): wall maze, hjkl keystones, NPC, coins, portal.
Level 2 (Word by Word): text-as-terrain, w/e/b keystones, word gaps.
Level 3 (WORDS vs words): punctuation text-terrain, W/E/B keystones.
Level 4 (Line Discipline): long text lines, 0/^/$ keystones, soft keystroke limit.
Level 5 (Search and Destroy): character-dense text, f/F/t/T/;/, keystones, soft limit.

- [ ] **Step 2: Commit**

```bash
git add game/src/levels.js
git commit -m "feat: Level 1-5 data definitions, Act I complete"
```

---

## Task 11: Main.js Wiring + Game Loop

**Files:**
- Modify: `game/src/main.js`

Wire World, Renderer, UI, InputHandler together. Handle keyboard events, run animation loop, expose VimGame API.

- [ ] **Step 1: Implement main.js**

Key responsibilities:
- Create World, Renderer, UI, InputHandler instances
- InputHandler.onCommand delegates to world.execCommand, then re-renders
- Level auto-advance on win (800ms delay)
- Keyboard event listener: single chars to input.handleKey, Escape for dialogue/cancel
- Animation interval for renderer.tick + re-render
- VimGame API: getState(), execCommand(), reset()

- [ ] **Step 2: Open dev HTML, verify all 5 levels playable**

- [ ] **Step 3: Commit**

```bash
git add game/src/main.js
git commit -m "feat: main.js game loop, input wiring, VimGame API"
```

---

## Task 12: Style Updates

**Files:**
- Modify: `game/style.css`

Add inventory bar, dialogue overlay, input display, and star rating styles.

- [ ] **Step 1: Add new CSS rules**

```css
#inventory-bar {
    width: 100%;
    background: #1a1a2e;
    border-top: 1px solid #2a2a4e;
    padding: 4px 8px;
    min-height: 28px;
    display: flex;
    gap: 6px;
    flex-wrap: wrap;
}

.inv-key {
    display: inline-block;
    background: #2a2a4e;
    color: #44ddff;
    border: 1px solid #44ddff;
    border-radius: 3px;
    padding: 1px 6px;
    font-family: 'Courier New', monospace;
    font-size: 12px;
    font-weight: bold;
}

#input-display {
    color: #f0c040;
    font-weight: bold;
    margin-left: 8px;
}

#dialogue-overlay {
    position: fixed;
    top: 0; left: 0; right: 0; bottom: 0;
    background: rgba(0, 0, 0, 0.6);
    display: flex;
    align-items: center;
    justify-content: center;
    z-index: 100;
}

#dialogue-box {
    background: #1a1a2e;
    border: 2px solid #44ddff;
    border-radius: 8px;
    padding: 20px;
    max-width: 500px;
    font-family: 'Courier New', monospace;
}

#dialogue-speaker {
    color: #cc88ff;
    font-weight: bold;
    margin-bottom: 8px;
    font-size: 14px;
}

#dialogue-text {
    color: #c8c8d8;
    font-size: 14px;
    line-height: 1.6;
}

#dialogue-hint {
    color: #555;
    font-size: 11px;
    margin-top: 12px;
    text-align: right;
}
```

- [ ] **Step 2: Commit**

```bash
git add game/style.css
git commit -m "style: inventory bar, dialogue overlay, input display"
```

---

## Task 13: Build + Final Verification

**Files:**
- Run: `build.sh`

- [ ] **Step 1: Run build script**

```bash
chmod +x build.sh && ./build.sh
```

Expected: `vim-game.html` produced, size under 100KB.

- [ ] **Step 2: Open vim-game.html from file:// and verify all 5 levels**

Verify:
- Level 1: hjkl maze with keystones, coins, NPC dialogue, portal
- Level 2: text-as-terrain with word motions (w/e/b unlock via keystones)
- Level 3: punctuation-heavy text with W/E/B
- Level 4: long lines with 0/^/$ and keystroke counter
- Level 5: inline search with f/F/t/T/;/,
- Star rating shown on level complete
- Inventory bar shows collected commands
- Dialogue overlay works on NPC contact
- Single-file HTML works from file://

- [ ] **Step 3: Run browser tests**

Open `game/tests/test-commands.html` — all tests pass.

- [ ] **Step 4: Final commit**

```bash
git add vim-game.html
git commit -m "build: single-file vim-game.html, Act I complete (5 levels)"
```
