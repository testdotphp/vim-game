(function() {
    "use strict";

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
        "h": [0, -1],   // left
        "j": [1, 0],    // down
        "k": [-1, 0],   // up
        "l": [0, 1]     // right
    };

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
        message: ""
    };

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

        // Find player start position
        for (let r = 0; r < state.grid.length; r++) {
            for (let c = 0; c < state.grid[r].length; c++) {
                if (state.grid[r][c] === "@") {
                    state.playerRow = r;
                    state.playerCol = c;
                    state.grid[r][c] = ".";
                }
            }
        }

        // Place coins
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

        // Bounds check
        if (newRow < 0 || newRow >= state.grid.length) return false;
        if (newCol < 0 || newCol >= state.grid[newRow].length) return false;

        // Wall check
        if (state.grid[newRow][newCol] === "#") {
            state.message = "Blocked by wall!";
            render();
            return false;
        }

        // Move
        state.playerRow = newRow;
        state.playerCol = newCol;
        state.steps++;

        // Coin collection
        const coinKey = newRow + "," + newCol;
        if (state.coins.has(coinKey)) {
            state.coins.delete(coinKey);
            state.coinsCollected++;
            state.message = "Coin collected! (" + state.coinsCollected + "/" + state.totalCoins + ")";
        } else {
            state.message = "";
        }

        // Goal check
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

    function render() {
        const statusEl = document.getElementById("status");
        const mapEl = document.getElementById("map");
        const messageEl = document.getElementById("message");

        statusEl.textContent = "Level: " + (state.level + 1) +
            " | Steps: " + state.steps +
            " | Coins: " + state.coinsCollected + "/" + state.totalCoins;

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
        mapEl.textContent = display.trimEnd();

        messageEl.textContent = state.message;

        // Expose state for agent text extraction
        document.title = "VimGame | L" + (state.level + 1) +
            " S" + state.steps +
            " C" + state.coinsCollected + "/" + state.totalCoins +
            (state.won ? " | WON" : "");
    }

    function handleKeyDown(e) {
        const key = e.key.toLowerCase();
        if (key in KEY_MAP) {
            e.preventDefault();
            movePlayer(key);
        }
    }

    // Expose for programmatic control (agent testing)
    window.VimGame = {
        getState: () => ({...state, coins: Array.from(state.coins)}),
        reset: (levelIndex) => { state.steps = 0; state.coinsCollected = 0; initLevel(levelIndex || 0); },
        movePlayer: movePlayer
    };

    document.addEventListener("keydown", handleKeyDown);
    initLevel(0);
})();
