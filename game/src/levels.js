var VG = window.VG = window.VG || {};
(function(ns) {
    "use strict";

    ns.LEVELS = [

        // =====================================================
        // Level 1: Hello, World
        // Wall maze. hjkl only. Collect keystones to learn.
        // =====================================================
        {
            name: "Hello, World",
            par: 30,
            keystrokeLimit: 0,
            walkableChars: ".Go@",
            map: [
                "##############",
                "#@...........#",
                "#.####.####..#",
                "#.#....#.....#",
                "#.#.##.#.###.#",
                "#...##...#...#",
                "#.#####..#.#.#",
                "#........#.#.#",
                "#.######.#...#",
                "#........###.#",
                "#.####.......#",
                "#......#####.#",
                "#.###.......G#",
                "##############"
            ],
            coins: [
                [1, 5],
                [3, 4],
                [5, 8],
                [7, 3],
                [10, 7]
            ],
            keystones: [
                {row: 2, col: 6, command: "h", label: "h"},
                {row: 4, col: 5, command: "j", label: "j"},
                {row: 6, col: 3, command: "k", label: "k"},
                {row: 9, col: 5, command: "l", label: "l"}
            ],
            npcs: [
                {
                    row: 11, col: 7,
                    speaker: "The Archivist",
                    text: "Welcome to the Buffer Wars, young cursor. The hjkl keys are your compass in this world. Seek the keystones to unlock your movement, then find the portal (G) to escape. Collect every coin and keystone — the portal will not open otherwise."
                }
            ]
        },

        // =====================================================
        // Level 2: Word by Word
        // Text-as-terrain. w/e/b movement. Spaces = void.
        // =====================================================
        {
            name: "Word by Word",
            par: 20,
            keystrokeLimit: 0,
            textTerrain: true,
            walkableChars: "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789Go@._",
            map: [
                "the quick brown fox",
                "   jumps over the  ",
                "   lazy dog and    ",
                "   runs to the end G"
            ],
            startRow: 0,
            startCol: 0,
            coins: [
                [0, 4],
                [0, 10],
                [1, 3],
                [2, 3],
                [3, 3]
            ],
            keystones: [
                {row: 0, col: 14, command: "w", label: "w"},
                {row: 1, col: 10, command: "e", label: "e"},
                {row: 2, col: 8, command: "b", label: "b"}
            ],
            npcs: [
                {
                    row: 3, col: 7,
                    speaker: "The Lexer",
                    text: "Words are islands in the void. Use 'w' to jump to the next word, 'e' to reach the end of a word, and 'b' to step back. The spaces between words? You cannot stand there. Navigate carefully."
                }
            ]
        },

        // =====================================================
        // Level 3: WORDS vs words
        // Punctuation-heavy. W/E/B (WORD) movement.
        // =====================================================
        {
            name: "WORDS vs words",
            par: 18,
            keystrokeLimit: 0,
            textTerrain: true,
            walkableChars: "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789Go@._:[]!/.-",
            map: [
                "foo.bar baz-qux    ",
                "http://example.com ",
                "arr[idx] obj.fn()  ",
                "x=1 y=2 z=3 end   G"
            ],
            startRow: 0,
            startCol: 0,
            coins: [
                [0, 4],
                [1, 5],
                [2, 4],
                [3, 4],
                [3, 8]
            ],
            keystones: [
                {row: 0, col: 11, command: "W", label: "W"},
                {row: 1, col: 14, command: "E", label: "E"},
                {row: 2, col: 9, command: "B", label: "B"}
            ],
            npcs: [
                {
                    row: 3, col: 12,
                    speaker: "The Punctuator",
                    text: "Lowercase w/e/b see punctuation as word boundaries. But UPPERCASE W/E/B only care about whitespace. 'foo.bar' is three words — or one WORD. Choose your motion wisely when navigating code."
                }
            ]
        },

        // =====================================================
        // Level 4: Line Discipline
        // Long lines. 0/^/$ motions. Soft keystroke limit.
        // =====================================================
        {
            name: "Line Discipline",
            par: 12,
            keystrokeLimit: 30,
            textTerrain: true,
            walkableChars: "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789Go@._ ",
            map: [
                "    the beginning of a very long line of text here",
                "    another line with indentation at the start here",
                "    final line ends at the goal position right here G"
            ],
            startRow: 0,
            startCol: 4,
            coins: [
                [0, 20],
                [0, 35],
                [1, 20],
                [1, 35],
                [2, 20]
            ],
            keystones: [
                {row: 0, col: 48, command: "0", label: "0"},
                {row: 1, col: 4,  command: "^", label: "^"},
                {row: 2, col: 10, command: "$", label: "$"}
            ],
            npcs: [
                {
                    row: 1, col: 44,
                    speaker: "The Lineskeeper",
                    text: "Long lines demand efficiency. '0' jumps to column zero. '^' lands on the first non-blank character. '$' leaps to the line's end. hjkl alone is too slow — master line motions to stay within the keystroke limit."
                }
            ]
        },

        // =====================================================
        // Level 5: Search and Destroy
        // Dense repeated chars. f/F/t/T/;/, inline search.
        // =====================================================
        {
            name: "Search and Destroy",
            par: 16,
            keystrokeLimit: 24,
            textTerrain: true,
            walkableChars: "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789Go@._!;,",
            map: [
                "aababcabcdabcde",
                "xyzxyzxyzxyzxyz",
                "foobarfoobarbaz",
                "end.of.line.hereG"
            ],
            startRow: 0,
            startCol: 0,
            coins: [
                [0, 7],
                [1, 3],
                [1, 9],
                [2, 3],
                [2, 10]
            ],
            keystones: [
                {row: 0, col: 5,  command: "f", label: "f"},
                {row: 1, col: 6,  command: "F", label: "F"},
                {row: 2, col: 6,  command: "t", label: "t"},
                {row: 3, col: 3,  command: "T", label: "T"},
                {row: 0, col: 12, command: ";", label: ";"},
                {row: 1, col: 12, command: ",", label: ","}
            ],
            npcs: [
                {
                    row: 2, col: 13,
                    speaker: "The Hunter",
                    text: "When you need to jump to a specific character on this line, use 'f{char}' to land on it, or 't{char}' to land just before it. 'F' and 'T' go backwards. Once you've found your target, ';' repeats the search and ',' reverses it. Hunt efficiently."
                }
            ]
        },

        // =====================================================
        // Level 6: First Blood
        // Text-as-terrain. x, r, ~ editing commands.
        // Corrupted characters litter the path.
        // =====================================================
        {
            name: "First Blood",
            par: 20,
            keystrokeLimit: 30,
            textTerrain: true,
            walkableChars: "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789Go._-~!",
            map: [
                "the-bufXer-holds-all",
                "corruptXd-glyphs-lie",
                "strewn-throXgh-lines",
                "fix-them-alX-then-go",
                "press-onward-to-theG"
            ],
            startRow: 0,
            startCol: 0,
            coins: [
                [0, 10],
                [1,  8],
                [2, 11],
                [3,  9],
                [4,  7]
            ],
            keystones: [
                {row: 0, col: 7,  command: "x", label: "x"},
                {row: 1, col: 7,  command: "r", label: "r"},
                {row: 2, col: 11, command: "~", label: "~"}
            ],
            npcs: [
                {
                    row: 3, col: 13,
                    speaker: "The Surgeon",
                    text: "Some glyphs have been corrupted. 'x' deletes the character under your cursor. 'r' replaces it with the next key you press. '~' toggles case. Use these scalpels precisely — every unnecessary keystroke costs you a star."
                }
            ]
        },

        // =====================================================
        // Level 7: The Grammar of Vim
        // Text-as-terrain. d+motion (dw, de, db, dd, D).
        // =====================================================
        {
            name: "The Grammar of Vim",
            par: 22,
            keystrokeLimit: 33,
            textTerrain: true,
            walkableChars: "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789Go._- ",
            map: [
                "delete   extra   words   here",
                "cut  the  double  spaces  out",
                "prune  redundant  filler  now",
                "trim  to  reach  the  goal  G"
            ],
            startRow: 0,
            startCol: 0,
            coins: [
                [0, 10],
                [0, 20],
                [1, 10],
                [2, 10],
                [3,  7]
            ],
            keystones: [
                {row: 0, col: 7,  command: "d", label: "d"},
                {row: 1, col: 5,  command: "D", label: "D"}
            ],
            npcs: [
                {
                    row: 2, col: 20,
                    speaker: "The Grammarian",
                    text: "Vim speaks in sentences: operator + motion. 'd' is the delete operator. 'dw' deletes to the next word, 'de' deletes to end of word, 'db' deletes backward, 'd$' deletes to end of line. 'dd' deletes the whole line. 'D' is shorthand for 'd$'. Master the grammar, master the editor."
                }
            ]
        },

        // =====================================================
        // Level 8: Count On It
        // Text-as-terrain. Numeric count prefixes (1-9).
        // Tight par/limit forces counted motions.
        // =====================================================
        {
            name: "Count On It",
            par: 12,
            keystrokeLimit: 18,
            textTerrain: true,
            walkableChars: "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789Go._",
            map: [
                "one.two.three.four.five",
                "six.seven.eight.nine.G"
            ],
            startRow: 0,
            startCol: 0,
            coins: [
                [0,  4],
                [0,  8],
                [0, 14],
                [0, 19],
                [1,  4]
            ],
            keystones: [
                {row: 0, col: 11, command: "count", label: "1-9"}
            ],
            npcs: [
                {
                    row: 1, col: 10,
                    speaker: "The Accountant",
                    text: "Prefix any motion with a number to repeat it that many times. '3w' jumps three words forward. '5l' moves five characters right. The keystroke limit here is tight — you cannot afford to tap 'w' one step at a time. Count your moves."
                }
            ]
        },

        // =====================================================
        // Level 9: Cut and Paste
        // Text-as-terrain. y (yank), p/P (paste).
        // Rearrange scrambled lines to reach the exit.
        // =====================================================
        {
            name: "Cut and Paste",
            par: 25,
            keystrokeLimit: 38,
            textTerrain: true,
            walkableChars: "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789Go._ -",
            map: [
                "copy-this-word-forward",
                "yank-a-line-then-paste",
                "put-it-after-with-p-P",
                "navigate-to-exit-hereG"
            ],
            startRow: 0,
            startCol: 0,
            coins: [
                [0,  5],
                [0, 15],
                [1,  7],
                [2,  8],
                [3,  5]
            ],
            keystones: [
                {row: 0, col: 10, command: "y", label: "y"},
                {row: 1, col: 12, command: "p", label: "p"},
                {row: 2, col: 16, command: "P", label: "P"}
            ],
            npcs: [
                {
                    row: 3, col: 10,
                    speaker: "The Librarian",
                    text: "Vim keeps a register — a clipboard. 'yy' yanks the current line. 'yw' yanks to the next word start. 'p' pastes after the cursor; 'P' pastes before it. Combined with delete, you can move text anywhere. The editor is your scalpel and your glue."
                }
            ]
        },

        // =====================================================
        // Level 10: Seek and You Shall Find
        // Text-as-terrain. /, ?, n, N, *, #, %.
        // Code-like text with brackets for % practice.
        // =====================================================
        {
            name: "Seek and You Shall Find",
            par: 18,
            keystrokeLimit: 27,
            textTerrain: true,
            walkableChars: "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789Go._- ()[]{}=,;!",
            map: [
                "fn(foo) { return bar; }",
                "arr[0] = fn(arr[1]);   ",
                "if (foo == bar) { ok } ",
                "while (ok) { seek(it) }",
                "find.all.matches.hereG "
            ],
            startRow: 0,
            startCol: 0,
            coins: [
                [0,  4],
                [1,  4],
                [2,  4],
                [3,  7],
                [4,  5]
            ],
            keystones: [
                {row: 0, col: 8,  command: "/", label: "/"},
                {row: 1, col: 9,  command: "n", label: "n"},
                {row: 2, col: 15, command: "*", label: "*"},
                {row: 3, col: 11, command: "%", label: "%"}
            ],
            npcs: [
                {
                    row: 4, col: 10,
                    speaker: "The Seeker",
                    text: "Search is your long-range weapon. '/' searches forward, '?' backward — type the pattern and press Enter. 'n' jumps to the next match, 'N' to the previous. '*' searches for the word under your cursor, '#' goes backward. '%' leaps between matching brackets. In code, these are essential."
                }
            ]
        },

        // =====================================================
        // Level 11: Enter Insert
        // Act III begins. Insert mode commands: i, a, A, o, c, s.
        // Text with deliberate gaps — fill them to proceed.
        // =====================================================
        {
            name: "Enter Insert",
            par: 30,
            keystrokeLimit: 45,
            textTerrain: true,
            walkableChars: "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789Go._- ",
            map: [
                "the buffer holds the state of the world",
                "every line a vessel for what could be  ",
                "insert fills the void where words       ",
                "append adds what belongs at the end     ",
                "open creates space on a brand new line  ",
                "change cuts and enters to replace text  ",
                "substitute swaps a single char for new  ",
                "now write the rest and reach the goal   ",
                "press forward through the final stretch G"
            ],
            startRow: 0,
            startCol: 0,
            coins: [
                [0, 10],
                [1, 10],
                [2, 12],
                [4, 10],
                [6, 12]
            ],
            keystones: [
                {row: 0, col: 4,  command: "i", label: "i"},
                {row: 1, col: 6,  command: "a", label: "a"},
                {row: 2, col: 7,  command: "A", label: "A"},
                {row: 3, col: 7,  command: "o", label: "o"},
                {row: 5, col: 7,  command: "c", label: "c"},
                {row: 6, col: 11, command: "s", label: "s"}
            ],
            npcs: [
                {
                    row: 7, col: 14,
                    speaker: "The Inscriber",
                    text: "Movement commands shape what exists. Insert mode creates what doesn't. 'i' inserts before the cursor, 'a' appends after it. 'A' jumps to end of line and inserts. 'o' opens a new line below, 'O' above. 'c' is the change operator — it deletes then drops you in insert. 's' substitutes the character under the cursor."
                }
            ]
        },

        // =====================================================
        // Level 12: Inner and Outer
        // Text objects: iw, i", i(. Dot repeat: .
        // Code-like terrain. Tight limit forces text objects.
        // =====================================================
        {
            name: "Inner and Outer",
            par: 20,
            keystrokeLimit: 30,
            textTerrain: true,
            walkableChars: "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789Go._- ()\"=;",
            map: [
                "set(\"target\") = get(\"source\")",
                "rename(\"old\") to rename(\"new\") ",
                "call(fn) and call(fn) again    ",
                "every(word) has a boundary here",
                "dot.repeat.the.last.change.now ",
                "reach the end at goal right   G"
            ],
            startRow: 0,
            startCol: 0,
            coins: [
                [0,  5],
                [1,  7],
                [2,  5],
                [3,  5],
                [4,  4]
            ],
            keystones: [
                {row: 0, col: 10, command: "diw", label: "iw"},
                {row: 1, col: 8,  command: "di\"", label: "i\""},
                {row: 2, col: 9,  command: "di(", label: "i("},
                {row: 4, col: 10, command: ".",   label: "."}
            ],
            npcs: [
                {
                    row: 5, col: 14,
                    speaker: "The Structuralist",
                    text: "Everything in vim has structure. Learn to see the boundaries. 'iw' is the inner word — the word without surrounding spaces. 'i\"' is the text inside double quotes. 'i(' is the text inside parentheses. These are text objects: pair them with d, c, or y to operate on whole structures at once. '.' repeats your last change."
                }
            ]
        },

        // =====================================================
        // Level 13: Bug Hunt
        // Applied mastery — no new commands.
        // Large maze combining movement + editing. No keystroke limit.
        // =====================================================
        {
            name: "Bug Hunt",
            par: 40,
            keystrokeLimit: 0,
            textTerrain: true,
            walkableChars: "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789Go._- (){}[];=,!<+",
            map: [
                "fn corrupt() { return null; }         ",
                "fn bloat() { delete(everything); }    ",
                "fn purge() { if (bloat) { fix(); } }  ",
                "arr[0] = corrupt; arr[1] = bloat;     ",
                "while (corrupt) { spread(taint); }    ",
                "for (i = 0; i < 10; i++) { corrupt; } ",
                "obj.method = bloat.fn;                ",
                "remove(corrupt); remove(bloat);       ",
                "validate(); test(); ship();           ",
                "the.cursor.hunts.the.bug.down.to.end G"
            ],
            startRow: 0,
            startCol: 0,
            coins: [
                [0,  10],
                [1,  10],
                [2,  12],
                [3,  10],
                [4,  10],
                [5,  12],
                [6,  10],
                [7,   8],
                [8,   8]
            ],
            keystones: [],
            npcs: [
                {
                    row: 9, col: 18,
                    speaker: "The Warden",
                    text: "The Bloat doesn't just corrupt text. It moves. It fights back. No new weapons here — everything you carry is what you need. Hunt every coin, follow every thread. The buffer remembers your path."
                }
            ]
        },

        // =====================================================
        // Level 14: The Macro Forge
        // Repeating patterns. Keystones: q (record), @ (play).
        // Very tight limit — macros are required.
        // =====================================================
        {
            name: "The Macro Forge",
            par: 15,
            keystrokeLimit: 22,
            textTerrain: true,
            walkableChars: "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789Go._- =;()",
            map: [
                "fix(line.one);   ",
                "fix(line.two);   ",
                "fix(line.three); ",
                "fix(line.four);  ",
                "fix(line.five);  ",
                "fix(line.six);   ",
                "fix(line.seven); ",
                "fix(line.eight); ",
                "fix(line.nine);  ",
                "fix(line.ten);   ",
                "done = true; endG"
            ],
            startRow: 0,
            startCol: 0,
            coins: [
                [0,  4],
                [2,  4],
                [4,  4],
                [6,  4],
                [8,  4]
            ],
            keystones: [
                {row: 0, col: 9,  command: "q", label: "q"},
                {row: 1, col: 9,  command: "@", label: "@"}
            ],
            npcs: [
                {
                    row: 10, col: 5,
                    speaker: "The Repeater",
                    text: "The true Vimaster never repeats themselves. 'q{a-z}' begins recording a macro into register {a-z}. Every command you type is stored. Press 'q' again to stop. Then '@{a-z}' plays it back. '@@' repeats the last macro used. Ten lines — one macro. That is the way."
                }
            ]
        },

        // =====================================================
        // Level 15: Purge the Bloat
        // Final level. All terrain types. Undo, redo, marks.
        // No keystroke limit. Portal G at the end.
        // =====================================================
        {
            name: "Purge the Bloat",
            par: 50,
            keystrokeLimit: 0,
            textTerrain: true,
            walkableChars: 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789Go._- (){}[]=,;!":',
            map: [
                "the bloat has spread across the buffer    ",
                "every line infected every word a lie      ",
                "fn(corrupt) { return bloat(everything); } ",
                "arr[\"taint\"] = { spread: true, die: no }  ",
                "while (alive) { consume(all); devour(); } ",
                "mark.this.position.you.will.return.here   ",
                "undo.the.last.mistake.then.redo.if.wrong  ",
                "the.cursor.is.your.weapon.aim.it.well     ",
                "fn purge() { remove(bloat); heal(buf); }  ",
                "validate(all); commit(truth); release();  ",
                "the.archivist.speaks.from.the.final.hall  ",
                "all.keystones.gathered.all.coins.claimed  ",
                "the.buffer.is.clean.the.bloat.is.gone     ",
                "step.through.the.portal.claim.your.title  ",
                "vimaster.you.have.purged.the.bloat.endingG"
            ],
            startRow: 0,
            startCol: 0,
            coins: [
                [0,  10],
                [1,  10],
                [2,  12],
                [3,   8],
                [4,  10],
                [5,  10],
                [6,  10],
                [7,   8],
                [8,  10],
                [9,   8]
            ],
            keystones: [
                {row: 5,  col: 15, command: "m",      label: "m"},
                {row: 6,  col: 15, command: "u",      label: "u"},
                {row: 7,  col: 15, command: "ctrl-r",  label: "ctrl-r"}
            ],
            npcs: [
                {
                    row: 11, col: 20,
                    speaker: "The Archivist",
                    text: "You have come far, cursor. The Bloat feared your arrival. 'u' undoes the last change — history bends to your will. Ctrl-r redoes what was undone. 'm{a-z}' plants a mark; '`{a-z}' returns to it exactly. Use everything you have learned. Purge the Bloat. Restore the Buffer. Become the Vimaster."
                }
            ]
        }

    ];

})(VG);
