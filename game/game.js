(function() {
    "use strict";

    // ==================== CONFIGURATION ====================
    const TILE_SIZE = 40;
    const ANIM_FRAME_MS = 150;

    // ==================== COLOR PALETTE ====================
    const COLORS = {
        grass:      "#5b8c3e",
        grassAlt:   "#528236",
        grassLight: "#6b9c4e",
        wall:       "#5a5a6e",
        wallLight:  "#7a7a8e",
        wallDark:   "#3a3a4e",
        wallLine:   "#4a4a5e",
        player:     "#f0c040",
        playerBody: "#e8a020",
        playerSkin: "#fdd",
        playerEye:  "#222",
        coin:       "#ffd700",
        coinShine:  "#fff8b0",
        coinShadow: "#cc9900",
        goal:       "#4488ff",
        goalGlow:   "#88bbff",
        goalDark:   "#2255aa",
        statusBg:   "#1a1a2e",
        statusText: "#88cc66",
        modeText:   "#f0c040",
        msgText:    "#e94560",
        msgGood:    "#00ff88",
        void:       "#111122"
    };

    // ==================== LEVELS ====================
    const LEVELS = [
        {
            map: [
                "##########",
                "#@.......#",
                "#..###...#",
                "#..#.....#",
                "#..#.###.#",
                "#........#",
                "#.###.#..#",
                "#.......G#",
                "##########"
            ],
            coins: [[2, 5], [4, 7], [6, 2]],
            name: "Level 1: The Basics"
        },
        {
            map: [
                "############",
                "#@.........#",
                "#.####.###.#",
                "#.#........#",
                "#.#.######.#",
                "#..........#",
                "#.######.#.#",
                "#........#.#",
                "#.########.#",
                "#.........G#",
                "############"
            ],
            coins: [[1, 5], [3, 8], [5, 3], [7, 6], [9, 2]],
            name: "Level 2: The Maze"
        },
        {
            map: [
                "##############",
                "#@...........#",
                "#.##.##.##.#.#",
                "#............#",
                "#.##.##.##.#.#",
                "#............#",
                "#.##.##.##.#.#",
                "#...........G#",
                "##############"
            ],
            coins: [[1, 4], [1, 8], [3, 2], [3, 6], [3, 10], [5, 4], [5, 8], [7, 2]],
            name: "Level 3: The Gauntlet"
        }
    ];

    const KEY_MAP = {
        "h": [0, -1],
        "j": [1, 0],
        "k": [-1, 0],
        "l": [0, 1]
    };

    // ==================== STATE ====================
    let state = {
        level: 0,
        playerRow: 0,
        playerCol: 0,
        grid: [],
        coins: new Set(),
        coinsCollected: 0,
        totalCoins: 0,
        steps: 0,
        won: false,
        message: "",
        messageType: "info"
    };

    let canvas, ctx;
    let animFrame = 0;
    let animTimer = null;

    // ==================== TILE RENDERERS ====================

    function seededRand(x, y) {
        let h = (x * 374761393 + y * 668265263 + 1013904223) | 0;
        h = ((h ^ (h >> 13)) * 1274126177) | 0;
        return (h & 0x7fffffff) / 0x7fffffff;
    }

    function drawWall(x, y, row, col) {
        const ts = TILE_SIZE;

        // Base stone
        ctx.fillStyle = COLORS.wall;
        ctx.fillRect(x, y, ts, ts);

        // Top-left highlight
        ctx.fillStyle = COLORS.wallLight;
        ctx.fillRect(x, y, ts, 3);
        ctx.fillRect(x, y, 3, ts);

        // Bottom-right shadow
        ctx.fillStyle = COLORS.wallDark;
        ctx.fillRect(x, y + ts - 3, ts, 3);
        ctx.fillRect(x + ts - 3, y, 3, ts);

        // Brick pattern
        ctx.strokeStyle = COLORS.wallLine;
        ctx.lineWidth = 1;
        ctx.beginPath();
        // Horizontal line
        ctx.moveTo(x + 1, y + ts / 2);
        ctx.lineTo(x + ts - 1, y + ts / 2);
        // Vertical lines (offset per row for brick pattern)
        const offset = (row % 2) * (ts / 2);
        for (let vx = offset; vx < ts; vx += ts / 2) {
            if (vx > 0 && vx < ts) {
                ctx.moveTo(x + vx, y + 1);
                ctx.lineTo(x + vx, y + ts / 2);
            }
        }
        for (let vx = (offset + ts / 4) % (ts / 2); vx < ts; vx += ts / 2) {
            if (vx > 0 && vx < ts) {
                ctx.moveTo(x + vx, y + ts / 2);
                ctx.lineTo(x + vx, y + ts - 1);
            }
        }
        ctx.stroke();
    }

    function drawFloor(x, y, row, col) {
        const ts = TILE_SIZE;
        const r = seededRand(row, col);

        // Base grass
        ctx.fillStyle = r > 0.5 ? COLORS.grass : COLORS.grassAlt;
        ctx.fillRect(x, y, ts, ts);

        // Grass tufts
        ctx.fillStyle = COLORS.grassLight;
        const count = 2 + Math.floor(r * 3);
        for (let i = 0; i < count; i++) {
            const gx = x + ((i * 13 + row * 7 + col * 11) % (ts - 4)) + 2;
            const gy = y + ((i * 17 + row * 3 + col * 19) % (ts - 6)) + 2;
            ctx.fillRect(gx, gy, 2, 4);
        }

        // Subtle grid line
        ctx.strokeStyle = "rgba(0,0,0,0.08)";
        ctx.lineWidth = 1;
        ctx.strokeRect(x + 0.5, y + 0.5, ts - 1, ts - 1);
    }

    function drawPlayer(x, y) {
        const ts = TILE_SIZE;
        const cx = x + ts / 2;
        const cy = y + ts / 2;

        // Cursor highlight (pulsing)
        const pulse = 0.7 + 0.3 * Math.sin(animFrame * 0.3);
        ctx.fillStyle = `rgba(240, 192, 64, ${0.25 * pulse})`;
        ctx.fillRect(x + 2, y + 2, ts - 4, ts - 4);
        ctx.strokeStyle = `rgba(240, 192, 64, ${0.8 * pulse})`;
        ctx.lineWidth = 2;
        ctx.strokeRect(x + 2, y + 2, ts - 4, ts - 4);

        // Body
        ctx.fillStyle = COLORS.playerBody;
        ctx.fillRect(cx - 6, cy - 2, 12, 14);

        // Head
        ctx.fillStyle = COLORS.playerSkin;
        ctx.beginPath();
        ctx.arc(cx, cy - 6, 7, 0, Math.PI * 2);
        ctx.fill();

        // Eyes
        ctx.fillStyle = COLORS.playerEye;
        ctx.fillRect(cx - 3, cy - 7, 2, 2);
        ctx.fillRect(cx + 1, cy - 7, 2, 2);

        // Hat
        ctx.fillStyle = "#4a7a3a";
        ctx.fillRect(cx - 8, cy - 13, 16, 4);
        ctx.fillRect(cx - 5, cy - 16, 10, 4);
    }

    function drawCoin(x, y, row, col) {
        const ts = TILE_SIZE;
        const cx = x + ts / 2;
        const cy = y + ts / 2;

        // Bounce animation
        const bounce = Math.sin(animFrame * 0.15 + row * 2 + col * 3) * 3;

        // Shadow
        ctx.fillStyle = "rgba(0,0,0,0.2)";
        ctx.beginPath();
        ctx.ellipse(cx, cy + 10, 8, 3, 0, 0, Math.PI * 2);
        ctx.fill();

        // Coin body
        const coinY = cy + bounce - 2;
        ctx.fillStyle = COLORS.coin;
        ctx.beginPath();
        ctx.arc(cx, coinY, 9, 0, Math.PI * 2);
        ctx.fill();

        // Inner ring
        ctx.strokeStyle = COLORS.coinShadow;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(cx, coinY, 6, 0, Math.PI * 2);
        ctx.stroke();

        // Shine
        ctx.fillStyle = COLORS.coinShine;
        ctx.beginPath();
        ctx.arc(cx - 2, coinY - 3, 3, 0, Math.PI * 2);
        ctx.fill();

        // Dollar sign
        ctx.fillStyle = COLORS.coinShadow;
        ctx.font = "bold 10px monospace";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("$", cx + 0.5, coinY + 1);
    }

    function drawGoal(x, y) {
        const ts = TILE_SIZE;
        const cx = x + ts / 2;
        const cy = y + ts / 2;

        // Glow effect (pulsing)
        const glow = 0.4 + 0.3 * Math.sin(animFrame * 0.1);
        ctx.fillStyle = `rgba(68, 136, 255, ${glow * 0.3})`;
        ctx.fillRect(x - 2, y - 2, ts + 4, ts + 4);

        // Portal base
        ctx.fillStyle = COLORS.goalDark;
        ctx.fillRect(x + 4, y + 4, ts - 8, ts - 8);

        // Portal inner
        ctx.fillStyle = COLORS.goal;
        ctx.fillRect(x + 8, y + 8, ts - 16, ts - 16);

        // Swirl effect
        ctx.strokeStyle = COLORS.goalGlow;
        ctx.lineWidth = 2;
        ctx.beginPath();
        const angle = animFrame * 0.08;
        ctx.arc(cx, cy, 8, angle, angle + Math.PI * 1.2);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(cx, cy, 8, angle + Math.PI, angle + Math.PI * 2.2);
        ctx.stroke();

        // Arrows pointing in
        ctx.fillStyle = "#fff";
        ctx.font = "bold 14px monospace";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("G", cx, cy + 1);
    }

    // ==================== MAIN RENDER ====================

    function render() {
        if (!canvas || !ctx) return;

        const rows = state.grid.length;
        const cols = state.grid[0] ? state.grid[0].length : 0;
        const mapW = cols * TILE_SIZE;
        const mapH = rows * TILE_SIZE;

        canvas.width = mapW;
        canvas.height = mapH;

        // Clear
        ctx.fillStyle = COLORS.void;
        ctx.fillRect(0, 0, mapW, mapH);

        // Draw tiles
        for (let r = 0; r < rows; r++) {
            for (let c = 0; c < cols; c++) {
                const x = c * TILE_SIZE;
                const y = r * TILE_SIZE;
                const cell = state.grid[r][c];

                if (cell === "#") {
                    drawWall(x, y, r, c);
                } else {
                    drawFloor(x, y, r, c);
                    if (cell === "G") {
                        drawGoal(x, y);
                    }
                }

                // Coins
                if (state.coins.has(r + "," + c)) {
                    drawCoin(x, y, r, c);
                }
            }
        }

        // Player (drawn last, on top)
        const px = state.playerCol * TILE_SIZE;
        const py = state.playerRow * TILE_SIZE;
        drawPlayer(px, py);

        // Update status bar
        const statusEl = document.getElementById("status-line");
        const modeEl = document.getElementById("mode-indicator");
        const messageEl = document.getElementById("message");
        const fileEl = document.getElementById("file-info");

        if (statusEl) {
            statusEl.textContent = " Level " + (state.level + 1) +
                " | Steps: " + state.steps +
                " | Coins: " + state.coinsCollected + "/" + state.totalCoins;
        }

        if (modeEl) {
            modeEl.textContent = state.won ? "-- VICTORY --" : "-- NORMAL --";
        }

        if (messageEl) {
            messageEl.textContent = state.message;
            if (state.message.includes("complete") || state.message.includes("COMPLETE") || state.message.includes("collected")) {
                messageEl.className = "msg-good";
            } else if (state.message.includes("Blocked") || state.message.includes("Collect all")) {
                messageEl.className = "msg-warn";
            } else {
                messageEl.className = "";
            }
        }

        if (fileEl) {
            fileEl.textContent = "vim-game.txt [" +
                (state.playerRow + 1) + "," + (state.playerCol + 1) + "]";
        }

        // Update hidden text elements for agent DOM extraction
        let display = "";
        for (let r = 0; r < state.grid.length; r++) {
            for (let c = 0; c < state.grid[r].length; c++) {
                if (r === state.playerRow && c === state.playerCol) {
                    display += "@";
                } else if (state.coins.has(r + "," + c)) {
                    display += "o";
                } else {
                    display += state.grid[r][c];
                }
            }
            display += "\n";
        }
        const trimmed = display.trimEnd();

        const mapTextEl = document.getElementById("map-text");
        if (mapTextEl) mapTextEl.textContent = trimmed;

        // Hidden elements for agent compat (#status, #map, #message already updated above)
        const hiddenStatus = document.getElementById("status");
        if (hiddenStatus) {
            hiddenStatus.textContent = "Level: " + (state.level + 1) +
                " | Steps: " + state.steps +
                " | Coins: " + state.coinsCollected + "/" + state.totalCoins;
        }
        const hiddenMap = document.getElementById("map");
        if (hiddenMap) hiddenMap.textContent = trimmed;

        // Update title for agent
        document.title = "VimGame | L" + (state.level + 1) +
            " S" + state.steps +
            " C" + state.coinsCollected + "/" + state.totalCoins +
            (state.won ? " | WON" : "");
    }

    // ==================== ANIMATION LOOP ====================

    function startAnimation() {
        if (animTimer) return;
        animTimer = setInterval(() => {
            animFrame++;
            render();
        }, ANIM_FRAME_MS);
    }

    function stopAnimation() {
        if (animTimer) {
            clearInterval(animTimer);
            animTimer = null;
        }
    }

    // ==================== GAME LOGIC ====================

    function initLevel(levelIndex) {
        const level = LEVELS[levelIndex];
        if (!level) {
            state.won = true;
            state.message = "ALL LEVELS COMPLETE! Total steps: " + state.steps;
            render();
            return;
        }

        state.level = levelIndex;
        state.grid = level.map.map(row => row.split(""));
        state.coins = new Set();
        state.coinsCollected = 0;
        state.won = false;
        state.message = level.name;

        for (let r = 0; r < state.grid.length; r++) {
            for (let c = 0; c < state.grid[r].length; c++) {
                if (state.grid[r][c] === "@") {
                    state.playerRow = r;
                    state.playerCol = c;
                    state.grid[r][c] = ".";
                }
            }
        }

        level.coins.forEach(([r, c]) => {
            if (state.grid[r] && state.grid[r][c] === ".") {
                state.coins.add(r + "," + c);
            }
        });
        state.totalCoins = state.coins.size;

        render();
    }

    function movePlayer(key) {
        if (state.won) return false;

        const delta = KEY_MAP[key];
        if (!delta) return false;

        const newRow = state.playerRow + delta[0];
        const newCol = state.playerCol + delta[1];

        if (newRow < 0 || newRow >= state.grid.length) return false;
        if (newCol < 0 || newCol >= state.grid[newRow].length) return false;

        if (state.grid[newRow][newCol] === "#") {
            state.message = "Blocked by wall!";
            render();
            return false;
        }

        state.playerRow = newRow;
        state.playerCol = newCol;
        state.steps++;

        const coinKey = newRow + "," + newCol;
        if (state.coins.has(coinKey)) {
            state.coins.delete(coinKey);
            state.coinsCollected++;
            state.message = "Coin collected! (" + state.coinsCollected + "/" + state.totalCoins + ")";
        } else {
            state.message = "";
        }

        if (state.grid[newRow][newCol] === "G") {
            if (state.coins.size === 0) {
                state.message = "Level complete!";
                render();
                setTimeout(() => initLevel(state.level + 1), 500);
                return true;
            } else {
                state.message = "Collect all coins first! (" + state.coinsCollected + "/" + state.totalCoins + ")";
            }
        }

        render();
        return true;
    }

    function handleKeyDown(e) {
        const key = e.key.toLowerCase();
        if (key in KEY_MAP) {
            e.preventDefault();
            movePlayer(key);
        }
    }

    // ==================== INIT ====================

    function init() {
        canvas = document.getElementById("game-canvas");
        ctx = canvas.getContext("2d");

        // Disable image smoothing for crisp pixel art
        ctx.imageSmoothingEnabled = false;

        document.addEventListener("keydown", handleKeyDown);
        initLevel(0);
        startAnimation();
    }

    // Expose for programmatic control (agent testing)
    window.VimGame = {
        getState: () => ({...state, coins: Array.from(state.coins)}),
        reset: (levelIndex) => { state.steps = 0; state.coinsCollected = 0; initLevel(levelIndex || 0); },
        movePlayer: movePlayer
    };

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", init);
    } else {
        init();
    }
})();
