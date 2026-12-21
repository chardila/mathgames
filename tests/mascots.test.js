"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const M = require("../mascots.js");
let checks = 0;
function check(value, message) {
  assert.ok(value, message);
  checks++;
}

const IDS = [
  "fox",
  "cat",
  "bunny",
  "panda",
  "penguin",
  "otter",
  "dino",
  "frog",
  "bear",
  "deer",
  "hamster",
  "hedgehog",
  "koala",
  "mouse",
  "owl",
  "pug",
  "raccoon",
  "redpanda",
  "sheep",
  "sloth",
  "tiger",
];
check(
  JSON.stringify(M.MASCOTS.map((m) => m.id)) === JSON.stringify(IDS) &&
    M.DEFAULT_MASCOT === "fox" &&
    M.MASCOTS.every((m) => m.es && m.en),
  "21 mascots, unique ids, default is the first",
);

check(
  IDS.every((id) => {
    const file = path.join(__dirname, "..", "mascots", id + ".webp");
    if (!fs.existsSync(file)) return false;
    const data = fs.readFileSync(file);
    return (
      data.subarray(0, 4).toString() === "RIFF" &&
      data.subarray(8, 12).toString() === "WEBP" &&
      data.length < 120 * 1024
    );
  }),
  "each mascot has its sheet",
);

check(
  M.normalizeMascot("cat") === "cat" &&
    ["dragon", "", null, undefined, 5, {}].every(
      (v) => M.normalizeMascot(v) === "fox",
    ),
  "normalizeMascot",
);

check(
  JSON.stringify(M.REACTIONS) ===
    JSON.stringify([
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
    ]),
  "REACTIONS order",
);

check(
  M.EVENTS.every((event) =>
    [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, -1, 1.5, NaN].every(
      (n) => M.REACTIONS.indexOf(M.reactionFor(event, n)) !== -1,
    ),
  ) && M.reactionFor("nope", 0) === "neutral",
  "every event gives a known reaction",
);

check(
  [0, 1, 2, 3].map((n) => M.reactionFor("correct", n)).join() ===
    "heart,sparkle,delighted,heart" &&
    [0, 1, 2].map((n) => M.reactionFor("wrong", n)).join() ===
      "surprised,bashful,surprised" &&
    M.reactionFor("help", 0) === "special" &&
    M.reactionFor("timeout", 0) === "sleepy" &&
    M.reactionFor("milestone", 0) === "delighted" &&
    M.reactionFor("start", 0) === "neutral" &&
    !M.EVENTS.includes("start"),
  "correct and wrong cycle",
);

let poke = M.nextPoke(null, 5);
check(poke.count === 1, "first poke counts 1");
poke = M.nextPoke(null, 0);
[400, 800, 1200].forEach((now, i) => {
  poke = M.nextPoke(poke, now);
  check(poke.count === i + 2, "poke " + (i + 2));
});
check(
  M.reactionFor("poke", 4) === "dizzy" && M.reactionFor("poke", 3) !== "dizzy",
  "poke dizzy after 4 quick pokes",
);
check(M.nextPoke(poke, 1200 + 1600).count === 1, "slow poke starts over");
check(
  [1, 2, 3, 4].map((n) => M.reactionFor("poke", n)).join() ===
    "blink,heart,sparkle,dizzy" &&
    M.reactionFor("poke", M.nextPoke(null, 9000).count) === "blink",
  "a single poke starts the cycle at blink",
);

check(
  M.cellPosition("neutral") === "0% 0%" &&
    M.cellPosition("blink") === "25% 0%" &&
    M.cellPosition("special") === "0% 100%" &&
    M.cellPosition("delighted") === "100% 100%" &&
    M.cellPosition("nope") === "0% 0%",
  "cellPosition",
);

check(
  M.sheetUrl("panda") === "mascots/panda.webp" &&
    M.sheetUrl("x") === "mascots/fox.webp",
  "sheetUrl",
);

check(
  IDS.every((id) => {
    const file = path.join(__dirname, "..", "mascots", id + "-look.webp");
    if (!fs.existsSync(file)) return false;
    const data = fs.readFileSync(file);
    return (
      data.subarray(0, 4).toString() === "RIFF" &&
      data.subarray(8, 12).toString() === "WEBP" &&
      data.length < 120 * 1024
    );
  }),
  "each mascot has its look sheet",
);

// Looking at the cursor: 8 sectors, a dead zone and some hysteresis.
const at = (deg, r = 100) => [
  r * Math.cos((deg * Math.PI) / 180),
  r * Math.sin((deg * Math.PI) / 180),
];
check(
  [
    [0, "right"],
    [45, "down-right"],
    [90, "down"],
    [135, "down-left"],
    [180, "left"],
    [-135, "up-left"],
    [-90, "up"],
    [-45, "up-right"],
  ].every(([deg, name]) => M.directionFor(...at(deg), "center") === name),
  "directionFor: the 8 sectors (y grows downwards)",
);
check(
  M.directionFor(0, 0, "right") === "center" &&
    M.directionFor(...at(0, 69), "left") === "center" &&
    M.directionFor(...at(0, 71), "center") === "right",
  "directionFor: dead zone of 70 px",
);
check(
  M.directionFor(...at(25), "right") === "right" &&
    M.directionFor(...at(25), "center") === "down-right" &&
    M.directionFor(...at(35), "right") === "down-right",
  "directionFor: hysteresis keeps the current sector near its edge",
);
check(
  M.directionFor(100, 0) === "right",
  "directionFor without a previous one",
);

check(
  M.lookPosition("up-left") === "0% 0%" &&
    M.lookPosition("center") === "50% 50%" &&
    M.lookPosition("right") === "100% 50%" &&
    M.lookPosition("down-right") === "100% 100%" &&
    M.lookPosition("nope") === "50% 50%",
  "lookPosition",
);
check(
  M.lookUrl("panda") === "mascots/panda-look.webp" &&
    M.lookUrl("x") === "mascots/fox-look.webp",
  "lookUrl",
);

console.log("mascots.test.js: " + checks + " checks passed");
