# Act III: The Vimaster (Levels 11-15) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add insert mode, text objects, dot repeat, macros, undo/redo, marks, and 5 final levels completing the game.

**Architecture:** Add a mode system (NORMAL/INSERT) to TextBuffer. In insert mode, characters are inserted at cursor; Escape returns to normal. Text objects are implemented as range-returning functions consumed by operators (d, c, y). Macros record command sequences into registers and replay them. Undo/redo uses a state snapshot stack. All changes are additive to existing code.

**Tech Stack:** Same — vanilla JS, HTML5 Canvas, no dependencies.

---

## File Changes

| File | Changes |
|------|---------|
| `game/src/text-buffer.js` | Add mode system, insert-mode text entry, i/I/a/A/o/O, c+motion/cc/C/s/S, text objects (iw/aw/i"/a"/i(/a(/i{/a{), dot repeat, undo/redo stack, marks |
| `game/src/input.js` | Add insert-mode key routing, change operator pending (c), macro recording (q/@), mark commands (m/`/'), Ctrl-R handling |
| `game/src/world.js` | Pass mode to UI, handle insert-mode commands, macro storage |
| `game/src/renderer.js` | Mode-dependent rendering (INSERT mode glow), mark indicators |
| `game/src/ui.js` | Mode indicator update, macro recording indicator |
| `game/src/levels.js` | Add Levels 11-15 |
| `game/tests/test-commands.js` | Tests for all new commands |

---

## Task 1: Insert Mode System

**Files:** `game/src/text-buffer.js`, `game/src/input.js`, `game/tests/test-commands.js`

Add a `mode` property to TextBuffer ("normal"/"insert"). Add insert-mode commands and text entry.

- [ ] **Step 1: Add insert mode tests**

```js
        // --- Insert mode ---
        var insBuf = new VG.TextBuffer(["hello world"]);
        insBuf.isWalkable = function() { return true; };

        // i = enter insert mode at cursor
        insBuf.setCursor(0, 5);
        insBuf.execCommand("i");
        assert(insBuf.mode === "insert", "i: enters insert mode");

        // insertChar in insert mode
        insBuf.insertChar("X");
        assert(insBuf.lines[0] === "helloX world", "insertChar: X inserted at col 5");
        assert(insBuf.cursorCol === 6, "insertChar: cursor advances");

        // Escape returns to normal
        insBuf.execCommand("escape");
        assert(insBuf.mode === "normal", "Escape: returns to normal mode");

        // a = enter insert after cursor
        var aBuf = new VG.TextBuffer(["ab"]);
        aBuf.isWalkable = function() { return true; };
        aBuf.setCursor(0, 0);
        aBuf.execCommand("a");
        assert(aBuf.mode === "insert" && aBuf.cursorCol === 1, "a: insert after cursor, col=1");

        // A = append at end of line
        var ABuf = new VG.TextBuffer(["hello"]);
        ABuf.isWalkable = function() { return true; };
        ABuf.setCursor(0, 0);
        ABuf.execCommand("A");
        assert(ABuf.mode === "insert" && ABuf.cursorCol === 5, "A: insert at end, col=5");

        // I = insert at first non-blank
        var IBuf = new VG.TextBuffer(["   hello"]);
        IBuf.isWalkable = function() { return true; };
        IBuf.setCursor(0, 5);
        IBuf.execCommand("I");
        assert(IBuf.mode === "insert" && IBuf.cursorCol === 3, "I: insert at first non-blank, col=3");

        // o = open line below
        var oBuf = new VG.TextBuffer(["line1", "line2"]);
        oBuf.isWalkable = function() { return true; };
        oBuf.setCursor(0, 0);
        oBuf.execCommand("o");
        assert(oBuf.lines.length === 3 && oBuf.lines[1] === "" && oBuf.cursorRow === 1, "o: new line below");
        assert(oBuf.mode === "insert", "o: enters insert mode");

        // O = open line above
        var OBuf = new VG.TextBuffer(["line1", "line2"]);
        OBuf.isWalkable = function() { return true; };
        OBuf.setCursor(1, 0);
        OBuf.execCommand("O");
        assert(OBuf.lines.length === 3 && OBuf.lines[1] === "" && OBuf.cursorRow === 1, "O: new line above");
```

- [ ] **Step 2: Implement insert mode in text-buffer.js**

Add `mode` property to TextBuffer constructor (default "normal"). Add `insertChar`, `deleteCharBack` (backspace), and insert-mode entry commands:

```js
    // In constructor:
    this.mode = "normal";
    this.lastChange = null; // for dot repeat

    // Insert mode entry commands
    commands.i = function(buf) { buf.mode = "insert"; return true; };
    commands.I = function(buf) {
        var line = buf.lines[buf.cursorRow];
        var col = 0;
        while (col < line.length && /\s/.test(line[col])) col++;
        buf.cursorCol = col;
        buf.mode = "insert";
        return true;
    };
    commands.a = function(buf) {
        buf.cursorCol = Math.min(buf.cursorCol + 1, buf.lines[buf.cursorRow].length);
        buf.mode = "insert";
        return true;
    };
    commands.A = function(buf) {
        buf.cursorCol = buf.lines[buf.cursorRow].length;
        buf.mode = "insert";
        return true;
    };
    commands.o = function(buf) {
        buf.lines.splice(buf.cursorRow + 1, 0, "");
        buf.cursorRow++;
        buf.cursorCol = 0;
        buf.mode = "insert";
        return true;
    };
    commands.O = function(buf) {
        buf.lines.splice(buf.cursorRow, 0, "");
        buf.cursorCol = 0;
        buf.mode = "insert";
        return true;
    };
    commands.escape = function(buf) {
        if (buf.mode === "insert") {
            buf.mode = "normal";
            if (buf.cursorCol > 0) buf.cursorCol--;
            return true;
        }
        return false;
    };

    // Text insertion (called directly, not via execCommand)
    TextBuffer.prototype.insertChar = function(ch) {
        if (this.mode !== "insert") return;
        var line = this.lines[this.cursorRow];
        this.lines[this.cursorRow] = line.substring(0, this.cursorCol) + ch + line.substring(this.cursorCol);
        this.cursorCol++;
    };

    TextBuffer.prototype.deleteCharBack = function() {
        if (this.mode !== "insert") return;
        if (this.cursorCol > 0) {
            var line = this.lines[this.cursorRow];
            this.lines[this.cursorRow] = line.substring(0, this.cursorCol - 1) + line.substring(this.cursorCol);
            this.cursorCol--;
        } else if (this.cursorRow > 0) {
            // Join with previous line
            var prev = this.lines[this.cursorRow - 1];
            var curr = this.lines[this.cursorRow];
            this.lines.splice(this.cursorRow, 1);
            this.cursorRow--;
            this.cursorCol = prev.length;
            this.lines[this.cursorRow] = prev + curr;
        }
    };

    TextBuffer.prototype.insertNewline = function() {
        if (this.mode !== "insert") return;
        var line = this.lines[this.cursorRow];
        var before = line.substring(0, this.cursorCol);
        var after = line.substring(this.cursorCol);
        this.lines[this.cursorRow] = before;
        this.lines.splice(this.cursorRow + 1, 0, after);
        this.cursorRow++;
        this.cursorCol = 0;
    };
```

- [ ] **Step 3: Update InputHandler for insert mode**

In `handleKey`, add insert-mode routing at the top. When `buf.mode === "insert"`, route chars to insertChar, Backspace to deleteCharBack, Enter to insertNewline, Escape to normal:

The InputHandler needs a way to know the current mode. Add an `getMode` callback in opts. When in insert mode, all single chars go to `onInsertChar` callback instead of command dispatch.

```js
    // Add to InputHandler constructor:
    this.getMode = opts.getMode || function() { return "normal"; };
    this.onInsertChar = opts.onInsertChar || function() {};
    this.onInsertBackspace = opts.onInsertBackspace || function() {};
    this.onInsertNewline = opts.onInsertNewline || function() {};

    // At top of handleKey, before all other handling:
    if (this.getMode() === "insert") {
        if (key === "Escape") {
            this.onCommand("escape", null);
        } else if (key === "Backspace") {
            this.onInsertBackspace();
        } else if (key === "Enter") {
            this.onInsertNewline();
        } else if (key.length === 1) {
            this.onInsertChar(key);
        }
        return;
    }
```

- [ ] **Step 4: Update main.js to wire insert mode callbacks**

```js
    // In the InputHandler creation in main.js, add:
    getMode: function() {
        return world.buffer ? world.buffer.mode : "normal";
    },
    onInsertChar: function(ch) {
        world.buffer.insertChar(ch);
        world.steps++;
        renderer.render(world);
        ui.update(world);
    },
    onInsertBackspace: function() {
        world.buffer.deleteCharBack();
        renderer.render(world);
        ui.update(world);
    },
    onInsertNewline: function() {
        world.buffer.insertNewline();
        renderer.render(world);
        ui.update(world);
    }
```

- [ ] **Step 5: Update UI to show mode**

In `ui.js` update method, change mode indicator to reflect `world.buffer.mode`:

```js
    if (this.els.modeIndicator) {
        if (world.won) this.els.modeIndicator.textContent = "-- VICTORY --";
        else if (world.buffer && world.buffer.mode === "insert") this.els.modeIndicator.textContent = "-- INSERT --";
        else this.els.modeIndicator.textContent = "-- NORMAL --";
    }
```

- [ ] **Step 6: Run tests, verify pass, commit**

```bash
git commit -m "feat: insert mode system with i/I/a/A/o/O and text entry"
```

---

## Task 2: Change Operator (c) + Substitute (s/S)

**Files:** `game/src/text-buffer.js`, `game/src/input.js`, `game/tests/test-commands.js`

`c` works like `d` but enters insert mode after deleting. `s` = delete char + insert. `S` = delete line + insert.

- [ ] **Step 1: Add tests**

```js
        // --- Change operator ---
        var cwBuf = new VG.TextBuffer(["hello world"]);
        cwBuf.isWalkable = function() { return true; };
        cwBuf.setCursor(0, 0);
        cwBuf.execCommand("cw");
        assert(cwBuf.lines[0] === "world", "cw: deleted 'hello ', got='" + cwBuf.lines[0] + "'");
        assert(cwBuf.mode === "insert", "cw: enters insert mode");

        var ccBuf = new VG.TextBuffer(["hello", "world"]);
        ccBuf.isWalkable = function() { return true; };
        ccBuf.setCursor(0, 0);
        ccBuf.execCommand("cc");
        assert(ccBuf.lines[0] === "" && ccBuf.mode === "insert", "cc: clears line, enters insert");

        var sBuf2 = new VG.TextBuffer(["hello"]);
        sBuf2.isWalkable = function() { return true; };
        sBuf2.setCursor(0, 0);
        sBuf2.execCommand("s");
        assert(sBuf2.lines[0] === "ello" && sBuf2.mode === "insert", "s: deletes char, enters insert");
```

- [ ] **Step 2: Implement c+motion, cc, C, s, S**

```js
    commands.cw = function(buf) { commands.dw(buf); buf.mode = "insert"; return true; };
    commands.ce = function(buf) { commands.de(buf); buf.mode = "insert"; return true; };
    commands.cb = function(buf) { commands.db(buf); buf.mode = "insert"; return true; };
    commands["c$"] = function(buf) { commands["d$"](buf); buf.mode = "insert"; return true; };
    commands["c0"] = function(buf) { commands["d0"](buf); buf.mode = "insert"; return true; };
    commands.cc = function(buf) {
        buf.lines[buf.cursorRow] = "";
        buf.cursorCol = 0;
        buf.mode = "insert";
        return true;
    };
    commands.C = function(buf) { commands["c$"](buf); return true; };
    commands.s = function(buf) { commands.x(buf); buf.mode = "insert"; return true; };
    commands.S = function(buf) { commands.cc(buf); return true; };
```

Add `c` to OPERATOR_CMDS in input.js.

- [ ] **Step 3: Run tests, commit**

```bash
git commit -m "feat: change operator c+motion, cc, C, s, S"
```

---

## Task 3: Text Objects

**Files:** `game/src/text-buffer.js`, `game/tests/test-commands.js`

Text objects return ranges for use with operators: `diw` = delete inner word, `ci"` = change inner quotes.

- [ ] **Step 1: Add text object tests**

```js
        // --- Text objects ---
        var toBuf = new VG.TextBuffer(['hello "world" end', "foo (bar baz) qux"]);
        toBuf.isWalkable = function() { return true; };

        // diw = delete inner word
        toBuf.setCursor(0, 7); // on 'w' of "world"
        toBuf.execCommand("diw");
        assert(toBuf.lines[0] === 'hello "" end', "diw: deleted inner word 'world'");

        // di" = delete inner quotes
        var dqBuf = new VG.TextBuffer(['say "hello world" here']);
        dqBuf.isWalkable = function() { return true; };
        dqBuf.setCursor(0, 6); // inside quotes
        dqBuf.execCommand('di"');
        assert(dqBuf.lines[0] === 'say "" here', 'di": deleted inner quotes content');

        // di( = delete inner parens
        var dpBuf = new VG.TextBuffer(["foo (bar baz) end"]);
        dpBuf.isWalkable = function() { return true; };
        dpBuf.setCursor(0, 6); // inside parens
        dpBuf.execCommand("di(");
        assert(dpBuf.lines[0] === "foo () end", "di(: deleted inner parens content");
```

- [ ] **Step 2: Implement text object range functions and operator+textobject commands**

```js
    // Text object helpers - return {start, end} cols on same line
    function _innerWord(buf) {
        var line = buf.lines[buf.cursorRow], col = buf.cursorCol;
        if (!isWordChar(line[col])) return null;
        var start = col, end = col;
        while (start > 0 && isWordChar(line[start-1])) start--;
        while (end < line.length-1 && isWordChar(line[end+1])) end++;
        return {start: start, end: end + 1};
    }

    function _innerDelimited(buf, open, close) {
        var line = buf.lines[buf.cursorRow], col = buf.cursorCol;
        var start = line.lastIndexOf(open, col);
        var end = line.indexOf(close, col);
        if (start === -1 || end === -1 || start >= end) return null;
        return {start: start + 1, end: end};
    }

    function _aroundDelimited(buf, open, close) {
        var line = buf.lines[buf.cursorRow], col = buf.cursorCol;
        var start = line.lastIndexOf(open, col);
        var end = line.indexOf(close, col);
        if (start === -1 || end === -1 || start >= end) return null;
        return {start: start, end: end + 1};
    }

    // Register text object commands for each operator (d, c, y)
    var textObjects = {
        "iw": _innerWord,
        'i"': function(b) { return _innerDelimited(b, '"', '"'); },
        "i'": function(b) { return _innerDelimited(b, "'", "'"); },
        "i(": function(b) { return _innerDelimited(b, "(", ")"); },
        "i)": function(b) { return _innerDelimited(b, "(", ")"); },
        "i{": function(b) { return _innerDelimited(b, "{", "}"); },
        "i}": function(b) { return _innerDelimited(b, "{", "}"); },
        "i[": function(b) { return _innerDelimited(b, "[", "]"); },
        "i]": function(b) { return _innerDelimited(b, "[", "]"); },
        'a"': function(b) { return _aroundDelimited(b, '"', '"'); },
        "a'": function(b) { return _aroundDelimited(b, "'", "'"); },
        "a(": function(b) { return _aroundDelimited(b, "(", ")"); },
        "a)": function(b) { return _aroundDelimited(b, "(", ")"); },
        "a{": function(b) { return _aroundDelimited(b, "{", "}"); },
        "a}": function(b) { return _aroundDelimited(b, "{", "}"); },
        "a[": function(b) { return _aroundDelimited(b, "[", "]"); },
        "a]": function(b) { return _aroundDelimited(b, "[", "]"); },
    };

    // Generate d/c/y + textobject commands
    Object.keys(textObjects).forEach(function(to) {
        commands["d" + to] = function(buf) {
            var range = textObjects[to](buf);
            if (!range) return false;
            buf.lastYank = buf.lines[buf.cursorRow].substring(range.start, range.end);
            buf.lastYankType = "char";
            buf.deleteRange(buf.cursorRow, range.start, buf.cursorRow, range.end);
            return true;
        };
        commands["c" + to] = function(buf) {
            var r = commands["d" + to](buf);
            if (r) buf.mode = "insert";
            return r;
        };
        commands["y" + to] = function(buf) {
            var range = textObjects[to](buf);
            if (!range) return false;
            buf.lastYank = buf.lines[buf.cursorRow].substring(range.start, range.end);
            buf.lastYankType = "char";
            return true;
        };
    });
```

Update InputHandler to handle text-object motions after operators. When operator is pending and `i` or `a` is pressed, wait for the delimiter character, then dispatch compound command like `di"` or `ciw`.

- [ ] **Step 3: Run tests, commit**

```bash
git commit -m "feat: text objects iw/aw/i\"/a\"/i(/a(/i{/a{ with d/c/y operators"
```

---

## Task 4: Dot Repeat (.)

**Files:** `game/src/text-buffer.js`, `game/tests/test-commands.js`

The `.` command repeats the last change (editing command + any inserted text).

- [ ] **Step 1: Implement dot repeat**

Track `lastChange` on TextBuffer: `{command, arg, insertedText}`. When entering insert mode via a change command, record the command. When leaving insert mode, finalize the recording with any text that was typed. `.` replays the whole sequence.

```js
    commands["."] = function(buf) {
        if (!buf.lastChange) return false;
        var lc = buf.lastChange;
        // Replay the command
        if (lc.command) {
            buf.execCommand(lc.command, lc.arg);
        }
        // If it entered insert mode and text was typed, insert it
        if (lc.insertedText) {
            for (var i = 0; i < lc.insertedText.length; i++) {
                buf.insertChar(lc.insertedText[i]);
            }
            buf.mode = "normal";
            if (buf.cursorCol > 0) buf.cursorCol--;
        }
        return true;
    };
```

- [ ] **Step 2: Run tests, commit**

```bash
git commit -m "feat: dot repeat (.)"
```

---

## Task 5: Macros (q, @, @@)

**Files:** `game/src/text-buffer.js`, `game/src/input.js`, `game/tests/test-commands.js`

Macros record sequences of commands into named registers and replay them.

- [ ] **Step 1: Implement macro system**

Add to TextBuffer:
- `macros` object: register name -> array of {command, arg} pairs
- `recording` property: null or register name being recorded
- `lastMacro` property: name of last played macro

InputHandler changes:
- `q` toggles recording: first press starts (waits for register char), second `q` stops
- `@` waits for register char, then replays macro
- `@@` replays last macro

```js
    // In TextBuffer constructor:
    this.macros = {};
    this.recording = null;
    this.macroBuffer = [];
    this.lastMacro = null;

    commands.q = function(buf, reg) {
        if (buf.recording) {
            // Stop recording
            buf.macros[buf.recording] = buf.macroBuffer.slice();
            buf.recording = null;
            buf.macroBuffer = [];
            return true;
        }
        if (reg) {
            buf.recording = reg;
            buf.macroBuffer = [];
            return true;
        }
        return false;
    };
```

The actual macro replay happens in World/main.js by iterating over the recorded commands and dispatching them.

- [ ] **Step 2: Run tests, commit**

```bash
git commit -m "feat: macro recording and playback q/@/@@"
```

---

## Task 6: Undo/Redo + Marks

**Files:** `game/src/text-buffer.js`, `game/src/input.js`, `game/tests/test-commands.js`

- [ ] **Step 1: Implement undo/redo**

Add to TextBuffer:
- `undoStack` array: snapshots of {lines, cursorRow, cursorCol} before each edit
- `redoStack` array: snapshots popped from undo
- `saveUndo()` method: push current state to undo stack (called before each edit command)
- `u` command: pop from undoStack, push current to redoStack, restore
- `Ctrl-R` (mapped as "ctrl-r"): pop from redoStack, push current to undoStack, restore

```js
    // In constructor:
    this.undoStack = [];
    this.redoStack = [];
    this.marks = {};

    TextBuffer.prototype.saveUndo = function() {
        this.undoStack.push({
            lines: this.lines.map(function(l) { return l; }),
            row: this.cursorRow, col: this.cursorCol
        });
        this.redoStack = []; // clear redo on new edit
        if (this.undoStack.length > 100) this.undoStack.shift();
    };

    commands.u = function(buf) {
        if (buf.undoStack.length === 0) return false;
        buf.redoStack.push({lines: buf.lines.slice(), row: buf.cursorRow, col: buf.cursorCol});
        var snap = buf.undoStack.pop();
        buf.lines = snap.lines;
        buf.cursorRow = snap.row;
        buf.cursorCol = snap.col;
        return true;
    };

    commands["ctrl-r"] = function(buf) {
        if (buf.redoStack.length === 0) return false;
        buf.undoStack.push({lines: buf.lines.slice(), row: buf.cursorRow, col: buf.cursorCol});
        var snap = buf.redoStack.pop();
        buf.lines = snap.lines;
        buf.cursorRow = snap.row;
        buf.cursorCol = snap.col;
        return true;
    };
```

- [ ] **Step 2: Implement marks**

```js
    commands.m = function(buf, reg) {
        if (!reg || !/[a-z]/.test(reg)) return false;
        buf.marks[reg] = {row: buf.cursorRow, col: buf.cursorCol};
        return true;
    };

    commands["`"] = function(buf, reg) {
        if (!reg || !buf.marks[reg]) return false;
        buf.cursorRow = buf.marks[reg].row;
        buf.cursorCol = buf.marks[reg].col;
        return true;
    };

    commands["'"] = function(buf, reg) {
        if (!reg || !buf.marks[reg]) return false;
        buf.cursorRow = buf.marks[reg].row;
        buf.cursorCol = 0;
        // Move to first non-blank
        var line = buf.lines[buf.cursorRow];
        var col = 0;
        while (col < line.length && /\s/.test(line[col])) col++;
        buf.cursorCol = col;
        return true;
    };
```

Add `m`, `` ` ``, `'` to CHAR_ARG_CMDS in input.js. Add `u` to SIMPLE_CMDS. Handle Ctrl-R in input.js keydown.

- [ ] **Step 3: Update InputHandler for new commands**

Add to input.js CHAR_ARG_CMDS: `m`, `` ` ``, `'`, `q`, `@`
Add to SIMPLE_CMDS: `u`, `.`, `s`, `S`, `i`, `I`, `a`, `A`, `o`, `O`

Handle `Ctrl-r` in main.js keydown listener (since it's not a single printable char).

- [ ] **Step 4: Wire saveUndo calls**

In World.execCommand, call `this.buffer.saveUndo()` before executing any editing command (x, r, ~, d*, c*, s, S, dd, etc.). Movement-only commands don't need undo snapshots.

```js
    var EDITING_CMDS = {x:1, r:1, "~":1, s:1, S:1, dd:1, D:1, cc:1, C:1, p:1, P:1};
    // Before execCommand call:
    if (EDITING_CMDS[cmdName] || cmdName[0] === "d" || cmdName[0] === "c") {
        this.buffer.saveUndo();
    }
```

- [ ] **Step 5: Run tests, commit**

```bash
git commit -m "feat: undo/redo u/Ctrl-R + marks m/backtick/'"
```

---

## Task 7: Levels 11-15 Data

**Files:** `game/src/levels.js`

Add 5 final levels:

**Level 11 "Enter Insert"**: Text with gaps/missing words. i/I/a/A/o/O/c/s keystones. textTerrain. par: 30.

**Level 12 "Inner and Outer"**: Code-like text with quoted strings, brackets. Text object keystones (labeled "iw", 'i"', "i("). Dot repeat keystone. par: 20.

**Level 13 "Bug Hunt"**: Applied mastery level. No new commands. Large maze combining all mechanics. Targets labeled with motions that must be cleared with matching d+motion. par: N/A (no keystrokeLimit, scored by steps).

**Level 14 "The Macro Forge"**: Repeating text patterns. q/@ keystones. Extremely tight par (15) requiring macros.

**Level 15 "Purge the Bloat"**: Final level. Marks (m/`) and undo/redo (u/Ctrl-R) keystones. Large multi-section arena. All previously unlocked commands available. Victory = reach portal after collecting all items.

- [ ] **Step 1: Implement all 5 levels**

- [ ] **Step 2: Commit**

```bash
git commit -m "feat: Levels 11-15 data, Act III complete"
```

---

## Task 8: Rebuild + Playwright Verification Loop

- [ ] **Step 1: Rebuild**

```bash
bash build.sh
```

- [ ] **Step 2: Serve and verify with Playwright**

Check: zero JS errors, zero dialogs, all 15 levels load, VimGame API works, new commands (i, cw, diw, ., q, @, u, m) all function, keyboard input works in both normal and insert modes.

- [ ] **Step 3: Fix issues, rebuild, re-verify until zero errors**

- [ ] **Step 4: Commit**

```bash
git add vim-game.html
git commit -m "build: vim-game.html complete game (15 levels)"
```
