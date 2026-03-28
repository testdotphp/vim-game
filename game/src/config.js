var VG = window.VG = window.VG || {};
(function(ns) {
    "use strict";

    ns.TILE_SIZE = 32;
    ns.ANIM_FRAME_MS = 150;
    ns.FONT = "bold 16px monospace";
    ns.CHAR_WIDTH = 16;
    ns.LINE_HEIGHT = 32;

    ns.COLORS = {
        grass:      "#5b8c3e",
        grassAlt:   "#528236",
        grassLight: "#6b9c4e",
        wall:       "#5a5a6e",
        wallLight:  "#7a7a8e",
        wallDark:   "#3a3a4e",
        wallLine:   "#4a4a5e",
        void:       "#111122",
        voidGrid:   "#1a1a33",
        textBg:     "#2a2a3e",
        textChar:   "#c8c8d8",
        textCharHl: "#ffd700",
        player:     "#f0c040",
        playerBody: "#e8a020",
        playerSkin: "#fdd",
        playerEye:  "#222",
        coin:       "#ffd700",
        coinShine:  "#fff8b0",
        coinShadow: "#cc9900",
        keystone:   "#44ddff",
        keystoneGlow: "#88eeff",
        portal:     "#4488ff",
        portalGlow: "#88bbff",
        portalDark: "#2255aa",
        npc:        "#cc88ff",
        npcSkin:    "#ffe0c0",
        bush:       "#3a6e2a",
        bushLight:  "#4a8e3a",
        statusBg:   "#1a1a2e",
        statusText: "#88cc66",
        modeText:   "#f0c040",
        msgWarn:    "#e94560",
        msgGood:    "#00ff88",
        invBg:      "#1a1a2e",
        invBorder:  "#3a3a5e",
        invKey:     "#88cc66",
        starGold:   "#ffd700",
        starEmpty:  "#333355"
    };

    ns.TILE = {
        VOID:      0,
        FLOOR:     1,
        WALL:      2,
        TEXT:      3,
        TEXT_VOID: 4,
        BUSH:      5,
        PORTAL:    6
    };

})(VG);
