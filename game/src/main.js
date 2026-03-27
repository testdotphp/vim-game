var VG = window.VG || {};
(function(ns) {
    "use strict";

    function init() {
        console.log("VimGame engine initialized");
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", init);
    } else {
        init();
    }

    window.VimGame = {
        getState: function() { return {}; }
    };

})(VG);
