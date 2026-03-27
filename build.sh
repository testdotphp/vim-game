#!/usr/bin/env bash
# build.sh - concatenate game/src/ into a single vim-game.html
set -euo pipefail

OUT="vim-game.html"
CSS=$(cat game/style.css)
JS=""
for f in game/src/config.js \
         game/src/text-buffer.js \
         game/src/input.js \
         game/src/world.js \
         game/src/renderer.js \
         game/src/ui.js \
         game/src/levels.js \
         game/src/main.js; do
    JS+="$(cat "$f")"$'\n'
done

cat > "$OUT" <<HTMLSTART
<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>VIM GAME - The Buffer Wars</title>
<style>
${CSS}
</style>
</head>
<body>
<h1>VIM GAME</h1>
<p class="subtitle">The Buffer Wars</p>
<div id="game-area">
<canvas id="game-canvas" width="640" height="480"></canvas>
<div id="inventory-bar"></div>
<div id="vim-statusbar">
<div id="status-row-1">
<span id="mode-indicator">-- NORMAL --</span>
<span id="status-line">Level 1 | Steps: 0</span>
</div>
<div id="status-row-2">
<span id="message"></span>
<span id="input-display"></span>
<span id="file-info">[1,1]</span>
</div>
</div>
</div>
<div id="key-hints"></div>
<div id="status" aria-hidden="true"></div>
<div id="map" aria-hidden="true"></div>
<div id="map-text" aria-hidden="true"></div>
<div id="dialogue-overlay" style="display:none">
<div id="dialogue-box">
<div id="dialogue-speaker"></div>
<div id="dialogue-text"></div>
<div id="dialogue-hint">Press any key to continue</div>
</div>
</div>
<script>
(function(){
"use strict";
${JS}
})();
</script>
</body>
</html>
HTMLSTART

echo "Built $OUT ($(wc -c < "$OUT") bytes)"
