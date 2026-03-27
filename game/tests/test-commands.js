(function() {
    "use strict";

    var passed = 0, failed = 0;
    var detailLines = [];

    function assert(condition, msg) {
        if (condition) {
            passed++;
            detailLines.push("PASS: " + msg);
        } else {
            failed++;
            detailLines.push("FAIL: " + msg);
            console.error("FAIL: " + msg);
        }
    }

    function runTests() {

        // =============================================
        // Task 2: TextBuffer creation and hjkl movement
        // =============================================

        var buf = new VG.TextBuffer([
            "##########",
            "#........#",
            "#..###...#",
            "#........#",
            "##########"
        ]);
        buf.setCursor(1, 1);

        assert(buf.lines.length === 5, "buffer has 5 lines");
        assert(buf.cursorRow === 1, "cursor row is 1");
        assert(buf.cursorCol === 1, "cursor col is 1");

        // l = move right
        buf.setCursor(1, 1);
        var moved = buf.execCommand("l");
        assert(moved && buf.cursorCol === 2, "l moves right to col 2");

        // h = move left
        buf.setCursor(1, 2);
        moved = buf.execCommand("h");
        assert(moved && buf.cursorCol === 1, "h moves left to col 1");

        // j = move down
        buf.setCursor(1, 1);
        moved = buf.execCommand("j");
        assert(moved && buf.cursorRow === 2, "j moves down to row 2");

        // k = move up
        buf.setCursor(2, 1);
        moved = buf.execCommand("k");
        assert(moved && buf.cursorRow === 1, "k moves up to row 1");

        // blocked by wall
        buf.setCursor(1, 1);
        moved = buf.execCommand("h");
        assert(!moved, "h blocked by wall at col 0");

        buf.setCursor(1, 1);
        moved = buf.execCommand("k");
        assert(!moved, "k blocked by wall at row 0");

        buf.setCursor(2, 2);
        moved = buf.execCommand("l");
        assert(!moved, "l blocked by wall in maze");

        // =============================================
        // Task 3: Word motions w/e/b/W/E/B
        // =============================================

        var textBuf = new VG.TextBuffer([
            "hello world foo",
            "bar.baz-qux end",
            "   indented line"
        ]);
        textBuf.isWalkable = function() { return true; };

        textBuf.setCursor(0, 0);
        textBuf.execCommand("w");
        assert(textBuf.cursorCol === 6, "w: hello->world, col=6 got=" + textBuf.cursorCol);

        textBuf.setCursor(0, 6);
        textBuf.execCommand("w");
        assert(textBuf.cursorCol === 12, "w: world->foo, col=12 got=" + textBuf.cursorCol);

        textBuf.setCursor(0, 12);
        textBuf.execCommand("w");
        assert(textBuf.cursorRow === 1 && textBuf.cursorCol === 0,
            "w: foo->bar (next line) row=" + textBuf.cursorRow + " col=" + textBuf.cursorCol);

        textBuf.setCursor(1, 0);
        textBuf.execCommand("w");
        assert(textBuf.cursorCol === 3, "w: bar->. col=3 got=" + textBuf.cursorCol);
        textBuf.execCommand("w");
        assert(textBuf.cursorCol === 4, "w: .->baz col=4 got=" + textBuf.cursorCol);

        textBuf.setCursor(0, 0);
        textBuf.execCommand("e");
        assert(textBuf.cursorCol === 4, "e: hello end, col=4 got=" + textBuf.cursorCol);

        textBuf.setCursor(0, 4);
        textBuf.execCommand("e");
        assert(textBuf.cursorCol === 10, "e: hello->world end, col=10 got=" + textBuf.cursorCol);

        textBuf.setCursor(0, 10);
        textBuf.execCommand("b");
        assert(textBuf.cursorCol === 6, "b: world end->world start, col=6 got=" + textBuf.cursorCol);

        textBuf.setCursor(0, 6);
        textBuf.execCommand("b");
        assert(textBuf.cursorCol === 0, "b: world->hello, col=0 got=" + textBuf.cursorCol);

        textBuf.setCursor(1, 0);
        textBuf.execCommand("W");
        assert(textBuf.cursorCol === 12, "W: bar.baz-qux->end col=12 got=" + textBuf.cursorCol);

        textBuf.setCursor(1, 0);
        textBuf.execCommand("E");
        assert(textBuf.cursorCol === 10, "E: bar.baz-qux end col=10 got=" + textBuf.cursorCol);

        textBuf.setCursor(1, 12);
        textBuf.execCommand("B");
        assert(textBuf.cursorCol === 0, "B: end->bar.baz-qux col=0 got=" + textBuf.cursorCol);

        // =============================================
        // Task 4: Line motions 0/^/$
        // =============================================

        var lineBuf = new VG.TextBuffer([
            "    hello world  ",
            "foo bar"
        ]);
        lineBuf.isWalkable = function() { return true; };

        lineBuf.setCursor(0, 8);
        lineBuf.execCommand("0");
        assert(lineBuf.cursorCol === 0, "0: jump to col 0, got=" + lineBuf.cursorCol);

        lineBuf.setCursor(0, 8);
        lineBuf.execCommand("^");
        assert(lineBuf.cursorCol === 4, "^: first non-blank col=4, got=" + lineBuf.cursorCol);

        lineBuf.setCursor(0, 0);
        lineBuf.execCommand("$");
        assert(lineBuf.cursorCol === 16, "$: end of line col=16, got=" + lineBuf.cursorCol);

        lineBuf.setCursor(1, 0);
        lineBuf.execCommand("$");
        assert(lineBuf.cursorCol === 6, "$: end of 'foo bar' col=6, got=" + lineBuf.cursorCol);

        lineBuf.setCursor(1, 3);
        lineBuf.execCommand("^");
        assert(lineBuf.cursorCol === 0, "^: no indent, col=0, got=" + lineBuf.cursorCol);

        // =============================================
        // Task 5: Inline search f/F/t/T/;/,
        // =============================================

        var findBuf = new VG.TextBuffer(["abcdefgabcdefg"]);
        findBuf.isWalkable = function() { return true; };

        findBuf.setCursor(0, 0);
        findBuf.execCommand("f", "d");
        assert(findBuf.cursorCol === 3, "f d: col=3, got=" + findBuf.cursorCol);

        findBuf.setCursor(0, 10);
        findBuf.execCommand("F", "a");
        assert(findBuf.cursorCol === 7, "F a: col=7, got=" + findBuf.cursorCol);

        findBuf.setCursor(0, 0);
        findBuf.execCommand("t", "d");
        assert(findBuf.cursorCol === 2, "t d: col=2, got=" + findBuf.cursorCol);

        findBuf.setCursor(0, 10);
        findBuf.execCommand("T", "a");
        assert(findBuf.cursorCol === 8, "T a: col=8, got=" + findBuf.cursorCol);

        findBuf.setCursor(0, 0);
        findBuf.execCommand("f", "c");
        assert(findBuf.cursorCol === 2, "f c: col=2");
        findBuf.execCommand(";");
        assert(findBuf.cursorCol === 9, "; repeat f c: col=9, got=" + findBuf.cursorCol);

        findBuf.execCommand(",");
        assert(findBuf.cursorCol === 2, ", reverse: col=2, got=" + findBuf.cursorCol);

        findBuf.setCursor(0, 0);
        var fMoved = findBuf.execCommand("f", "z");
        assert(!fMoved && findBuf.cursorCol === 0, "f z: no match, stays at col 0");

        // =============================================
        // Task 6: InputHandler dispatch behavior
        // =============================================

        var inputLog = [];
        var handler = new VG.InputHandler({
            onCommand: function(cmd, arg) { inputLog.push({cmd: cmd, arg: arg}); },
            isUnlocked: function() { return true; }
        });

        inputLog = [];
        handler.handleKey("l");
        assert(inputLog.length === 1 && inputLog[0].cmd === "l", "input: l dispatches immediately");

        inputLog = [];
        handler.handleKey("f");
        assert(inputLog.length === 0, "input: f alone does not dispatch");
        assert(handler.getPending() === "f", "input: pending is 'f'");
        handler.handleKey("x");
        assert(inputLog.length === 1 && inputLog[0].cmd === "f" && inputLog[0].arg === "x",
            "input: f then x dispatches f with arg x");

        inputLog = [];
        handler.handleKey("f");
        handler.handleKey("Escape");
        assert(inputLog.length === 0, "input: Escape cancels pending f");
        assert(handler.getPending() === null, "input: pending cleared after Escape");

        // =============================================
        // Task 7: World integration tests
        // =============================================

        var testLevel = {
            name: "Test", par: 10, keystrokeLimit: 0,
            map: ["######", "#@...#", "#....#", "#...G#", "######"],
            walkableChars: ".Go@",
            coins: [[2, 2]],
            keystones: [{row: 1, col: 3, command: "w", label: "w"}],
            npcs: []
        };

        var w = new VG.World();
        w.loadLevel(0, [testLevel]);

        assert(w.buffer.cursorRow === 1, "world: player starts at row 1");
        assert(w.buffer.cursorCol === 1, "world: player starts at col 1");
        assert(w.totalCoins === 1, "world: 1 coin");
        assert(w.keystones.size === 1, "world: 1 keystone");

        w.execCommand("l");
        assert(w.buffer.cursorCol === 2, "world: l moves to col 2");
        assert(w.steps === 1, "world: 1 step");

        var wResult = w.execCommand("w");
        assert(!wResult.moved, "world: w blocked, not unlocked");

        w.execCommand("l");
        assert(w.inventory["w"] === true, "world: w keystone collected");

        w.execCommand("j");
        w.execCommand("h");
        assert(w.coinsCollected === 1, "world: coin collected");

        w.execCommand("l");
        w.execCommand("j");
        w.execCommand("l");
        assert(w.won === true, "world: level complete");
        assert(w.stars > 0, "world: stars awarded");

        // Test star calculation
        var starLevel = {
            name: "Stars", par: 5, keystrokeLimit: 0,
            map: ["####", "#@G#", "####"],
            walkableChars: ".Go@",
            coins: [], keystones: [], npcs: []
        };

        var wStar = new VG.World();
        wStar.loadLevel(0, [starLevel]);
        wStar.execCommand("l");
        wStar.execCommand("l");
        assert(wStar.won === true, "world stars: portal reached");
        assert(wStar.stars === 3, "world stars: 2 steps <= par 5 => 3 stars, got=" + wStar.stars);

        var wStar2 = new VG.World();
        wStar2.loadLevel(0, [starLevel]);
        // 7 steps (within 1.5x of par=5 is 7.5)
        wStar2.buffer.setCursor(0, 1);
        wStar2.steps = 7;
        wStar2._calcStars();
        assert(wStar2.stars === 2, "world stars: 7 steps at par 5 => 2 stars, got=" + wStar2.stars);

        var wStar3 = new VG.World();
        wStar3.loadLevel(0, [starLevel]);
        wStar3.steps = 20;
        wStar3._calcStars();
        assert(wStar3.stars === 1, "world stars: 20 steps > 1.5x par 5 => 1 star, got=" + wStar3.stars);

        // Test NPC dialogue trigger
        var npcLevel = {
            name: "NPC Test", par: 10, keystrokeLimit: 0,
            map: ["#####", "#@..#", "#####"],
            walkableChars: ".Go@",
            coins: [], keystones: [],
            npcs: [{row: 1, col: 2, speaker: "Guide", text: "Hello!"}]
        };

        var wNPC = new VG.World();
        wNPC.loadLevel(0, [npcLevel]);
        wNPC.execCommand("l");
        assert(wNPC.dialogue !== null, "world: NPC dialogue triggered on contact");
        assert(wNPC.dialogue.speaker === "Guide", "world: dialogue speaker matches");
        wNPC.dismissDialogue();
        assert(wNPC.dialogue === null, "world: dismissDialogue clears dialogue");

        // Test getState returns serializable object
        var state = w.getState();
        assert(typeof state.level === "number", "world getState: level is number");
        assert(Array.isArray(state.inventory), "world getState: inventory is array");
        assert(typeof state.won === "boolean", "world getState: won is boolean");

        // =============================================
        // Results
        // =============================================

        var el = document.getElementById("results");
        el.textContent = passed + " passed, " + failed + " failed";
        el.style.color = failed === 0 ? "#00ff88" : "#e94560";

        var detailEl = document.getElementById("detail");
        if (detailEl) {
            detailLines.forEach(function(line) {
                var p = document.createElement("div");
                p.textContent = line;
                p.style.color = line.indexOf("PASS:") === 0 ? "#00ff88" : "#e94560";
                detailEl.appendChild(p);
            });
        }

        console.log(passed + " passed, " + failed + " failed");
    }

    window.addEventListener("DOMContentLoaded", runTests);
})();
