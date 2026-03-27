var VG = window.VG || {};
(function(ns) {
    "use strict";

    // World stub - full implementation in Task 7
    function World() {
        this.buffer = null;
        this.levelIndex = 0;
        this.levelData = null;
        this.entities = [];
        this.coins = new Set();
        this.keystones = new Set();
        this.collectedKeys = [];
        this.inventory = {};
        this.coinsCollected = 0;
        this.totalCoins = 0;
        this.steps = 0;
        this.par = 0;
        this.keystrokeLimit = 0;
        this.sectionSteps = 0;
        this.won = false;
        this.message = "";
        this.messageType = "info";
        this.dialogue = null;
        this.stars = 0;
    }

    ns.World = World;

})(VG);
