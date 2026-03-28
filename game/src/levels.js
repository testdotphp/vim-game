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
        }

    ];

})(VG);
