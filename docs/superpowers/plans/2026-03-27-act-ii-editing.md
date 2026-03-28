# Act II: Editing Commands (Levels 6-10) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add text editing commands (x, r, ~, d+motion, counts, yank/paste/registers, search) and 5 new levels teaching them.

**Architecture:** Extend TextBuffer with text mutation methods. Upgrade InputHandler to support operator-pending mode (`d` waits for a motion) and count prefixes (`3w`, `d2w`). Add a register system to World for yank/paste. Add corruption mechanics (text tiles that need editing). Add search with highlight overlay. All changes are additive — Act I code is unchanged.

**Tech Stack:** Same as Act I — vanilla JS, HTML5 Canvas, no dependencies.

---

## File Structure

| File | Changes | Purpose |
|------|---------|---------|
| `game/src/text-buffer.js` | Modify | Add x, r, ~, d+motion, dd, D, y+motion, yy, p, P, /, ?, n, N, *, #, % commands |
| `game/src/input.js` | Modify | Add operator-pending mode (d, y), count prefix accumulation (1-9), search input mode (/) |
| `game/src/world.js` | Modify | Add register system, corruption tracking, search state |
| `game/src/renderer.js` | Modify | Add corruption tile rendering, search highlight overlay |
| `game/src/ui.js` | Modify | Add register viewer panel, search input bar |
| `game/src/levels.js` | Modify | Add Levels 6-10 data |
| `game/tests/test-commands.js` | Modify | Add tests for all new commands |

---

## Task 1: Character Editing Commands (x, r, ~)

**Files:**
- Modify: `game/src/text-buffer.js`
- Modify: `game/tests/test-commands.js`

These are the first text-mutation commands. They modify the buffer's lines in place.

- [ ] **Step 1: Add editing tests**

Append to `game/tests/test-commands.js` inside `runTests()`:

```js
        // --- Character editing ---
        var editBuf = new VG.TextBuffer(["Hello World", "foo bar"]);
        editBuf.isWalkable = function() { return true; };

        // x = delete char under cursor
        editBuf.setCursor(0, 5); // space between Hello World
        editBuf.execCommand("x");
        assert(editBuf.lines[0] === "HelloWorld", "x: deleted space, got='" + editBuf.lines[0] + "'");

        // r = replace char
        editBuf.setCursor(0, 0);
        editBuf.execCommand("r", "J");
        assert(editBuf.lines[0] === "JelloWorld", "r J: replaced H->J, got='" + editBuf.lines[0] + "'");

        // ~ = toggle case
        editBuf.setCursor(0, 0);
        editBuf.execCommand("~");
        assert(editBuf.lines[0] === "jelloWorld", "~: J->j, got='" + editBuf.lines[0] + "'");
        assert(editBuf.cursorCol === 1, "~: cursor advances to col 1");

        editBuf.setCursor(0, 5);
        editBuf.execCommand("~");
        assert(editBuf.lines[0] === "jellovorld", "~: W->w at col 5");
```

- [ ] **Step 2: Implement x, r, ~ in text-buffer.js**

Add to the commands object in `game/src/text-buffer.js`:

```js
    // --- Character editing x/r/~ ---

    commands.x = function(buf) {
        var line = buf.lines[buf.cursorRow];
        if (buf.cursorCol >= line.length) return false;
        buf.lines[buf.cursorRow] = line.substring(0, buf.cursorCol) + line.substring(buf.cursorCol + 1);
        // If cursor is now past end, adjust
        if (buf.cursorCol >= buf.lines[buf.cursorRow].length && buf.cursorCol > 0) {
            buf.cursorCol = buf.lines[buf.cursorRow].length - 1;
        }
        return true;
    };

    commands.r = function(buf, ch) {
        if (!ch) return false;
        var line = buf.lines[buf.cursorRow];
        if (buf.cursorCol >= line.length) return false;
        buf.lines[buf.cursorRow] = line.substring(0, buf.cursorCol) + ch + line.substring(buf.cursorCol + 1);
        return true;
    };

    commands["~"] = function(buf) {
        var line = buf.lines[buf.cursorRow];
        if (buf.cursorCol >= line.length) return false;
        var ch = line[buf.cursorCol];
        var toggled = ch === ch.toUpperCase() ? ch.toLowerCase() : ch.toUpperCase();
        buf.lines[buf.cursorRow] = line.substring(0, buf.cursorCol) + toggled + line.substring(buf.cursorCol + 1);
        // ~ advances cursor in vim
        if (buf.cursorCol < line.length - 1) buf.cursorCol++;
        return true;
    };
```

- [ ] **Step 3: Run tests, verify pass**

- [ ] **Step 4: Commit**

```bash
git add game/src/text-buffer.js game/tests/test-commands.js
git commit -m "feat: character editing x/r/~"
```

---

## Task 2: Operator-Pending Mode + Delete Operator (d)

**Files:**
- Modify: `game/src/text-buffer.js`
- Modify: `game/src/input.js`
- Modify: `game/tests/test-commands.js`

The `d` operator composes with motions: `dw` deletes from cursor to next word start, `dd` deletes the whole line, `D` deletes to end of line. The InputHandler needs a new "operator-pending" state.

- [ ] **Step 1: Add delete operator tests**

```js
        // --- Delete operator ---
        var delBuf = new VG.TextBuffer(["hello world foo", "bar baz qux", "end line"]);
        delBuf.isWalkable = function() { return true; };

        // dw = delete word
        delBuf.setCursor(0, 0);
        delBuf.execCommand("dw");
        assert(delBuf.lines[0] === "world foo", "dw: deleted 'hello ', got='" + delBuf.lines[0] + "'");

        // d$ = delete to end of line
        delBuf.setCursor(0, 5);
        delBuf.execCommand("d$");
        assert(delBuf.lines[0] === "world", "d$: deleted ' foo', got='" + delBuf.lines[0] + "'");

        // dd = delete entire line
        delBuf.setCursor(0, 0);
        var ddResult = delBuf.execCommand("dd");
        assert(delBuf.lines.length === 2, "dd: 3->2 lines, got=" + delBuf.lines.length);
        assert(delBuf.lines[0] === "bar baz qux", "dd: first line is now 'bar baz qux'");

        // D = delete to end of line (alias for d$)
        var dBuf2 = new VG.TextBuffer(["abcdef"]);
        dBuf2.isWalkable = function() { return true; };
        dBuf2.setCursor(0, 2);
        dBuf2.execCommand("D");
        assert(dBuf2.lines[0] === "ab", "D: deleted from col 2 to end, got='" + dBuf2.lines[0] + "'");
```

- [ ] **Step 2: Implement delete commands in text-buffer.js**

Add a `getMotionRange` helper and the delete commands:

```js
    // --- Motion range helper (for operator+motion composition) ---

    /**
     * Get the range that a motion would cover from current cursor position.
     * Returns {startRow, startCol, endRow, endCol} or null if motion fails.
     * The range is inclusive of start, exclusive of end (like a slice).
     */
    TextBuffer.prototype.getMotionRange = function(motion, arg) {
        var startRow = this.cursorRow;
        var startCol = this.cursorCol;
        // Save cursor, execute motion, capture end, restore
        var savedRow = this.cursorRow;
        var savedCol = this.cursorCol;
        var moved = this.execCommand(motion, arg);
        if (!moved) {
            this.cursorRow = savedRow;
            this.cursorCol = savedCol;
            return null;
        }
        var endRow = this.cursorRow;
        var endCol = this.cursorCol;
        // Restore cursor
        this.cursorRow = savedRow;
        this.cursorCol = savedCol;

        // Normalize: start before end
        if (endRow < startRow || (endRow === startRow && endCol < startCol)) {
            var tmp = {r: startRow, c: startCol};
            startRow = endRow; startCol = endCol;
            endRow = tmp.r; endCol = tmp.c;
        }

        return {startRow: startRow, startCol: startCol, endRow: endRow, endCol: endCol};
    };

    /**
     * Delete text in a range (same line only for now, multi-line for dd).
     */
    TextBuffer.prototype.deleteRange = function(startRow, startCol, endRow, endCol) {
        if (startRow === endRow) {
            // Same line: delete from startCol to endCol (exclusive)
            var line = this.lines[startRow];
            this.lines[startRow] = line.substring(0, startCol) + line.substring(endCol);
            this.cursorRow = startRow;
            this.cursorCol = Math.min(startCol, this.lines[startRow].length - 1);
            if (this.cursorCol < 0) this.cursorCol = 0;
            return line.substring(startCol, endCol);
        }
        // Multi-line: delete from startCol on startRow through endCol on endRow
        var deleted = [];
        deleted.push(this.lines[startRow].substring(startCol));
        for (var r = startRow + 1; r < endRow; r++) {
            deleted.push(this.lines[r]);
        }
        deleted.push(this.lines[endRow].substring(0, endCol));

        var before = this.lines[startRow].substring(0, startCol);
        var after = this.lines[endRow].substring(endCol);
        this.lines.splice(startRow, endRow - startRow + 1, before + after);
        this.cursorRow = startRow;
        this.cursorCol = Math.min(startCol, this.lines[startRow].length - 1);
        if (this.cursorCol < 0) this.cursorCol = 0;
        return deleted.join("\n");
    };

    /**
     * Delete an entire line. Returns the deleted line text.
     */
    TextBuffer.prototype.deleteLine = function(row) {
        if (row < 0 || row >= this.lines.length) return null;
        var deleted = this.lines.splice(row, 1)[0];
        if (this.lines.length === 0) this.lines.push("");
        if (this.cursorRow >= this.lines.length) {
            this.cursorRow = this.lines.length - 1;
        }
        this.cursorCol = Math.min(this.cursorCol, this.lines[this.cursorRow].length - 1);
        if (this.cursorCol < 0) this.cursorCol = 0;
        return deleted;
    };

    // --- Delete operator commands ---

    // dw, de, db, d$, d0, d^ — delete with motion
    // These are dispatched by the input handler as "d" + motion name
    commands.dw = function(buf) {
        var range = buf.getMotionRange("w");
        if (!range) return false;
        buf.deleteRange(range.startRow, range.startCol, range.endRow, range.endCol);
        return true;
    };

    commands.de = function(buf) {
        var range = buf.getMotionRange("e");
        if (!range) return false;
        // e is inclusive — delete through the end char
        buf.deleteRange(range.startRow, range.startCol, range.endRow, range.endCol + 1);
        return true;
    };

    commands.db = function(buf) {
        var range = buf.getMotionRange("b");
        if (!range) return false;
        buf.deleteRange(range.startRow, range.startCol, range.endRow, range.endCol);
        return true;
    };

    commands["d$"] = function(buf) {
        var line = buf.lines[buf.cursorRow];
        var deleted = line.substring(buf.cursorCol);
        buf.lines[buf.cursorRow] = line.substring(0, buf.cursorCol);
        if (buf.cursorCol > 0) buf.cursorCol--;
        return true;
    };

    commands["d0"] = function(buf) {
        var line = buf.lines[buf.cursorRow];
        buf.lines[buf.cursorRow] = line.substring(buf.cursorCol);
        buf.cursorCol = 0;
        return true;
    };

    commands.dd = function(buf) {
        buf.deleteLine(buf.cursorRow);
        return true;
    };

    commands.D = function(buf) {
        return commands["d$"](buf);
    };

    // Generic d+motion handler (called by input system)
    commands._delete = function(buf, motion, arg) {
        var compound = "d" + motion;
        if (commands[compound]) return commands[compound](buf, arg);
        // Fallback: compute range from motion
        var range = buf.getMotionRange(motion, arg);
        if (!range) return false;
        buf.deleteRange(range.startRow, range.startCol, range.endRow, range.endCol);
        return true;
    };
```

- [ ] **Step 3: Update InputHandler for operator-pending mode**

Replace `game/src/input.js` to add operator-pending state. When `d` is pressed, it enters operator-pending mode waiting for a motion. `dd` = double press = delete line.

```js
var VG = window.VG = window.VG || {};
(function(ns) {
    "use strict";

    var CHAR_ARG_CMDS = {f: true, F: true, t: true, T: true, r: true};

    var SIMPLE_CMDS = {
        h: true, j: true, k: true, l: true,
        w: true, e: true, b: true,
        W: true, E: true, B: true,
        "0": true, "^": true, "$": true,
        ";": true, ",": true,
        x: true, "~": true,
        p: true, P: true,
        n: true, N: true,
        "%": true
    };

    var MOTION_CMDS = {
        h: true, j: true, k: true, l: true,
        w: true, e: true, b: true,
        W: true, E: true, B: true,
        "0": true, "^": true, "$": true,
        f: true, F: true, t: true, T: true
    };

    var OPERATOR_CMDS = {d: true, y: true};

    function InputHandler(opts) {
        this.onCommand = opts.onCommand;
        this.isUnlocked = opts.isUnlocked || function() { return true; };
        this.onPendingChange = opts.onPendingChange || function() {};
        this.pending = null;       // pending char-arg command (f, r, etc.)
        this.operator = null;      // pending operator (d, y)
        this.countStr = "";        // accumulated count prefix
        this.searchMode = null;    // "/" or "?" when in search input
        this.searchBuffer = "";    // accumulated search text
    }

    InputHandler.prototype.getPending = function() {
        var parts = [];
        if (this.countStr) parts.push(this.countStr);
        if (this.operator) parts.push(this.operator);
        if (this.pending) parts.push(this.pending);
        if (this.searchMode) parts.push(this.searchMode + this.searchBuffer);
        return parts.length > 0 ? parts.join("") : null;
    };

    InputHandler.prototype.reset = function() {
        this.pending = null;
        this.operator = null;
        this.countStr = "";
        this.searchMode = null;
        this.searchBuffer = "";
        this.onPendingChange(null);
    };

    InputHandler.prototype.handleKey = function(key) {
        // Escape always cancels everything
        if (key === "Escape") {
            this.reset();
            return;
        }

        // Search input mode
        if (this.searchMode) {
            if (key === "Enter") {
                var mode = this.searchMode;
                var pattern = this.searchBuffer;
                this.searchMode = null;
                this.searchBuffer = "";
                this.onPendingChange(null);
                if (pattern) this.onCommand(mode, pattern);
            } else if (key === "Backspace") {
                this.searchBuffer = this.searchBuffer.slice(0, -1);
                this.onPendingChange(this.getPending());
            } else if (key.length === 1) {
                this.searchBuffer += key;
                this.onPendingChange(this.getPending());
            }
            return;
        }

        // Pending char-arg command (f, r, etc.) — after operator or standalone
        if (this.pending) {
            var cmd = this.pending;
            var op = this.operator;
            var count = this._getCount();
            this.pending = null;
            this.operator = null;
            this.countStr = "";
            this.onPendingChange(null);
            if (op) {
                // operator + char-arg motion: e.g., df{x}
                this.onCommand("_" + op + cmd, key);
            } else {
                for (var i = 0; i < count; i++) {
                    this.onCommand(cmd, key);
                }
            }
            return;
        }

        // Count prefix accumulation (digits 1-9, or 0 after other digits)
        if (/[1-9]/.test(key) || (key === "0" && this.countStr.length > 0)) {
            if (this.isUnlocked("count")) {
                this.countStr += key;
                this.onPendingChange(this.getPending());
                return;
            }
        }

        // Search mode entry
        if ((key === "/" || key === "?") && this.isUnlocked(key)) {
            this.searchMode = key;
            this.searchBuffer = "";
            this.onPendingChange(this.getPending());
            return;
        }

        // Operator commands (d, y)
        if (OPERATOR_CMDS[key] && this.isUnlocked(key)) {
            if (this.operator === key) {
                // Double press: dd, yy
                var count2 = this._getCount();
                this.operator = null;
                this.countStr = "";
                this.onPendingChange(null);
                for (var j = 0; j < count2; j++) {
                    this.onCommand(key + key, null);
                }
                return;
            }
            this.operator = key;
            this.onPendingChange(this.getPending());
            return;
        }

        // With operator pending + motion
        if (this.operator) {
            var op2 = this.operator;
            var count3 = this._getCount();
            this.operator = null;
            this.countStr = "";

            if (CHAR_ARG_CMDS[key]) {
                // Operator + char-arg motion (e.g., df, dt)
                this.pending = key;
                this.operator = null;
                // Store operator for when char arrives
                this.operator = op2; // keep operator for the char-arg resolution
                this.onPendingChange(this.getPending());
                return;
            }

            if (MOTION_CMDS[key] || key === "$" || key === "0" || key === "^") {
                this.onPendingChange(null);
                // Compose: d+w, d+$, y+w, etc.
                var compoundCmd = op2 + key;
                if (count3 > 1) {
                    this.onCommand("_" + op2 + "count", {motion: key, count: count3});
                } else {
                    this.onCommand(compoundCmd, null);
                }
                return;
            }

            // Not a valid motion — cancel operator
            this.onPendingChange(null);
            return;
        }

        // Char-arg commands (f, F, t, T, r)
        if (CHAR_ARG_CMDS[key] && this.isUnlocked(key)) {
            this.pending = key;
            this.onPendingChange(this.getPending());
            return;
        }

        // Simple commands with count
        if (SIMPLE_CMDS[key] && this.isUnlocked(key)) {
            var count4 = this._getCount();
            this.countStr = "";
            this.onPendingChange(null);
            for (var k = 0; k < count4; k++) {
                this.onCommand(key, null);
            }
            return;
        }

        // D is a simple command (delete to end of line)
        if (key === "D" && this.isUnlocked("D")) {
            this.countStr = "";
            this.onPendingChange(null);
            this.onCommand("D", null);
            return;
        }

        // * and # (word search)
        if ((key === "*" || key === "#") && this.isUnlocked(key)) {
            this.countStr = "";
            this.onPendingChange(null);
            this.onCommand(key, null);
            return;
        }

        // Unrecognized — ignore
        this.countStr = "";
    };

    InputHandler.prototype._getCount = function() {
        var c = parseInt(this.countStr, 10);
        return (c > 0) ? c : 1;
    };

    ns.InputHandler = InputHandler;

})(VG);
```

- [ ] **Step 4: Update InputHandler tests**

```js
        // --- Operator-pending input ---
        inputLog = [];
        handler.handleKey("d");
        assert(handler.getPending() === "d", "input: d enters operator-pending");
        handler.handleKey("w");
        assert(inputLog.length === 1 && inputLog[0].cmd === "dw", "input: d+w dispatches 'dw'");

        inputLog = [];
        handler.handleKey("d");
        handler.handleKey("d");
        assert(inputLog.length === 1 && inputLog[0].cmd === "dd", "input: dd dispatches 'dd'");

        inputLog = [];
        handler.handleKey("d");
        handler.handleKey("$");
        assert(inputLog.length === 1 && inputLog[0].cmd === "d$", "input: d+$ dispatches 'd$'");
```

- [ ] **Step 5: Run tests, verify pass**

- [ ] **Step 6: Commit**

```bash
git add game/src/text-buffer.js game/src/input.js game/tests/test-commands.js
git commit -m "feat: delete operator d+motion, dd, D with operator-pending input"
```

---

## Task 3: Count Prefixes (1-9)

**Files:**
- Modify: `game/tests/test-commands.js`

Count prefix handling is already implemented in Task 2's InputHandler rewrite. Add tests to verify.

- [ ] **Step 1: Add count prefix tests**

```js
        // --- Count prefixes ---
        inputLog = [];
        handler.isUnlocked = function(cmd) { return true; }; // unlock counts
        handler.handleKey("3");
        handler.handleKey("w");
        assert(inputLog.length === 3, "input: 3w dispatches w three times, got=" + inputLog.length);
        assert(inputLog[0].cmd === "w", "input: 3w dispatches 'w'");

        inputLog = [];
        handler.handleKey("2");
        handler.handleKey("j");
        assert(inputLog.length === 2, "input: 2j dispatches j twice");
```

- [ ] **Step 2: Run tests, verify pass**

- [ ] **Step 3: Commit**

```bash
git add game/tests/test-commands.js
git commit -m "test: count prefix tests for input handler"
```

---

## Task 4: Yank, Paste, and Registers

**Files:**
- Modify: `game/src/text-buffer.js`
- Modify: `game/src/world.js`
- Modify: `game/tests/test-commands.js`

Yank (copy) and paste need a register system. Registers live on the World (not TextBuffer) since they persist across commands. For simplicity, we'll add `lastYank` to TextBuffer and route register access through World.

- [ ] **Step 1: Add yank/paste tests**

```js
        // --- Yank and Paste ---
        var ypBuf = new VG.TextBuffer(["hello world", "foo bar", "baz qux"]);
        ypBuf.isWalkable = function() { return true; };

        // yy = yank line
        ypBuf.setCursor(0, 0);
        ypBuf.execCommand("yy");
        assert(ypBuf.lastYank === "hello world", "yy: yanked line, got='" + ypBuf.lastYank + "'");
        assert(ypBuf.lastYankType === "line", "yy: yank type is line");

        // p = paste after (line paste inserts below)
        ypBuf.execCommand("p");
        assert(ypBuf.lines.length === 4, "p: 3->4 lines after line paste");
        assert(ypBuf.lines[1] === "hello world", "p: pasted line below");
        assert(ypBuf.cursorRow === 1, "p: cursor on pasted line");

        // yw = yank word
        var ywBuf = new VG.TextBuffer(["hello world"]);
        ywBuf.isWalkable = function() { return true; };
        ywBuf.setCursor(0, 0);
        ywBuf.execCommand("yw");
        assert(ywBuf.lastYank === "hello ", "yw: yanked 'hello ', got='" + ywBuf.lastYank + "'");
        assert(ywBuf.lastYankType === "char", "yw: yank type is char");

        // p with char yank = insert after cursor
        ywBuf.setCursor(0, 10); // end of line
        ywBuf.execCommand("p");
        assert(ywBuf.lines[0] === "hello worlhello d", "p: pasted 'hello ' after cursor, got='" + ywBuf.lines[0] + "'");
```

- [ ] **Step 2: Implement yank/paste in text-buffer.js**

```js
    // --- Yank and Paste ---

    commands.yy = function(buf) {
        buf.lastYank = buf.lines[buf.cursorRow];
        buf.lastYankType = "line";
        return true;
    };

    commands.yw = function(buf) {
        var range = buf.getMotionRange("w");
        if (!range) return false;
        buf.lastYank = buf.lines[range.startRow].substring(range.startCol, range.endCol);
        buf.lastYankType = "char";
        return true;
    };

    commands.ye = function(buf) {
        var range = buf.getMotionRange("e");
        if (!range) return false;
        buf.lastYank = buf.lines[range.startRow].substring(range.startCol, range.endCol + 1);
        buf.lastYankType = "char";
        return true;
    };

    commands["y$"] = function(buf) {
        buf.lastYank = buf.lines[buf.cursorRow].substring(buf.cursorCol);
        buf.lastYankType = "char";
        return true;
    };

    commands.p = function(buf) {
        if (!buf.lastYank) return false;
        if (buf.lastYankType === "line") {
            buf.lines.splice(buf.cursorRow + 1, 0, buf.lastYank);
            buf.cursorRow++;
            buf.cursorCol = 0;
        } else {
            var line = buf.lines[buf.cursorRow];
            var insertCol = buf.cursorCol + 1;
            buf.lines[buf.cursorRow] = line.substring(0, insertCol) + buf.lastYank + line.substring(insertCol);
            buf.cursorCol = insertCol;
        }
        return true;
    };

    commands.P = function(buf) {
        if (!buf.lastYank) return false;
        if (buf.lastYankType === "line") {
            buf.lines.splice(buf.cursorRow, 0, buf.lastYank);
            buf.cursorCol = 0;
        } else {
            var line = buf.lines[buf.cursorRow];
            buf.lines[buf.cursorRow] = line.substring(0, buf.cursorCol) + buf.lastYank + line.substring(buf.cursorCol);
        }
        return true;
    };

    // Also: deleted text goes into lastYank
    // Modify dd and d$ to save deleted text
```

Update `dd` and `d$` to save to `lastYank`:

```js
    commands.dd = function(buf) {
        buf.lastYank = buf.lines[buf.cursorRow];
        buf.lastYankType = "line";
        buf.deleteLine(buf.cursorRow);
        return true;
    };

    commands["d$"] = function(buf) {
        var line = buf.lines[buf.cursorRow];
        buf.lastYank = line.substring(buf.cursorCol);
        buf.lastYankType = "char";
        buf.lines[buf.cursorRow] = line.substring(0, buf.cursorCol);
        if (buf.cursorCol > 0) buf.cursorCol--;
        return true;
    };
```

- [ ] **Step 3: Run tests, verify pass**

- [ ] **Step 4: Commit**

```bash
git add game/src/text-buffer.js game/tests/test-commands.js
git commit -m "feat: yank/paste yy/yw/ye/y$/p/P with lastYank register"
```

---

## Task 5: Search Commands (/, ?, n, N, *, #, %)

**Files:**
- Modify: `game/src/text-buffer.js`
- Modify: `game/tests/test-commands.js`

- [ ] **Step 1: Add search tests**

```js
        // --- Search ---
        var sBuf = new VG.TextBuffer(["foo bar foo", "baz foo end", "(hello [world])"]);
        sBuf.isWalkable = function() { return true; };

        // / forward search
        sBuf.setCursor(0, 0);
        sBuf.execCommand("/", "foo");
        assert(sBuf.cursorRow === 0 && sBuf.cursorCol === 8,
            "/foo: jumped to second foo, got=" + sBuf.cursorRow + "," + sBuf.cursorCol);

        // n = next match
        sBuf.execCommand("n");
        assert(sBuf.cursorRow === 1 && sBuf.cursorCol === 4,
            "n: next foo on line 1, got=" + sBuf.cursorRow + "," + sBuf.cursorCol);

        // N = previous match
        sBuf.execCommand("N");
        assert(sBuf.cursorRow === 0 && sBuf.cursorCol === 8,
            "N: prev match, got=" + sBuf.cursorRow + "," + sBuf.cursorCol);

        // * = search word under cursor
        sBuf.setCursor(0, 0); // on "foo"
        sBuf.execCommand("*");
        assert(sBuf.cursorCol === 8,
            "*: next 'foo', got col=" + sBuf.cursorCol);

        // % = bracket matching
        sBuf.setCursor(2, 0); // on "("
        sBuf.execCommand("%");
        assert(sBuf.cursorCol === 14,
            "%: ( -> ) at col 14, got=" + sBuf.cursorCol);
        sBuf.execCommand("%");
        assert(sBuf.cursorCol === 0,
            "%: ) -> ( at col 0, got=" + sBuf.cursorCol);
```

- [ ] **Step 2: Implement search commands**

```js
    // --- Search ---

    commands["/"] = function(buf, pattern) {
        if (!pattern) return false;
        buf.lastSearch = {pattern: pattern, direction: "forward"};
        buf.searchMatches = _findAllMatches(buf, pattern);
        return _jumpToNextMatch(buf, "forward");
    };

    commands["?"] = function(buf, pattern) {
        if (!pattern) return false;
        buf.lastSearch = {pattern: pattern, direction: "backward"};
        buf.searchMatches = _findAllMatches(buf, pattern);
        return _jumpToNextMatch(buf, "backward");
    };

    commands.n = function(buf) {
        if (!buf.lastSearch) return false;
        return _jumpToNextMatch(buf, buf.lastSearch.direction);
    };

    commands.N = function(buf) {
        if (!buf.lastSearch) return false;
        var opp = buf.lastSearch.direction === "forward" ? "backward" : "forward";
        return _jumpToNextMatch(buf, opp);
    };

    commands["*"] = function(buf) {
        var word = _wordUnderCursor(buf);
        if (!word) return false;
        buf.lastSearch = {pattern: word, direction: "forward"};
        buf.searchMatches = _findAllMatches(buf, word);
        return _jumpToNextMatch(buf, "forward");
    };

    commands["#"] = function(buf) {
        var word = _wordUnderCursor(buf);
        if (!word) return false;
        buf.lastSearch = {pattern: word, direction: "backward"};
        buf.searchMatches = _findAllMatches(buf, word);
        return _jumpToNextMatch(buf, "backward");
    };

    commands["%"] = function(buf) {
        var ch = buf.charAt(buf.cursorRow, buf.cursorCol);
        var pairs = {"(": ")", ")": "(", "[": "]", "]": "[", "{": "}", "}": "{"};
        if (!pairs[ch]) return false;
        var target = pairs[ch];
        var forward = "([{".indexOf(ch) !== -1;
        var depth = 1;
        var r = buf.cursorRow, c = buf.cursorCol;
        while (depth > 0) {
            if (forward) { c++; } else { c--; }
            if (c >= buf.lineLen(r)) { r++; c = 0; }
            if (c < 0) { r--; if (r < 0) return false; c = buf.lineLen(r) - 1; }
            if (r >= buf.lines.length || r < 0) return false;
            var cc = buf.charAt(r, c);
            if (cc === ch) depth++;
            if (cc === target) depth--;
        }
        buf.cursorRow = r;
        buf.cursorCol = c;
        return true;
    };

    function _findAllMatches(buf, pattern) {
        var matches = [];
        for (var r = 0; r < buf.lines.length; r++) {
            var idx = -1;
            while ((idx = buf.lines[r].indexOf(pattern, idx + 1)) !== -1) {
                matches.push({row: r, col: idx});
            }
        }
        return matches;
    }

    function _jumpToNextMatch(buf, direction) {
        if (!buf.searchMatches || buf.searchMatches.length === 0) return false;
        var matches = buf.searchMatches;
        if (direction === "forward") {
            for (var i = 0; i < matches.length; i++) {
                var m = matches[i];
                if (m.row > buf.cursorRow || (m.row === buf.cursorRow && m.col > buf.cursorCol)) {
                    buf.cursorRow = m.row;
                    buf.cursorCol = m.col;
                    return true;
                }
            }
            // Wrap around
            buf.cursorRow = matches[0].row;
            buf.cursorCol = matches[0].col;
            return true;
        } else {
            for (var j = matches.length - 1; j >= 0; j--) {
                var m2 = matches[j];
                if (m2.row < buf.cursorRow || (m2.row === buf.cursorRow && m2.col < buf.cursorCol)) {
                    buf.cursorRow = m2.row;
                    buf.cursorCol = m2.col;
                    return true;
                }
            }
            // Wrap around
            buf.cursorRow = matches[matches.length - 1].row;
            buf.cursorCol = matches[matches.length - 1].col;
            return true;
        }
    }

    function _wordUnderCursor(buf) {
        var line = buf.lines[buf.cursorRow];
        var col = buf.cursorCol;
        if (!isWordChar(line[col])) return null;
        var start = col, end = col;
        while (start > 0 && isWordChar(line[start - 1])) start--;
        while (end < line.length - 1 && isWordChar(line[end + 1])) end++;
        return line.substring(start, end + 1);
    }
```

- [ ] **Step 3: Run tests, verify pass**

- [ ] **Step 4: Commit**

```bash
git add game/src/text-buffer.js game/tests/test-commands.js
git commit -m "feat: search commands / ? n N * # %"
```

---

## Task 6: Levels 6-10 Data + World Updates

**Files:**
- Modify: `game/src/levels.js`
- Modify: `game/src/world.js`

Add 5 new level definitions. Update World to handle the new command routing (operator+motion compounds like `dw` are dispatched as command name `"dw"`).

- [ ] **Step 1: Update World.execCommand to handle compound commands**

Add to `World.prototype.execCommand`, before the `this.buffer.execCommand` call:

```js
    // Handle compound operator+motion commands (dw, dd, yw, yy, d$, etc.)
    // These come from the input handler as single command names
    if (cmdName.length > 1 && cmdName !== "dd" && cmdName !== "yy") {
        // Check if the operator part is unlocked
        var op = cmdName[0];
        if (!this.isCommandUnlocked(op)) {
            return {moved: false, message: "Command not yet unlocked!", messageType: "warn"};
        }
    }
```

Update `isCommandUnlocked` to recognize compound commands:

```js
    World.prototype.isCommandUnlocked = function(cmdName) {
        if (cmdName === "h" || cmdName === "j" || cmdName === "k" || cmdName === "l") return true;
        // Compound commands: check operator (first char)
        if (cmdName.length >= 2) {
            var op = cmdName[0];
            if (op === "d" || op === "y") return !!this.inventory[op];
        }
        return !!this.inventory[cmdName];
    };
```

- [ ] **Step 2: Add Levels 6-10 to levels.js**

Append 5 new level objects to the `VG.LEVELS` array. Each level uses `textTerrain: true` and includes keystones for the new commands, NPCs with dialogue, coins, and appropriate par/keystroke limits. Level maps use text content that demonstrates the editing concepts being taught.

Level 6 "First Blood": Corrupted text (wrong chars to fix with x/r/~). Keystones for x, r, ~.
Level 7 "The Grammar of Vim": Text with multi-char corruption requiring d+motion. Keystones for d, D.
Level 8 "Count On It": Waypoint puzzles requiring counted motions. Keystones for count (labeled "1-9").
Level 9 "Cut and Paste": Text rearrangement puzzles. Keystones for y, p, P.
Level 10 "Seek and You Shall Find": Large text with search targets. Keystones for /, ?, n, N, *, #, %.

- [ ] **Step 3: Commit**

```bash
git add game/src/levels.js game/src/world.js
git commit -m "feat: Levels 6-10 data + World compound command routing"
```

---

## Task 7: Rebuild + Playwright Verification Loop

**Files:**
- Run: `build.sh`

- [ ] **Step 1: Rebuild**

```bash
bash build.sh
```

- [ ] **Step 2: Serve and verify with Playwright**

Start HTTP server, navigate to vim-game.html, check for:
- Zero JS errors
- Zero dialog prompts
- VimGame API works
- All 10 levels load
- Keyboard input dispatches correctly
- New commands (x, r, ~, dw, dd, 3w, yy, p, /pattern, %) all function
- Level transitions work

- [ ] **Step 3: Fix any issues found, rebuild, re-verify**

Repeat until zero errors.

- [ ] **Step 4: Commit**

```bash
git add vim-game.html
git commit -m "build: vim-game.html Act II complete (10 levels)"
```
