/*
 * Tablas del Tesoro - mascots.js
 * The mascot that cheers the player on: which animal, which face for each
 * event, and where that face sits on its sprite sheet. Pure: no DOM, no storage.
 * Each sheet is mascots/<id>.webp, 5 columns x 2 rows, one cell per reaction.
 */
"use strict";

var MascotKit = (function () {
  var MASCOTS = [
    { id: "fox", es: "Zorro", en: "Fox" },
    { id: "cat", es: "Gato", en: "Cat" },
    { id: "bunny", es: "Conejo", en: "Bunny" },
    { id: "panda", es: "Panda", en: "Panda" },
    { id: "penguin", es: "Ping\u00fcino", en: "Penguin" },
    { id: "otter", es: "Nutria", en: "Otter" },
    { id: "dino", es: "Dino", en: "Dino" },
    { id: "frog", es: "Rana", en: "Frog" },
    { id: "bear", es: "Oso", en: "Bear" },
    { id: "deer", es: "Ciervo", en: "Deer" },
    { id: "hamster", es: "H\u00e1mster", en: "Hamster" },
    { id: "hedgehog", es: "Erizo", en: "Hedgehog" },
    { id: "koala", es: "Koala", en: "Koala" },
    { id: "mouse", es: "Rat\u00f3n", en: "Mouse" },
    { id: "owl", es: "B\u00faho", en: "Owl" },
    { id: "pug", es: "Pug", en: "Pug" },
    { id: "raccoon", es: "Mapache", en: "Raccoon" },
    { id: "redpanda", es: "Panda rojo", en: "Red panda" },
    { id: "sheep", es: "Oveja", en: "Sheep" },
    { id: "sloth", es: "Perezoso", en: "Sloth" },
    { id: "tiger", es: "Tigre", en: "Tiger" },
  ];
  var DEFAULT_MASCOT = "fox";

  // Cell order on every sheet. "special" is a wink or star eyes, depending on
  // the character, so it is only used for "magic" moments.
  var REACTIONS = [
    "neutral",
    "blink",
    "heart",
    "sparkle",
    "surprised",
    "special",
    "bashful",
    "sleepy",
    "dizzy",
    "delighted",
  ];
  var COLUMNS = 5;
  var ROWS = 2;
  var EVENTS = ["correct", "milestone", "wrong", "timeout", "help", "poke"];

  var REACTION_MS = 1200;
  var DIZZY_AFTER = 4;
  var DIZZY_WINDOW_MS = 1600;

  function normalizeMascot(id) {
    var found = MASCOTS.filter(function (m) {
      return m.id === id;
    })[0];
    return found ? found.id : DEFAULT_MASCOT;
  }

  function counter(n) {
    return typeof n === "number" && isFinite(n) && n >= 0 && n % 1 === 0
      ? n
      : 0;
  }

  function reactionFor(event, n) {
    var i = counter(n);
    switch (event) {
      case "correct":
        return ["heart", "sparkle", "delighted"][i % 3];
      case "milestone":
        return "delighted";
      case "wrong":
        return ["surprised", "bashful"][i % 2];
      case "timeout":
        return "sleepy";
      case "help":
        return "special";
      case "poke":
        // n is the poke count (1 for the first poke of a series).
        return i >= DIZZY_AFTER
          ? "dizzy"
          : ["blink", "heart", "sparkle"][Math.max(0, i - 1) % 3];
      default:
        return "neutral";
    }
  }

  // Counts pokes that follow each other quickly; a slow one starts over.
  function nextPoke(prev, now) {
    var quick = prev && now - prev.at < DIZZY_WINDOW_MS;
    return { count: quick ? prev.count + 1 : 1, at: now };
  }

  function cellPosition(reaction) {
    var index = Math.max(0, REACTIONS.indexOf(reaction));
    var col = index % COLUMNS;
    var row = Math.floor(index / COLUMNS);
    return (col * 100) / (COLUMNS - 1) + "% " + (row * 100) / (ROWS - 1) + "%";
  }

  function sheetUrl(id) {
    return "mascots/" + normalizeMascot(id) + ".webp";
  }

  // Looking at the cursor (desktop only): mascots/<id>-look.webp is a 3x3 sheet
  // of head directions, in this order.
  var LOOKS = [
    "up-left",
    "up",
    "up-right",
    "left",
    "center",
    "right",
    "down-left",
    "down",
    "down-right",
  ];
  // Clockwise from the right, matching atan2 with y pointing down.
  var CLOCKWISE = [
    "right",
    "down-right",
    "down",
    "down-left",
    "left",
    "up-left",
    "up",
    "up-right",
  ];
  var SECTOR = (Math.PI * 2) / CLOCKWISE.length;
  var HYSTERESIS = 0.12;
  var DEAD_ZONE_PX = 70;

  function wrapAngle(angle) {
    return Math.atan2(Math.sin(angle), Math.cos(angle));
  }

  // Where to look, given the cursor's offset (dx, dy) from the mascot's
  // centre. Near the centre it looks ahead; near the edge of the current
  // sector it keeps looking the same way so the head does not flicker.
  function directionFor(dx, dy, prev) {
    if (Math.hypot(dx, dy) < DEAD_ZONE_PX) return "center";
    var angle = Math.atan2(dy, dx);
    var current = CLOCKWISE.indexOf(prev);
    if (
      current !== -1 &&
      Math.abs(wrapAngle(angle - current * SECTOR)) < SECTOR / 2 + HYSTERESIS
    ) {
      return prev;
    }
    var sector =
      (Math.round(angle / SECTOR) + CLOCKWISE.length) % CLOCKWISE.length;
    return CLOCKWISE[sector];
  }

  function lookPosition(direction) {
    var index = LOOKS.indexOf(direction);
    if (index === -1) index = LOOKS.indexOf("center");
    return (index % 3) * 50 + "% " + Math.floor(index / 3) * 50 + "%";
  }

  function lookUrl(id) {
    return "mascots/" + normalizeMascot(id) + "-look.webp";
  }

  return {
    MASCOTS: MASCOTS,
    DEFAULT_MASCOT: DEFAULT_MASCOT,
    REACTIONS: REACTIONS,
    EVENTS: EVENTS,
    REACTION_MS: REACTION_MS,
    DIZZY_AFTER: DIZZY_AFTER,
    DIZZY_WINDOW_MS: DIZZY_WINDOW_MS,
    normalizeMascot: normalizeMascot,
    reactionFor: reactionFor,
    nextPoke: nextPoke,
    cellPosition: cellPosition,
    sheetUrl: sheetUrl,
    directionFor: directionFor,
    lookPosition: lookPosition,
    lookUrl: lookUrl,
  };
})();

if (typeof module !== "undefined" && module.exports) {
  module.exports = MascotKit;
}
