var VG = window.VG = window.VG || {};
(function(ns) {
    "use strict";

    var CHAR_ARG_CMDS = {f: true, F: true, t: true, T: true, r: true, m: true, "`": true, "'": true, q: true, "@": true};

    var SIMPLE_CMDS = {
        h: true, j: true, k: true, l: true,
        w: true, e: true, b: true,
        W: true, E: true, B: true,
        "0": true, "^": true, "$": true,
        ";": true, ",": true,
        x: true, "~": true,
        p: true, P: true,
        n: true, N: true,
        "%": true,
        i: true, I: true, a: true, A: true, o: true, O: true,
        s: true, S: true,
        u: true, ".": true,
        "@@": true
    };

    var MOTION_CMDS = {
        h: true, j: true, k: true, l: true,
        w: true, e: true, b: true,
        W: true, E: true, B: true,
        "0": true, "^": true, "$": true,
        f: true, F: true, t: true, T: true
    };

    var OPERATOR_CMDS = {d: true, y: true, c: true};

    // Text-object second chars — after operator+i or operator+a
    var TEXT_OBJ_CHARS = {
        w: true,
        '"': true, "'": true,
        "(": true, ")": true,
        "{": true, "}": true,
        "[": true, "]": true
    };

    function InputHandler(opts) {
        this.onCommand = opts.onCommand;
        this.isUnlocked = opts.isUnlocked || function() { return true; };
        this.onPendingChange = opts.onPendingChange || function() {};
        this.getMode = opts.getMode || function() { return "normal"; };
        this.onInsertChar = opts.onInsertChar || function() {};
        this.onInsertBackspace = opts.onInsertBackspace || function() {};
        this.onInsertNewline = opts.onInsertNewline || function() {};
        this.pending = null;       // pending char-arg command (f, r, etc.)
        this.operator = null;      // pending operator (d, y, c)
        this.textObjPrefix = null; // "i" or "a" when waiting for text-obj char
        this.countStr = "";        // accumulated count prefix
        this.searchMode = null;    // "/" or "?" when in search input
        this.searchBuffer = "";    // accumulated search text
    }

    InputHandler.prototype.getPending = function() {
        var parts = [];
        if (this.countStr) parts.push(this.countStr);
        if (this.operator) parts.push(this.operator);
        if (this.textObjPrefix) parts.push(this.textObjPrefix);
        if (this.pending) parts.push(this.pending);
        if (this.searchMode) parts.push(this.searchMode + this.searchBuffer);
        return parts.length > 0 ? parts.join("") : null;
    };

    InputHandler.prototype.reset = function() {
        this.pending = null;
        this.operator = null;
        this.textObjPrefix = null;
        this.countStr = "";
        this.searchMode = null;
        this.searchBuffer = "";
        this.onPendingChange(null);
    };

    InputHandler.prototype.handleKey = function(key) {
        // Insert mode routing — handle before everything else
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

        // Escape always cancels everything (normal mode)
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
            } else if (cmd === "@" && key === "@") {
                // @@ = repeat last macro
                this.onCommand("@@", null);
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

        // Text-object prefix pending (e.g., d has been pressed, then i or a)
        if (this.textObjPrefix) {
            var toPrefix = this.textObjPrefix;
            var toOp = this.operator;
            this.textObjPrefix = null;
            this.operator = null;
            this.countStr = "";
            this.onPendingChange(null);
            if (TEXT_OBJ_CHARS[key]) {
                // e.g., diw, di", ci(, yi[
                this.onCommand(toOp + toPrefix + key, null);
            }
            // Otherwise just cancel
            return;
        }

        // With operator pending + motion
        if (this.operator) {
            var op2 = this.operator;
            var count3 = this._getCount();

            // Text-object prefix: d+i or d+a (or c+i, y+i, etc.)
            if (key === "i" || key === "a") {
                this.textObjPrefix = key;
                // leave operator set
                this.onPendingChange(this.getPending());
                return;
            }

            this.operator = null;
            this.countStr = "";

            if (CHAR_ARG_CMDS[key] && key !== "m" && key !== "`" && key !== "'" && key !== "q" && key !== "@") {
                // Operator + char-arg motion (e.g., df, dt)
                this.pending = key;
                this.operator = op2; // keep operator for when char arrives
                this.onPendingChange(this.getPending());
                return;
            }

            if (MOTION_CMDS[key] || key === "$" || key === "0" || key === "^") {
                this.onPendingChange(null);
                // Compose: d+w, d+$, y+w, c+w, etc.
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
