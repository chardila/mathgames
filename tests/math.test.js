// Lightweight, dependency-free unit tests for the math engine.
// Run with: node tests/math.test.js  (or: npm test)
//
// These tests guarantee that generated tasks always stay within the ranges
// requested by the curriculum, and that the validation helper agrees.
"use strict";

var app = require("../app.js");

var failures = 0;
var checks = 0;

function assert(condition, message) {
  checks++;
  if (!condition) {
    failures++;
    console.error("  \u2717 " + message);
  }
}

function section(name) {
  console.log("\n" + name);
}

var ITERATIONS = 4000;
var levels = [1, 2, 3, 4, 5];

section("Addition stays within range (0..100, sum <= 100, 2 or 3 numbers)");
levels.forEach(function (level) {
  for (var i = 0; i < ITERATIONS; i++) {
    var task = app.generateAddition(level);
    var okCount = task.operands.length === 2 || task.operands.length === 3;
    var okOperands = task.operands.every(function (n) {
      return Number.isInteger(n) && n >= 0 && n <= 100;
    });
    var sum = task.operands.reduce(function (s, n) {
      return s + n;
    }, 0);
    assert(okCount, "addition has 2 or 3 operands");
    assert(okOperands, "addition operands within 0..100");
    assert(sum === task.answer, "addition answer equals sum");
    assert(sum >= 0 && sum <= 100, "addition sum within 0..100");
    assert(app.validateTask(task), "addition passes validateTask");
  }
});

section("Subtraction stays within range (0..100, never negative)");
levels.forEach(function (level) {
  for (var i = 0; i < ITERATIONS; i++) {
    var task = app.generateSubtraction(level);
    var a = task.operands[0];
    var b = task.operands[1];
    assert(a >= 0 && a <= 100, "subtraction minuend within 0..100");
    assert(b >= 0 && b <= 100, "subtraction subtrahend within 0..100");
    assert(task.answer >= 0, "subtraction result is never negative");
    assert(a - b === task.answer, "subtraction answer is correct");
    assert(app.validateTask(task), "subtraction passes validateTask");
  }
});

section("Multiplication stays within range (1..10 x 1..10)");
levels.forEach(function (level) {
  for (var i = 0; i < ITERATIONS; i++) {
    var task = app.generateMultiplication(level);
    var f1 = task.operands[0];
    var f2 = task.operands[1];
    assert(f1 >= 1 && f1 <= 10, "first factor within 1..10");
    assert(f2 >= 1 && f2 <= 10, "second factor within 1..10");
    assert(f1 * f2 === task.answer, "multiplication answer is correct");
    assert(app.validateTask(task), "multiplication passes validateTask");
  }
});

section("Mixed mode always produces a valid task");
for (var i = 0; i < ITERATIONS; i++) {
  var task = app.generateTask("mix", 3);
  assert(app.validateTask(task), "mixed task passes validateTask");
}

section("validateTask rejects out-of-range tasks");
assert(
  !app.validateTask({ type: "sub", operands: [3, 5], answer: -2 }),
  "rejects negative subtraction",
);
assert(
  !app.validateTask({ type: "add", operands: [80, 40], answer: 120 }),
  "rejects addition sum over 100",
);
assert(
  !app.validateTask({ type: "mul", operands: [12, 3], answer: 36 }),
  "rejects factor over 10",
);

section("i18n integrity");
assert(app.LANGUAGES[0].code === "es", "Spanish is the first language");
assert(app.LANGUAGES.length === 2, "Only Spanish and English are offered");
Object.keys(app.I18N.en).forEach(function (key) {
  assert(typeof app.I18N.es[key] === "string", "Spanish has key: " + key);
});
Object.keys(app.I18N.es).forEach(function (key) {
  assert(typeof app.I18N.en[key] === "string", "English has key: " + key);
});

section("generateChoices: count, uniqueness, includes answer, non-negative");
levels.forEach(function (level) {
  var count = app.choiceCountForLevel(level);
  for (var i = 0; i < ITERATIONS; i++) {
    var task = app.generateTask("mix", level);
    var choices = app.generateChoices(task, count);
    assert(choices.length === count, "choices length equals requested count");
    assert(
      choices.indexOf(task.answer) !== -1,
      "choices always include the correct answer",
    );
    var unique = {};
    var allUnique = true;
    var allValid = true;
    choices.forEach(function (c) {
      if (unique[c]) allUnique = false;
      unique[c] = true;
      if (!app.validateAnswer(task, c)) allValid = false;
    });
    assert(allUnique, "choices are all unique");
    assert(allValid, "choices are non-negative integers");
  }
});

section("choiceCountForLevel stays within 4..8");
[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].forEach(function (level) {
  var count = app.choiceCountForLevel(level);
  assert(
    count >= 4 && count <= 8,
    "choice count within 4..8 for level " + level,
  );
  assert(Number.isInteger(count), "choice count is an integer");
});

section("computeTimeBudget: clamped 6..40, faster kids get less time");
levels.forEach(function (level) {
  var slow = app.computeTimeBudget(20000, level);
  var fast = app.computeTimeBudget(2000, level);
  var seed = app.computeTimeBudget(0, level);
  assert(slow >= 6 && slow <= 40, "slow budget within 6..40");
  assert(fast >= 6 && fast <= 40, "fast budget within 6..40");
  assert(seed >= 6 && seed <= 40, "seed budget within 6..40");
  assert(fast <= slow, "faster average yields less or equal time");
  assert(Number.isInteger(slow), "budget is an integer");
});

section("timeWarningAt: 5 s, or half of a short budget (H-38)");
assert(app.timeWarningAt(40) === 5, "a long budget warns at 5 s");
assert(app.timeWarningAt(10) === 5, "10 s warns at 5 s");
assert(app.timeWarningAt(6) === 3, "6 s warns at 3 s");
assert(app.timeWarningAt(5) === 3, "5 s warns at 3 s");
assert(app.timeWarningAt(4) === 2, "4 s warns at 2 s");
assert(app.timeWarningAt(1) === 1, "1 s warns at 1 s");
for (var b = 1; b <= 40; b++) {
  var at = app.timeWarningAt(b);
  assert(at >= 1 && at <= 5 && at <= b, "warning inside the budget " + b);
}

section("updateAvgMs: EMA seeds, clamps samples, moves toward new value");
assert(app.updateAvgMs(0, 5000) === 5000, "first sample seeds the average");
var moved = app.updateAvgMs(4000, 9000);
assert(moved > 4000 && moved < 9000, "average moves toward the new sample");
assert(
  app.updateAvgMs(1000, 999999) <= 60000,
  "huge samples are clamped to 60000",
);
assert(app.updateAvgMs(1000, 1) >= 600, "tiny samples are clamped to 600");
assert(Number.isInteger(moved), "average is an integer");

// ---- badges by kind of round (H-15) ----
{
  var rich = { treasures: 5, coins: 100, blitzWins: 10 };
  var great = { bestStreak: 10, firstTry: 25, total: 25, combo: 4 };
  var sorted = function (list) {
    return list.slice().sort().join();
  };
  assert(
    sorted(app.earnedBadges("classic", rich, great)) ===
      sorted([
        "first_treasure",
        "streak5",
        "streak10",
        "coins100",
        "perfect",
        "explorer",
        "speedy",
        "combo_master",
      ]),
    "classic round earns all eight badges",
  );
  assert(
    sorted(app.earnedBadges("tables", rich, great)) ===
      sorted(["first_treasure", "coins100", "explorer"]),
    "tables round earns only progress badges",
  );
  var none = { treasures: 0, coins: 0, blitzWins: 0 };
  var plain = { bestStreak: 0, firstTry: 3, total: 10, combo: 1 };
  assert(
    app.earnedBadges("classic", none, plain).length === 0 &&
      app.earnedBadges("tables", none, plain).length === 0,
    "nothing earned without progress",
  );
  assert(
    app
      .earnedBadges("tables", none, { firstTry: 10, total: 10 })
      .indexOf("perfect") === -1,
    "perfect is not earned in tables",
  );
}

// ---- treasure count ignores orphan ids (H-17) ----
{
  var ids = app.TREASURES.map(function (x) {
    return x.id;
  });
  assert(
    app.countTreasures([ids[0], ids[0], ids[7], "ghost"]) === 2,
    "duplicates and unknown ids are not counted",
  );
  assert(app.countTreasures(["ghost"]) === 0, "only orphans count as 0");
  assert(
    app.countTreasures([]) === 0 &&
      app.countTreasures(undefined) === 0 &&
      app.countTreasures(null) === 0 &&
      app.countTreasures({ length: 3 }) === 0,
    "no collection counts as 0",
  );
  assert(
    app.countTreasures(ids) === app.TREASURES.length,
    "the full collection counts every treasure",
  );
}

section("Journey stops group stations into at most 10 milestones");
assert(app.JOURNEY_MAX_STOPS === 10, "journey has at most 10 stops");
assert(app.journeyStops(25) === 10, "25 stations -> 10 stops");
assert(app.journeyStops(10) === 10, "10 stations -> 10 stops");
assert(app.journeyStops(5) === 5, "5 stations -> 5 stops");
assert(app.journeyStops(1) === 1, "1 station -> 1 stop");
assert(app.journeyStops(0) === 1, "0 stations -> at least 1 stop");
assert(app.journeyStopFor(0, 25) === 0, "first station is stop 0");
assert(app.journeyStopFor(23, 25) === 8, "station 23 of 25 is stop 8");
assert(app.journeyStopFor(24, 25) === 9, "last station is the last stop");
// A one-station round (H-44): a single milestone, the chest, from the start.
assert(app.journeyStopFor(0, 1) === 0, "one station: stop 0");
assert(app.journeyStopFor(3, 1) === 0, "one station: never past stop 0");
assert(app.journeyStopFor(-1, 1) === 0, "one station: never before stop 0");
(function () {
  var prev = -1;
  var reachedNine = [];
  for (var i = 0; i < 25; i++) {
    var s = app.journeyStopFor(i, 25);
    assert(s >= prev, "journey stops never decrease (" + i + ")");
    if (s === 9) reachedNine.push(i);
    prev = s;
  }
  assert(
    reachedNine.length === 1 && reachedNine[0] === 24,
    "only the last of 25 stations reaches stop 9",
  );
  for (var j = 0; j < 5; j++) {
    assert(app.journeyStopFor(j, 5) === j, "5 stations map to identity");
  }
})();
assert(app.journeyStopFor(0, 1) === 0, "single station is stop 0");
assert(app.journeyStopFor(-3, 25) === 0, "negative index clamps to 0");
assert(app.journeyStopFor(99, 25) === 9, "large index clamps to last stop");
assert(app.journeyStopFor(0, 0) === 0, "total below 1 counts as 1");

// Journey fraction: where the pin and the trail are along the path (H-48).
assert(app.journeyFraction(0, 25) === 0, "fraction: first station is 0");
assert(app.journeyFraction(12, 25) === 0.5, "fraction: middle of 25 is 0.5");
assert(app.journeyFraction(24, 25) === 1, "fraction: last station is 1");
assert(app.journeyFraction(0, 1) === 0, "fraction: one station is 0");
assert(app.journeyFraction(5, 1) === 0, "fraction: one station never moves");
assert(app.journeyFraction(0, 0) === 0, "fraction: total below 1 counts as 1");
assert(
  app.journeyFraction(-4, 25) === 0,
  "fraction: negative index clamps to 0",
);
assert(app.journeyFraction(99, 25) === 1, "fraction: large index clamps to 1");
assert(app.journeyFraction(NaN, 25) === 0, "fraction: NaN index is 0");
assert(
  app.journeyFraction(3, 10) === 3 / 9,
  "fraction: 10 stations are 1/9 apart",
);
for (var jf = 1; jf < 25; jf++) {
  assert(
    app.journeyFraction(jf, 25) > app.journeyFraction(jf - 1, 25),
    "fraction: every answer of 25 moves forward (" + jf + ")",
  );
}
for (var jg = 0; jg < 10; jg++) {
  assert(
    Math.abs(app.journeyFraction(jg, 10) - jg / 9) < 1e-12,
    "fraction: with 10 stations every station is a stop (" + jg + ")",
  );
}

console.log("\n" + (checks - failures) + "/" + checks + " checks passed.");
if (failures > 0) {
  console.error(failures + " check(s) failed.");
  process.exit(1);
}
console.log("All tests passed. \u2705");
