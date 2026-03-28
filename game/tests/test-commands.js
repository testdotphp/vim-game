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
        // Act II: Character editing x/r/~
        // =============================================

        var editBuf = new VG.TextBuffer(["Hello World", "foo bar"]);
        editBuf.isWalkable = function() { return true; };

        // x = delete char under cursor
        editBuf.setCursor(0, 5); // space between Hello World
        editBuf.execCommand("x");
        assert(editBuf.lines[0] === "HelloWorld", "x: deleted space, got='" + editBuf.lines[0] + "'");

        // r = replace char
        editBuf.setCursor(0, 0);
        editBuf.execCommand("r", "J");
        assert(editBuf.lines[0] === "JelloWorld", "r J: replaced H->J, got='" + editBuf.lines[0] + "'");

        // ~ = toggle case
        editBuf.setCursor(0, 0);
        editBuf.execCommand("~");
        assert(editBuf.lines[0] === "jelloWorld", "~: J->j, got='" + editBuf.lines[0] + "'");
        assert(editBuf.cursorCol === 1, "~: cursor advances to col 1");

        editBuf.setCursor(0, 5);
        editBuf.execCommand("~");
        assert(editBuf.lines[0] === "jelloworld", "~: W->w at col 5, got='" + editBuf.lines[0] + "'");

        // x on last char adjusts cursor
        var xBuf = new VG.TextBuffer(["abc"]);
        xBuf.isWalkable = function() { return true; };
        xBuf.setCursor(0, 2);
        xBuf.execCommand("x");
        assert(xBuf.lines[0] === "ab", "x: last char deleted, got='" + xBuf.lines[0] + "'");
        assert(xBuf.cursorCol === 1, "x: cursor adjusted after last char delete, got=" + xBuf.cursorCol);

        // =============================================
        // Act II: Delete operator d+motion, dd, D
        // =============================================

        var delBuf = new VG.TextBuffer(["hello world foo", "bar baz qux", "end line"]);
        delBuf.isWalkable = function() { return true; };

        // dw = delete word
        delBuf.setCursor(0, 0);
        delBuf.execCommand("dw");
        assert(delBuf.lines[0] === "world foo", "dw: deleted 'hello ', got='" + delBuf.lines[0] + "'");

        // d$ = delete to end of line
        delBuf.setCursor(0, 5);
        delBuf.execCommand("d$");
        assert(delBuf.lines[0] === "world", "d$: deleted ' foo', got='" + delBuf.lines[0] + "'");

        // dd = delete entire line
        delBuf.setCursor(0, 0);
        delBuf.execCommand("dd");
        assert(delBuf.lines.length === 2, "dd: 3->2 lines, got=" + delBuf.lines.length);
        assert(delBuf.lines[0] === "bar baz qux", "dd: first line is now 'bar baz qux', got='" + delBuf.lines[0] + "'");

        // D = delete to end of line (alias for d$)
        var dBuf2 = new VG.TextBuffer(["abcdef"]);
        dBuf2.isWalkable = function() { return true; };
        dBuf2.setCursor(0, 2);
        dBuf2.execCommand("D");
        assert(dBuf2.lines[0] === "ab", "D: deleted from col 2 to end, got='" + dBuf2.lines[0] + "'");

        // dd saves to lastYank
        var ddYankBuf = new VG.TextBuffer(["save me", "next line"]);
        ddYankBuf.isWalkable = function() { return true; };
        ddYankBuf.setCursor(0, 0);
        ddYankBuf.execCommand("dd");
        assert(ddYankBuf.lastYank === "save me", "dd: saves to lastYank, got='" + ddYankBuf.lastYank + "'");
        assert(ddYankBuf.lastYankType === "line", "dd: lastYankType is 'line'");

        // =============================================
        // Act II: Operator-pending input
        // =============================================

        var inputLog = [];
        var handler2 = new VG.InputHandler({
            onCommand: function(cmd, arg) { inputLog.push({cmd: cmd, arg: arg}); },
            isUnlocked: function() { return true; }
        });

        inputLog = [];
        handler2.handleKey("d");
        assert(handler2.getPending() === "d", "input: d enters operator-pending, got='" + handler2.getPending() + "'");
        handler2.handleKey("w");
        assert(inputLog.length === 1 && inputLog[0].cmd === "dw", "input: d+w dispatches 'dw', got=" + (inputLog[0] && inputLog[0].cmd));

        inputLog = [];
        handler2.handleKey("d");
        handler2.handleKey("d");
        assert(inputLog.length === 1 && inputLog[0].cmd === "dd", "input: dd dispatches 'dd', got=" + (inputLog[0] && inputLog[0].cmd));

        inputLog = [];
        handler2.handleKey("d");
        handler2.handleKey("$");
        assert(inputLog.length === 1 && inputLog[0].cmd === "d$", "input: d+$ dispatches 'd$', got=" + (inputLog[0] && inputLog[0].cmd));

        // Escape cancels operator
        inputLog = [];
        handler2.handleKey("d");
        handler2.handleKey("Escape");
        assert(inputLog.length === 0, "input: Escape cancels operator-pending");
        assert(handler2.getPending() === null, "input: pending cleared after Escape");

        // =============================================
        // Act II: Count prefixes
        // =============================================

        inputLog = [];
        handler2.isUnlocked = function(cmd) { return true; };
        handler2.handleKey("3");
        handler2.handleKey("w");
        assert(inputLog.length === 3, "input: 3w dispatches w three times, got=" + inputLog.length);
        assert(inputLog[0].cmd === "w", "input: 3w first dispatch is 'w'");

        inputLog = [];
        handler2.handleKey("2");
        handler2.handleKey("j");
        assert(inputLog.length === 2, "input: 2j dispatches j twice, got=" + inputLog.length);

        // =============================================
        // Act II: Yank and Paste
        // =============================================

        var ypBuf = new VG.TextBuffer(["hello world", "foo bar", "baz qux"]);
        ypBuf.isWalkable = function() { return true; };

        // yy = yank line
        ypBuf.setCursor(0, 0);
        ypBuf.execCommand("yy");
        assert(ypBuf.lastYank === "hello world", "yy: yanked line, got='" + ypBuf.lastYank + "'");
        assert(ypBuf.lastYankType === "line", "yy: yank type is line");

        // p = paste after (line paste inserts below)
        ypBuf.execCommand("p");
        assert(ypBuf.lines.length === 4, "p: 3->4 lines after line paste, got=" + ypBuf.lines.length);
        assert(ypBuf.lines[1] === "hello world", "p: pasted line below, got='" + ypBuf.lines[1] + "'");
        assert(ypBuf.cursorRow === 1, "p: cursor on pasted line, got=" + ypBuf.cursorRow);

        // yw = yank word
        var ywBuf = new VG.TextBuffer(["hello world"]);
        ywBuf.isWalkable = function() { return true; };
        ywBuf.setCursor(0, 0);
        ywBuf.execCommand("yw");
        assert(ywBuf.lastYank === "hello ", "yw: yanked 'hello ', got='" + ywBuf.lastYank + "'");
        assert(ywBuf.lastYankType === "char", "yw: yank type is char");

        // p with char yank = insert after cursor
        ywBuf.setCursor(0, 10); // on 'd' (last char)
        ywBuf.execCommand("p");
        assert(ywBuf.lines[0] === "hello worldhello ", "p: pasted 'hello ' after cursor, got='" + ywBuf.lines[0] + "'");

        // P = paste before cursor
        var pBuf = new VG.TextBuffer(["abc"]);
        pBuf.isWalkable = function() { return true; };
        pBuf.lastYank = "XY";
        pBuf.lastYankType = "char";
        pBuf.setCursor(0, 1);
        pBuf.execCommand("P");
        assert(pBuf.lines[0] === "aXYbc", "P: pasted before cursor, got='" + pBuf.lines[0] + "'");

        // =============================================
        // Act II: Search commands / ? n N * # %
        // =============================================

        var sBuf = new VG.TextBuffer(["foo bar foo", "baz foo end", "(hello [world])"]);
        sBuf.isWalkable = function() { return true; };

        // / forward search
        sBuf.setCursor(0, 0);
        sBuf.execCommand("/", "foo");
        assert(sBuf.cursorRow === 0 && sBuf.cursorCol === 8,
            "/foo: jumped to second foo, got=" + sBuf.cursorRow + "," + sBuf.cursorCol);

        // n = next match
        sBuf.execCommand("n");
        assert(sBuf.cursorRow === 1 && sBuf.cursorCol === 4,
            "n: next foo on line 1, got=" + sBuf.cursorRow + "," + sBuf.cursorCol);

        // N = previous match
        sBuf.execCommand("N");
        assert(sBuf.cursorRow === 0 && sBuf.cursorCol === 8,
            "N: prev match, got=" + sBuf.cursorRow + "," + sBuf.cursorCol);

        // * = search word under cursor
        sBuf.setCursor(0, 0); // on "foo"
        sBuf.execCommand("*");
        assert(sBuf.cursorCol === 8,
            "*: next 'foo', got col=" + sBuf.cursorCol);

        // % = bracket matching
        sBuf.setCursor(2, 0); // on "("
        sBuf.execCommand("%");
        assert(sBuf.cursorCol === 14,
            "%: ( -> ) at col 14, got=" + sBuf.cursorCol);
        sBuf.execCommand("%");
        assert(sBuf.cursorCol === 0,
            "%: ) -> ( at col 0, got=" + sBuf.cursorCol);

        // ? = backward search
        var sBuf2 = new VG.TextBuffer(["aaa bbb aaa"]);
        sBuf2.isWalkable = function() { return true; };
        sBuf2.setCursor(0, 10);
        sBuf2.execCommand("?", "aaa");
        assert(sBuf2.cursorCol === 8, "?: backward search found 'aaa' at col 8, got=" + sBuf2.cursorCol);

        // Search input mode dispatches correctly
        inputLog = [];
        handler2.handleKey("/");
        assert(handler2.getPending() !== null, "input: / enters search mode");
        handler2.handleKey("f");
        handler2.handleKey("o");
        handler2.handleKey("o");
        handler2.handleKey("Enter");
        assert(inputLog.length === 1 && inputLog[0].cmd === "/" && inputLog[0].arg === "foo",
            "input: search dispatches / with pattern 'foo', got cmd=" + (inputLog[0] && inputLog[0].cmd) + " arg=" + (inputLog[0] && inputLog[0].arg));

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
