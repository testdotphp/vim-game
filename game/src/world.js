var VG = window.VG = window.VG || {};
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
        var acted = this.buffer.execCommand(cmdName, arg);
        if (acted) {
            this.steps++;
            this.sectionSteps++;
            this._checkTile();
        }
        if (this.keystrokeLimit > 0 && this.sectionSteps > this.keystrokeLimit) {
            this.message = "Keystroke limit exceeded! Section reset.";
            this.messageType = "warn";
        }
        return {moved: acted, message: this.message, messageType: this.messageType};
    };

    World.prototype.isCommandUnlocked = function(cmdName) {
        // Basic movement is always available
        if (cmdName === "h" || cmdName === "j" || cmdName === "k" || cmdName === "l") return true;
        // escape is always allowed
        if (cmdName === "escape") return true;

        // ctrl-r (redo) — gated on inventory
        if (cmdName === "ctrl-r") return !!this.inventory["ctrl-r"];

        // Undo
        if (cmdName === "u") return !!this.inventory["u"];

        // Dot repeat
        if (cmdName === ".") return !!this.inventory["."];

        // Macros: q (record), @ (play), @@ (repeat last)
        if (cmdName === "q" || cmdName === "@" || cmdName === "@@") return !!this.inventory["q"];

        // Marks: m (set), ` (jump exact), ' (jump line)
        if (cmdName === "m" || cmdName === "`" || cmdName === "'") return !!this.inventory["m"];

        // Insert mode entry commands — all gated on inventory for the specific command
        // i, I, a, A, o, O, s, S each need their own keystone
        // (treat i/a as the base gates; A/I/O/S gate on their lowercase counterpart)
        if (cmdName === "i" || cmdName === "I") return !!this.inventory["i"];
        if (cmdName === "a" || cmdName === "A") return !!this.inventory["a"];
        if (cmdName === "o" || cmdName === "O") return !!this.inventory["o"];
        if (cmdName === "s" || cmdName === "S") return !!this.inventory["s"];

        // "count" is unlocked by collecting the count keystone — check before compound handler
        // because "count" starts with 'c' and would otherwise match the c-operator branch
        if (cmdName === "count") return !!this.inventory["count"];

        // Compound commands starting with _ are internal: _dcount, _dfw, etc.
        // Strip leading _ for compound internal forms
        var name = cmdName;
        if (name[0] === "_") name = name.slice(1);

        // Compound commands: d/y/c prefixed (dw, de, dd, diw, di", cw, etc.)
        if (name.length >= 2) {
            var first = name[0];
            if (first === "d" || first === "y") return !!this.inventory[first];
            if (first === "c") return !!this.inventory["c"];
        }

        // Text objects used standalone (diw, di", ci(, yi[, etc.) — require both
        // the operator AND the text-object awareness; operator check covers this since
        // text objects are always compound (diw = d + iw) and fall through the block above.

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
