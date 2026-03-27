# Progressive Learning Path Design: "The Buffer Wars"

**Date:** 2026-03-27
**Status:** Approved
**Scope:** Full game redesign — 15 levels + post-game content

---

## 1. Overview

Redesign the local vim game from a 3-level maze into a 15-level progressive learning path that teaches vim commands from basic movement through macros and undo/redo. Inspired by Vim Adventures' level structure, VimGolf's keystroke optimization, vim CTF "vimjail" escape rooms, and arcade trainers like PacVim and vim-be-good.

### Design Principles

- **One concept per level** — each level introduces a small, focused set of related commands
- **Gated progression** — must demonstrate mastery before advancing (collect all keystones, fix all corruption, reach the exit)
- **Operator + motion composition** — the core "vim grammar" is taught explicitly and reinforced throughout
- **Keystroke efficiency** — par-based scoring from Level 7 onward; tight limits force efficient vim usage over brute-force
- **Real vim behavior** — the game engine must faithfully implement each command, not approximate it
- **Narrative motivation** — storyline provides context for why you're learning each skill

---

## 2. Storyline: "The Buffer Wars"

You are a **rogue cursor** — the last free process in a corrupted system called **Vimoria**. Once a thriving text editor ecosystem, Vimoria has been taken over by **The Bloat** — a creeping corruption that turns clean code into garbled noise and traps processes in infinite loops.

The old Vimasters hid their powers — movement commands, operators, motions — inside **keystones** scattered across Vimoria's regions. Each region is a buffer, and each buffer a world.

Your mission: traverse the buffers, collect the keystones, master the Vim arts, and purge The Bloat from Vimoria.

### Narrative Arc

| Act | Levels | Theme | Tone |
|-----|--------|-------|------|
| **I: Awakening** | 1-5 | Learn to move, learn to survive | Tutorial, discovery |
| **II: The Operator** | 6-10 | Learn to edit, learn to fight | Composable power, rising challenge |
| **III: The Vimaster** | 11-15 | Master creation, search, automation, and the system itself | Mastery, boss encounters |

### Recurring Game Elements

- **Keystones** — collectible keyboard key sprites that unlock new commands. Displayed in an inventory bar. Each has a tooltip explaining the command.
- **Corrupted text** — red/glitched characters on the map that must be fixed using the correct vim command. Cannot be walked through until fixed.
- **NPCs** — trapped processes who give hints, lore, and occasional timed challenges. Spoken to by moving onto their tile.
- **The Bloat** — enemy entities introduced in Act II. Stationary corruption nodes at first, then moving bugs in Act III. Bugs are labeled with vim motions and killed by using the matching operator+motion.
- **Keystroke limits** — introduced softly in Level 4, made strict from Level 7 onward. Exceeding the limit resets the current puzzle section (not the whole level).
- **Star rating** — par-based scoring per level:
  - 3 stars: at or under par
  - 2 stars: within 1.5x par
  - 1 star: completion
- **Text-as-terrain** — words form walkable platforms over void. Word motions let you jump across gaps that character motions cannot cross.
- **Void** — blue/dark empty space. Falling in (walking off text-terrain) teleports you back to the last safe position.
- **Grass bushes** — terrain that hides items, NPCs, or secrets. Must use search commands to reveal contents.

---

## 3. Level-by-Level Specification

### Act I: Awakening (Levels 1-5)

#### Level 1 — "Hello, World"

| Field | Value |
|-------|-------|
| **New commands** | `h`, `j`, `k`, `l` |
| **Learning goal** | Cardinal movement on a grid. Understand hjkl replaces arrow keys. |
| **Par** | ~25 moves |
| **Keystroke limit** | None |

**Layout:** A simple open area with the four h/j/k/l keystones on pedestals arranged in the classic diamond pattern. A winding path leads through a small maze to an NPC, then to the exit portal. Coins scattered along the path for collection.

**Mechanics:**
- Pure navigation — no editing, no enemies
- Keystones are collected by walking onto them
- Each keystone collected shows a brief tooltip: "h — move left", etc.
- NPC at the midpoint delivers the story hook: *"You're the last free cursor. The Bloat has taken everything. Find the keystones. Remember how to move."*
- Exit portal requires all 4 keystones + all coins collected

**Map features:** Grass floor, stone walls, coin pickups, NPC, exit portal. Resembles current Level 1 but with keystone pedestals added.

---

#### Level 2 — "Word by Word"

| Field | Value |
|-------|-------|
| **New commands** | `w`, `e`, `b` |
| **Learning goal** | Word-level motion. Words as a unit of movement. |
| **Par** | ~20 moves |
| **Keystroke limit** | None |

**Layout:** The **Library Buffer** — lines of text stretch across a void (blue empty space). Words form walkable platforms; spaces between words are impassable gaps.

**Mechanics:**
- First half: a safe practice area with short words and small gaps. Collect `w` keystone, then `e`, then `b`.
- `w` — jump to start of next word (cross a gap forward)
- `e` — jump to end of current/next word
- `b` — jump to start of previous word (cross a gap backward)
- Second half: a timed section (30 seconds) — must traverse a long text passage using word motions before the timer expires. The text scrolls/crumbles behind you.
- NPC bookworm: *"The words are bridges. Learn to leap."*

**Map features:** Text-as-terrain (words on green tiles, spaces as void), keystones, timed section indicator, exit portal.

---

#### Level 3 — "WORDS vs words"

| Field | Value |
|-------|-------|
| **New commands** | `W`, `E`, `B` |
| **Learning goal** | WORD motions (whitespace-delimited) vs word motions (punctuation-delimited). |
| **Par** | ~18 moves |
| **Keystroke limit** | None |

**Layout:** The Library's restricted section. Terrain is punctuation-heavy text: `foo.bar-baz`, `http://example.com`, `arr[idx]`, `file_name.txt`.

**Mechanics:**
- Side-by-side comparison puzzles: two parallel paths over the same text. Left path requires `w`/`b` (stops at punctuation boundaries). Right path requires `W`/`B` (jumps entire WORD including punctuation).
- A sign at the entrance: *"Remember: words are not WORDS!"*
- Practice area with mixed text where choosing the wrong motion type leaves you stranded mid-WORD
- Collect `W`, `E`, `B` keystones

**Map features:** Text-as-terrain with punctuation-heavy content, split paths for comparison, sign tiles with hints.

---

#### Level 4 — "Line Discipline"

| Field | Value |
|-------|-------|
| **New commands** | `0`, `^`, `$` |
| **Learning goal** | Line-level positioning — start of line, first non-blank, end of line. |
| **Par** | ~15 moves |
| **Keystroke limit** | Soft (generous — 2x par) |

**Layout:** The **Terminal Corridor** — long horizontal lines stretching left and right, stacked vertically.

**Mechanics:**
- Lines are 40-80 characters long. Walking with `h`/`l` would take dozens of presses.
- Coins placed at: column 0 (requires `0`), first non-blank character (requires `^`), end of line (requires `$`)
- Soft keystroke limit introduced — generous allowance (2x par), but warns you when approaching the limit. Resets current section if exceeded.
- Each keystone collected with a tutorial: `0` = "absolute start", `^` = "first non-blank", `$` = "end of line"
- A comparison puzzle: line starts with 8 spaces. `0` puts you at column 0 (on a space), `^` puts you at the first character. The difference matters for a coin placement.

**Map features:** Long lines as corridors, indented text, keystroke counter UI element introduced.

---

#### Level 5 — "Search and Destroy"

| Field | Value |
|-------|-------|
| **New commands** | `f`, `F`, `t`, `T`, `;`, `,` |
| **Learning goal** | Inline character search. Find/till, forward/backward, with repeat. |
| **Par** | ~16 moves |
| **Keystroke limit** | Soft (1.5x par) |

**Layout:** The **Hedge Maze** — dense text with specific target characters highlighted in gold.

**Mechanics:**
- Long lines with target characters scattered within. Must use `f{char}` to jump directly to a target.
- `f` = find character forward (cursor lands ON the character)
- `t` = till character forward (cursor lands BEFORE the character)
- `F`/`T` = backward versions
- `;` = repeat last f/t/F/T in same direction
- `,` = repeat last f/t/F/T in opposite direction
- Key puzzle: use `f` once on a repeated character, then `;` to hop through all occurrences
- Hidden items in grass bushes — use `f` + specific character to reveal them
- NPC scout: *"Don't count. Search."*

**Map features:** Dense text terrain, highlighted target characters, grass bush tiles with hidden items, repeat-motion puzzle chain.

---

### Act II: The Operator (Levels 6-10)

#### Level 6 — "First Blood"

| Field | Value |
|-------|-------|
| **New commands** | `x`, `r`, `~` |
| **Learning goal** | Single-character editing — delete, replace, toggle case. First contact with text modification. |
| **Par** | ~20 moves |
| **Keystroke limit** | Soft (1.5x par) |

**Layout:** The **Corruption Zone** — first area visibly damaged by The Bloat. Red-boxed characters scattered across walkable terrain.

**Mechanics:**
- `x` — delete character under cursor (for extra/inserted garbage characters)
- `r{char}` — replace character under cursor with {char} (for wrong characters)
- `~` — toggle case of character under cursor (for case-swapped characters)
- Three types of corruption, visually distinguished:
  - **Extra characters** (red, with strikethrough) — fix with `x`
  - **Wrong characters** (red, with correct character shown faintly behind) — fix with `r`
  - **Case-flipped characters** (orange, showing wrong case) — fix with `~`
- First encounter with stationary Bloat nodes — small red blobs on tiles that disappear when you fix all corruption on that line
- NPC: *"The Bloat changes letters. You must change them back."*

**Map features:** Corrupted text tiles (three visual types), stationary Bloat nodes, walkable terrain between corruption zones.

---

#### Level 7 — "The Grammar of Vim"

| Field | Value |
|-------|-------|
| **New commands** | `d` + motions: `dw`, `de`, `db`, `dW`, `dE`, `dB`, `d$`, `d0`, `d^`, `dd`, `D` |
| **Learning goal** | **Operator + motion composition** — the core vim grammar. `d` is a verb, motions are nouns. |
| **Par** | ~22 moves |
| **Keystroke limit** | Strict (resets puzzle section on exceed) |

**Layout:** The **Academy** — a ruined classroom with a blackboard, desks, and text-covered walls.

**Mechanics:**
- Blackboard shows the grammar rule: **`operator + motion = command`**. *"d + w = delete word"*
- Multi-character corruption that spans whole words or line segments. Cannot be fixed with repeated `x` — the game enforces composition (pressing `x` on multi-char corruption shows "Too small! Use an operator + motion.")
- Puzzle progression:
  1. `dw` — delete a corrupted word
  2. `de` — delete to end of word (when cursor is mid-word)
  3. `db` — delete backward to start of word
  4. `d$` / `D` — delete to end of line
  5. `d0` / `d^` — delete to start of line
  6. `dd` — delete an entire corrupted line
  7. Mixed puzzle requiring choosing the right combo
- Keystroke limits are strict — exceed and the current puzzle section resets with a message: *"A Vimaster wastes no keystrokes."*

**Map features:** Blackboard tile with grammar diagram, multi-char corruption blocks (wider red boxes), Academy-themed walls/floors, strict keystroke counter.

---

#### Level 8 — "Count On It"

| Field | Value |
|-------|-------|
| **New commands** | Count prefixes `1`-`9` with all existing motions and operators |
| **Learning goal** | Numeric multipliers. `3w` = three words, `5j` = five lines, `d2w` = delete two words. |
| **Par** | ~12 moves |
| **Keystroke limit** | Strict |

**Layout:** The **Counting House** — a vault-like room with a number pad on the wall and mathematical puzzles.

**Mechanics:**
- Collect number keystones 1-9 from a number-pad layout on the wall
- Count applies to everything learned so far: `4j`, `3w`, `2f{char}`, `d3w`, `5dd`, `3x`
- Puzzle sections with very tight keystroke limits that REQUIRE counts:
  1. "Visit numbered waypoints in order" — targets spread across a grid, reachable in ~5 moves with counts vs ~20 without
  2. "Delete in bulk" — multi-word/multi-line corruption cleared with `d2w`, `3dd`, `d4j`
  3. Pi puzzle — navigate the digits of pi using counted motions
  4. "Unstable tiles" — tiles that crack after being stepped on, forcing efficient paths
- NPC: *"Why press four times when you can say it once?"*

**Map features:** Number-pad room, waypoint targets (numbered), unstable/cracking tiles, pi-digit terrain.

---

#### Level 9 — "Cut and Paste"

| Field | Value |
|-------|-------|
| **New commands** | `y`/`yy`/`Y`/`yw`/`ye`, `p`/`P`, `"` (register specifier) |
| **Learning goal** | Yank (copy), delete-as-cut, paste, and the register system. |
| **Par** | ~25 moves |
| **Keystroke limit** | Moderate |

**Layout:** The **Clipboard Vaults** — a multi-room archive with register slots on the walls.

**Mechanics:**
- Visual distinction: **Red boxes** = text to cut/delete, **Purple bubbles** = empty slots to paste into (with dotted outlines showing expected content)
- Key concept: deleted text goes into registers automatically. `dd` cuts a line; `p` pastes it.
- Progression:
  1. Basic cut/paste: `dd` a line, `p` to paste it elsewhere (reorder lines)
  2. Yank: collect `y` keystone. `yw` copies without deleting. Paste with `p`/`P`.
  3. Named registers: collect `"` keystone. `"ayw` yanks into register `a`. `"ap` pastes from register `a`.
  4. Multi-register puzzle: save different text to `"a`, `"b`, `"c`, then paste each in the correct slot
  5. Final puzzle: build 3 specific phrases by yanking fragments from different areas and assembling them in register slots
- Register viewer panel shown when `"` is used — displays contents of all populated registers
- NPC: *"What you delete is never truly lost. It waits in the registers."*

**Map features:** Archive rooms with labeled register slots on walls, red-box/purple-bubble visual system, register viewer UI panel.

---

#### Level 10 — "Seek and You Shall Find"

| Field | Value |
|-------|-------|
| **New commands** | `/`, `?`, `n`, `N`, `*`, `#`, `%` |
| **Learning goal** | Search (pattern, word-under-cursor, bracket matching) and search navigation. |
| **Par** | ~18 moves |
| **Keystroke limit** | Moderate |

**Layout:** The **Signal Tower** — a tall structure with text panels across multiple floors. Black void hazards between platforms.

**Mechanics:**
- `/pattern` — forward search. Type a pattern, press Enter, cursor jumps to first match. All matches highlighted.
- `?pattern` — backward search
- `n` — next match, `N` — previous match
- `*` — search word under cursor forward, `#` — backward
- `%` — jump to matching bracket `()`, `[]`, `{}`
- Progression:
  1. Collect `*` and `#` — use word-under-cursor search to find hidden targets
  2. Cross-area search: searching in one text panel highlights matches on other panels. Use `n`/`N` to jump between them.
  3. Collect `/` and `?` — pattern search for custom strings
  4. Timed NPC challenge (60 seconds): NPC teleports you; navigate back using search commands
  5. Collect `%` — bracket matching. Navigate code blocks by jumping between `{}`/`()`
  6. Code puzzle: use `%` + `d%` to delete matched bracket blocks
- Black void between platforms — falling in teleports back to last safe position

**Map features:** Multi-floor tower structure, text panels, black void hazards, search highlight overlay, bracket-matching visual lines, timed challenge indicator.

---

### Act III: The Vimaster (Levels 11-15)

#### Level 11 — "Enter Insert"

| Field | Value |
|-------|-------|
| **New commands** | `i`/`I`, `a`/`A`, `o`/`O`, `c`/`cw`/`cc`/`C`, `s`/`S`, `Escape` |
| **Learning goal** | Insert mode — multiple entry points, each positioned differently. Change operator as delete+insert. |
| **Par** | ~30 moves |
| **Keystroke limit** | Moderate |

**Layout:** The **Forge** — a workshop area where new text is created. Two distinct zones: Normal mode area and Insert mode area (visually different — Insert zone has a warm glow, mode indicator changes).

**Mechanics:**
- Mode indicator prominently displayed: `-- NORMAL --` vs `-- INSERT --`
- Corruption that needs NEW characters, not just deletion/replacement:
  - Missing words → `i` to insert before cursor, `a` to append after
  - Missing line beginnings → `I` to insert at line start
  - Missing line endings → `A` to append at line end
  - Missing lines → `o` to open line below, `O` above
- Change operator `c` — delete target and enter insert mode in one step:
  - `cw` — change word (delete word, enter insert)
  - `cc` — change whole line
  - `C` — change to end of line
- `s` — substitute character (delete char + enter insert), `S` — substitute line
- Pop culture puzzles:
  - Gandalf: change "Grey" to "White" with `cw`
  - Watson: insert "Elem" at line start with `I`
  - D'oh: append "!!!" at line end with `A`
- NPC: *"Movement commands shape what exists. Insert mode creates what doesn't."*

**Map features:** Forge-themed area, mode indicator in status bar, warm glow on insert-mode zones, insert-mode text input interface.

---

#### Level 12 — "Inner and Outer"

| Field | Value |
|-------|-------|
| **New commands** | Text objects: `iw`/`aw`, `i"`/`a"`, `i'`/`a'`, `i(`/`a(`, `i{`/`a{`, `i[`/`a[`, `i<`/`a<`, `is`/`as`, `ip`/`ap`, `.` (repeat last change) |
| **Learning goal** | Text objects — the most powerful targeting in vim. Inner vs around. Repeat with dot. |
| **Par** | ~20 moves |
| **Keystroke limit** | Strict |

**Layout:** The **Core** — Vimoria's innermost source code. Walls display actual code (HTML, JavaScript, JSON). The terrain is structured code.

**Mechanics:**
- Text objects select structured regions:
  - `iw` = inner word (just the word), `aw` = a word (word + surrounding space)
  - `i"` = inner quotes (text between quotes), `a"` = a-quotes (including the quotes)
  - `i(` = inner parens, `i{` = inner braces, etc.
- Combined with operators: `ci"` (change inner quotes), `dap` (delete a paragraph), `yiw` (yank inner word)
- **Inner vs around** comparison puzzle: side-by-side, same text. `di"` leaves the quotes, `da"` removes them too.
- Code-editing puzzles:
  1. Fix HTML: `ci<` to change tag contents
  2. Replace function body: `ci{` to change brace contents
  3. Change quoted strings: `ci"` / `ci'`
  4. Rename variable: `ciw` + new name
- Collect `.` (repeat last change):
  - Search-and-replace pattern: `ciw` + new text + `Esc`, then `n` + `.` to repeat at each match
  - FizzBuzz puzzle: `cwBuzz<Esc>` then `.` at each location
- NPC: *"Everything in vim has structure — words, sentences, paragraphs, brackets. Learn to see the boundaries."*

**Map features:** Code-themed terrain (syntax-highlighted text as floor/walls), inner/outer comparison display, dot-repeat combo chain visualization.

---

#### Level 13 — "Bug Hunt"

| Field | Value |
|-------|-------|
| **New commands** | None new — applied mastery of all previous |
| **Learning goal** | Combining operators, motions, counts, and text objects under real-time pressure. |
| **Par** | N/A (survival scoring) |
| **Keystroke limit** | None (speed matters more) |

**Layout:** The **Bloat Nest** — a dark, organic-looking area. The Bloat's spawning ground.

**Mechanics:**
- **Moving enemies (bugs)** labeled with vim motions. Each bug displays a motion label (e.g., `w`, `3j`, `a"`, `gg`, `$`).
- To kill a bug, you must use a delete command that covers the bug's position with the matching motion:
  - Bug labeled `w` on same line ahead → `dw`
  - Bug labeled `j` on line below → `dj`
  - Bug labeled `gg` above → `dgg`
  - Bug labeled `a"` inside quotes → `da"`
- If a bug touches you, you lose a life (3 lives total, gain one back at each sub-area checkpoint)
- **Escalating waves:**
  1. Solo bugs with basic motion labels (`h`, `j`, `w`, `$`)
  2. Grouped bugs requiring counted operators (`d3w`, `2dd`)
  3. Bugs + corruption puzzles simultaneously (fix text while dodging)
  4. Fast bugs with text-object labels (`iw`, `a(`, `ip`)
- Terrain includes text, code blocks, and open areas — bugs use different terrain types
- NPC: *"The Bloat doesn't just corrupt text. It moves. It fights back."*

**Scoring:** `(lives_remaining * 1000) + (bugs_killed * 100) + max(0, (300 - seconds_elapsed) * 10)`

**Map features:** Dark organic terrain, moving bug sprites with motion labels, life counter, wave indicator, checkpoint markers.

---

#### Level 14 — "The Macro Forge"

| Field | Value |
|-------|-------|
| **New commands** | `q{reg}` (start/stop recording), `@{reg}` (play macro), `@@` (repeat last macro) |
| **Learning goal** | Automation — recording and replaying command sequences. |
| **Par** | ~15 keystrokes (macro-optimized) |
| **Keystroke limit** | Extremely strict |

**Layout:** The **Recursion Chamber** — a repeating-pattern area where the same corruption pattern appears N times.

**Mechanics:**
- `q{a-z}` — start recording into register. All keystrokes recorded until next `q`.
- `@{a-z}` — replay the macro stored in that register
- `@@` — repeat the last played macro
- Count + macro: `5@a` = play macro `a` five times
- Progression:
  1. Tutorial: a simple 3-line corruption pattern repeated 5 times. Fix one manually. Then learn `q`, record fixing one instance, `q` to stop. `4@a` to fix the remaining 4.
  2. "99 Bottles" puzzle: a repeated text pattern solvable with a single macro
  3. Multi-macro: record `@a` for one task, `@b` for another, chain them
  4. VimGolf-style challenge: extremely tight par that is only achievable using macros
- The keystroke limit counts recorded keystrokes only once (recording) plus the `@` replay commands — this is what makes macros so powerful
- NPC: *"The true Vimaster never repeats themselves. They teach vim to repeat for them."*

**Map features:** Repeating-pattern terrain, macro recording indicator (red dot when recording), register contents viewer, extreme keystroke counter.

---

#### Level 15 — "Purge the Bloat" (Boss Fight)

| Field | Value |
|-------|-------|
| **New commands** | `u` (undo), `Ctrl-R` (redo), `m{a-z}` (set mark), `` `{a-z} `` (jump to mark), `'{a-z}` (jump to mark line) |
| **Learning goal** | Full mastery — undo/redo, marks as bookmarks, and combining everything under pressure. |
| **Par** | N/A (boss fight) |
| **Keystroke limit** | Phase 3 only |

**Layout:** The **Bloat Core** — a massive multi-area final level. Three distinct phases.

**Mechanics:**

**Phase 1 — "The Gauntlet":**
- All commands are available. A multi-area maze/puzzle combining elements from every previous level.
- Must set marks (`ma`, `mb`) at key locations to return to them later
- Collect `u` and `Ctrl-R` keystones from a guarded chest
- Navigate using marks, search, word motions — the ultimate navigation test

**Phase 2 — "The Rewrite":**
- The Big Bloat appears — a massive corruption entity at the center of Vimoria
- Damage it by editing corrupted text scattered around the arena
- Each edit creates an "edit point" on the map
- `u` (undo) sends a lightning strike backward through edit history, damaging Big Bloat if it's near an edit point
- `Ctrl-R` (redo) sends lightning forward through edit history
- `99u` and `99Ctrl-R` deal massive damage (chain lightning through many edit points)
- Must position Big Bloat near edit points by using movement commands as bait — it follows you
- Dodge its attacks using `gg`, `G`, `0`, `$`, `{`, `}`

**Phase 3 — "The Final Edit":**
- Big Bloat is weakened but regenerating
- Keystroke limit activated — must defeat it efficiently
- Use macros, text objects, counts, and search to fix the remaining corruption in minimum keystrokes
- If you exceed the keystroke limit, Big Bloat regenerates health
- Victory: final `Ctrl-R` chain triggers cutscene — Vimoria is restored

**Easter eggs:**
- Hidden NPCs found via `/Uganda`, `/Bram`, `/Charity` (honoring Bram Moolenaar)
- `:help` displays a credits scroll

**Scoring:** `(lives_remaining * 2000) + max(0, (600 - seconds_elapsed) * 10) + max(0, (500 - total_keystrokes) * 5)`

**Map features:** Multi-phase arena, Big Bloat boss sprite, edit-point lightning visualization, mark indicators on map, health bar for boss, phase transition cutscenes.

---

## 4. Post-Game Content

### VimGolf Challenges
- **Format:** Before/after text transformations. Given start text and target, minimize keystrokes.
- **Source:** Procedurally generated or hand-crafted. Daily challenge rotation.
- **Scoring:** Keystroke count. Golf terminology (Eagle/Birdie/Par/Bogey/Double Bogey).
- **Leaderboard:** Local + optional online.

### Time Attack
- **Format:** 12 sequential targets on a text map. Navigate to each as fast as possible.
- **Scoring:** Time + keystroke efficiency composite. NPM (navigations per minute).
- **Variants:** Random target placement, increasing target count.

### Vimjail Escape
- **Format:** Restricted command set — only a few commands available. Find creative workarounds.
- **Inspiration:** CTF vimjail challenges (UIUCTF, Boston Key Party).
- **Examples:**
  - Only `h`, `j`, `f`, `d` available — navigate and edit a corrupted file
  - Only insert mode commands available — escape to normal mode using creative key combos
  - Escalating restrictions across 5 escape rooms

### Endless Horde
- **Format:** Infinite bug waves from Level 13's mechanics. Increasing speed and complexity.
- **Scoring:** Waves survived + total bugs killed.
- **Leaderboard:** Local + optional online.

---

## 5. Command Progression Summary

| Level | New Commands | Category |
|-------|-------------|----------|
| 1 | `h` `j` `k` `l` | Character movement |
| 2 | `w` `e` `b` | Word motions |
| 3 | `W` `E` `B` | WORD motions |
| 4 | `0` `^` `$` | Line positioning |
| 5 | `f` `F` `t` `T` `;` `,` | Inline search |
| 6 | `x` `r` `~` | Character editing |
| 7 | `d` `dw` `de` `db` `d$` `d0` `dd` `D` | Delete operator + composition |
| 8 | `1`-`9` (count prefix) | Numeric multipliers |
| 9 | `y` `yy` `yw` `p` `P` `"` | Yank/paste/registers |
| 10 | `/` `?` `n` `N` `*` `#` `%` | Search + bracket matching |
| 11 | `i` `I` `a` `A` `o` `O` `c` `cw` `cc` `C` `s` `S` `Esc` | Insert mode + change operator |
| 12 | `iw` `aw` `i"` `a"` `i(` `a(` `i{` `a{` `is` `as` `ip` `ap` `.` | Text objects + repeat |
| 13 | _(none — applied mastery)_ | Combat application |
| 14 | `q` `@` `@@` | Macros |
| 15 | `u` `Ctrl-R` `m` `` ` `` `'` | Undo/redo + marks |

**Total unique commands taught: ~75+**

---

## 6. Packaging

**Single-file HTML.** The entire game — HTML, CSS, JS, level data, pixel art — ships as one `.html` file. No build step, no dependencies, no server.

- All rendering is canvas-based (no external images or fonts required)
- CSS and JS inlined into the HTML file
- Level data defined as JS objects within the script
- Open directly in any browser (`file://` or hosted)
- Shareable as a single file (email, link, USB)
- Development uses separate files (`game/index.html`, `game/style.css`, `game/game.js`); a build script concatenates them into `vim-game.html` for distribution
- Target size: under 500KB (pure code, no assets)

---

## 7. Technical Considerations

### Game Engine Requirements
- The current game.js must be extended to support:
  - Text-as-terrain rendering (words as walkable tiles over void)
  - Multiple tile types (grass, stone, void, corruption, bush, portal, NPC, keystone pedestal)
  - Command input system beyond just h/j/k/l (multi-key sequences: `dw`, `f{char}`, `"ayw`, etc.)
  - Insert mode with text input
  - Keystroke counter and limit enforcement
  - Par/star scoring system
  - Corruption types with visual distinction
  - Moving enemies with collision detection
  - Level data format supporting all the above
  - Timer system for timed sections
  - Register system (named, numbered, unnamed)
  - Search with highlight overlay
  - Macro recording and playback
  - Undo/redo stack
  - Mark system

### Level Data Format
Each level needs:
- Map grid (tile types)
- Text content (for text-as-terrain and corruption)
- Keystone placements
- NPC placements + dialogue
- Coin/collectible placements
- Enemy definitions (position, motion label, movement pattern)
- Par value
- Keystroke limit (if any)
- Timer (if any)
- Win conditions

### Agent Compatibility
- All game state must remain extractable via DOM text elements (for the AI agent)
- New commands must be callable via `window.VimGame.movePlayer()` or equivalent
- Screen hashing must still work for loop detection
