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

    TextBuffer.prototype.execCommand = function(name, arg) {
        var fn = commands[name];
        if (!fn) return false;
        return fn(this, arg);
    };

    ns.TextBuffer = TextBuffer;
    ns._commands = commands;

})(VG);
