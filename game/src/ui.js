var VG = window.VG = window.VG || {};
(function(ns) {
    "use strict";

    function UI() {
        this._els = {};
    }

    UI.prototype.init = function() {
        var e = this._els;
        e.statusLine     = document.getElementById("status-line");
        e.modeIndicator  = document.getElementById("mode-indicator");
        e.message        = document.getElementById("message");
        e.fileInfo       = document.getElementById("file-info");
        e.inputDisplay   = document.getElementById("input-display");
        e.inventoryBar   = document.getElementById("inventory-bar");
        e.dialogueOverlay = document.getElementById("dialogue-overlay");
        e.dialogueSpeaker = document.getElementById("dialogue-speaker");
        e.dialogueText    = document.getElementById("dialogue-text");
        // Hidden agent elements
        e.agentStatus    = document.getElementById("status");
        e.agentMap       = document.getElementById("map");
        e.agentMapText   = document.getElementById("map-text");
    };

    UI.prototype.update = function(world) {
        var e = this._els;

        // Status line
        if (e.statusLine) {
            e.statusLine.textContent = " " + (world.levelData ? world.levelData.name : "Level " + (world.levelIndex + 1)) +
                " | Steps: " + world.steps +
                " | Par: " + (world.par || "-") +
                " | Coins: " + world.coinsCollected + "/" + world.totalCoins;
        }

        // Mode indicator
        if (e.modeIndicator) {
            if (world.won) {
                var stars = "";
                for (var i = 0; i < 3; i++) {
                    stars += i < world.stars ? "\u2605" : "\u2606";
                }
                e.modeIndicator.textContent = "-- VICTORY " + stars + " --";
            } else if (world.dialogue) {
                e.modeIndicator.textContent = "-- DIALOGUE --";
            } else if (world.buffer && world.buffer.mode === "insert") {
                e.modeIndicator.textContent = "-- INSERT --";
                if (world.buffer.recording) {
                    e.modeIndicator.textContent += " [REC @" + world.buffer.recording + "]";
                }
            } else {
                var normalText = "-- NORMAL --";
                if (world.buffer && world.buffer.recording) {
                    normalText += " [REC @" + world.buffer.recording + "]";
                }
                e.modeIndicator.textContent = normalText;
            }
        }

        // Message with type class
        if (e.message) {
            e.message.textContent = world.message || "";
            e.message.className = world.messageType === "warn" ? "msg-warn"
                : world.messageType === "good" ? "msg-good" : "";
        }

        // Cursor position
        if (e.fileInfo && world.buffer) {
            e.fileInfo.textContent = "vim-game.txt [" +
                (world.buffer.cursorRow + 1) + "," + (world.buffer.cursorCol + 1) + "]";
        }

        // Inventory bar
        if (e.inventoryBar) {
            this._renderInventory(world.inventory);
        }

        // Dialogue overlay
        if (e.dialogueOverlay) {
            if (world.dialogue) {
                e.dialogueOverlay.style.display = "flex";
                if (e.dialogueSpeaker) e.dialogueSpeaker.textContent = world.dialogue.speaker || "";
                if (e.dialogueText) e.dialogueText.textContent = world.dialogue.text || "";
            } else {
                e.dialogueOverlay.style.display = "none";
            }
        }

        // Hidden agent elements
        this._updateAgentElements(world);
    };

    UI.prototype.showPending = function(pending) {
        var e = this._els;
        if (e.inputDisplay) {
            e.inputDisplay.textContent = pending ? (pending + "_") : "";
        }
    };

    UI.prototype._updateAgentElements = function(world) {
        var e = this._els;
        if (!world || !world.buffer) return;

        if (e.agentStatus) {
            e.agentStatus.textContent = "Level: " + (world.levelIndex + 1) +
                " | Steps: " + world.steps +
                " | Coins: " + world.coinsCollected + "/" + world.totalCoins +
                " | Won: " + world.won;
        }

        if (e.agentMapText) {
            var lines = world.buffer.lines;
            var display = "";
            for (var r = 0; r < lines.length; r++) {
                for (var c = 0; c < lines[r].length; c++) {
                    if (r === world.buffer.cursorRow && c === world.buffer.cursorCol) {
                        display += "@";
                    } else if (world.coins.has(r + "," + c)) {
                        display += "o";
                    } else {
                        display += lines[r][c];
                    }
                }
                display += "\n";
            }
            e.agentMapText.textContent = display.trimEnd();
        }
    };

    UI.prototype._renderInventory = function(inventory) {
        var e = this._els;
        if (!e.inventoryBar) return;

        // Clear existing children safely
        while (e.inventoryBar.firstChild) {
            e.inventoryBar.removeChild(e.inventoryBar.firstChild);
        }

        var keys = Object.keys(inventory);
        if (keys.length === 0) {
            var empty = document.createElement("span");
            empty.className = "inv-empty";
            empty.textContent = "no keys";
            e.inventoryBar.appendChild(empty);
            return;
        }

        keys.forEach(function(key) {
            var span = document.createElement("span");
            span.className = "inv-key";
            span.textContent = key;
            e.inventoryBar.appendChild(span);
        });
    };

    ns.UI = UI;

})(VG);
