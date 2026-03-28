var VG = window.VG = window.VG || {};
(function(ns) {
    "use strict";

    var world, renderer, ui, input;
    var animTimer = null;

    function init() {
        var canvas = document.getElementById("game-canvas");
        if (!canvas) return;

        world = new ns.World();
        renderer = new ns.Renderer(canvas);
        ui = new ns.UI();
        ui.init();

        function afterCommand() {
            renderer.render(world);
            ui.update(world);
            if (world.won && world.levelIndex < ns.LEVELS.length - 1) {
                setTimeout(function() {
                    world.loadLevel(world.levelIndex + 1, ns.LEVELS);
                    var level = ns.LEVELS[world.levelIndex];
                    if (level && level.startRow !== undefined) {
                        world.buffer.setCursor(level.startRow, level.startCol || 0);
                    }
                    renderer.render(world);
                    ui.update(world);
                }, 800);
            }
        }

        input = new ns.InputHandler({
            onCommand: function(cmd, arg) {
                if (world.dialogue) {
                    world.dismissDialogue();
                    ui.update(world);
                    return;
                }
                world.execCommand(cmd, arg);
                afterCommand();
            },
            isUnlocked: function(cmd) {
                return world.isCommandUnlocked(cmd);
            },
            onPendingChange: function(pending) {
                ui.showPending(pending);
            },
            getMode: function() {
                return world.buffer ? world.buffer.mode : "normal";
            },
            onInsertChar: function(ch) {
                if (world.buffer) {
                    world.buffer.insertChar(ch);
                    world.steps++;
                    renderer.render(world);
                    ui.update(world);
                }
            },
            onInsertBackspace: function() {
                if (world.buffer) {
                    world.buffer.deleteCharBack();
                    renderer.render(world);
                    ui.update(world);
                }
            },
            onInsertNewline: function() {
                if (world.buffer) {
                    world.buffer.insertNewline();
                    renderer.render(world);
                    ui.update(world);
                }
            }
        });

        world.loadLevel(0, ns.LEVELS);
        var firstLevel = ns.LEVELS[0];
        if (firstLevel && firstLevel.startRow !== undefined) {
            world.buffer.setCursor(firstLevel.startRow, firstLevel.startCol || 0);
        }

        renderer.render(world);
        ui.update(world);

        document.addEventListener("keydown", function(e) {
            var key = e.key;
            if (key.length === 1) {
                e.preventDefault();
                input.handleKey(key);
            } else if (key === "Escape") {
                e.preventDefault();
                if (world.dialogue) {
                    world.dismissDialogue();
                    ui.update(world);
                } else {
                    input.handleKey("Escape");
                }
            } else if (key === "Backspace") {
                e.preventDefault();
                input.handleKey("Backspace");
            } else if (key === "Enter") {
                e.preventDefault();
                input.handleKey("Enter");
            } else if (key === "r" && e.ctrlKey) {
                e.preventDefault();
                if (world.dialogue) return;
                world.execCommand("ctrl-r", null);
                renderer.render(world);
                ui.update(world);
            }
        });

        animTimer = setInterval(function() {
            renderer.tick();
            renderer.render(world);
        }, ns.ANIM_FRAME_MS);
    }

    window.VimGame = {
        getState: function() { return world ? world.getState() : {}; },
        execCommand: function(cmd, arg) {
            if (!world) return false;
            var result = world.execCommand(cmd, arg);
            renderer.render(world);
            ui.update(world);
            return result.moved;
        },
        reset: function(levelIndex) {
            if (!world) return;
            world.steps = 0;
            world.loadLevel(levelIndex || 0, ns.LEVELS);
            var level = ns.LEVELS[levelIndex || 0];
            if (level && level.startRow !== undefined) {
                world.buffer.setCursor(level.startRow, level.startCol || 0);
            }
            renderer.render(world);
            ui.update(world);
        }
    };

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", init);
    } else {
        init();
    }
})(VG);
