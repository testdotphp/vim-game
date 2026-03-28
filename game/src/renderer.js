var VG = window.VG = window.VG || {};
(function(ns) {
    "use strict";

    function Renderer(canvas) {
        this.canvas = canvas;
        this.ctx = canvas.getContext("2d");
        this.animFrame = 0;
    }

    Renderer.prototype.tick = function() {
        this.animFrame++;
    };

    // --- Seeded random for deterministic tile variation ---

    Renderer.prototype._seededRand = function(x, y) {
        var h = (x * 374761393 + y * 668265263 + 1013904223) | 0;
        h = ((h ^ (h >> 13)) * 1274126177) | 0;
        return (h & 0x7fffffff) / 0x7fffffff;
    };

    // --- Tile renderers ---

    Renderer.prototype.drawWall = function(x, y, row, col) {
        var ctx = this.ctx;
        var C = ns.COLORS;
        var ts = ns.TILE_SIZE;

        ctx.fillStyle = C.wall;
        ctx.fillRect(x, y, ts, ts);

        ctx.fillStyle = C.wallLight;
        ctx.fillRect(x, y, ts, 3);
        ctx.fillRect(x, y, 3, ts);

        ctx.fillStyle = C.wallDark;
        ctx.fillRect(x, y + ts - 3, ts, 3);
        ctx.fillRect(x + ts - 3, y, 3, ts);

        ctx.strokeStyle = C.wallLine;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(x + 1, y + ts / 2);
        ctx.lineTo(x + ts - 1, y + ts / 2);
        var offset = (row % 2) * (ts / 2);
        for (var vx = offset; vx < ts; vx += ts / 2) {
            if (vx > 0 && vx < ts) {
                ctx.moveTo(x + vx, y + 1);
                ctx.lineTo(x + vx, y + ts / 2);
            }
        }
        for (var vx2 = (offset + ts / 4) % (ts / 2); vx2 < ts; vx2 += ts / 2) {
            if (vx2 > 0 && vx2 < ts) {
                ctx.moveTo(x + vx2, y + ts / 2);
                ctx.lineTo(x + vx2, y + ts - 1);
            }
        }
        ctx.stroke();
    };

    Renderer.prototype.drawFloor = function(x, y, row, col) {
        var ctx = this.ctx;
        var C = ns.COLORS;
        var ts = ns.TILE_SIZE;
        var r = this._seededRand(row, col);

        ctx.fillStyle = r > 0.5 ? C.grass : C.grassAlt;
        ctx.fillRect(x, y, ts, ts);

        ctx.fillStyle = C.grassLight;
        var count = 2 + Math.floor(r * 3);
        for (var i = 0; i < count; i++) {
            var gx = x + ((i * 13 + row * 7 + col * 11) % (ts - 4)) + 2;
            var gy = y + ((i * 17 + row * 3 + col * 19) % (ts - 6)) + 2;
            ctx.fillRect(gx, gy, 2, 4);
        }

        ctx.strokeStyle = "rgba(0,0,0,0.08)";
        ctx.lineWidth = 1;
        ctx.strokeRect(x + 0.5, y + 0.5, ts - 1, ts - 1);
    };

    Renderer.prototype.drawVoid = function(x, y) {
        var ctx = this.ctx;
        var C = ns.COLORS;
        var ts = ns.TILE_SIZE;

        ctx.fillStyle = C.void;
        ctx.fillRect(x, y, ts, ts);

        ctx.strokeStyle = C.voidGrid;
        ctx.lineWidth = 1;
        ctx.strokeRect(x + 0.5, y + 0.5, ts - 1, ts - 1);
    };

    Renderer.prototype.drawTextTile = function(x, y, ch, highlighted) {
        var ctx = this.ctx;
        var C = ns.COLORS;
        var ts = ns.TILE_SIZE;

        ctx.fillStyle = C.textBg;
        ctx.fillRect(x, y, ts, ts);

        ctx.font = ns.FONT;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillStyle = highlighted ? C.textCharHl : C.textChar;
        ctx.fillText(ch, x + ts / 2, y + ts / 2 + 1);
    };

    Renderer.prototype.drawPlayer = function(x, y) {
        var ctx = this.ctx;
        var C = ns.COLORS;
        var ts = ns.TILE_SIZE;
        var cx = x + ts / 2;
        var cy = y + ts / 2;

        var pulse = 0.7 + 0.3 * Math.sin(this.animFrame * 0.3);
        ctx.fillStyle = "rgba(240, 192, 64, " + (0.25 * pulse) + ")";
        ctx.fillRect(x + 2, y + 2, ts - 4, ts - 4);
        ctx.strokeStyle = "rgba(240, 192, 64, " + (0.8 * pulse) + ")";
        ctx.lineWidth = 2;
        ctx.strokeRect(x + 2, y + 2, ts - 4, ts - 4);

        ctx.fillStyle = C.playerBody;
        ctx.fillRect(cx - 6, cy - 2, 12, 14);

        ctx.fillStyle = C.playerSkin;
        ctx.beginPath();
        ctx.arc(cx, cy - 6, 7, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = C.playerEye;
        ctx.fillRect(cx - 3, cy - 7, 2, 2);
        ctx.fillRect(cx + 1, cy - 7, 2, 2);

        ctx.fillStyle = "#4a7a3a";
        ctx.fillRect(cx - 8, cy - 13, 16, 4);
        ctx.fillRect(cx - 5, cy - 16, 10, 4);
    };

    Renderer.prototype.drawCoin = function(x, y, row, col) {
        var ctx = this.ctx;
        var C = ns.COLORS;
        var ts = ns.TILE_SIZE;
        var cx = x + ts / 2;
        var cy = y + ts / 2;

        var bounce = Math.sin(this.animFrame * 0.15 + row * 2 + col * 3) * 3;

        ctx.fillStyle = "rgba(0,0,0,0.2)";
        ctx.beginPath();
        ctx.ellipse(cx, cy + 10, 8, 3, 0, 0, Math.PI * 2);
        ctx.fill();

        var coinY = cy + bounce - 2;
        ctx.fillStyle = C.coin;
        ctx.beginPath();
        ctx.arc(cx, coinY, 9, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = C.coinShadow;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(cx, coinY, 6, 0, Math.PI * 2);
        ctx.stroke();

        ctx.fillStyle = C.coinShine;
        ctx.beginPath();
        ctx.arc(cx - 2, coinY - 3, 3, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = C.coinShadow;
        ctx.font = "bold 10px monospace";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("$", cx + 0.5, coinY + 1);
    };

    Renderer.prototype.drawPortal = function(x, y) {
        var ctx = this.ctx;
        var C = ns.COLORS;
        var ts = ns.TILE_SIZE;
        var cx = x + ts / 2;
        var cy = y + ts / 2;

        var glow = 0.4 + 0.3 * Math.sin(this.animFrame * 0.1);
        ctx.fillStyle = "rgba(68, 136, 255, " + (glow * 0.3) + ")";
        ctx.fillRect(x - 2, y - 2, ts + 4, ts + 4);

        ctx.fillStyle = C.portalDark;
        ctx.fillRect(x + 4, y + 4, ts - 8, ts - 8);

        ctx.fillStyle = C.portal;
        ctx.fillRect(x + 8, y + 8, ts - 16, ts - 16);

        ctx.strokeStyle = C.portalGlow;
        ctx.lineWidth = 2;
        ctx.beginPath();
        var angle = this.animFrame * 0.08;
        ctx.arc(cx, cy, 8, angle, angle + Math.PI * 1.2);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(cx, cy, 8, angle + Math.PI, angle + Math.PI * 2.2);
        ctx.stroke();

        ctx.fillStyle = "#fff";
        ctx.font = "bold 14px monospace";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("G", cx, cy + 1);
    };

    Renderer.prototype.drawKeystone = function(x, y, label) {
        var ctx = this.ctx;
        var C = ns.COLORS;
        var ts = ns.TILE_SIZE;
        var cx = x + ts / 2;
        var cy = y + ts / 2;

        var bounce = Math.sin(this.animFrame * 0.12) * 3;
        var ky = cy + bounce;

        // Glow
        var glow = 0.5 + 0.3 * Math.sin(this.animFrame * 0.15);
        ctx.fillStyle = "rgba(68, 221, 255, " + (glow * 0.2) + ")";
        ctx.fillRect(x + 2, y + 2, ts - 4, ts - 4);

        // Key body
        ctx.fillStyle = C.keystone;
        ctx.beginPath();
        ctx.arc(cx - 2, ky - 2, 6, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = C.keystone;
        ctx.fillRect(cx + 1, ky - 3, 8, 4);
        ctx.fillRect(cx + 5, ky + 1, 3, 3);
        ctx.fillRect(cx + 8, ky + 1, 3, 3);

        // Glow ring
        ctx.strokeStyle = C.keystoneGlow;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(cx - 2, ky - 2, 8, 0, Math.PI * 2);
        ctx.stroke();

        // Label
        ctx.fillStyle = C.keystoneGlow;
        ctx.font = "bold 9px monospace";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(label, cx + 2, ky + 10);
    };

    Renderer.prototype.drawNPC = function(x, y) {
        var ctx = this.ctx;
        var C = ns.COLORS;
        var ts = ns.TILE_SIZE;
        var cx = x + ts / 2;
        var cy = y + ts / 2;

        // Body
        ctx.fillStyle = C.npc;
        ctx.fillRect(cx - 6, cy - 2, 12, 12);

        // Head
        ctx.fillStyle = C.npcSkin;
        ctx.beginPath();
        ctx.arc(cx, cy - 6, 7, 0, Math.PI * 2);
        ctx.fill();

        // Eyes
        ctx.fillStyle = "#222";
        ctx.fillRect(cx - 3, cy - 7, 2, 2);
        ctx.fillRect(cx + 1, cy - 7, 2, 2);

        // Exclamation mark
        var pulse = Math.abs(Math.sin(this.animFrame * 0.1));
        ctx.fillStyle = "rgba(255, 220, 0, " + (0.6 + 0.4 * pulse) + ")";
        ctx.font = "bold 14px monospace";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("!", cx, cy - 16);
    };

    Renderer.prototype.drawBush = function(x, y, row, col) {
        var ctx = this.ctx;
        var C = ns.COLORS;
        var ts = ns.TILE_SIZE;
        var r = this._seededRand(row + 100, col + 100);

        // Floor beneath
        this.drawFloor(x, y, row, col);

        // Bush blobs
        var cx = x + ts / 2;
        var cy = y + ts / 2;
        ctx.fillStyle = C.bush;
        ctx.beginPath();
        ctx.arc(cx, cy + 4, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(cx - 7, cy + 2, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(cx + 7, cy + 2, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(cx + (r > 0.5 ? 2 : -2), cy - 4, 8, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = C.bushLight;
        ctx.beginPath();
        ctx.arc(cx - 2, cy - 2, 5, 0, Math.PI * 2);
        ctx.fill();
    };

    // --- Main render ---

    Renderer.prototype.render = function(world) {
        if (!world || !world.buffer) return;

        var ctx = this.ctx;
        var C = ns.COLORS;
        var ts = ns.TILE_SIZE;
        var lines = world.buffer.lines;
        var rows = lines.length;
        var cols = 0;
        for (var ri = 0; ri < rows; ri++) {
            if (lines[ri].length > cols) cols = lines[ri].length;
        }

        var mapW = cols * ts;
        var mapH = rows * ts;
        this.canvas.width = mapW;
        this.canvas.height = mapH;

        ctx.fillStyle = C.void;
        ctx.fillRect(0, 0, mapW, mapH);

        var textTerrain = world.levelData && world.levelData.textTerrain;
        var playerRow = world.buffer.cursorRow;
        var playerCol = world.buffer.cursorCol;

        for (var r = 0; r < rows; r++) {
            for (var c = 0; c < lines[r].length; c++) {
                var x = c * ts;
                var y = r * ts;
                var ch = lines[r][c];

                if (ch === "#") {
                    this.drawWall(x, y, r, c);
                } else if (textTerrain) {
                    if (ch === " ") {
                        this.drawVoid(x, y);
                    } else if (ch === "G") {
                        this.drawFloor(x, y, r, c);
                        this.drawPortal(x, y);
                    } else {
                        var highlighted = (r === playerRow && c === playerCol);
                        this.drawTextTile(x, y, ch, highlighted);
                    }
                } else {
                    this.drawFloor(x, y, r, c);
                    if (ch === "G") {
                        this.drawPortal(x, y);
                    }
                }
            }
        }

        // Draw coins
        world.coins.forEach(function(key) {
            var parts = key.split(",");
            var cr = parseInt(parts[0], 10);
            var cc = parseInt(parts[1], 10);
            this.drawCoin(cc * ts, cr * ts, cr, cc);
        }.bind(this));

        // Draw entities
        world.entities.forEach(function(entity) {
            var ex = entity.col * ts;
            var ey = entity.row * ts;
            if (entity.type === "keystone") {
                this.drawKeystone(ex, ey, entity.data.label);
            } else if (entity.type === "npc") {
                this.drawNPC(ex, ey);
            } else if (entity.type === "bush") {
                this.drawBush(ex, ey, entity.row, entity.col);
            }
        }.bind(this));

        // Draw player last (on top)
        var px = playerCol * ts;
        var py = playerRow * ts;
        this.drawPlayer(px, py);
    };

    ns.Renderer = Renderer;

})(VG);
