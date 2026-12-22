/*
 * Tablas del Tesoro - logic.js
 * Pure game logic: generators, validation, adaptive level, profiles and
 * storage planning, backups, and the catalogs (treasures, shop, melodies,
 * badges). No DOM and no storage access, so Node tests run it directly.
 * Loaded by index.html after tables.js and mascots.js, and before app.js.
 */
"use strict";

var GameLogic = (function () {
  // Tables-mode learning engine (loaded by index.html in the browser).
  var Tables =
    typeof TablesEngine !== "undefined"
      ? TablesEngine
      : typeof require === "function"
        ? require("./tables.js")
        : null;

  // Mascot ids (loaded by index.html in the browser).
  var Mascots =
    typeof MascotKit !== "undefined"
      ? MascotKit
      : typeof require === "function"
        ? require("./mascots.js")
        : null;

  // Without mascots.js the app shows its load error (app.js); logic.js must
  // still load, so these two fall back to the fox.
  var DEFAULT_MASCOT = Mascots ? Mascots.DEFAULT_MASCOT : "fox";
  function normalizeMascot(id) {
    return Mascots ? Mascots.normalizeMascot(id) : DEFAULT_MASCOT;
  }

  // Inclusive random integer in [min, max].
  function randInt(min, max) {
    min = Math.ceil(min);
    max = Math.floor(max);
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }

  function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
  }

  // Difficulty levels run from 1 (easiest) to 5 (hardest).
  var MIN_LEVEL = 1;
  var MAX_LEVEL = 5;
  var START_LEVEL = 1.5;

  // The journey path never draws more than this many stops (landmarks); the
  // pin and the trail advance continuously between them (journeyFraction).
  var JOURNEY_MAX_STOPS = 10;

  function journeyStops(total) {
    var n = Math.floor(Number(total));
    if (!isFinite(n) || n < 1) n = 1;
    return Math.min(n, JOURNEY_MAX_STOPS);
  }

  // How far along the path a station is, from 0 (first) to 1 (the chest, on
  // the last station). Continuous: every station moves the pin forward.
  function journeyFraction(index, total) {
    var n = Math.floor(Number(total));
    if (!isFinite(n) || n < 1) n = 1;
    var i = Number(index);
    if (!isFinite(i) || n <= 1) return 0;
    return clamp(i / (n - 1), 0, 1);
  }

  // The last stop already reached at that station (stops light up once the
  // fraction passes them); only the last station reaches the last stop.
  function journeyStopFor(index, total) {
    var n = Math.floor(Number(total));
    if (!isFinite(n) || n < 1) n = 1;
    var stops = journeyStops(n);
    var i = Math.floor(Number(index));
    if (!isFinite(i)) i = 0;
    if (n <= 1 || i <= 0) return 0;
    if (i >= n - 1) return stops - 1;
    return Math.floor((i * (stops - 1)) / (n - 1));
  }

  /*
   * Addition with 2 or 3 numbers, each between 0 and 100, and a sum that never
   * exceeds 100 so results stay inside the requested range.
   */
  function generateAddition(level) {
    level = clamp(level || 1, MIN_LEVEL, MAX_LEVEL);
    var maxSum = Math.round(20 + (level - 1) * 20);
    var useThree = level >= 3 && Math.random() < (level >= 4 ? 0.6 : 0.35);
    var operands;
    if (useThree) {
      var capA = Math.min(40, 8 + level * 7);
      var a = randInt(0, Math.min(capA, maxSum));
      var b = randInt(0, Math.min(40, maxSum - a));
      var c = randInt(0, maxSum - a - b);
      operands = [a, b, c];
    } else {
      var x = randInt(0, maxSum);
      var y = randInt(0, maxSum - x);
      operands = [x, y];
    }
    var answer = operands.reduce(function (sum, n) {
      return sum + n;
    }, 0);
    return {
      type: "add",
      operands: operands,
      text: operands.join(" + ") + " =",
      answer: answer,
    };
  }

  /*
   * Subtraction within 0..100. The minuend is always greater than or equal to
   * the subtrahend, so the result can never be negative in normal play.
   */
  function generateSubtraction(level) {
    level = clamp(level || 1, MIN_LEVEL, MAX_LEVEL);
    var maxValue = Math.round(20 + (level - 1) * 20);
    var a = randInt(level < 2 ? 2 : 10, maxValue);
    var b = randInt(0, a);
    return {
      type: "sub",
      operands: [a, b],
      text: a + " \u2212 " + b + " =",
      answer: a - b,
    };
  }

  /*
   * The complete 1..10 times tables are available from the very first task.
   */
  function generateMultiplication(level) {
    var a = randInt(1, 10);
    var b = randInt(1, 10);
    return {
      type: "mul",
      operands: [a, b],
      text: a + " \u00d7 " + b + " =",
      answer: a * b,
    };
  }

  // Generate exact division using a divisor and quotient, never a remainder.
  function generateDivision(level) {
    var divisor = randInt(1, 10);
    var quotient = randInt(1, 10);
    var dividend = divisor * quotient;
    return {
      type: "div",
      operands: [dividend, divisor],
      text: dividend + " ÷ " + divisor + " =",
      answer: quotient,
    };
  }

  var MATH_MODES = ["add", "sub", "mul", "div"];

  // Balanced station plan, also used when a setback revisits a station.
  function createRoundModes(mode, total) {
    var plan = [];
    var pool = MATH_MODES.slice();
    for (var i = pool.length - 1; i > 0; i--) {
      var j = randInt(0, i);
      var tmp = pool[i];
      pool[i] = pool[j];
      pool[j] = tmp;
    }
    for (var n = 0; n < total; n++) {
      plan.push(mode === "mix" ? pool[n % pool.length] : mode);
    }
    for (var k = plan.length - 1; k > 0; k--) {
      var r = randInt(0, k);
      var value = plan[k];
      plan[k] = plan[r];
      plan[r] = value;
    }
    return plan;
  }

  // Pick a generator for the chosen mode.
  function generateTask(mode, level) {
    var effectiveMode = mode;
    if (mode === "mix") {
      var pool = MATH_MODES;
      effectiveMode = pool[randInt(0, pool.length - 1)];
    }
    if (effectiveMode === "sub") return generateSubtraction(level);
    if (effectiveMode === "mul") return generateMultiplication(level);
    if (effectiveMode === "div") return generateDivision(level);
    return generateAddition(level);
  }

  // Internal validation helper: confirms a task stays within allowed ranges.
  function validateTask(task) {
    if (
      !task ||
      !Number.isInteger(task.answer) ||
      !Array.isArray(task.operands)
    )
      return false;
    if (!task.operands.every(Number.isInteger)) return false;
    if (task.type !== "add" && task.operands.length !== 2) return false;
    if (task.type === "add") {
      if (task.operands.length !== 2 && task.operands.length !== 3)
        return false;
      var inRange = task.operands.every(function (n) {
        return n >= 0 && n <= 100;
      });
      var sum = task.operands.reduce(function (s, n) {
        return s + n;
      }, 0);
      return inRange && sum === task.answer && sum >= 0 && sum <= 100;
    }
    if (task.type === "sub") {
      var a = task.operands[0];
      var b = task.operands[1];
      return (
        a >= 0 &&
        a <= 100 &&
        b >= 0 &&
        b <= 100 &&
        a - b === task.answer &&
        task.answer >= 0
      );
    }
    if (task.type === "mul") {
      var f1 = task.operands[0];
      var f2 = task.operands[1];
      return (
        f1 >= 1 && f1 <= 10 && f2 >= 1 && f2 <= 10 && f1 * f2 === task.answer
      );
    }
    if (task.type === "div") {
      var dividend = task.operands[0];
      var divisor = task.operands[1];
      return (
        dividend >= 1 &&
        dividend <= 100 &&
        divisor >= 1 &&
        divisor <= 10 &&
        task.answer >= 1 &&
        task.answer <= 10 &&
        dividend % divisor === 0 &&
        dividend / divisor === task.answer
      );
    }
    return false;
  }

  // Build a short, child-friendly hint for a task (numbers are language-neutral).
  function buildHint(task) {
    if (task.type === "div") return buildSolution(task);
    if (task.type === "add") {
      if (task.operands.length === 3) {
        var partial = task.operands[0] + task.operands[1];
        return (
          task.operands[0] +
          " + " +
          task.operands[1] +
          " = " +
          partial +
          ", " +
          partial +
          " + " +
          task.operands[2] +
          " = ?"
        );
      }
      var base = task.operands[0];
      var add = task.operands[1];
      return (
        base +
        " + " +
        add +
        ": " +
        base +
        " \u2192 " +
        (base + add) +
        " (+" +
        add +
        ")"
      );
    }
    if (task.type === "sub") {
      return (
        task.operands[1] +
        " + ? = " +
        task.operands[0] +
        "  (" +
        task.operands[0] +
        " \u2212 " +
        task.operands[1] +
        ")"
      );
    }
    if (task.type === "mul") {
      var a = task.operands[0];
      var b = task.operands[1];
      var chain = [];
      for (var i = 0; i < b && i < 6; i++) chain.push(String(a));
      var shown = chain.join(" + ");
      if (b > 6) shown += " + \u2026";
      return a + " \u00d7 " + b + " = " + shown;
    }
    return "";
  }

  /*
   * Build multiple-choice answers: the correct answer plus plausible, unique,
   * non-negative distractors, returned in random order. Pure + testable.
   */
  function generateChoices(task, count) {
    count = clamp(count || 4, 4, 8);
    var correct = task.answer;
    var range = answerRange(task);
    var choices = [correct];
    var a = task.operands[0];
    var b = task.operands.length > 1 ? task.operands[1] : 0;
    var spread = Math.max(2, Math.round(Math.abs(correct) * 0.2)) + 3;
    var guard = 0;
    while (choices.length < count && guard < 400) {
      guard++;
      var candidate;
      if (task.type === "mul") {
        // Distractors that mimic common multiplication slips.
        var slips = [
          correct + a,
          correct - a,
          correct + b,
          correct - b,
          (a + 1) * b,
          a * (b + 1),
          correct + 1,
          correct - 1,
          correct + 2,
        ];
        candidate = slips[randInt(0, slips.length - 1)];
      } else {
        var delta = randInt(1, spread);
        candidate = Math.random() < 0.5 ? correct - delta : correct + delta;
      }
      if (candidate < 0) candidate = Math.abs(candidate);
      if (
        candidate >= range.min &&
        candidate <= range.max &&
        choices.indexOf(candidate) === -1
      )
        choices.push(candidate);
    }
    // Pad from the valid answer domain if nearby values were exhausted.
    var pad = range.min;
    while (choices.length < count) {
      var v = pad;
      if (choices.indexOf(v) === -1) choices.push(v);
      pad++;
    }
    // Fisher-Yates shuffle so the correct answer is not always in one spot.
    for (var i = choices.length - 1; i > 0; i--) {
      var j = randInt(0, i);
      var tmp = choices[i];
      choices[i] = choices[j];
      choices[j] = tmp;
    }
    return choices;
  }

  // Number of answer choices for a level: 4 (easy) up to 6 (hard).
  function choiceCountForLevel(level) {
    level = clamp(level || 1, MIN_LEVEL, MAX_LEVEL);
    return clamp(Math.floor(3 + level), 4, 6);
  }

  /*
   * Adaptive countdown in seconds, derived from the child's smoothed average
   * solving time (ms) and the current difficulty level. As the child gets
   * faster the average drops and the budget shrinks, so it evolves over time.
   * Pure + testable.
   */
  function computeTimeBudget(avgMs, level, task) {
    if (task && validateTask(task)) {
      var a = task.operands[0];
      var b = task.operands[1];
      var pace = clamp((avgMs || 0) / 1000 - 8, 0, 4);
      if (task.type === "mul")
        return clamp(Math.round(6 + (14 * (a + b - 2)) / 18 + pace), 6, 20);
      if (task.type === "div") {
        var divisionDifficulty =
          b === 1 ? 0 : (0.65 * (a - 1)) / 99 + (0.35 * (b - 1)) / 9;
        return clamp(Math.round(10 + 20 * divisionDifficulty + pace), 10, 30);
      }
      var magnitude = task.type === "add" ? task.answer : a;
      var crossing =
        task.type === "add" ? (a % 10) + (b % 10) >= 10 : a % 10 < b % 10;
      return clamp(
        Math.round(
          12 +
            magnitude / 6 +
            (crossing ? 4 : 0) +
            (task.operands.length === 3 ? 4 : 0) +
            pace,
        ),
        12,
        40,
      );
    }
    level = clamp(level || 1, MIN_LEVEL, MAX_LEVEL);
    var base = avgMs && avgMs > 0 ? avgMs / 1000 : 11;
    var budget = base * 1.7 + 3 + (level - 1) * 1.2;
    return clamp(Math.round(budget), 6, 40);
  }

  // Seconds left at which the one-off time warning shows (and the bar turns
  // red): 5 s, or half of a budget shorter than 10 s (H-38).
  function timeWarningAt(budget) {
    return Math.max(1, Math.min(5, Math.ceil((budget || 0) / 2)));
  }

  // Smooth the average solving time with an exponential moving average (ms).
  function updateAvgMs(prevAvg, sampleMs) {
    if (!sampleMs || sampleMs <= 0) return prevAvg || 0;
    sampleMs = clamp(sampleMs, 600, 60000); // ignore absurd outliers
    if (!prevAvg || prevAvg <= 0) return Math.round(sampleMs);
    return Math.round(prevAvg * 0.7 + sampleMs * 0.3);
  }

  function answerRange(task) {
    return task.type === "div"
      ? { min: 1, max: 10 }
      : task.type === "mul"
        ? { min: 1, max: 100 }
        : { min: 0, max: 100 };
  }

  function validateAnswer(task, value) {
    if (!validateTask(task) || !Number.isInteger(value)) return false;
    var range = answerRange(task);
    return value >= range.min && value <= range.max;
  }

  // Add learning records without replacing any existing reward/storage fields.
  function normalizeLearning(saved) {
    var records = {};
    MATH_MODES.forEach(function (mode) {
      var old = (saved && saved[mode]) || {};
      records[mode] = {
        level: Number.isFinite(old.level)
          ? clamp(old.level, 1, 5)
          : START_LEVEL,
        successes: Number.isInteger(old.successes)
          ? clamp(old.successes, 0, 3)
          : 0,
        attempts: Number.isInteger(old.attempts)
          ? Math.max(0, old.attempts)
          : 0,
        correct: Number.isInteger(old.correct) ? Math.max(0, old.correct) : 0,
        avgMs: Number.isFinite(old.avgMs) ? clamp(old.avgMs, 0, 60000) : 0,
      };
    });
    return records;
  }

  // Lift older low starts once, but retain higher progress and later easing.
  function migrateLearningStart(progress) {
    var next = Object.assign({}, progress);
    next.learning = normalizeLearning(next.learning);
    if (next.learningStartVersion !== 1) {
      MATH_MODES.forEach(function (mode) {
        next.learning[mode].level = Math.max(
          START_LEVEL,
          next.learning[mode].level,
        );
      });
      next.learningStartVersion = 1;
    }
    return next;
  }

  // Per-profile defaults, options and limits.
  var DEFAULT_SETTINGS = {
    sound: true,
    music: true,
    timer: false,
    blitz: false,
    quick: false,
    choices: true,
    setbacks: false,
    tableStations: 15,
    mainMode: "tables",
    mascot: DEFAULT_MASCOT,
    theme: "auto",
  };
  var THEME_OPTIONS = ["auto", "day", "night"];
  var TABLE_STATION_OPTIONS = [10, 15, 20, 25];
  var MAIN_MODES = ["tables", "add", "sub", "mul", "div", "mix"];
  var PROFILE_AVATARS = [
    "🦊",
    "🐱",
    "🐼",
    "🦁",
    "🐸",
    "🐵",
    "🦄",
    "🐲",
    "🐧",
    "🐢",
  ];
  var PROFILE_NAME_MAX = 20;

  function isPlainObject(value) {
    return !!value && typeof value === "object" && !Array.isArray(value);
  }

  // A brand-new progress record (fresh object on every call).
  function defaultProgress() {
    return {
      coins: 0,
      treasures: 0,
      badges: [],
      bestStreak: 0,
      avgMs: 0,
      totalCorrect: 0,
      lastPlayed: "",
      blitzWins: 0,
      bestCombo: 0,
      stars: 0,
      collection: [],
      inventory: { joker: 0, fifty: 0, time: 0, shield: 0 },
      seenPowerups: [],
      buddies: ["kid"],
      buddy: "kid",
      cosmetics: [],
      equipped: defaultEquipped(),
      learning: normalizeLearning(),
      learningStartVersion: 1,
    };
  }

  // Saved progress with every known field forced to the type of its default
  // (a number, a list, an object, a text); unknown fields are kept. A damaged
  // store or a hand-edited backup then cannot crash the app at start-up.
  function coerceProgress(saved) {
    var base = defaultProgress();
    var out = Object.assign({}, isPlainObject(saved) ? saved : {});
    Object.keys(base).forEach(function (key) {
      var def = base[key];
      var val = out[key];
      if (val === undefined) {
        out[key] = def;
      } else if (typeof def === "number") {
        if (typeof val !== "number" || !isFinite(val)) out[key] = def;
      } else if (typeof def === "string") {
        if (typeof val !== "string") out[key] = def;
      } else if (Array.isArray(def)) {
        if (!Array.isArray(val)) out[key] = def;
      } else if (!isPlainObject(val)) {
        out[key] = def;
      } else if (key === "inventory") {
        out[key] = Object.assign({}, def, val);
        Object.keys(def).forEach(function (item) {
          var count = out[key][item];
          if (typeof count !== "number" || !isFinite(count) || count < 0) {
            out[key][item] = def[item];
          }
        });
      }
    });
    return out;
  }

  function defaultEquipped() {
    return { theme: "classic", accessory: "none", melody: "classic" };
  }

  // Keep only known cosmetic ids, and only equipped items that were bought;
  // anything else goes back to its default.
  function normalizeCosmetics(progress) {
    var known = Object.create(null);
    SHOP_COSMETICS.forEach(function (c) {
      known[c.id] = c;
    });
    var owned = [];
    (Array.isArray(progress.cosmetics) ? progress.cosmetics : []).forEach(
      function (id) {
        if (known[id] && owned.indexOf(id) === -1) owned.push(id);
      },
    );
    var saved = isPlainObject(progress.equipped) ? progress.equipped : {};
    var equipped = defaultEquipped();
    Object.keys(equipped).forEach(function (kind) {
      var value = saved[kind];
      var ok = owned.some(function (id) {
        return known[id].kind === kind && known[id].value === value;
      });
      if (ok) equipped[kind] = value;
    });
    progress.cosmetics = owned;
    progress.equipped = equipped;
    return progress;
  }

  // Keep only known settings, falling back to defaults on missing/invalid values.
  function normalizeSettings(saved) {
    var src = isPlainObject(saved) ? saved : {};
    var out = {};
    Object.keys(DEFAULT_SETTINGS).forEach(function (key) {
      var def = DEFAULT_SETTINGS[key];
      out[key] = typeof src[key] === typeof def ? src[key] : def;
    });
    if (TABLE_STATION_OPTIONS.indexOf(out.tableStations) === -1) {
      out.tableStations = DEFAULT_SETTINGS.tableStations;
    }
    if (MAIN_MODES.indexOf(out.mainMode) === -1) {
      out.mainMode = DEFAULT_SETTINGS.mainMode;
    }
    if (THEME_OPTIONS.indexOf(out.theme) === -1) {
      out.theme = DEFAULT_SETTINGS.theme;
    }
    out.mascot = normalizeMascot(src.mascot);
    return out;
  }

  // Day or night for a theme setting; anything unknown behaves like "auto".
  // The home's theme button goes round THEME_OPTIONS; anything else is "auto".
  function nextTheme(setting) {
    var index = Math.max(0, THEME_OPTIONS.indexOf(setting));
    return THEME_OPTIONS[(index + 1) % THEME_OPTIONS.length];
  }

  function resolveTheme(setting, prefersDark) {
    if (setting === "day" || setting === "night") return setting;
    return prefersDark ? "night" : "day";
  }

  // Trim, cap the length and fall back when the name ends up empty.
  function cleanProfileName(name, fallback) {
    var clean = typeof name === "string" ? name.trim() : "";
    clean = clean.slice(0, PROFILE_NAME_MAX).trim();
    return clean || fallback;
  }

  // Ids look like "p<integer>"; pick the first one not already taken.
  function nextProfileId(existingIds) {
    var n = 1;
    while (existingIds.indexOf("p" + n) !== -1) n++;
    return "p" + n;
  }

  function createProfile(name, avatar, existingIds, fallbackName) {
    return {
      id: nextProfileId(existingIds || []),
      name: cleanProfileName(name, fallbackName),
      avatar:
        PROFILE_AVATARS.indexOf(avatar) === -1 ? PROFILE_AVATARS[0] : avatar,
      settings: normalizeSettings(),
      progress: defaultProgress(),
      tables: Tables.normalizeTables(),
    };
  }

  // Repair a saved profile; null when it cannot be recognised.
  function normalizeProfile(saved) {
    if (!isPlainObject(saved) || typeof saved.id !== "string" || !saved.id) {
      return null;
    }
    var profile = {
      id: saved.id,
      name: cleanProfileName(saved.name, "Jugador"),
      avatar:
        PROFILE_AVATARS.indexOf(saved.avatar) === -1
          ? PROFILE_AVATARS[0]
          : saved.avatar,
      settings: normalizeSettings(saved.settings),
      progress: normalizeCosmetics(
        migrateLearningStart(coerceProgress(saved.progress)),
      ),
      tables: Tables.normalizeTables(saved.tables),
    };
    return profile;
  }

  // Repair the whole store: drop invalid and duplicate profiles, validate lastId.
  function normalizeProfileStore(saved) {
    var store = { version: 1, lastId: "", profiles: [] };
    if (!isPlainObject(saved) || !Array.isArray(saved.profiles)) return store;
    var seen = Object.create(null);
    saved.profiles.forEach(function (item) {
      var profile = normalizeProfile(item);
      if (!profile || seen[profile.id]) return;
      seen[profile.id] = true;
      store.profiles.push(profile);
    });
    if (seen[saved.lastId]) store.lastId = saved.lastId;
    return store;
  }

  // Use the saved store if present; otherwise build one profile from legacy data.
  function migrateLegacyStorage(
    savedStore,
    legacyProgress,
    legacySettings,
    defaultName,
  ) {
    if (isPlainObject(savedStore) && Array.isArray(savedStore.profiles)) {
      return normalizeProfileStore(savedStore);
    }
    var profile = createProfile(
      defaultName,
      PROFILE_AVATARS[0],
      [],
      defaultName,
    );
    if (isPlainObject(legacyProgress)) {
      profile.progress = migrateLearningStart(coerceProgress(legacyProgress));
    }
    if (isPlainObject(legacySettings)) {
      profile.settings = normalizeSettings(legacySettings);
    }
    return normalizeProfileStore({ lastId: profile.id, profiles: [profile] });
  }

  // A backup file: the whole profile store plus where it came from, so the
  // progress of every child can move to another device or survive a wipe.
  var BACKUP_APP = "tablas-del-tesoro";
  function buildBackup(store, day) {
    return JSON.stringify(
      { app: BACKUP_APP, version: 1, exported: day, store: store },
      null,
      2,
    );
  }
  // Read a backup (or a bare store copied from storage); never throws.
  function parseBackup(text) {
    var parsed;
    try {
      parsed = JSON.parse(text);
    } catch (e) {
      return { ok: false, store: null };
    }
    if (!isPlainObject(parsed)) return { ok: false, store: null };
    var raw = parsed;
    if (parsed.app !== undefined) {
      if (parsed.app !== BACKUP_APP) return { ok: false, store: null };
      raw = parsed.store;
    }
    if (!isPlainObject(raw) || !Array.isArray(raw.profiles)) {
      return { ok: false, store: null };
    }
    var store = normalizeProfileStore(raw);
    if (!store.profiles.length) return { ok: false, store: null };
    return { ok: true, store: store };
  }

  // What to do with the saved profile store at start-up (raw text or null).
  // A damaged store is kept aside and never replaced by pre-profile data; that
  // old data is used only once, when no store has ever been saved.
  function planStorageLoad(rawProfiles, migrated) {
    if (rawProfiles === null || rawProfiles === undefined) {
      return { damaged: false, useLegacy: !migrated };
    }
    var parsed = null;
    try {
      parsed = JSON.parse(rawProfiles);
    } catch (e) {
      return { damaged: true, useLegacy: false };
    }
    if (isPlainObject(parsed) && Array.isArray(parsed.profiles)) {
      return { damaged: false, useLegacy: false };
    }
    return { damaged: true, useLegacy: false };
  }

  // Multi-step "(A − B) × C + D" to keep young children out of parent
  // settings: a times-table fact alone is something they might know.
  function parentChallenge() {
    var a = randInt(11, 19);
    var b = randInt(3, 9);
    var c = randInt(3, 6);
    var d = randInt(2, 9);
    return {
      text: "(" + a + " − " + b + ") × " + c + " + " + d + " = ?",
      answer: (a - b) * c + d,
    };
  }

  // Four independent successes raise the rating by just one eighth of a level.
  function updateLearning(record, correct, elapsed) {
    var next = Object.assign({}, record);
    next.attempts++;
    if (correct) {
      next.correct++;
      next.successes++;
      next.avgMs = updateAvgMs(next.avgMs, elapsed);
      if (next.successes >= 4) {
        next.level = clamp(next.level + 0.125, 1, 5);
        next.successes = 0;
      }
    } else {
      next.level = clamp(next.level - 0.125, 1, 5);
      next.successes = 0;
    }
    return next;
  }

  // Worked solutions use intermediate steps and the inverse multiplication.
  function buildSolution(task, because) {
    if (!validateTask(task)) return "";
    var ops = task.operands;
    if (task.type === "div") {
      return (
        ops[0] +
        " ÷ " +
        ops[1] +
        " = " +
        task.answer +
        ", " +
        (because || "denn") +
        " " +
        ops[1] +
        " × " +
        task.answer +
        " = " +
        ops[0]
      );
    }
    if (task.type === "mul") {
      var count = Math.min(ops[0], ops[1]);
      var term = Math.max(ops[0], ops[1]);
      var parts = [];
      for (var i = 0; i < count; i++) parts.push(term);
      return (
        ops[0] +
        " × " +
        ops[1] +
        " = " +
        parts.join(" + ") +
        " = " +
        task.answer
      );
    }
    if (task.type === "sub") {
      var tens = Math.floor(ops[1] / 10) * 10;
      var intermediate = ops[0] - tens;
      return (
        ops[0] +
        " − " +
        ops[1] +
        " = " +
        task.answer +
        " · " +
        ops[0] +
        " − " +
        tens +
        " = " +
        intermediate +
        ", " +
        intermediate +
        " − " +
        (ops[1] % 10) +
        " = " +
        task.answer
      );
    }
    if (ops.length === 3) {
      var partial = ops[0] + ops[1];
      return (
        ops.join(" + ") +
        " = " +
        task.answer +
        " · " +
        ops[0] +
        " + " +
        ops[1] +
        " = " +
        partial +
        ", " +
        partial +
        " + " +
        ops[2] +
        " = " +
        task.answer
      );
    }
    var addTens = Math.floor(ops[1] / 10) * 10;
    var step = ops[0] + addTens;
    return (
      ops.join(" + ") +
      " = " +
      task.answer +
      " · " +
      ops[0] +
      " + " +
      addTens +
      " = " +
      step +
      ", " +
      step +
      " + " +
      (ops[1] % 10) +
      " = " +
      task.answer
    );
  }

  /* ================================================================== */
  /* The remaining code is the browser UI controller. It is wrapped so the     */
  /* file can also be required by Node.js for unit tests without a DOM.        */
  /* ================================================================== */

  /* ================================================================== */
  /* Treasures, daily reward + coin shop catalog (test-friendly, no DOM) */
  /* ================================================================== */

  // Five jewel palettes. Combined with the ten shapes below they produce fifty
  // unique collectible treasures (5 x 10 = 50).
  var TREASURE_PALETTES = [
    {
      key: "ruby",
      es: "Rub\u00ed",
      en: "Ruby",
      main: "#e23b5a",
      dark: "#9c1b33",
      light: "#ff8aa0",
      accent: "#ffd84d",
    },
    {
      key: "sapphire",
      es: "Zafiro",
      en: "Sapphire",
      main: "#3b6fe2",
      dark: "#1c3a9c",
      light: "#8ab0ff",
      accent: "#9be7ff",
    },
    {
      key: "emerald",
      es: "Esmeralda",
      en: "Emerald",
      main: "#18b56a",
      dark: "#0c7a45",
      light: "#7ff0b6",
      accent: "#d8ff8a",
    },
    {
      key: "amethyst",
      es: "Amatista",
      en: "Amethyst",
      main: "#9b5ce2",
      dark: "#5e2f9c",
      light: "#cfa8ff",
      accent: "#ff9be7",
    },
    {
      key: "gold",
      es: "Oro",
      en: "Gold",
      main: "#ffb53d",
      dark: "#c47a00",
      light: "#ffe08a",
      accent: "#fff3c4",
    },
  ];

  // Ten little vector drawings. Each receives a palette and returns SVG markup.
  var TREASURE_SHAPES = [
    {
      key: "gem",
      es: "Gema",
      en: "Gem",
      draw: function (p) {
        return (
          '<polygon points="50,8 80,38 50,92 20,38" fill="' +
          p.main +
          '"/>' +
          '<polygon points="50,8 80,38 50,38" fill="' +
          p.light +
          '"/>' +
          '<polygon points="20,38 50,38 50,92" fill="' +
          p.dark +
          '"/>' +
          '<line x1="20" y1="38" x2="80" y2="38" stroke="' +
          p.accent +
          '" stroke-width="2"/>'
        );
      },
    },
    {
      key: "coin",
      es: "Moneda",
      en: "Coin",
      draw: function (p) {
        return (
          '<circle cx="50" cy="50" r="40" fill="' +
          p.main +
          '"/>' +
          '<circle cx="50" cy="50" r="40" fill="none" stroke="' +
          p.dark +
          '" stroke-width="4"/>' +
          '<circle cx="50" cy="50" r="30" fill="none" stroke="' +
          p.light +
          '" stroke-width="3"/>' +
          '<polygon points="50,30 56,46 73,46 59,56 64,72 50,62 36,72 41,56 27,46 44,46" fill="' +
          p.accent +
          '"/>'
        );
      },
    },
    {
      key: "crown",
      es: "Corona",
      en: "Crown",
      draw: function (p) {
        return (
          '<polygon points="18,72 22,38 38,56 50,30 62,56 78,38 82,72" fill="' +
          p.main +
          '"/>' +
          '<rect x="18" y="72" width="64" height="12" rx="3" fill="' +
          p.dark +
          '"/>' +
          '<circle cx="22" cy="36" r="5" fill="' +
          p.accent +
          '"/>' +
          '<circle cx="50" cy="28" r="5" fill="' +
          p.accent +
          '"/>' +
          '<circle cx="78" cy="36" r="5" fill="' +
          p.accent +
          '"/>'
        );
      },
    },
    {
      key: "ring",
      es: "Anillo",
      en: "Ring",
      draw: function (p) {
        return (
          '<circle cx="50" cy="62" r="26" fill="none" stroke="' +
          p.main +
          '" stroke-width="9"/>' +
          '<circle cx="50" cy="62" r="26" fill="none" stroke="' +
          p.light +
          '" stroke-width="3"/>' +
          '<polygon points="50,12 62,30 50,40 38,30" fill="' +
          p.accent +
          '"/>' +
          '<polygon points="50,12 62,30 50,30" fill="#ffffff"/>'
        );
      },
    },
    {
      key: "key",
      es: "Llave",
      en: "Key",
      draw: function (p) {
        return (
          '<circle cx="34" cy="40" r="20" fill="none" stroke="' +
          p.main +
          '" stroke-width="8"/>' +
          '<circle cx="34" cy="40" r="7" fill="' +
          p.dark +
          '"/>' +
          '<rect x="50" y="36" width="38" height="8" rx="3" fill="' +
          p.main +
          '"/>' +
          '<rect x="78" y="36" width="8" height="18" rx="2" fill="' +
          p.main +
          '"/>' +
          '<rect x="66" y="36" width="8" height="14" rx="2" fill="' +
          p.main +
          '"/>'
        );
      },
    },
    {
      key: "trophy",
      es: "Trofeo",
      en: "Trophy",
      draw: function (p) {
        return (
          '<path d="M30 22 H70 V40 A20 20 0 0 1 30 40 Z" fill="' +
          p.main +
          '"/>' +
          '<path d="M30 26 H18 A10 10 0 0 0 30 40" fill="none" stroke="' +
          p.dark +
          '" stroke-width="5"/>' +
          '<path d="M70 26 H82 A10 10 0 0 1 70 40" fill="none" stroke="' +
          p.dark +
          '" stroke-width="5"/>' +
          '<rect x="46" y="58" width="8" height="14" fill="' +
          p.dark +
          '"/>' +
          '<rect x="34" y="72" width="32" height="10" rx="3" fill="' +
          p.dark +
          '"/>' +
          '<polygon points="50,28 53,36 61,36 55,41 57,49 50,44 43,49 45,41 39,36 47,36" fill="' +
          p.accent +
          '"/>'
        );
      },
    },
    {
      key: "star",
      es: "Estrella",
      en: "Star",
      draw: function (p) {
        return (
          '<polygon points="50,8 61,38 93,38 67,58 77,90 50,70 23,90 33,58 7,38 39,38" fill="' +
          p.main +
          '"/>' +
          '<polygon points="50,8 61,38 39,38" fill="' +
          p.light +
          '"/>' +
          '<circle cx="50" cy="52" r="8" fill="' +
          p.accent +
          '"/>'
        );
      },
    },
    {
      key: "potion",
      es: "Poci\u00f3n m\u00e1gica",
      en: "Potion",
      draw: function (p) {
        return (
          '<rect x="42" y="14" width="16" height="16" rx="2" fill="' +
          p.dark +
          '"/>' +
          '<path d="M40 28 H60 L72 64 A26 26 0 0 1 28 64 Z" fill="' +
          p.light +
          '"/>' +
          '<path d="M31 54 A24 24 0 0 0 69 54 L72 64 A26 26 0 0 1 28 64 Z" fill="' +
          p.main +
          '"/>' +
          '<circle cx="44" cy="60" r="3" fill="#ffffff"/>' +
          '<circle cx="56" cy="68" r="2" fill="#ffffff"/>'
        );
      },
    },
    {
      key: "map",
      es: "Mapa del tesoro",
      en: "Map",
      draw: function (p) {
        return (
          '<rect x="22" y="20" width="56" height="60" rx="4" fill="' +
          p.light +
          '"/>' +
          '<rect x="22" y="20" width="56" height="60" rx="4" fill="none" stroke="' +
          p.dark +
          '" stroke-width="3"/>' +
          '<path d="M30 40 Q45 30 60 42 T74 46" fill="none" stroke="' +
          p.main +
          '" stroke-width="3" stroke-dasharray="4 4"/>' +
          '<path d="M58 62 l8 8 M66 62 l-8 8" stroke="' +
          p.main +
          '" stroke-width="3"/>'
        );
      },
    },
    {
      key: "pearl",
      es: "Perla",
      en: "Pearl",
      draw: function (p) {
        return (
          '<path d="M50 30 A38 38 0 0 1 88 78 H12 A38 38 0 0 1 50 30 Z" fill="' +
          p.main +
          '"/>' +
          '<path d="M50 30 V78 M30 36 L34 78 M70 36 L66 78" stroke="' +
          p.dark +
          '" stroke-width="2" fill="none"/>' +
          '<circle cx="50" cy="74" r="9" fill="' +
          p.light +
          '"/>' +
          '<circle cx="47" cy="71" r="3" fill="#ffffff"/>'
        );
      },
    },
  ];

  // Build the fifty treasures once. Each entry: { id, es, en, svg }.
  function buildTreasures() {
    var list = [];
    for (var s = 0; s < TREASURE_SHAPES.length; s++) {
      for (var c = 0; c < TREASURE_PALETTES.length; c++) {
        var shape = TREASURE_SHAPES[s];
        var pal = TREASURE_PALETTES[c];
        var sparkles = "";
        for (var k = 0; k <= c; k++) {
          var sx = 12 + ((k * 23 + s * 7) % 74);
          var sy = 10 + ((k * 13 + s * 5) % 16);
          sparkles +=
            '<circle cx="' +
            sx +
            '" cy="' +
            sy +
            '" r="2.2" fill="#ffffff" opacity="0.85"/>';
        }
        var svg =
          '<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" role="img" aria-hidden="true">' +
          '<circle cx="50" cy="50" r="48" fill="' +
          pal.dark +
          '" opacity="0.12"/>' +
          shape.draw(pal) +
          sparkles +
          "</svg>";
        list.push({
          id: shape.key + "-" + pal.key,
          es: shape.es + " de " + pal.es,
          en: pal.en + " " + shape.en,
          svg: svg,
        });
      }
    }
    return list;
  }

  var TREASURES = buildTreasures();

  // Deterministic "treasure of the day": stable within a calendar day, changes
  // every day, and cycles through all fifty treasures over time.
  function dailyTreasureIndex(date) {
    var d = date || new Date();
    var dayKey = d.getFullYear() * 372 + d.getMonth() * 31 + d.getDate();
    var n = TREASURES.length || 1;
    return ((dayKey % n) + n) % n;
  }

  // How many of the collection's ids are real treasures (orphan ids from older
  // versions or damaged data are ignored, duplicates count once).
  function countTreasures(collection) {
    if (!Array.isArray(collection)) return 0;
    var seen = Object.create(null);
    var n = 0;
    collection.forEach(function (id) {
      if (seen[id]) return;
      seen[id] = true;
      if (
        TREASURES.some(function (tr) {
          return tr.id === id;
        })
      )
        n++;
    });
    return n;
  }

  // Rough difficulty score (1..14): the harder the task, the longer the buzz.
  function taskDifficultyScore(task, level) {
    if (!task || !task.operands) return 1;
    var typeScore = task.type === "mul" ? 6 : task.type === "sub" ? 3 : 2;
    if (task.type === "add" && task.operands.length === 3) typeScore += 2;
    var maxOperand = 0;
    for (var i = 0; i < task.operands.length; i++) {
      if (task.operands[i] > maxOperand) maxOperand = task.operands[i];
    }
    var magScore = Math.min(4, Math.floor(maxOperand / 25));
    var lvlScore = clamp((level || 1) - 1, 0, 4);
    return clamp(typeScore + magScore + lvlScore, 1, 14);
  }

  // Map a task's difficulty to a vibration length in milliseconds.
  function vibrationForTask(task, level, firstTry) {
    var ms = 30 + taskDifficultyScore(task, level) * 12;
    if (!firstTry) ms = Math.round(ms * 0.6);
    return ms;
  }

  // Harder tasks grant a little more thinking time than easy ones (0..7 s).
  function extraTimeForTask(task, level) {
    return clamp(
      Math.round((taskDifficultyScore(task, level) - 3) * 0.7),
      0,
      7,
    );
  }

  // Coin shop catalog. Power-ups are consumable helpers; buddies are one-time
  // cosmetic unlocks for the traveller on the map.
  var SHOP_POWERUPS = [
    {
      id: "time",
      price: 8,
      es: "Tiempo extra",
      en: "Extra time",
      esDesc: "+5 segundos en una tarea con cronómetro",
      enDesc: "+5 seconds on a timed task",
    },
    {
      id: "joker",
      price: 10,
      es: "Comod\u00edn",
      en: "Joker",
      esDesc: "Resuelve la tarea al instante",
      enDesc: "Solves the task instantly",
    },
    {
      id: "fifty",
      price: 6,
      es: "50:50",
      en: "50:50",
      esDesc: "Quita dos respuestas incorrectas",
      enDesc: "Removes two wrong answers",
    },
    {
      id: "shield",
      price: 8,
      es: "Escudo",
      en: "Shield",
      esDesc: "Te protege de un retroceso",
      enDesc: "Blocks one setback",
    },
  ];

  // Cosmetics for the characters and the map (about 20 coins per 15-station
  // round). Bought once; one of each kind can be equipped at a time.
  var SHOP_COSMETICS = [
    {
      id: "acc-hat",
      kind: "accessory",
      value: "hat",
      price: 40,
      icon: "🎩",
      es: "Sombrero",
      en: "Top hat",
    },
    {
      id: "acc-glasses",
      kind: "accessory",
      value: "glasses",
      price: 50,
      icon: "👓",
      es: "Gafas",
      en: "Glasses",
    },
    {
      id: "mel-marimba",
      kind: "melody",
      value: "marimba",
      price: 50,
      es: "Marimba",
      en: "Marimba",
    },
    {
      id: "theme-ocean",
      kind: "theme",
      value: "ocean",
      price: 60,
      es: "Océano",
      en: "Ocean",
    },
    {
      id: "theme-forest",
      kind: "theme",
      value: "forest",
      price: 60,
      es: "Bosque",
      en: "Forest",
    },
    {
      id: "acc-scarf",
      kind: "accessory",
      value: "scarf",
      price: 60,
      icon: "🧣",
      es: "Bufanda",
      en: "Scarf",
    },
    {
      id: "mel-fanfare",
      kind: "melody",
      value: "fanfare",
      price: 80,
      es: "Fanfarria",
      en: "Fanfare",
    },
    {
      id: "theme-sunset",
      kind: "theme",
      value: "sunset",
      price: 90,
      es: "Atardecer",
      en: "Sunset",
    },
    {
      id: "acc-crown",
      kind: "accessory",
      value: "crown",
      price: 120,
      icon: "👑",
      es: "Corona",
      en: "Crown",
    },
    {
      id: "theme-galaxy",
      kind: "theme",
      value: "galaxy",
      price: 150,
      es: "Galaxia",
      en: "Galaxy",
    },
  ];

  // End-of-round tunes, as [frequency Hz, duration ms] notes.
  // Where an accessory sits on a profile emoji. Slots: head, face, neck.
  var ACCESSORY_SLOTS = {
    hat: "head",
    crown: "head",
    glasses: "face",
    scarf: "neck",
  };
  // Per-animal nudge of each slot, in em, [dx, dy]; missing means [0, 0].
  var AVATAR_FIT = {
    "\uD83D\uDC27": { head: [-0.15, 0], face: [-0.1, 0] },
    "\uD83D\uDC22": { head: [-0.4, 0.1], face: [-0.4, 0.05] },
  };

  // What to draw over a profile emoji: null when nothing is equipped.
  function avatarAccessory(avatar, accessory) {
    var slot = ACCESSORY_SLOTS[accessory];
    if (!slot) return null;
    var cosmetic = null;
    SHOP_COSMETICS.forEach(function (c) {
      if (c.kind === "accessory" && c.value === accessory) cosmetic = c;
    });
    if (!cosmetic) return null;
    var fit = (AVATAR_FIT[avatar] && AVATAR_FIT[avatar][slot]) || [0, 0];
    return { icon: cosmetic.icon, slot: slot, dx: fit[0], dy: fit[1] };
  }

  var VICTORY_MELODIES = {
    classic: [
      [523, 150],
      [659, 150],
      [784, 150],
      [1047, 320],
    ],
    marimba: [
      [784, 110],
      [659, 110],
      [784, 110],
      [988, 110],
      [1175, 110],
      [988, 110],
      [1319, 300],
    ],
    fanfare: [
      [392, 120],
      [392, 120],
      [392, 120],
      [523, 360],
      [659, 160],
      [784, 420],
    ],
  };

  // Badges a finished round earns. Tables rounds reward progress only: no
  // streak, combo or speed badges, and no "perfect" (it would reward never
  // asking for help).
  function earnedBadges(kind, progress, run) {
    var out = [];
    if (progress.treasures >= 1) out.push("first_treasure");
    if (progress.coins >= 100) out.push("coins100");
    if (progress.treasures >= 5) out.push("explorer");
    if (kind === "tables") return out;
    if (run.bestStreak >= 5) out.push("streak5");
    if (run.bestStreak >= 10) out.push("streak10");
    if (run.firstTry === run.total) out.push("perfect");
    if (progress.blitzWins >= 10) out.push("speedy");
    if (run.combo >= 4) out.push("combo_master");
    return out;
  }

  return {
    randInt: randInt,
    clamp: clamp,
    MIN_LEVEL: MIN_LEVEL,
    MAX_LEVEL: MAX_LEVEL,
    START_LEVEL: START_LEVEL,
    JOURNEY_MAX_STOPS: JOURNEY_MAX_STOPS,
    journeyStops: journeyStops,
    journeyFraction: journeyFraction,
    journeyStopFor: journeyStopFor,
    generateAddition: generateAddition,
    generateSubtraction: generateSubtraction,
    generateMultiplication: generateMultiplication,
    generateDivision: generateDivision,
    MATH_MODES: MATH_MODES,
    createRoundModes: createRoundModes,
    generateTask: generateTask,
    validateTask: validateTask,
    buildHint: buildHint,
    generateChoices: generateChoices,
    choiceCountForLevel: choiceCountForLevel,
    computeTimeBudget: computeTimeBudget,
    timeWarningAt: timeWarningAt,
    updateAvgMs: updateAvgMs,
    answerRange: answerRange,
    validateAnswer: validateAnswer,
    normalizeLearning: normalizeLearning,
    migrateLearningStart: migrateLearningStart,
    DEFAULT_SETTINGS: DEFAULT_SETTINGS,
    THEME_OPTIONS: THEME_OPTIONS,
    resolveTheme: resolveTheme,
    nextTheme: nextTheme,
    TABLE_STATION_OPTIONS: TABLE_STATION_OPTIONS,
    MAIN_MODES: MAIN_MODES,
    PROFILE_AVATARS: PROFILE_AVATARS,
    PROFILE_NAME_MAX: PROFILE_NAME_MAX,
    isPlainObject: isPlainObject,
    defaultProgress: defaultProgress,
    defaultEquipped: defaultEquipped,
    normalizeCosmetics: normalizeCosmetics,
    normalizeSettings: normalizeSettings,
    cleanProfileName: cleanProfileName,
    nextProfileId: nextProfileId,
    createProfile: createProfile,
    normalizeProfile: normalizeProfile,
    normalizeProfileStore: normalizeProfileStore,
    migrateLegacyStorage: migrateLegacyStorage,
    BACKUP_APP: BACKUP_APP,
    buildBackup: buildBackup,
    parseBackup: parseBackup,
    planStorageLoad: planStorageLoad,
    parentChallenge: parentChallenge,
    updateLearning: updateLearning,
    buildSolution: buildSolution,
    TREASURE_PALETTES: TREASURE_PALETTES,
    TREASURE_SHAPES: TREASURE_SHAPES,
    buildTreasures: buildTreasures,
    TREASURES: TREASURES,
    dailyTreasureIndex: dailyTreasureIndex,
    countTreasures: countTreasures,
    taskDifficultyScore: taskDifficultyScore,
    vibrationForTask: vibrationForTask,
    extraTimeForTask: extraTimeForTask,
    SHOP_POWERUPS: SHOP_POWERUPS,
    SHOP_COSMETICS: SHOP_COSMETICS,
    ACCESSORY_SLOTS: ACCESSORY_SLOTS,
    AVATAR_FIT: AVATAR_FIT,
    avatarAccessory: avatarAccessory,
    VICTORY_MELODIES: VICTORY_MELODIES,
    earnedBadges: earnedBadges,
  };
})();

if (typeof module !== "undefined" && module.exports) {
  module.exports = GameLogic;
}
