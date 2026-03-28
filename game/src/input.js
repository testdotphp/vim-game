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
