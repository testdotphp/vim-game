var VG = window.VG = window.VG || {};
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

    // --- hjkl basic movement ---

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

    // --- Word motion helpers ---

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

    // --- Word motions w/e/b/W/E/B ---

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

    // --- Line motions 0/^/$ ---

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

    // --- Inline search f/F/t/T/;/, ---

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
        if (buf.cursorCol < buf.lines[buf.cursorRow].length - 1) buf.cursorCol++;
        return true;
    };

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
     * Delete text in a range (same line or multi-line).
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
        buf.lastYank = line.substring(buf.cursorCol);
        buf.lastYankType = "char";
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
        buf.lastYank = buf.lines[buf.cursorRow];
        buf.lastYankType = "line";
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

    TextBuffer.prototype.execCommand = function(name, arg) {
        var fn = commands[name];
        if (!fn) return false;
        return fn(this, arg);
    };

    ns.TextBuffer = TextBuffer;
    ns._commands = commands;

})(VG);
