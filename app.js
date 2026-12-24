/*
 * Tablas del Tesoro - app.js
 * Vanilla JavaScript user interface of an offline math adventure.
 *
 * Structure:
 *   1. Aliases of the text dictionaries (i18n.js) and the pure game logic
 *      (logic.js), plus the tables engine and the characters.
 *   2. startApp(): storage, screens, number pad, adventure map, rewards.
 *
 * The pure parts live in their own files so they can run under Node.js for
 * unit tests; all DOM/browser access here is guarded and the bootstrap only
 * runs in a browser. This file still re-exports them for the tests.
 */

"use strict";

// Text dictionaries (i18n.js) and pure game logic (logic.js), loaded by
// index.html before this file; in Node they are required.
var TextPack =
  typeof TextCatalog !== "undefined"
    ? TextCatalog
    : typeof require === "function"
      ? require("./i18n.js")
      : null;
var Logic =
  typeof GameLogic !== "undefined"
    ? GameLogic
    : typeof require === "function"
      ? require("./logic.js")
      : null;
var LANGUAGES = TextPack.LANGUAGES;
var I18N = TextPack.I18N;
var BADGE_LABELS = TextPack.BADGE_LABELS;
var randInt = Logic.randInt;
var clamp = Logic.clamp;
var START_LEVEL = Logic.START_LEVEL;
var JOURNEY_MAX_STOPS = Logic.JOURNEY_MAX_STOPS;
var journeyStops = Logic.journeyStops;
var journeyFraction = Logic.journeyFraction;
var journeyStopFor = Logic.journeyStopFor;
var generateAddition = Logic.generateAddition;
var generateSubtraction = Logic.generateSubtraction;
var generateMultiplication = Logic.generateMultiplication;
var generateDivision = Logic.generateDivision;
var createRoundModes = Logic.createRoundModes;
var generateTask = Logic.generateTask;
var validateTask = Logic.validateTask;
var buildHint = Logic.buildHint;
var generateChoices = Logic.generateChoices;
var choiceCountForLevel = Logic.choiceCountForLevel;
var computeTimeBudget = Logic.computeTimeBudget;
var timeWarningAt = Logic.timeWarningAt;
var updateAvgMs = Logic.updateAvgMs;
var answerRange = Logic.answerRange;
var validateAnswer = Logic.validateAnswer;
var normalizeLearning = Logic.normalizeLearning;
var migrateLearningStart = Logic.migrateLearningStart;
var DEFAULT_SETTINGS = Logic.DEFAULT_SETTINGS;
var THEME_OPTIONS = Logic.THEME_OPTIONS;
var resolveTheme = Logic.resolveTheme;
var nextTheme = Logic.nextTheme;
var TABLE_STATION_OPTIONS = Logic.TABLE_STATION_OPTIONS;
var MAIN_MODES = Logic.MAIN_MODES;
var PROFILE_NAME_MAX = Logic.PROFILE_NAME_MAX;
var isPlainObject = Logic.isPlainObject;
var defaultProgress = Logic.defaultProgress;
var defaultEquipped = Logic.defaultEquipped;
var normalizeSettings = Logic.normalizeSettings;
var cleanProfileName = Logic.cleanProfileName;
var createProfile = Logic.createProfile;
var normalizeProfile = Logic.normalizeProfile;
var normalizeProfileStore = Logic.normalizeProfileStore;
var migrateLegacyStorage = Logic.migrateLegacyStorage;
var buildBackup = Logic.buildBackup;
var parseBackup = Logic.parseBackup;
var planStorageLoad = Logic.planStorageLoad;
var parentChallenge = Logic.parentChallenge;
var updateLearning = Logic.updateLearning;
var buildSolution = Logic.buildSolution;
var TREASURES = Logic.TREASURES;
var dailyTreasureIndex = Logic.dailyTreasureIndex;
var countTreasures = Logic.countTreasures;
var taskDifficultyScore = Logic.taskDifficultyScore;
var vibrationForTask = Logic.vibrationForTask;
var SHOP_POWERUPS = Logic.SHOP_POWERUPS;
var SHOP_COSMETICS = Logic.SHOP_COSMETICS;
var VICTORY_MELODIES = Logic.VICTORY_MELODIES;
var earnedBadges = Logic.earnedBadges;

/* ================================================================== */

// Tables-mode learning engine (loaded by index.html in the browser).
// Without the engine (e.g. a stale index.html) the app shows load_error.
var Tables =
  typeof TablesEngine !== "undefined"
    ? TablesEngine
    : typeof require === "function"
      ? require("./tables.js")
      : null;
// Column multiplication (loaded by index.html in the browser).
var Columns =
  typeof ColumnsEngine !== "undefined"
    ? ColumnsEngine
    : typeof require === "function"
      ? require("./columns.js")
      : null;
// One character per table (loaded by index.html in the browser).
var Characters =
  typeof TableCharacters !== "undefined"
    ? TableCharacters
    : typeof require === "function"
      ? require("./characters.js")
      : null;

// The mascot that reacts to answers (loaded by index.html in the browser).
var Mascots =
  typeof MascotKit !== "undefined"
    ? MascotKit
    : typeof require === "function"
      ? require("./mascots.js")
      : null;

function startApp() {
  /* ---------------- Storage helpers ---------------- */
  var STORAGE_KEYS = {
    lang: "ms_lang",
    settings: "ms_settings",
    progress: "ms_progress",
    profiles: "ms_profiles",
    migrated: "ms_migrated",
    corrupt: "ms_profiles_corrupt",
    backupDate: "ms_backup_date",
  };

  function storageGet(key, fallback) {
    try {
      var raw = localStorage.getItem(key);
      return raw === null ? fallback : JSON.parse(raw);
    } catch (e) {
      return fallback;
    }
  }
  // True when the value was written; false when storage refused it (full,
  // blocked, private mode). Callers that must be sure check the result.
  function storageSet(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (e) {
      return false;
    }
  }

  /* ---------------- App state ---------------- */
  // Until a player is chosen, settings and progress are throwaway defaults
  // that are never saved; afterwards they point into the active profile.
  var state = {
    lang: storageGet(STORAGE_KEYS.lang, null),
    store: null,
    profile: null,
    settings: normalizeSettings(),
    progress: defaultProgress(),
    selectedMode: "add",
    selectedDiff: "adaptive",
    mascotTimer: null,
    mascotCounts: {},
    lastPoke: null,
    editingId: "",
    gate: null,
    run: null,
    timerId: null,
    stageTimerId: null,
    stageDeadline: 0,
    stageFn: null,
    pausedStage: null,
    pauseOpener: null,
    lastRunKind: "classic",
    persisted: null, // unknown until the parents area asks (H-61)
  };

  var bootDict = I18N[state.lang] || I18N.es;
  var rawProfiles = null;
  var wasMigrated = false;
  try {
    rawProfiles = localStorage.getItem(STORAGE_KEYS.profiles);
    wasMigrated = localStorage.getItem(STORAGE_KEYS.migrated) === "1";
  } catch (e) {
    /* Storage unavailable: start empty. */
  }
  var loadPlan = planStorageLoad(rawProfiles, wasMigrated);
  // When a damaged store could not be copied aside, it is left untouched
  // rather than replaced: the unreadable data may still be recoverable.
  var keepDamaged = false;
  if (loadPlan.damaged) {
    try {
      // Never overwrite an earlier damaged copy.
      var corruptKey = STORAGE_KEYS.corrupt;
      if (localStorage.getItem(corruptKey) !== null) {
        corruptKey += "_" + Date.now();
      }
      localStorage.setItem(corruptKey, rawProfiles);
    } catch (e) {
      keepDamaged = true;
    }
  }
  state.store = migrateLegacyStorage(
    loadPlan.damaged ? null : storageGet(STORAGE_KEYS.profiles, null),
    loadPlan.useLegacy ? storageGet(STORAGE_KEYS.progress, null) : null,
    loadPlan.useLegacy ? storageGet(STORAGE_KEYS.settings, null) : null,
    bootDict.profile_default_name.replace("{n}", "1"),
  );

  // Persist the whole profile store (settings and progress of every child).
  function saveProfiles() {
    if (keepDamaged) return false;
    if (state.storeStale)
      return storageSet(STORAGE_KEYS.profiles, mergedStore());
    return storageSet(STORAGE_KEYS.profiles, state.store);
  }
  // Another tab changed the store during this round: write its version, and
  // lay this tab's round results (progress and tables) over its copy of the
  // active profile, so a rename or a setting changed there is not lost.
  function mergedStore() {
    var other = normalizeProfileStore(storageGet(STORAGE_KEYS.profiles, null));
    var mine = state.profile;
    if (!mine) return other;
    var found = false;
    other.profiles = other.profiles.map(function (p) {
      if (p.id !== mine.id) return p;
      found = true;
      return Object.assign({}, p, {
        progress: mine.progress,
        tables: mine.tables,
      });
    });
    if (!found) other.profiles.push(mine);
    return other;
  }
  saveProfiles();
  // From now on the pre-profile keys are never read again.
  try {
    localStorage.setItem(STORAGE_KEYS.migrated, "1");
  } catch (e) {
    /* Storage unavailable. */
  }

  /* ---------------- i18n ---------------- */
  function t(key, vars) {
    var dict = I18N[state.lang] || I18N.en;
    var value = dict[key];
    if (value === undefined) value = I18N.en[key]; // fall back to English
    if (value === undefined) value = key;
    if (vars) {
      value = value.replace(/\{(\w+)\}/g, function (match, name) {
        return vars[name] !== undefined ? vars[name] : match;
      });
    }
    return value;
  }

  function applyI18n() {
    var lang = state.lang || "es";
    var meta =
      LANGUAGES.filter(function (l) {
        return l.code === lang;
      })[0] || LANGUAGES[0];
    document.documentElement.setAttribute("lang", lang);
    document.documentElement.setAttribute("dir", meta.dir);

    var nodes = document.querySelectorAll("[data-i18n]");
    nodes.forEach(function (node) {
      node.textContent = t(node.getAttribute("data-i18n"));
    });
    // Accessible names and tooltips that are not visible text.
    document.querySelectorAll("[data-i18n-aria]").forEach(function (node) {
      node.setAttribute("aria-label", t(node.getAttribute("data-i18n-aria")));
    });
    document.querySelectorAll("[data-i18n-title]").forEach(function (node) {
      node.setAttribute("title", t(node.getAttribute("data-i18n-title")));
    });
  }

  /* ---------------- Modal dialogs ---------------- */
  // While a dialog is open the app behind it is inert, so the keyboard and
  // screen readers stay inside it (the dialogs are siblings of #app).
  function syncModalInert() {
    var app = document.getElementById("app");
    if (!app) return;
    var open = [
      els.pauseOverlay,
      els.introOverlay,
      els.parentGate,
      els.shopOverlay,
    ].some(function (overlay) {
      return overlay && !overlay.hidden;
    });
    app.inert = open;
  }

  /* ---------------- Screen routing ---------------- */
  function showScreen(id) {
    // The refund notice lasts seconds; it never follows into a round.
    if (id === "screen-game" || id === "screen-columns") {
      document.querySelectorAll('[data-toast="refund"]').forEach(function (n) {
        n.parentNode.removeChild(n);
      });
    }
    var screens = document.querySelectorAll(".screen");
    screens.forEach(function (s) {
      s.classList.toggle("is-active", s.id === id);
    });
    // The decorative sky stays out of the game screen (see game.css).
    document.body.classList.toggle("is-game", id === "screen-game");
    // The home screens take the whole window (see home.css).
    var active = document.getElementById(id);
    document.body.classList.toggle(
      "is-home",
      !!active && active.classList.contains("screen--home"),
    );
    // Other screens that take the whole window (see screens.css).
    document.body.classList.toggle(
      "is-full",
      !!active && active.classList.contains("screen--full"),
    );
    if (id !== "screen-game") clearSparks();
    scheduleAim();
  }

  /* ---------------- Element references ---------------- */
  var els = {
    languageGrid: document.getElementById("language-grid"),
    profileGrid: document.getElementById("profile-grid"),
    whoEmpty: document.getElementById("who-empty"),
    settingsLanguageGrid: document.getElementById("settings-language-grid"),
    menuCoins: document.getElementById("menu-coins"),
    menuTreasures: document.getElementById("menu-treasures"),
    menuBadges: document.getElementById("menu-badges"),
    homeCoins: document.getElementById("home-coins"),
    homeCharacters: document.getElementById("home-characters"),
    gameScreen: document.getElementById("screen-game"),
    map: document.querySelector("#screen-game .map"),
    treasureTotal: document.getElementById("treasure-total"),
    treasureGrid: document.getElementById("treasure-grid"),
    mascotGrid: document.getElementById("mascot-grid"),
    homeMascot: document.getElementById("home-mascot"),
    menuMascot: document.getElementById("menu-mascot"),
    menuTitle: document.getElementById("menu-title"),
    homeGreeting: document.getElementById("home-greeting"),
    gameStreak: document.getElementById("game-streak"),
    gameCoins: document.getElementById("game-coins"),
    gameTimer: document.getElementById("game-timer"),
    gameTimerChip: document.getElementById("game-timer-chip"),
    question: document.getElementById("game-question"),
    answerDisplay: document.getElementById("answer-display"),
    feedback: document.getElementById("feedback"),
    hint: document.getElementById("hint"),
    numpad: document.getElementById("numpad"),
    mapSvg: document.getElementById("map-svg"),
    // Filled by buildMap() (the map is rebuilt on rotation).
    mapStations: null,
    mapPath: null,
    mapTrail: null,
    mapMarker: null,
    mapProgress: document.getElementById("map-progress"),
    sumStars: document.getElementById("sum-stars"),
    sumCoins: document.getElementById("sum-coins"),
    sumAccuracy: document.getElementById("sum-accuracy"),
    sumAccuracyLbl: document.getElementById("sum-accuracy-lbl"),
    sumProgressLine: document.getElementById("sum-progress-line"),
    sumStreak: document.getElementById("sum-streak"),
    sumStreakTile: document.getElementById("sum-streak-tile"),
    badgeShelf: document.getElementById("badge-shelf"),
    treasureLine: document.getElementById("treasure-line"),
    chest: document.getElementById("chest"),
    treasureReveal: document.getElementById("treasure-reveal"),
    pauseOverlay: document.getElementById("pause-overlay"),
    introOverlay: document.getElementById("intro-overlay"),
    introTitle: document.getElementById("intro-title"),
    introCharacter: document.getElementById("intro-character"),
    introNumber: document.getElementById("intro-number"),
    introBlocks: document.getElementById("intro-blocks"),
    fxLayer: document.getElementById("fx-layer"),
    backupFile: document.getElementById("backup-file"),
    backupStatus: document.getElementById("backup-status"),
    backupLast: document.getElementById("backup-last"),
    colProgress: document.getElementById("col-progress"),
    colGrid: document.getElementById("col-grid"),
    colPad: document.getElementById("col-pad"),
    colFeedback: document.getElementById("col-feedback"),
    backupPersist: document.getElementById("backup-persist"),
    howtoBody: document.querySelector(".howto-body"),
    toggleSound: document.getElementById("toggle-sound"),
    toggleMusic: document.getElementById("toggle-music"),
    toggleTimer: document.getElementById("toggle-timer"),
    toggleBlitz: document.getElementById("toggle-blitz"),
    toggleQuick: document.getElementById("toggle-quick"),
    toggleChoices: document.getElementById("toggle-choices"),
    toggleSetbacks: document.getElementById("toggle-setbacks"),
    parentGate: document.getElementById("parent-gate"),
    gateQuestion: document.getElementById("gate-question"),
    gateInput: document.getElementById("gate-input"),
    gateFeedback: document.getElementById("gate-feedback"),
    parentProfiles: document.getElementById("parent-profiles"),
    editName: document.getElementById("edit-name"),
    editMainMode: document.getElementById("edit-main-mode"),
    editTheme: document.getElementById("edit-theme"),
    editStations: document.getElementById("edit-stations"),
    albumTitle: document.getElementById("album-title"),
    albumSummary: document.getElementById("album-summary"),
    albumGrid: document.getElementById("album-grid"),
    albumLegend: document.getElementById("album-legend"),
    numpadWrap: document.getElementById("numpad-wrap"),
    choices: document.getElementById("choices"),
    powerups: document.getElementById("powerups"),
    powerupTip: document.getElementById("powerup-tip"),
    checkBtn: document.querySelector('[data-action="check"]'),
    timeBar: document.getElementById("time-bar"),
    timeBarFill: document.getElementById("time-bar-fill"),
    timeWarning: document.getElementById("time-warning"),
    blitzTag: document.getElementById("blitz-tag"),
    comboTag: document.getElementById("combo-tag"),
    mascot: document.getElementById("mascot"),
    mascotBubble: document.getElementById("mascot-bubble"),
    reviewBox: document.getElementById("review-box"),
    reviewList: document.getElementById("review-list"),
  };

  /* ---------------- Optional sound (synthesised, no asset files) ---------------- */
  var audioCtx = null;
  function beep(frequency, durationMs, type) {
    if (!state.settings.sound) return;
    try {
      var Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      if (!audioCtx) audioCtx = new Ctx();
      var osc = audioCtx.createOscillator();
      var gain = audioCtx.createGain();
      osc.type = type || "sine";
      osc.frequency.value = frequency;
      gain.gain.value = 0.06;
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      gain.gain.exponentialRampToValueAtTime(
        0.0001,
        audioCtx.currentTime + durationMs / 1000,
      );
      osc.stop(audioCtx.currentTime + durationMs / 1000);
    } catch (e) {
      /* Audio is a nice-to-have; ignore failures. */
    }
  }

  /* ---------------- Header / menu stats ---------------- */
  function refreshMenuStats() {
    els.menuCoins.textContent = state.progress.coins;
    els.menuTreasures.textContent = state.progress.treasures;
    els.menuBadges.textContent = state.progress.badges.length;
    els.homeCoins.textContent = state.progress.coins;
  }

  /* ---------------- Language grids ---------------- */
  function buildLanguageButton(meta, onPick) {
    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "lang-btn";
    btn.setAttribute("lang", meta.code);
    btn.setAttribute("data-lang", meta.code);
    if (meta.code === state.lang) btn.classList.add("is-selected");
    var flag = document.createElement("span");
    flag.className = "flag";
    flag.setAttribute("aria-hidden", "true");
    flag.textContent = meta.flag;
    var label = document.createElement("span");
    label.textContent = meta.label;
    btn.appendChild(flag);
    btn.appendChild(label);
    btn.addEventListener("click", function () {
      onPick(meta.code);
    });
    return btn;
  }

  function renderLanguageGrids() {
    els.languageGrid.innerHTML = "";
    els.settingsLanguageGrid.innerHTML = "";
    LANGUAGES.forEach(function (meta) {
      els.languageGrid.appendChild(
        buildLanguageButton(meta, function (code) {
          setLanguage(code);
          goToProfiles();
        }),
      );
      els.settingsLanguageGrid.appendChild(
        buildLanguageButton(meta, function (code) {
          setLanguage(code);
          renderLanguageGrids();
        }),
      );
    });
  }

  function setLanguage(code) {
    state.lang = code;
    storageSet(STORAGE_KEYS.lang, code);
    applyI18n();
    refreshDynamicText();
  }

  // "Cómo jugar": the tables text for a tables profile, the classic one (with
  // the list of other games) otherwise.
  function renderHowto() {
    var tablesHome = !!state.profile && state.settings.mainMode === "tables";
    document.querySelector(".howto-list").hidden = tablesHome;
    els.howtoBody.textContent = t(
      tablesHome ? "howto_body" : "howto_body_classic",
    );
  }
  function renderNumpadLabels() {
    var label = function (key, text) {
      document
        .querySelectorAll('[data-key="' + key + '"]')
        .forEach(function (node) {
          node.setAttribute("aria-label", t(text));
        });
    };
    label("clear", "key_clear");
    label("del", "key_delete");
  }

  // Refresh strings that are not driven by [data-i18n] attributes.
  function refreshDynamicText() {
    describeMode();
    renderHowto();
    applyTheme();
    renderNumpadLabels();
    renderDataSafety();
    if (state.run) updateMapProgressLabel();
    if (els.introOverlay && !els.introOverlay.hidden) {
      els.introTitle.textContent = t("intro_title", { n: intro.table });
    }
    if (state.profile) {
      renderHomeGreeting();
      renderHomeCharacters();
    }
    if (els.mascotGrid && els.mascotGrid.childNodes.length) {
      renderMascotPicker();
    }
  }

  /* ---------------- Number pad ---------------- */
  var currentInput = "";
  function buildNumpad() {
    if (!els.numpad) return;
    var layout = [
      "1",
      "2",
      "3",
      "4",
      "5",
      "6",
      "7",
      "8",
      "9",
      "clear",
      "0",
      "del",
    ];
    els.numpad.innerHTML = "";
    layout.forEach(function (item) {
      var key = document.createElement("button");
      key.type = "button";
      key.className = "key";
      key.setAttribute("data-key", item);
      if (item === "clear" || item === "del") key.className += " key--action";
      if (item === "clear") {
        key.textContent = "C";
        key.setAttribute("aria-label", t("key_clear"));
      } else if (item === "del") {
        key.textContent = "\u232B";
        key.setAttribute("aria-label", t("key_delete"));
      } else {
        key.textContent = item;
      }
      key.addEventListener("click", function () {
        handleKey(item);
      });
      els.numpad.appendChild(key);
    });
  }

  function handleKey(item) {
    if (item === "clear") {
      currentInput = "";
    } else if (item === "del") {
      currentInput = currentInput.slice(0, -1);
    } else if (/^[0-9]$/.test(item)) {
      if (
        currentInput.length < 3 &&
        activeTask &&
        Number(currentInput + item) <= answerRange(activeTask).max
      )
        currentInput += item;
    }
    renderAnswer();
  }

  function renderAnswer() {
    if (!els.answerDisplay) return;
    els.answerDisplay.textContent = currentInput === "" ? "_" : currentInput;
    els.answerDisplay.classList.remove("is-right", "is-wrong");
  }

  /* ---------------- Adventure run ---------------- */
  var DIFF_START_LEVEL = {
    easy: START_LEVEL,
    medium: 3,
    hard: 5,
    adaptive: START_LEVEL,
  };

  // Fields shared by classic and tables rounds.
  function newRun(kind, total) {
    return {
      kind: kind,
      milestones: [],
      index: 0,
      total: total,
      correct: 0,
      firstTry: 0,
      attemptsOnCurrent: 0,
      stars: 0,
      coins: 0,
      streak: 0,
      bestStreak: 0,
      combo: 1,
      blitzWins: 0,
      timeBonus: 0,
      starStations: [],
      missed: [],
      taskStart: 0,
      newBadges: [],
    };
  }

  // Stop every timer and pending transition before a new round starts.
  function resetRunTimers() {
    stopMelody();
    stopTimer();
    clearStageTimer();
    state.pausedStage = null;
    window.clearTimeout(state.nextTaskId);
    state.awaitingNext = false;
  }

  function startRun() {
    resetRunTimers();
    state.lastRunKind = "classic";
    var total = state.settings.quick ? 10 : 25;
    state.run = newRun("classic", total);
    state.run.mode = state.selectedMode;
    state.run.diff = state.selectedDiff;
    state.run.level = DIFF_START_LEVEL[state.selectedDiff] || START_LEVEL;
    state.run.modes = createRoundModes(state.selectedMode, total);
    hideComboTag();
    els.gameStreak.textContent = 0;
    els.gameCoins.textContent = 0;
    buildMap(total);
    applyMapTheme();
    if (els.powerups) els.powerups.hidden = false;
    renderPowerups();
    els.gameScreen.setAttribute("data-kind", "classic");
    // A round that may time a task keeps the time row's room in the bar, so
    // the map below does not move from one task to the next (H-36).
    els.gameScreen.toggleAttribute(
      "data-timed",
      !!(state.settings.timer || state.settings.blitz),
    );
    // Typing needs the number pad and Check: a taller panel in portrait.
    els.gameScreen.setAttribute(
      "data-entry",
      state.settings.choices ? "choices" : "typed",
    );
    showScreen("screen-game");
    // After the screen is shown, so the toast can sit under its top bar.
    grantDailyBonus();
    nextTask();
  }

  /* ---------------- Column multiplication ---------------- */
  var COLUMN_PLACES = ["col_units", "col_tens", "col_hundreds", "col_thousands"];
  // What was written: result[i] and carry[i] by column, 0 = units.
  var columns = null;

  function startColumnsRun() {
    resetRunTimers();
    state.lastRunKind = "columns";
    state.run = newRun("columns", Columns.ROUND_SIZE);
    var saved = state.progress.columns;
    state.run.digits = Columns.normalizeLevel(saved && saved.level);
    state.run.problem = null;
    buildColumnsPad();
    nextColumnsProblem();
    showScreen("screen-columns");
    grantDailyBonus();
  }

  function nextColumnsProblem() {
    var run = state.run;
    if (!run || run.kind !== "columns") return;
    var last = run.problem;
    var problem;
    do {
      problem = Columns.generateProblem(run.digits);
    } while (last && problem.a === last.a && problem.b === last.b);
    run.problem = problem;
    run.attempts = 0;
    run.failedStep = "";
    run.locked = false;
    var width = run.digits + 1;
    var order = ["r0"];
    for (var i = 1; i < width; i++) order.push("c" + i, "r" + i);
    columns = { boxes: {}, order: order, cursor: "r0" };
    order.forEach(function (name) {
      columns.boxes[name] = "";
    });
    els.colProgress.textContent = t("col_progress", {
      n: run.index + 1,
      total: run.total,
    });
    els.colFeedback.textContent = "";
    showReaction("neutral");
    buildColumnsGrid();
  }

  function columnsCell(row, text) {
    var cell = document.createElement("span");
    cell.className = "col-cell";
    cell.textContent = text;
    row.appendChild(cell);
  }
  function columnsBox(row, name) {
    var box = document.createElement("button");
    box.type = "button";
    box.className = "col-box col-box--" + name.charAt(0);
    box.setAttribute("data-box", name);
    box.addEventListener("click", function () {
      columns.cursor = name;
      paintColumns();
    });
    row.appendChild(box);
  }
  // The grid reads left to right, so the highest column is built first.
  function buildColumnsGrid() {
    var problem = state.run.problem;
    var top = String(problem.a);
    var width = top.length + 1;
    var grid = els.colGrid;
    grid.innerHTML = "";
    grid.setAttribute("data-a", problem.a);
    grid.setAttribute("data-b", problem.b);
    grid.style.setProperty("--cols", width + 1);
    var row = function (kind) {
      var node = document.createElement("div");
      node.className = "col-row col-row--" + kind;
      grid.appendChild(node);
      return node;
    };
    var carries = row("carry");
    var number = row("top");
    var times = row("times");
    var result = row("result");
    [carries, number, times, result].forEach(function (node, index) {
      // The sign column, left of the digits.
      columnsCell(node, index === 2 ? "×" : "");
    });
    for (var i = width - 1; i >= 0; i--) {
      if (i > 0) columnsBox(carries, "c" + i);
      else columnsCell(carries, "");
      columnsCell(number, top.charAt(top.length - 1 - i));
      columnsCell(times, i === 0 ? String(problem.b) : "");
      columnsBox(result, "r" + i);
    }
    paintColumns();
  }

  function columnsBoxNode(name) {
    return els.colGrid.querySelector('[data-box="' + name + '"]');
  }
  function paintColumns() {
    columns.order.forEach(function (name) {
      var node = columnsBoxNode(name);
      var wrong = node.classList.contains("is-wrong");
      node.textContent = columns.boxes[name];
      if (wrong) node.appendChild(markIcon(false));
      node.classList.toggle("is-cursor", name === columns.cursor);
      node.setAttribute(
        "aria-label",
        t(name.charAt(0) === "r" ? "col_box_result" : "col_box_carry", {
          place: t(COLUMN_PLACES[Number(name.slice(1))]),
        }) + (columns.boxes[name] ? ": " + columns.boxes[name] : ""),
      );
    });
    var skip = els.colPad.querySelector('[data-key="skip"]');
    skip.disabled = columns.cursor.charAt(0) !== "c";
  }

  function buildColumnsPad() {
    els.colPad.innerHTML = "";
    "1 2 3 4 5 6 7 8 9 skip 0 del".split(" ").forEach(function (item) {
      var key = document.createElement("button");
      key.type = "button";
      key.className = "key";
      key.setAttribute("data-key", item);
      if (item === "skip") {
        key.className += " key--action key--word";
        key.textContent = t("col_skip");
      } else if (item === "del") {
        key.className += " key--action";
        key.textContent = "\u232B";
        key.setAttribute("aria-label", t("key_delete"));
      } else {
        key.textContent = item;
      }
      key.addEventListener("click", function () {
        handleColumnsKey(item);
      });
      els.colPad.appendChild(key);
    });
  }

  function clearColumnsMark(name) {
    var node = columnsBoxNode(name);
    node.classList.remove("is-wrong");
  }
  function handleColumnsKey(item) {
    if (!state.run || state.run.kind !== "columns" || state.run.locked) return;
    var order = columns.order;
    var at = order.indexOf(columns.cursor);
    var name = columns.cursor;
    if (item === "del") {
      if (columns.boxes[name] === "" && at > 0) name = order[at - 1];
      columns.cursor = name;
      columns.boxes[name] = "";
      clearColumnsMark(name);
    } else {
      if (item === "skip" && name.charAt(0) !== "c") return;
      columns.boxes[name] = item === "skip" ? "" : item;
      clearColumnsMark(name);
      columns.cursor = order[Math.min(at + 1, order.length - 1)];
    }
    paintColumns();
  }

  // The first miss names the step; a second one on it shows the sum.
  function columnsHint(miss) {
    var run = state.run;
    var list = Columns.steps(run.problem.a, run.problem.b);
    if (miss.kind === "last") {
      // Nothing is multiplied there: it holds the last carry, if any.
      var last = list[list.length - 1].carryOut;
      var again = run.failedStep === miss.column + miss.kind;
      if (!last) return t("col_last_nothing");
      return t(again ? "col_last_write" : "col_last", {
        k: last,
        place: t(COLUMN_PLACES[miss.column - 1]),
      });
    }
    var step = list[miss.column];
    var vars = {
      b: run.problem.b,
      d: step.digit,
      place: t(COLUMN_PLACES[miss.column]),
    };
    if (run.failedStep === miss.column + miss.kind) {
      vars.plus = step.carryIn ? " + " + step.carryIn : "";
      vars.p = step.product;
      vars.w = step.write;
      vars.k = step.carryOut;
      return t(step.carryOut ? "col_solve" : "col_solve_nocarry", vars);
    }
    if (miss.kind === "carry") {
      return t(step.carryIn ? "col_hint_carry_plus" : "col_hint_carry", vars);
    }
    if (!miss.column) return t("col_hint_units", vars);
    return t(step.carryIn ? "col_hint_digit" : "col_hint_digit_nocarry", vars);
  }

  function submitColumns() {
    var run = state.run;
    if (!run || run.kind !== "columns" || run.locked) return;
    var result = [];
    var carry = [];
    for (var i = 0; i <= run.digits; i++) {
      result.push(columns.boxes["r" + i]);
      carry.push(i ? columns.boxes["c" + i] : "");
    }
    if (!result.join("")) return;
    var outcome = Columns.check(run.problem.a, run.problem.b, result, carry);
    columns.order.forEach(clearColumnsMark);
    if (!outcome.ok) {
      run.attempts++;
      els.colFeedback.textContent = columnsHint(outcome);
      run.failedStep = outcome.column + outcome.kind;
      // A bad carry spoils the next column: mark both, not the digit that
      // was right. The cursor goes to the first one to fix.
      var next = outcome.column + 1;
      var marked =
        outcome.kind === "carry"
          ? ["c" + next, "r" + next]
          : ["r" + outcome.column];
      marked.forEach(function (name) {
        columnsBoxNode(name).classList.add("is-wrong");
      });
      columns.cursor = marked[0];
      paintColumns();
      showReaction(Mascots.reactionFor("wrong", run.attempts));
      beep(160, 240, "sawtooth");
      return;
    }
    run.locked = true;
    run.correct++;
    // Coins and stars are only earned at the first try, as in other rounds.
    if (!run.attempts) {
      run.firstTry++;
      run.stars++;
      run.coins++;
      state.progress.stars = (state.progress.stars || 0) + 1;
    }
    run.index++;
    els.colFeedback.textContent = t("col_right");
    els.colFeedback.appendChild(markIcon(true));
    showReaction(Mascots.reactionFor("correct", run.index));
    beep(660, 140, "triangle");
    paintColumns();
    state.nextTaskId = window.setTimeout(function () {
      if (run.index >= run.total) finishRun();
      else nextColumnsProblem();
    }, 1200);
  }

  // Tables mode: a per-fact round from the engine, always typed, no tray.
  function startTablesRun() {
    resetRunTimers();
    state.lastRunKind = "tables";
    var total = state.settings.tableStations;
    var today = Tables.localDateKey(new Date());
    state.run = newRun("tables", total);
    state.run.round = Tables.buildTablesRound(
      state.profile.tables,
      today,
      total,
    );
    state.run.cursor = 0;
    state.run.tablesBefore = JSON.parse(JSON.stringify(state.profile.tables));
    state.run.stage = "ask";
    hideComboTag();
    els.gameStreak.textContent = 0;
    els.gameCoins.textContent = 0;
    buildMap(total);
    applyMapTheme();
    if (els.powerups) els.powerups.hidden = true;
    // Tables layout: fixed hint slot, two columns on a tablet (styles.css).
    els.gameScreen.setAttribute("data-kind", "tables");
    els.gameScreen.toggleAttribute("data-timed", !!state.settings.timer);
    els.gameScreen.setAttribute("data-entry", "typed");
    showScreen("screen-game");
    grantDailyBonus();
    presentTables(
      Tables.tablesToPresent(state.run.round, state.profile.tables),
      nextTablesStation,
    );
  }

  // Introduce each table in order, marking it presented once it is seen to
  // the end; leaving halfway means it is presented again next time.
  function presentTables(queue, onDone) {
    if (!queue.length) {
      onDone();
      return;
    }
    var table = queue[0];
    showTableIntro(table, function () {
      state.profile.tables = Tables.markPresented(state.profile.tables, table);
      saveProfiles();
      presentTables(queue.slice(1), onDone);
    });
  }

  // Next station of whichever kind of round is running.
  function nextStation() {
    if (!state.run) return;
    if (state.run.kind === "tables") nextTablesStation();
    else nextTask();
  }

  function nextTablesStation() {
    var run = state.run;
    if (!run) return;
    // run.cursor walks run.round; run.index is the map station.
    if (run.index >= run.total) {
      finishRun();
      return;
    }
    // Setbacks can run the round out before the last station: add more.
    if (run.cursor >= run.round.length) {
      run.extraChunks = (run.extraChunks || 0) + 1;
      run.round = Tables.appendRound(
        run.round,
        Tables.buildTablesRound(
          state.profile.tables,
          Tables.localDateKey(new Date()),
          5,
        ),
      );
    }
    var item = run.round[run.cursor];
    var a = item.a;
    var b = item.b;
    run.stage = "ask";
    run.setbackDone = false;
    activeTask = {
      type: "mul",
      operands: [a, b],
      text: a + " \u00d7 " + b + " =",
      answer: a * b,
      choice: false,
      // Visible timer only if the profile asks for it (Blitz is ignored).
      timed: !!state.settings.timer,
      item: item,
    };
    currentInput = "";
    showQuestion(activeTask.text);
    els.feedback.textContent = "";
    els.feedback.className = "feedback";
    els.hint.className = "hint";
    els.hint.onclick = null;
    els.hint.hidden = true;
    els.hint.textContent = "";
    els.hint.setAttribute("data-stage", "ask");
    renderAnswer();
    setupAnswerMode();
    moveWalker(run.index);
    updateMapProgressLabel();
    run.taskStart = now();
    run.wrong = 0;
    run.typed = null;
    restartTimer();
    startStageTimer(Tables.HINT_FALLBACK_MS, enterHintStage);
  }

  // One pending stage change (hint, then answer) of the tables cycle.
  function startStageTimer(ms, fn) {
    clearStageTimer();
    state.stageFn = fn;
    state.stageDeadline = Date.now() + ms;
    state.stageTimerId = window.setTimeout(function () {
      state.stageTimerId = null;
      state.stageFn = null;
      fn();
    }, ms);
  }
  function clearStageTimer() {
    if (state.stageTimerId) window.clearTimeout(state.stageTimerId);
    state.stageTimerId = null;
    state.stageFn = null;
    state.stageDeadline = 0;
  }

  // Hint stage: a × b blocks plus a trick that never names the result.
  // keepFace: the hint follows a wrong answer or a timeout, so the mascot keeps
  // the face that event gave it and only the bubble changes.
  function enterHintStage(keepFace) {
    if (!state.run || state.run.kind !== "tables" || !activeTask) return;
    var a = activeTask.operands[0];
    var b = activeTask.operands[1];
    state.run.stage = "hint";
    // What she already typed stays: the hint helps her finish it.
    els.hint.textContent = "";
    var grid = document.createElement("div");
    grid.className = "blocks";
    grid.setAttribute("aria-hidden", "true");
    // Block size comes from the larger side, so the grid stays ~100 px.
    grid.style.setProperty("--n", String(Math.max(a, b)));
    grid.style.gridTemplateColumns = "repeat(" + b + ", var(--cell))";
    for (var i = 0; i < a * b; i++) {
      var block = document.createElement("span");
      block.className = "block";
      grid.appendChild(block);
    }
    var trick = Tables.tablesTrick(a, b);
    var line = document.createElement("p");
    line.className = "hint-trick";
    line.textContent = t(trick.key, trick.vars);
    els.hint.appendChild(grid);
    els.hint.appendChild(line);
    els.hint.setAttribute("data-stage", "hint");
    els.hint.hidden = false;
    mascotSay(t("tables_hint_intro"), keepFace ? null : "help");
    startStageTimer(Tables.ANSWER_DELAY_MS, enterAnswerStage);
  }

  // Answer stage: show the result; she types it to move on (no timer).
  function enterAnswerStage() {
    if (!state.run || state.run.kind !== "tables" || !activeTask) return;
    if (state.run.stage === "answer") return;
    clearStageTimer();
    // The visible timer ends here and stays off (also after a pause).
    stopTimer();
    activeTask.timed = false;
    state.run.stage = "answer";
    // After two extra chunks she is not sent back any more: the round ends.
    if (
      state.settings.setbacks &&
      !state.run.setbackDone &&
      (state.run.extraChunks || 0) < 2
    ) {
      goBackOnMiss(3);
      state.run.setbackDone = true;
    }
    var line = document.createElement("p");
    line.className = "hint-answer";
    line.textContent = t("tables_write_it", {
      q: activeTask.operands[0] + " \u00d7 " + activeTask.operands[1],
      answer: activeTask.answer,
    });
    els.hint.appendChild(line);
    els.hint.setAttribute("data-stage", "answer");
    els.hint.hidden = false;
  }

  function submitTablesAnswer(value) {
    var run = state.run;
    if (value === activeTask.answer) {
      clearStageTimer();
      var elapsed = run.taskStart ? Math.max(0, now() - run.taskStart) : 0;
      var outcome = Tables.classifyOutcome(run.stage, elapsed);
      var factTables = Tables.factTables(activeTask.item.key);
      var fillsBefore = factTables.map(function (table) {
        return Tables.characterFill(state.profile.tables, table);
      });
      state.profile.tables = Tables.recordTablesAnswer(
        state.profile.tables,
        activeTask.item,
        outcome,
        Math.round(elapsed),
        Tables.localDateKey(new Date()),
        { wrong: run.wrong, typed: run.typed },
      );
      saveProfiles();
      // Needed help: the fact comes back a few stations later (if it fits).
      if (outcome === "hint" || outcome === "answer") {
        run.round = Tables.scheduleRetry(run.round, run.cursor);
      }
      rewardCorrect(outcome === "fast" || outcome === "slow");
      // After the praise, so the character news is what stays on screen.
      announceFillMilestones(factTables, fillsBefore);
      stopTimer();
      run.index++;
      run.cursor++;
      moveWalker(run.index);
      activeTask = null;
      state.nextTaskId = window.setTimeout(nextStation, 750);
      return;
    }
    // Wrong: no setback and no general learning record; just more help.
    run.wrong++;
    run.typed = value;
    run.streak = 0;
    run.combo = 1;
    hideComboTag();
    els.gameStreak.textContent = 0;
    // The answer stays hidden until the answer stage, so no solution here.
    setFeedback("wrong", t("feedback_wrong"));
    mascotSay(pickEncourage(), "wrong");
    haptic([8, 40, 8]);
    beep(180, 220, "sawtooth");
    currentInput = "";
    renderAnswer();
    els.answerDisplay.textContent = String(value);
    markDisplay("is-wrong");
    if (run.stage === "ask") enterHintStage(true);
    else if (run.stage === "hint") enterAnswerStage();
  }

  // The mascot announces when a table's character wakes up, is half full,
  // almost full or complete.
  function announceFillMilestones(factTables, fillsBefore) {
    var melodyTable = 0;
    factTables.forEach(function (table, i) {
      var after = Tables.characterFill(state.profile.tables, table);
      var milestone = Tables.fillMilestone(fillsBefore[i], after);
      if (!milestone) return;
      var message = t("char_" + milestone, {
        name: Characters.characterFor(table).name,
        n: table,
      });
      mascotSay(message, "milestone");
      var toast = showToast(message, "i-party");
      if (toast) {
        toast.setAttribute("data-milestone", milestone);
        toast.setAttribute("data-table", table);
      }
      melodyTable = table;
    });
    // One fact can reach a milestone in two tables: sing only the last one.
    if (melodyTable) playMelody(Characters.characterFor(melodyTable).melody);
  }

  // The first run of each calendar day grants a small welcome bonus, to gently
  // encourage the "little and often" habit that the research recommends.
  function grantDailyBonus() {
    // Local date, like the treasure of the day: in UTC-5 the day must not
    // change at 19:00.
    var today = Tables.localDateKey(new Date());
    if (state.progress.lastPlayed !== today) {
      state.progress.lastPlayed = today;
      var bonus = 3;
      state.progress.coins += bonus;
      saveProfiles();
      refreshMenuStats();
      showToast(t("daily_bonus", { n: bonus }), "i-sun");
    }
  }

  // ---- Treasure map (full-screen layer behind the bar and the card) ----
  // Route points per orientation (docs/mockups/ui/a-mapa.html), joined by a
  // smooth Catmull-Rom curve. The map is rebuilt when the orientation changes.
  var MAP_LAYOUTS = {
    land: {
      viewBox: "0 0 820 800",
      points: [
        [100, 690],
        [250, 725],
        [410, 665],
        [570, 705],
        [715, 615],
        [630, 500],
        [450, 470],
        [280, 425],
        [170, 300],
        [330, 195],
      ],
      islands: [
        [120, 170, 1.1],
        [690, 330, 0.9],
        [660, 760, 0.7],
      ],
      waves: [
        [30, 520],
        [480, 610],
        [80, 780],
        [560, 260],
      ],
    },
    port: {
      viewBox: "0 0 800 560",
      points: [
        [110, 430],
        [260, 458],
        [430, 438],
        [590, 458],
        [700, 382],
        [605, 290],
        [445, 258],
        [285, 262],
        [135, 205],
        [290, 150],
      ],
      islands: [
        [660, 160, 0.9],
        [110, 120, 0.7],
        [660, 540, 0.6],
      ],
      waves: [
        [40, 400],
        [450, 250],
        [300, 540],
      ],
    },
  };
  var SVG_NS = "http://www.w3.org/2000/svg";
  // Milestone centres of the current map ({ x, y, r } in map units).
  var mapStops = [];
  var mapFraction = null;

  function smoothPath(points) {
    var d = "M" + points[0][0] + " " + points[0][1];
    for (var i = 0; i < points.length - 1; i++) {
      var p0 = points[i - 1] || points[i];
      var p1 = points[i];
      var p2 = points[i + 1];
      var p3 = points[i + 2] || p2;
      d +=
        " C" +
        Math.round(p1[0] + (p2[0] - p0[0]) / 6) +
        "," +
        Math.round(p1[1] + (p2[1] - p0[1]) / 6) +
        " " +
        Math.round(p2[0] - (p3[0] - p1[0]) / 6) +
        "," +
        Math.round(p2[1] - (p3[1] - p1[1]) / 6) +
        " " +
        p2[0] +
        "," +
        p2[1];
    }
    return d;
  }

  function mapIsLandscape() {
    if (typeof window.matchMedia === "function")
      return window.matchMedia("(orientation: landscape)").matches;
    return window.innerWidth >= window.innerHeight;
  }

  var MAP_ISLAND =
    '<path class="map-island-sand" d="M-80 10c-20-60 40-95 95-80 60 5 90 40 70 85-20 40-110 55-165-5z"/>' +
    '<path class="map-island-grass" d="M-40 -5c-10-30 20-45 50-40 30 3 40 25 25 45-20 20-65 25-75-5z"/>' +
    '<g class="map-island-tree"><circle cx="-6" cy="-30" r="14"/>' +
    '<circle cx="22" cy="-22" r="11"/>' +
    '<rect x="-9" y="-26" width="6" height="22" rx="3"/></g>';
  var MAP_CHEST =
    '<symbol id="map-chest" viewBox="0 0 48 48">' +
    '<rect class="chest-wood" x="6" y="20" width="36" height="22" rx="5"/>' +
    '<path class="chest-lid" d="M6 24a18 12 0 0 1 36 0v-2a8 8 0 0 0-8-8H14a8 8 0 0 0-8 8z"/>' +
    '<rect class="chest-band" x="6" y="22" width="36" height="5"/>' +
    '<rect class="chest-lock" x="20" y="22" width="8" height="11" rx="2.5"/>' +
    '<circle class="chest-band" cx="24" cy="28" r="1.8"/></symbol>';

  // Draws the whole map for `total` stations: islands, dotted route, done
  // trail, journeyStops(total) stops (the last one is the chest) and the
  // position marker. The trail tip and the pin share one point of the path.
  function buildMap(total) {
    var layout = mapIsLandscape() ? MAP_LAYOUTS.land : MAP_LAYOUTS.port;
    var d = smoothPath(layout.points);
    var html = "<defs>" + MAP_CHEST + "</defs>";
    layout.islands.forEach(function (isl) {
      html +=
        '<g class="map-island" transform="translate(' +
        isl[0] +
        " " +
        isl[1] +
        ") scale(" +
        isl[2] +
        ')">' +
        MAP_ISLAND +
        "</g>";
    });
    layout.waves.forEach(function (w) {
      html +=
        '<path class="map-wave" d="M' +
        w[0] +
        " " +
        w[1] +
        'q10-12 20 0t20 0t20 0"/>';
    });
    html +=
      '<path id="map-path" class="map-path" d="' +
      d +
      '"/><path id="map-trail" class="map-trail" d="' +
      d +
      '"/><g id="map-stations"></g>' +
      '<g id="map-marker" class="map-marker"><g class="map-marker-bob">' +
      '<g transform="translate(0 -56) scale(0.85)">' +
      '<path class="map-marker-pin" d="M0 -34C-20 -34 -28 -18 -28 -6C-28 14 0 40 0 40C0 40 28 14 28 -6C28 -18 20 -34 0 -34Z"/>' +
      '<circle class="map-marker-dot" cy="-6" r="10"/></g></g></g>';
    els.mapSvg.setAttribute("viewBox", layout.viewBox);
    els.mapSvg.setAttribute(
      "data-orientation",
      layout === MAP_LAYOUTS.land ? "land" : "port",
    );
    els.mapSvg.innerHTML = html;
    els.mapPath = document.getElementById("map-path");
    els.mapTrail = document.getElementById("map-trail");
    els.mapStations = document.getElementById("map-stations");
    els.mapMarker = document.getElementById("map-marker");

    var path = els.mapPath;
    var length = path.getTotalLength ? path.getTotalLength() : 0;
    // A redraw (rotation) shows the current progress at once: no transition
    // until the trail and the marker are in place (H-44).
    els.mapTrail.style.transition = "none";
    mapFraction = null;
    if (length) {
      els.mapTrail.style.strokeDasharray = length + " " + length;
      els.mapTrail.style.strokeDashoffset = String(length);
    }
    var stops = journeyStops(total);
    mapStops = [];
    for (var k = 0; k < stops; k++) {
      var ratio = stops > 1 ? k / (stops - 1) : 0;
      var point =
        length && path.getPointAtLength
          ? path.getPointAtLength(ratio * length)
          : { x: layout.points[0][0], y: layout.points[0][1] };
      var chest = k === stops - 1;
      var stop = {
        x: Math.round(point.x * 10) / 10,
        y: Math.round(point.y * 10) / 10,
      };
      mapStops.push(stop);
      var g = document.createElementNS(SVG_NS, "g");
      g.setAttribute("class", "map-station" + (chest ? " is-chest" : ""));
      g.setAttribute("transform", "translate(" + stop.x + " " + stop.y + ")");
      g.dataset.index = String(k);
      g.innerHTML =
        '<circle class="map-station-pulse" r="' +
        (chest ? 52 : 40) +
        '"/><g class="map-station-body"><circle class="map-station-dot" r="' +
        (chest ? 40 : 20) +
        '"/>' +
        (chest
          ? '<use href="#map-chest" x="-27" y="-28" width="54" height="54"/>'
          : '<path class="map-station-check" d="M-7 0.5l4.7 4.7L7-4.8"/>' +
            '<text class="map-station-num" y="7">' +
            (k + 1) +
            "</text>") +
        "</g>";
      els.mapStations.appendChild(g);
    }
    moveWalker(state.run ? state.run.index : 0);
    // Commit the start state, then let later steps animate again.
    void els.mapTrail.getBoundingClientRect();
    els.mapTrail.style.transition = "";
  }

  // Moves the pin and the trail tip to the same point of the path: the
  // fraction of the journey (continuous, one step per answer, H-48). The pin
  // hangs from that point; stops up to the fraction light up (done), the last
  // one reached is the current one and the rest are ahead.
  function moveWalker(index) {
    if (!els.mapStations || !mapStops.length) return;
    var total = state.run ? state.run.total : 1;
    var i = clamp(index, 0, Math.max(0, total - 1));
    var path = els.mapPath;
    var fraction = journeyFraction(i, total);
    var len = path.getTotalLength ? path.getTotalLength() : 0;
    var point = len
      ? path.getPointAtLength(fraction * len)
      : { x: mapStops[0].x, y: mapStops[0].y };
    if (els.mapTrail && len) {
      els.mapTrail.style.strokeDashoffset = String(len - fraction * len);
    }
    var at = function (p) {
      return "translate(" + p.x + "px, " + p.y + "px)";
    };
    els.mapMarker.style.transform = at(point);
    if (len) slideMarker(mapFraction, fraction, len, at);
    mapFraction = fraction;
    var current = journeyStopFor(i, total);
    var stations = els.mapStations.querySelectorAll(".map-station");
    stations.forEach(function (s, k) {
      s.classList.toggle("is-done", k < current);
      s.classList.toggle("is-current", k === current);
      s.classList.toggle("is-future", k > current);
    });
  }

  // The marker goes along the route, not straight across a curve (H-52): its
  // keyframes are points of the path, with the duration and easing of the
  // trail. `from` is null on a redraw, which shows the progress at once.
  function slideMarker(from, to, len, at) {
    var marker = els.mapMarker;
    if (!marker.animate) return;
    marker.getAnimations().forEach(function (a) {
      a.cancel();
    });
    if (from === null || from === to) return;
    if (
      window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }
    var frames = [];
    for (var k = 0; k <= 12; k++) {
      var f = from + ((to - from) * k) / 12;
      frames.push({ transform: at(els.mapPath.getPointAtLength(f * len)) });
    }
    marker.animate(frames, { duration: 600, easing: "ease" });
  }

  // Rotating the tablet redraws the map for the new orientation.
  function wireMapOrientation() {
    if (typeof window.matchMedia !== "function") return;
    var query = window.matchMedia("(orientation: landscape)");
    var rebuild = function () {
      if (state.run) buildMap(state.run.total);
    };
    if (query.addEventListener) query.addEventListener("change", rebuild);
    else if (query.addListener) query.addListener(rebuild);
  }

  // The floating bar grows with the time row or a wrapped label; the map
  // (in portrait) starts below its measured bottom, so the bar never covers
  // a milestone, the marker or the chest (H-36).
  function wireMapRoom() {
    var screen = document.getElementById("screen-game");
    var bar = screen && screen.querySelector(".game-bar");
    if (!bar || typeof window.ResizeObserver !== "function") return;
    var update = function () {
      var rect = bar.getBoundingClientRect();
      if (!rect.height) return;
      screen.style.setProperty("--bar-h", Math.ceil(rect.bottom + 8) + "px");
    };
    new window.ResizeObserver(update).observe(bar);
  }

  function updateMapProgressLabel() {
    var n = Math.min(state.run.index + 1, state.run.total);
    els.mapProgress.textContent = t("station_progress", {
      n: n,
      total: state.run.total,
    });
    els.mapProgress.setAttribute("data-station", String(n));
    els.mapProgress.setAttribute("data-total", String(state.run.total));
  }

  var activeTask = null;
  // The question, and its length for game.css: a long one gets a smaller
  // font so it always fits the panel's line.
  function showQuestion(text) {
    els.question.textContent = text;
    els.question.parentNode.style.setProperty("--q-chars", String(text.length));
  }
  function nextTask() {
    if (!state.run) return;
    if (state.run.index >= state.run.total) {
      finishRun();
      return;
    }
    state.run.attemptsOnCurrent = 0;
    var mode = state.run.modes[state.run.index];
    state.run.level =
      state.run.diff === "adaptive"
        ? state.progress.learning[mode].level
        : DIFF_START_LEVEL[state.run.diff];
    activeTask = generateTask(mode, state.run.level);
    // Safety net: regenerate if a task ever falls outside the valid ranges.
    var guard = 0;
    while (!validateTask(activeTask) && guard < 10) {
      activeTask = generateTask(mode, state.run.level);
      guard++;
    }
    // Decide per task whether it is timed (Blitz) and/or multiple choice.
    activeTask.timed =
      state.settings.timer || (state.settings.blitz && Math.random() < 0.4);
    // The profile decides between answer buttons and typing on the number pad.
    activeTask.choice = !!state.settings.choices;

    currentInput = "";
    showQuestion(activeTask.text);
    els.feedback.textContent = "";
    els.feedback.className = "feedback";
    els.hint.hidden = true;
    els.hint.textContent = "";
    renderAnswer();
    setupAnswerMode();
    moveWalker(state.run.index);
    updateMapProgressLabel();
    state.run.taskStart = now();
    restartTimer();
    renderPowerups();
  }

  function now() {
    return typeof window !== "undefined" &&
      window.performance &&
      window.performance.now
      ? window.performance.now()
      : Date.now();
  }

  // Switch the input area between number pad and multiple-choice buttons,
  // and reveal the Blitz badge for timed tasks.
  function setupAnswerMode() {
    var useChoice = !!activeTask.choice;
    if (els.numpadWrap) els.numpadWrap.hidden = useChoice;
    if (els.checkBtn) els.checkBtn.hidden = useChoice;
    if (els.answerDisplay) els.answerDisplay.hidden = useChoice;
    if (els.choices) els.choices.hidden = !useChoice;
    if (useChoice) renderChoices();
    if (els.blitzTag) {
      els.blitzTag.hidden =
        !activeTask.timed || !!(state.run && state.run.kind === "tables");
    }
    renderPowerups();
  }

  function renderChoices() {
    els.choices.innerHTML = "";
    var count = choiceCountForLevel(state.run.level);
    var options = generateChoices(activeTask, count);
    options.forEach(function (value) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "choice";
      btn.textContent = String(value);
      btn.addEventListener("click", function () {
        if (btn.disabled) return;
        submitAnswer(value, btn);
      });
      els.choices.appendChild(btn);
    });
  }

  function checkAnswer() {
    if (!activeTask || activeTask.choice || currentInput === "") return;
    submitAnswer(parseInt(currentInput, 10), null);
  }

  // Shared entry point for both the number pad and the choice buttons.
  function submitAnswer(value, sourceBtn) {
    if (
      !activeTask ||
      state.awaitingNext ||
      !els.pauseOverlay.hidden ||
      !validateAnswer(activeTask, value)
    )
      return;
    state.run.attemptsOnCurrent++;
    if (state.run.kind === "tables") {
      submitTablesAnswer(value);
      return;
    }
    if (value === activeTask.answer) {
      if (sourceBtn) markChoice(true, sourceBtn);
      onCorrect();
    } else {
      if (sourceBtn) markChoice(false, sourceBtn);
      onWrong();
    }
  }

  function markChoice(correct, btn) {
    btn.classList.add(correct ? "is-right" : "is-wrong");
    btn.appendChild(markIcon(correct));
    if (correct && els.choices) {
      els.choices.querySelectorAll(".choice").forEach(function (c) {
        c.disabled = true;
      });
    }
  }

  // The tick or cross badge of an answer state (colour is never the only cue).
  function markIcon(ok) {
    var ns = "http://www.w3.org/2000/svg";
    var svg = document.createElementNS(ns, "svg");
    svg.setAttribute("class", "mark");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("aria-hidden", "true");
    var path = document.createElementNS(ns, "path");
    path.setAttribute(
      "d",
      ok ? "M5 12.5l4.7 4.7L19 7.2" : "M6 6l12 12M18 6L6 18",
    );
    svg.appendChild(path);
    return svg;
  }

  // The kind sentence under the question, with its icon.
  function setFeedback(kind, text) {
    els.feedback.textContent = "";
    els.feedback.className = "feedback is-" + kind;
    var icon = markIcon(kind === "right");
    icon.setAttribute("class", "fb-icon");
    els.feedback.appendChild(icon);
    els.feedback.appendChild(document.createTextNode(text));
  }

  // The typed answer box takes the same states as the answer buttons.
  function markDisplay(cls) {
    if (!els.answerDisplay || els.answerDisplay.hidden) return;
    els.answerDisplay.classList.remove("is-right", "is-wrong");
    els.answerDisplay.classList.add(cls);
    els.answerDisplay.appendChild(markIcon(cls === "is-right"));
  }

  // A short burst of small pieces over the right answer (transform and
  // opacity only). Nothing at all when the system asks for less motion.
  function spark(anchor) {
    if (!els.fxLayer || !anchor) return;
    if (
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      return;
    var box = anchor.getBoundingClientRect();
    var burst = document.createElement("div");
    burst.className = "spark";
    burst.style.left = box.left + box.width / 2 + "px";
    burst.style.top = box.top + box.height / 2 + "px";
    // Few pieces: each one is a running animation on a low-end tablet (H-45).
    var pieces = 5;
    for (var i = 0; i < pieces; i++) {
      var angle = (i / pieces) * Math.PI * 2;
      var piece = document.createElement("i");
      piece.style.setProperty("--dx", Math.round(Math.cos(angle) * 56) + "px");
      piece.style.setProperty("--dy", Math.round(Math.sin(angle) * 56) + "px");
      burst.appendChild(piece);
    }
    els.fxLayer.appendChild(burst);
    var entry = { node: burst, timer: 0 };
    entry.timer = window.setTimeout(function () {
      removeSpark(entry);
    }, 600);
    sparks.push(entry);
  }
  // The bursts alive and their removal timers, so leaving a round can drop
  // them at once (H-42).
  var sparks = [];
  function removeSpark(entry) {
    window.clearTimeout(entry.timer);
    if (entry.node.parentNode) entry.node.parentNode.removeChild(entry.node);
    var at = sparks.indexOf(entry);
    if (at >= 0) sparks.splice(at, 1);
  }
  function clearSparks() {
    sparks.slice().forEach(removeSpark);
  }

  function onCorrect() {
    var firstTry = state.run.attemptsOnCurrent === 1;
    var elapsed = state.run.taskStart ? now() - state.run.taskStart : 0;
    // Learn the child's pace so the adaptive timer evolves with them.
    if (firstTry && elapsed > 0) {
      state.progress.avgMs = updateAvgMs(state.progress.avgMs, elapsed);
      state.progress.totalCorrect = (state.progress.totalCorrect || 0) + 1;
    }
    recordLearning(firstTry, elapsed);
    rewardCorrect(firstTry);
    stopTimer();
    state.run.index++;
    moveWalker(state.run.index);
    activeTask = null;
    state.nextTaskId = window.setTimeout(nextStation, 750);
  }

  // Streak, combo, stars, coins, bonuses, messages and effects of a right
  // answer (shared by classic and tables rounds).
  function rewardCorrect(firstTry) {
    // The tables mode rewards progress: no streak, combo or speed rewards.
    var classic = state.run.kind !== "tables";
    state.run.correct++;
    if (firstTry) {
      state.run.firstTry++;
      state.run.starStations.push(state.run.index);
      // Stars double as a spendable currency for buying extra time.
      state.progress.stars = (state.progress.stars || 0) + 1;
    }
    state.run.streak++;
    if (state.run.streak > state.run.bestStreak) {
      state.run.bestStreak = state.run.streak;
    }

    // Combo multiplier grows with the streak (x1 .. x4).
    state.run.combo = classic
      ? clamp(1 + Math.floor(state.run.streak / 3), 1, 4)
      : 1;

    // Modest, predictable economy: roughly one Joker per successful run, two
    // when a strong streak is earned.
    // Coins are only earned on first-try answers.
    var earned = firstTry ? 1 : 0;
    // Reward sustained, *earned* streaks with a small bonus every 5 in a row
    // (classic only: the tables mode rewards progress, not streaks or speed).
    if (
      classic &&
      firstTry &&
      state.run.streak > 0 &&
      state.run.streak % 5 === 0
    ) {
      earned += 2;
    }

    // Beating the Blitz timer earns a single bonus coin.
    var timeBonus = 0;
    if (classic && activeTask.timed && firstTry && state.timerRemaining > 0) {
      timeBonus = 1;
      state.run.blitzWins++;
      state.run.timeBonus += timeBonus;
    }
    earned += timeBonus;

    state.run.coins += earned;
    state.run.stars += firstTry ? 1 : 0;
    els.gameStreak.textContent = state.run.streak;
    els.gameCoins.textContent = state.run.coins;
    markDisplay("is-right");
    setFeedback(
      "right",
      t("fb_correct", {
        q: activeTask.text.replace(/\s*=\s*$/, ""),
        a: activeTask.answer,
      }),
    );
    spark(
      (els.choices && els.choices.querySelector(".is-right")) ||
        els.answerDisplay,
    );
    showComboTag();
    if (earned > 0) floatCoins(earned);
    if (timeBonus > 0)
      showToast(t("time_bonus", { n: timeBonus }), "i-hourglass");
    mascotSay(pickPraise(), "correct");
    haptic(vibrationForTask(activeTask, state.run.level, firstTry));
    beep(660, 140, "triangle");

    if (
      state.run.correct % 5 === 0 &&
      state.run.milestones.indexOf(state.run.correct) === -1
    ) {
      state.run.milestones.push(state.run.correct);
      mascotSay(t("milestone", { n: state.run.correct }), "milestone");
    }
  }

  function recordLearning(correct, elapsed) {
    var mode = activeTask.type;
    state.progress.learning[mode] = updateLearning(
      state.progress.learning[mode],
      correct,
      elapsed,
    );
    saveProfiles();
  }

  function onWrong() {
    stopTimer();
    state.run.streak = 0;
    state.run.combo = 1;
    hideComboTag();
    els.gameStreak.textContent = 0;
    markDisplay("is-wrong");
    setFeedback("wrong", t("fb_missed", { a: activeTask.answer }));
    mascotSay(pickEncourage(), "wrong");
    haptic([8, 40, 8]);
    beep(180, 220, "sawtooth");
    recordMiss();
    // Penalty (if the profile allows it): a wrong answer sends the traveller back.
    if (state.settings.setbacks) goBackOnMiss(3);
    recordLearning(false, 0);
    currentInput = "";
    // Show the worked calculation path; tap it to move to the next task.
    showSolution();
  }

  // Remember a missed task so we can show a short review at the end.
  function recordMiss() {
    if (!activeTask) return;
    var text =
      activeTask.text.replace(/\s*=\s*$/, "") + " = " + activeTask.answer;
    if (state.run.missed.indexOf(text) === -1) state.run.missed.push(text);
  }

  // Penalty movement: a wrong or too-slow answer sends the traveller back
  // along the path. The walker animates to the earlier station and a small
  // toast shows the setback. Clamped so the journey never goes before start.
  function goBackOnMiss(steps) {
    // A ready shield absorbs one setback (there is no shield in tables mode).
    if (state.run && state.run.shieldArmed && state.run.kind !== "tables") {
      state.run.shieldArmed = false;
      renderPowerups();
      showToast(t("shield_saved"), "i-shield");
      return;
    }
    var back = steps || 3;
    var before = state.run.index;
    state.run.index = clamp(state.run.index - back, 0, state.run.total);
    if (state.run.index !== before) {
      moveWalker(state.run.index);
      updateMapProgressLabel();
      showToast(String(state.run.index - before), "i-arrow-left");
    }
  }

  // After a wrong or too-slow answer: reveal the worked path and wait for a tap
  // before moving on (no retries, no separate hint).
  function showSolution() {
    stopTimer();
    state.awaitingNext = true;
    if (els.choices) {
      els.choices.querySelectorAll(".choice").forEach(function (c) {
        if (parseInt(c.textContent, 10) === activeTask.answer) {
          c.classList.add("is-reveal");
          c.appendChild(markIcon(true));
        }
        c.disabled = true;
      });
    }
    if (els.hint) {
      els.hint.textContent = buildSolution(activeTask, t("division_because"));
      els.hint.hidden = false;
      els.hint.classList.add("solution");
      els.hint.onclick = advanceAfterWrong;
    }
    if (els.choices) {
      // Typing mode: swap the number pad for the choices area holding only
      // the continue button (the next setupAnswerMode restores both).
      if (!activeTask.choice) {
        if (els.numpadWrap) els.numpadWrap.hidden = true;
        els.choices.innerHTML = "";
        els.choices.hidden = false;
      }
      var cont = document.createElement("button");
      cont.type = "button";
      cont.className = "choice choice--continue";
      cont.textContent = t("next_task");
      cont.addEventListener("click", advanceAfterWrong);
      els.choices.appendChild(cont);
    }
  }
  function advanceAfterWrong() {
    if (!state.awaitingNext) return;
    state.awaitingNext = false;
    if (els.hint) {
      els.hint.classList.remove("solution");
      els.hint.onclick = null;
    }
    state.run.index++;
    moveWalker(state.run.index);
    nextStation();
  }

  /* ---------------- Juicy feedback helpers ---------------- */
  function pickPraise() {
    return t("praise_" + randInt(1, 3));
  }
  function pickEncourage() {
    return t("encourage_" + randInt(1, 3));
  }
  // A mouse makes the mascots look at the cursor; touch never does (and then
  // the look sheets are never downloaded).
  var canLook =
    typeof window.matchMedia === "function" &&
    window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  var lookReady = {};
  var lookLoading = {};
  var pointer = null;
  var aimFrame = 0;

  // Draws one mascot view: the look sheet only while it is at rest and looking
  // aside; in every other case the reaction sheet (its neutral cell looks ahead).
  function paintMascot(node) {
    var reaction = node.getAttribute("data-reaction") || "neutral";
    var look = node.getAttribute("data-look");
    var id = node.getAttribute("data-mascot");
    if (reaction === "neutral" && look && look !== "center" && lookReady[id]) {
      node.style.backgroundImage = "url(" + Mascots.lookUrl(id) + ")";
      node.style.backgroundSize = "300% 300%";
      node.style.backgroundPosition = Mascots.lookPosition(look);
    } else {
      node.style.backgroundImage = "url(" + Mascots.sheetUrl(id) + ")";
      node.style.backgroundSize = "";
      node.style.backgroundPosition = Mascots.cellPosition(reaction);
    }
  }
  function repaintMascots() {
    document.querySelectorAll("[data-mascot-view]").forEach(paintMascot);
  }
  // Loads the look sheet once; the mascot looks ahead until it has arrived.
  function ensureLook(id) {
    if (!canLook || lookReady[id] || lookLoading[id]) return;
    lookLoading[id] = true;
    var img = new Image();
    img.onload = function () {
      lookReady[id] = true;
      repaintMascots();
    };
    img.src = Mascots.lookUrl(id);
  }
  function aimMascots() {
    aimFrame = 0;
    if (!pointer) return;
    document.querySelectorAll("[data-mascot-view]").forEach(function (node) {
      var box = node.getBoundingClientRect();
      if (!box.width) return; // on a screen that is not showing
      var direction = Mascots.directionFor(
        pointer.x - (box.left + box.width / 2),
        pointer.y - (box.top + box.height / 2),
        node.getAttribute("data-look") || "center",
      );
      if (direction !== node.getAttribute("data-look")) {
        node.setAttribute("data-look", direction);
        paintMascot(node);
      }
    });
  }
  function scheduleAim() {
    if (canLook && pointer && !aimFrame) {
      aimFrame = window.requestAnimationFrame(aimMascots);
    }
  }

  // Puts the mascot's face on its sheet; anything but "neutral" goes back to
  // neutral after a moment. A new reaction cancels the previous return.
  function showReaction(reaction) {
    window.clearTimeout(state.mascotTimer);
    document.querySelectorAll("[data-mascot-view]").forEach(function (node) {
      node.setAttribute("data-reaction", reaction);
      paintMascot(node);
    });
    if (reaction !== "neutral") {
      state.mascotTimer = window.setTimeout(function () {
        showReaction("neutral");
      }, Mascots.REACTION_MS);
    }
  }
  // Shows the active profile's mascot on every mascot view, at rest.
  function applyMascot() {
    var id = Mascots.normalizeMascot(state.settings && state.settings.mascot);
    document.querySelectorAll("[data-mascot-view]").forEach(function (node) {
      node.setAttribute("data-mascot", id);
    });
    showReaction("neutral");
    ensureLook(id);
    scheduleAim();
  }
  // event: one of Mascots.EVENTS picks the face; null keeps the current face.
  function mascotSay(message, event) {
    if (!els.mascot || !els.mascotBubble) return;
    if (event) {
      var n = state.mascotCounts[event] || 0;
      state.mascotCounts[event] = n + 1;
      showReaction(Mascots.reactionFor(event, n));
    }
    els.mascotBubble.textContent = message;
    // A tip floating over the map makes room for the bubble.
    if (tipShown && els.powerupTip && !els.powerupTip.hidden)
      placePowerupTip(tipShown);
    els.mascot.classList.remove("is-pop");
    void els.mascot.offsetWidth; // restart the pop animation
    els.mascot.classList.add("is-pop");
  }
  // Touching a mascot only changes its face; it never touches the round.
  function pokeMascot() {
    state.lastPoke = Mascots.nextPoke(state.lastPoke, Date.now());
    showReaction(Mascots.reactionFor("poke", state.lastPoke.count));
  }
  function showComboTag() {
    if (!els.comboTag) return;
    if (state.run.combo > 1) {
      els.comboTag.textContent = t("combo_tag", { x: state.run.combo });
      els.comboTag.hidden = false;
      els.comboTag.classList.remove("is-pop");
      void els.comboTag.offsetWidth;
      els.comboTag.classList.add("is-pop");
    } else {
      hideComboTag();
    }
  }
  function hideComboTag() {
    if (els.comboTag) els.comboTag.hidden = true;
  }
  // The "+n" starts at the coin counter of the top bar and drifts away from it.
  function floatCoins(amount) {
    if (!els.fxLayer) return;
    var node = document.createElement("span");
    node.className = "float-coin";
    node.textContent = "+" + amount + " ";
    node.insertAdjacentHTML("beforeend", iconSvg("i-coin"));
    var pill = document.querySelector(".game-pill--coins");
    var box = pill && pill.getBoundingClientRect();
    if (box && box.width) {
      node.style.left = box.left + box.width / 2 + "px";
      node.style.top = box.top + box.height / 2 + "px";
    }
    els.fxLayer.appendChild(node);
    window.setTimeout(function () {
      if (node.parentNode) node.parentNode.removeChild(node);
    }, 1200);
  }
  // `ms` is how long the notice stays, fade included.
  function showToast(message, iconId, ms) {
    var life = ms || 2000;
    if (!els.fxLayer) return;
    var node = document.createElement("div");
    node.className = "toast";
    node.textContent = message;
    if (iconId) node.insertAdjacentHTML("afterbegin", iconSvg(iconId) + " ");
    // On the game screen the notice hangs under the top bar (and the time
    // label), above the map, so it never covers the chest.
    if (document.body.classList.contains("is-game")) {
      var top = 0;
      var anchor = document.querySelector("#screen-game .game-center");
      // Narrow screens dissolve the centre box (display: contents).
      if (anchor && !anchor.getBoundingClientRect().width) {
        anchor = document.querySelector("#screen-game .game-label");
      }
      [
        document.querySelector("#screen-game .game-bar"),
        anchor,
        els.timeWarning,
      ].forEach(function (part) {
        if (part) top = Math.max(top, part.getBoundingClientRect().bottom);
      });
      node.style.top = Math.round(top + 8) + "px";
      if (anchor) {
        var mid = anchor.getBoundingClientRect();
        node.style.left = Math.round(mid.left + mid.width / 2) + "px";
      }
    }
    els.fxLayer.appendChild(node);
    window.setTimeout(function () {
      node.classList.add("is-out");
    }, life - 600);
    window.setTimeout(function () {
      if (node.parentNode) node.parentNode.removeChild(node);
    }, life);
    return node;
  }
  function haptic(pattern) {
    try {
      if (typeof navigator !== "undefined" && navigator.vibrate) {
        navigator.vibrate(pattern);
      }
    } catch (e) {
      /* Vibration is optional. */
    }
  }

  /* ---------------- Adaptive Blitz timer ---------------- */
  function restartTimer(resume) {
    stopTimer();
    state.timerRemaining = 0;
    // A resume keeps the warning of the task (shown once per task).
    if (!resume) {
      if (els.timeWarning) els.timeWarning.textContent = "";
      state.timeWarned = false;
    }
    if (!activeTask || !activeTask.timed) return;
    if (state.awaitingNext) return;
    // Nothing was left (the time ran out and the hint is showing): a resume
    // must not start a 0 s timer that times out again at once.
    if (resume && state.pausedRemaining <= 0) return;
    var budget = resume
      ? state.pausedRemaining
      : computeTimeBudget(
          state.progress.learning[activeTask.type].avgMs,
          state.run.level,
          activeTask,
        );
    state.timerBudget = budget;
    state.timerRemaining = budget;
    // One threshold per task: the warning and the red bar share it, and a
    // pause keeps it (time bought later does not move it either).
    if (!resume) state.timeWarnAt = timeWarningAt(budget);
    if (els.gameTimerChip) els.gameTimerChip.hidden = false;
    if (els.timeWarning) els.timeWarning.hidden = false;
    if (els.timeBar) {
      els.timeBar.hidden = false;
      els.timeBar.classList.remove("is-low");
    }
    updateTimerRing(state.timerBudget, state.timerBudget);
    state.timerDeadline = Date.now() + budget * 1000;
    state.timerId = window.setInterval(function () {
      var remaining = Math.max(0, (state.timerDeadline - Date.now()) / 1000);
      state.timerRemaining = remaining;
      updateTimerRing(remaining, state.timerBudget);
      if (remaining <= 0) {
        stopTimer();
        onTimeout();
      }
    }, 100);
  }
  // The warning is spoken (live region) and drawn at the same moment: a clock
  // icon and the sentence, in the pill under the time bar.
  function showTimeWarning(seconds) {
    if (!els.timeWarning) return;
    var ns = "http://www.w3.org/2000/svg";
    var svg = document.createElementNS(ns, "svg");
    svg.setAttribute("class", "time-warning-icon");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("aria-hidden", "true");
    var ring = document.createElementNS(ns, "circle");
    ring.setAttribute("cx", "12");
    ring.setAttribute("cy", "13");
    ring.setAttribute("r", "8");
    var hands = document.createElementNS(ns, "path");
    hands.setAttribute("d", "M12 8.5V13l3 2M9 2.5h6");
    svg.appendChild(ring);
    svg.appendChild(hands);
    els.timeWarning.textContent = "";
    els.timeWarning.appendChild(svg);
    els.timeWarning.appendChild(
      document.createTextNode(
        seconds === 1
          ? t("time_warning_one")
          : t("time_warning", { n: seconds }),
      ),
    );
  }
  // Updates the seconds, the bar fill (transform only) and, about once a
  // second, the progressbar value; announces the 5-second warning once.
  function updateTimerRing(remaining, budget) {
    var seconds = Math.ceil(remaining);
    if (els.gameTimer) els.gameTimer.textContent = String(seconds);
    if (els.timeBar && els.timeBarFill) {
      var frac = budget > 0 ? clamp(remaining / budget, 0, 1) : 0;
      els.timeBarFill.style.transform = "scaleX(" + frac.toFixed(3) + ")";
      // Extra time bought mid-task raises the budget, so keep max in step.
      if (
        els.timeBar.getAttribute("aria-valuemax") !== String(Math.ceil(budget))
      ) {
        els.timeBar.setAttribute("aria-valuemax", String(Math.ceil(budget)));
      }
      if (els.timeBar.getAttribute("aria-valuenow") !== String(seconds)) {
        els.timeBar.setAttribute("aria-valuenow", String(seconds));
      }
      els.timeBar.classList.toggle("is-low", remaining <= state.timeWarnAt);
    }
    if (!state.timeWarned && remaining > 0 && remaining <= state.timeWarnAt) {
      state.timeWarned = true;
      showTimeWarning(state.timeWarnAt);
    }
  }
  function onTimeout() {
    // Tables mode: time up first offers the hint, like asking for help, then
    // the answer; no miss is recorded.
    if (state.run && state.run.kind === "tables") {
      showReaction(Mascots.reactionFor("timeout", 0));
      if (state.run.stage === "ask") enterHintStage(true);
      else enterAnswerStage();
      return;
    }
    if (state.run.attemptsOnCurrent === 0) state.run.attemptsOnCurrent = 1;
    els.feedback.textContent = t("timeout_msg");
    els.feedback.className = "feedback is-wrong";
    mascotSay(pickEncourage(), "timeout");
    haptic([10, 40, 10]);
    beep(160, 240, "sawtooth");
    state.run.streak = 0;
    state.run.combo = 1;
    hideComboTag();
    els.gameStreak.textContent = 0;
    recordMiss();
    recordLearning(false, 0);
    // Too slow on the Blitz timer: send the traveller back (if allowed).
    if (state.settings.setbacks) goBackOnMiss(3);
    showSolution();
  }
  function stopTimer() {
    if (state.timerId) {
      window.clearInterval(state.timerId);
      state.timerId = null;
    }
    if (els.timeBar) els.timeBar.hidden = true;
    if (els.gameTimerChip) els.gameTimerChip.hidden = true;
    // The warning belongs to the bar: it goes with it and a resume brings it
    // back (restartTimer) while it still applies.
    if (els.timeWarning) els.timeWarning.hidden = true;
  }
  // Time bought while the warning shows: if it no longer applies, drop it and
  // let it warn again at the threshold.
  function refreshTimeWarning() {
    var remaining = Math.max(0, (state.timerDeadline - Date.now()) / 1000);
    if (remaining > state.timeWarnAt) {
      if (els.timeWarning) els.timeWarning.textContent = "";
      state.timeWarned = false;
    }
  }

  /* ---------------- Finish + rewards ---------------- */
  function awardBadge(id) {
    if (state.progress.badges.indexOf(id) !== -1) return;
    state.progress.badges.push(id);
    state.run.newBadges.push(id);
  }

  function evaluateBadges() {
    earnedBadges(state.run.kind, state.progress, state.run).forEach(awardBadge);
  }

  function badgeLabel(id) {
    var entry = BADGE_LABELS[id];
    if (!entry) return id;
    return entry[state.lang] || entry.en;
  }

  function finishRun() {
    stopTimer();
    clearStageTimer();
    // Persist progress.
    state.progress.coins += state.run.coins;
    state.progress.treasures += 1;
    // Streak, combo and speed records belong to the classic rounds only.
    if (state.run.kind === "classic") {
      if (state.run.bestStreak > state.progress.bestStreak) {
        state.progress.bestStreak = state.run.bestStreak;
      }
      if (state.run.combo > (state.progress.bestCombo || 0)) {
        state.progress.bestCombo = state.run.combo;
      }
      state.progress.blitzWins =
        (state.progress.blitzWins || 0) + state.run.blitzWins;
    }
    if (state.run.kind === "columns") {
      state.progress.columns = {
        level: Columns.nextLevel(state.run.digits, state.run.firstTry),
      };
    }
    evaluateBadges();
    saveProfiles();

    // Fill summary screen.
    els.sumStars.textContent = state.run.stars;
    els.sumCoins.textContent = state.run.coins;
    els.sumStreak.textContent = state.run.bestStreak;
    if (els.sumStreakTile)
      els.sumStreakTile.hidden = state.run.kind !== "classic";
    if (state.run.kind === "tables") {
      renderTablesSummary();
    } else {
      // Columns lets a miss be fixed, so only the first try counts.
      var right =
        state.run.kind === "columns" ? state.run.firstTry : state.run.correct;
      var accuracy =
        state.run.total > 0 ? Math.round((right / state.run.total) * 100) : 0;
      els.sumAccuracy.textContent = accuracy + "%";
      setSummaryLabel("lbl_accuracy");
      els.sumProgressLine.hidden = true;
      els.sumProgressLine.textContent = "";
      renderReview();
    }
    prepareChestReveal();

    renderBadges();
    showScreen("screen-summary");
    els.chest.classList.add("is-shaking");
    playVictoryMelody();
    haptic([60, 40, 60, 40, 140]);
    refreshMenuStats();
  }

  function setSummaryLabel(key) {
    els.sumAccuracyLbl.setAttribute("data-i18n", key);
    els.sumAccuracyLbl.textContent = t(key);
  }

  // Tables summary: facts mastered today instead of accuracy, no review.
  function renderTablesSummary() {
    var run = state.run;
    var n = Tables.newlyMastered(run.tablesBefore, state.profile.tables).length;
    els.sumAccuracy.textContent = String(n);
    setSummaryLabel("lbl_mastered_today");
    var line;
    if (n === 1) line = t("sum_mastered_one");
    else if (n > 1) line = t("sum_mastered", { n: n });
    else {
      var keys = [];
      run.round.slice(0, run.cursor).forEach(function (item) {
        if (keys.indexOf(item.key) === -1) keys.push(item.key);
      });
      line = t("sum_practiced", { n: keys.length });
    }
    els.sumProgressLine.textContent = line;
    els.sumProgressLine.hidden = false;
    if (els.reviewBox) els.reviewBox.hidden = true;
  }

  // Show up to six missed tasks so the child can practise them again.
  function renderReview() {
    if (!els.reviewBox || !els.reviewList) return;
    els.reviewList.innerHTML = "";
    if (!state.run.missed.length) {
      els.reviewBox.hidden = true;
      return;
    }
    els.reviewBox.hidden = false;
    var head = els.reviewBox.querySelector(".review-title");
    if (head) head.textContent = t("review_title");
    state.run.missed.slice(0, 6).forEach(function (text) {
      var li = document.createElement("li");
      li.textContent = text;
      els.reviewList.appendChild(li);
    });
  }

  function renderBadges() {
    els.badgeShelf.innerHTML = "";
    // The new ones first: a long list scrolls and they must be seen.
    var fresh = function (id) {
      return state.run.newBadges.indexOf(id) !== -1 ? 1 : 0;
    };
    var ordered = state.progress.badges.slice().sort(function (a, b) {
      return fresh(b) - fresh(a);
    });
    ordered.forEach(function (id) {
      var span = document.createElement("span");
      span.className = "badge";
      if (state.run.newBadges.indexOf(id) !== -1)
        span.className += " badge--new";
      span.textContent = badgeLabel(id);
      if (BADGE_LABELS[id]) {
        span.insertAdjacentHTML("afterbegin", iconSvg(BADGE_LABELS[id].icon));
      }
      els.badgeShelf.appendChild(span);
    });
  }

  function openChest() {
    els.chest.classList.remove("is-shaking");
    els.chest.classList.add("is-open");
    burstConfetti();
    beep(880, 200, "triangle");
    revealTreasure();
    window.setTimeout(function () {
      els.chest.classList.remove("is-open");
    }, 600);
  }

  /* ---------------- Confetti FX (pure DOM/CSS) ---------------- */
  function burstConfetti() {
    var colors = [
      "var(--accent)",
      "var(--primary)",
      "var(--ok)",
      "var(--coin)",
      "var(--bad)",
    ];
    for (var i = 0; i < 40; i++) {
      var piece = document.createElement("span");
      piece.className = "confetti";
      piece.style.left = Math.random() * 100 + "vw";
      piece.style.background = colors[i % colors.length];
      piece.style.animationDuration = 1.6 + Math.random() * 1.4 + "s";
      piece.style.animationDelay = Math.random() * 0.3 + "s";
      els.fxLayer.appendChild(piece);
      (function (node) {
        window.setTimeout(function () {
          if (node.parentNode) node.parentNode.removeChild(node);
        }, 3200);
      })(piece);
    }
  }

  /* ---------------- Daily treasure reveal ---------------- */
  function treasureName(tr) {
    return tr[state.lang] || tr.en;
  }

  // Reset the chest to its closed, tappable state before the summary shows.
  function prepareChestReveal() {
    state.revealed = false;
    els.treasureLine.textContent = t("tap_chest");
    if (els.treasureReveal) {
      els.treasureReveal.hidden = true;
      els.treasureReveal.innerHTML = "";
    }
  }

  // Reveal the treasure of the day, collect it, and celebrate. Triggered when
  // the child taps the chest on the summary screen.
  function revealTreasure() {
    if (state.revealed) return;
    state.revealed = true;
    var tr = TREASURES[dailyTreasureIndex(new Date())];
    if (!state.progress.collection) state.progress.collection = [];
    var isNew = state.progress.collection.indexOf(tr.id) === -1;
    if (isNew) {
      state.progress.collection.push(tr.id);
    }
    // A treasure can occasionally also contain a few coins (rather rare).
    if (Math.random() < 0.18) {
      var reward = randInt(3, 9);
      state.progress.coins += reward;
      showToast(t("coin_treasure", { n: reward }), "i-coin");
    }
    saveProfiles();
    if (els.treasureReveal) {
      els.treasureReveal.hidden = false;
      els.treasureReveal.innerHTML =
        '<div class="treasure-img">' +
        tr.svg +
        '</div><div class="treasure-name"></div><div class="treasure-count"></div>';
      els.treasureReveal.querySelector(".treasure-name").textContent =
        treasureName(tr);
      els.treasureReveal.querySelector(".treasure-count").textContent = t(
        "treasure_count",
        {
          n: countTreasures(state.progress.collection),
          total: TREASURES.length,
        },
      );
      els.treasureReveal.classList.remove("is-pop");
      void els.treasureReveal.offsetWidth;
      els.treasureReveal.classList.add("is-pop");
    }
    els.treasureLine.textContent = t("daily_treasure");
    refreshMenuStats();
  }

  // Melodies need both sound (checked by beep) and music. A new melody
  // replaces the one still playing, so they never overlap.
  var melodyTimers = [];
  function stopMelody() {
    melodyTimers.forEach(function (id) {
      window.clearTimeout(id);
    });
    melodyTimers = [];
  }
  function playMelody(notes) {
    if (!state.settings.music) return;
    playNotes(notes);
  }
  // A new tune cuts the one that is playing, on purpose, so they never mix.
  // Only `sound` (checked by beep) applies: the victory tune uses this too.
  function playNotes(notes) {
    stopMelody();
    var delay = 0;
    notes.forEach(function (note) {
      melodyTimers.push(
        window.setTimeout(function () {
          beep(note[0], note[1], "triangle");
        }, delay),
      );
      delay += note[1] + 20;
    });
  }

  // A short, cheerful tune when the goal is reached: the equipped one.
  function playVictoryMelody() {
    playNotes(VICTORY_MELODIES[equipped().melody] || VICTORY_MELODIES.classic);
  }

  /* ---------------- Table introduction song ---------------- */
  // The table's character counts table x 1 .. table x 10 while a row of
  // `table` blocks is added per step. The count always runs; the notes only
  // sound with music on. Never shown during practice stations.
  var intro = { table: 0, timers: [], onDone: null, opener: null };
  function clearIntroTimers() {
    intro.timers.forEach(function (id) {
      window.clearTimeout(id);
    });
    intro.timers = [];
  }
  function playTableIntro() {
    clearIntroTimers();
    stopMelody();
    els.introNumber.textContent = "";
    els.introBlocks.innerHTML = "";
    var delay = 0;
    Characters.introSequence(intro.table).forEach(function (step) {
      intro.timers.push(
        window.setTimeout(function () {
          els.introNumber.textContent = step.value;
          var row = document.createElement("div");
          row.className = "intro-row";
          for (var i = 0; i < intro.table; i++) {
            var block = document.createElement("span");
            block.className = "intro-block";
            row.appendChild(block);
          }
          els.introBlocks.appendChild(row);
          if (state.settings.music) beep(step.freq, step.ms, "triangle");
        }, delay),
      );
      delay += step.ms;
    });
  }
  function showTableIntro(table, onDone) {
    intro.table = table;
    intro.onDone = onDone || null;
    var fill = state.profile
      ? Tables.characterFill(state.profile.tables, table)
      : 0;
    els.introOverlay.setAttribute("data-table", table);
    els.introTitle.setAttribute("data-table", table);
    els.introTitle.textContent = t("intro_title", { n: table });
    els.introCharacter.innerHTML = Characters.characterSvg(table, fill, true);
    intro.opener = document.activeElement;
    els.introOverlay.hidden = false;
    syncModalInert();
    var done = els.introOverlay.querySelector('[data-action="intro-done"]');
    if (done) done.focus();
    playTableIntro();
  }
  // Close without calling back (leaving the screen halfway).
  function hideTableIntro() {
    clearIntroTimers();
    intro.onDone = null;
    if (els.introOverlay) els.introOverlay.hidden = true;
    syncModalInert();
    var opener = intro.opener;
    intro.opener = null;
    // Back to the control that opened it, when it is still on screen.
    if (opener && opener.focus && opener.offsetParent) opener.focus();
  }
  function finishTableIntro() {
    var onDone = intro.onDone;
    hideTableIntro();
    // Opened from "Empezar", the opener is gone behind the game screen: the
    // focus goes to the question instead of getting lost.
    var focused = document.activeElement;
    if (
      state.run &&
      els.question &&
      (!focused || focused === document.body || !focused.offsetParent)
    ) {
      els.question.focus();
    }
    if (onDone) onDone();
  }

  /* ---------------- Coin shop + power-ups ---------------- */
  function shopLabel(item) {
    return item[state.lang] || item.en;
  }
  function shopDesc(item) {
    return (state.lang === "es" ? item.esDesc : item.enDesc) || item.enDesc;
  }
  function inventoryCount(id) {
    return (state.progress.inventory && state.progress.inventory[id]) || 0;
  }

  var STAR_TIME_COST = 3;
  function starBank() {
    return state.progress.stars || 0;
  }
  // Spend stars during a timed task to gain ten extra seconds of thinking time.
  function buyTimeWithStars() {
    if (state.run && state.run.kind === "tables") return;
    if (!activeTask || !activeTask.timed || !state.timerId) {
      showToast(t("time_only_timed"), "i-hourglass");
      return;
    }
    if (starBank() < STAR_TIME_COST) {
      showToast(t("not_enough_stars"), "i-star");
      return;
    }
    state.progress.stars = starBank() - STAR_TIME_COST;
    state.timerDeadline += 10000;
    state.timerBudget = (state.timerBudget || 10) + 10;
    refreshTimeWarning();
    saveProfiles();
    showToast(t("time_added_10"), "i-hourglass");
    beep(620, 140, "sine");
    refreshMenuStats();
    renderPowerups();
  }

  // Tray icons: the symbols live in the sprite at the top of index.html.
  var POWERUP_ICONS = {
    star: "i-star",
    joker: "i-wand",
    fifty: "i-cut",
    time: "i-hourglass",
    shield: "i-shield",
  };
  // An icon of the sprite in index.html. The game screen passes its own class.
  function iconSvg(id, className) {
    return (
      '<svg class="' +
      (className || "ui-ic") +
      '" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><use href="#' +
      id +
      '"/></svg>'
    );
  }
  function powerupIcon(id) {
    return (
      '<span class="powerup-icon" aria-hidden="true">' +
      iconSvg(POWERUP_ICONS[id], "ic") +
      "</span>"
    );
  }
  // One tray button. An empty one is aria-disabled with a dashed grey look
  // (a shape cue, not just a colour); its click only shows an explaining toast.
  function buildPowerupButton(id, count, label, empty) {
    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "powerup" + (id === "star" ? " powerup--star" : "");
    btn.setAttribute("data-powerup", id);
    btn.innerHTML =
      powerupIcon(id) + '<span class="powerup-count">' + count + "</span>";
    btn.setAttribute("aria-label", label + " (" + count + ")");
    if (empty) {
      btn.classList.add("is-empty");
      // Not `disabled`: a tap still explains why (toast) and does nothing.
      btn.setAttribute("aria-disabled", "true");
    }
    return btn;
  }

  // The little tray of power-up buttons shown during a run.
  function renderPowerups() {
    if (!els.powerups) return;
    els.powerups.innerHTML = "";
    var tipId = "";
    function offerTip(id, available) {
      var seen = state.progress.seenPowerups || [];
      if (!tipId && available && seen.indexOf(id) === -1) tipId = id;
    }
    // Stars -> +10s button (handy on timed Blitz tasks).
    var canBuyTime =
      starBank() >= STAR_TIME_COST &&
      activeTask &&
      activeTask.timed &&
      state.timerId;
    var starBtn = buildPowerupButton(
      "star",
      starBank(),
      t("buy_time"),
      !canBuyTime,
    );
    starBtn.title = t("buy_time");
    starBtn.addEventListener("click", buyTimeWithStars);
    els.powerups.appendChild(starBtn);
    offerTip("star", !!canBuyTime);
    SHOP_POWERUPS.forEach(function (pu) {
      if (pu.id === "shield" && !state.settings.setbacks) return;
      // 50:50 removes answer buttons: nothing to do when she types.
      if (pu.id === "fifty" && activeTask && !activeTask.choice) return;
      var count = inventoryCount(pu.id);
      var btn = buildPowerupButton(pu.id, count, shopLabel(pu), count <= 0);
      btn.addEventListener("click", function () {
        usePowerup(pu.id);
      });
      els.powerups.appendChild(btn);
      offerTip(pu.id, count > 0);
    });
    showPowerupTip(tipId);
  }
  // The bubble's tail points at the button it explains. When the answer
  // buttons leave no room above the tray (portrait), it floats over the map
  // just above the panel instead, so it never hides an answer (H-44).
  function placePowerupTip(id) {
    var tip = els.powerupTip;
    var btn = els.powerups.querySelector('[data-powerup="' + id + '"]');
    if (!btn || !tip.parentNode.clientWidth) return;
    tip.classList.remove("is-over-map");
    tip.style.top = "";
    tip.style.right = "";
    var dock = tip.parentNode.clientWidth;
    var width = Math.min(250, dock);
    var centre = btn.offsetLeft + btn.offsetWidth / 2;
    var left = Math.max(0, Math.min(dock - width, centre - width / 2));
    tip.style.left = left + "px";
    tip.style.setProperty("--tip-tail", centre - left - 9 + "px");
    var tipBox = tip.getBoundingClientRect();
    var blocked = [].some.call(
      document.querySelectorAll("#choices .choice, #game-question"),
      function (el) {
        var b = el.getBoundingClientRect();
        // The answer's lift shadow counts as part of it.
        return (
          b.width &&
          tipBox.left < b.right &&
          tipBox.right > b.left &&
          tipBox.top < b.bottom + 8 &&
          tipBox.bottom > b.top
        );
      },
    );
    if (!blocked) return;
    // Above the panel, and above the mascot's bubble when it is speaking.
    var top = tip.closest(".sheet").getBoundingClientRect().top;
    var bubble = els.mascotBubble;
    if (bubble && bubble.textContent && bubble.getClientRects().length)
      top = Math.min(top, bubble.getBoundingClientRect().top);
    tip.classList.add("is-over-map");
    tip.style.left = "";
    tip.style.right = "16px";
    tip.style.top =
      Math.round(top - tip.getBoundingClientRect().height - 12) + "px";
  }
  // Rotating while the tip shows places it again.
  function wirePowerupTipPlacement() {
    window.addEventListener("resize", function () {
      if (tipShown && els.powerupTip && !els.powerupTip.hidden)
        placePowerupTip(tipShown);
    });
  }

  // First-time explanation of a power-up she owns. One at a time, never in
  // tables mode, and it does not take space (it floats over the sheet).
  var tipShown = "";
  function showPowerupTip(id) {
    var tip = els.powerupTip;
    if (!tip) return;
    if (state.run && state.run.kind === "tables") id = "";
    if (id) tip.textContent = t("powerup_intro_" + id);
    tipShown = id;
    tip.hidden = !id;
    if (id) placePowerupTip(id);
  }
  // Called on any tap and when the power-up is used: the tip is explained
  // once, so remember the id.
  function dismissPowerupTip(onlyId) {
    var tip = els.powerupTip;
    if (!tipShown || !tip || tip.hidden) return;
    if (onlyId && onlyId !== tipShown) return;
    if (!tip.getClientRects().length) return; // its screen is not showing
    var seen = state.progress.seenPowerups;
    if (!Array.isArray(seen)) seen = state.progress.seenPowerups = [];
    if (seen.indexOf(tipShown) === -1) seen.push(tipShown);
    tipShown = "";
    tip.hidden = true;
    saveProfiles();
  }

  function usePowerup(id) {
    // The tray is hidden in tables mode; power-ups never apply there.
    if (state.run && state.run.kind === "tables") return;
    if (inventoryCount(id) <= 0) {
      showToast(t("no_powerup"), "i-cart");
      return;
    }
    dismissPowerupTip(id);
    var used = false;
    if (id === "joker") used = jokerSolve();
    else if (id === "fifty") used = removeTwoWrong();
    else if (id === "time") used = addBlitzTime();
    else if (id === "shield") used = armShield();
    if (used) {
      state.progress.inventory[id] -= 1;
      saveProfiles();
      renderPowerups();
    }
  }

  // Joker: instantly solve the current task. It keeps the journey moving but
  // does not award a first-try star (it counts as a helped solve).
  function jokerSolve() {
    if (!activeTask || state.awaitingNext) return false;
    stopTimer();
    if (els.choices) {
      els.choices.querySelectorAll(".choice").forEach(function (c) {
        if (parseInt(c.textContent, 10) === activeTask.answer) {
          c.classList.add("is-right");
          c.appendChild(markIcon(true));
        }
        c.disabled = true;
      });
    }
    setFeedback("right", t("joker_used"));
    mascotSay(t("joker_used"), "help");
    beep(700, 160, "triangle");
    state.run.index++;
    moveWalker(state.run.index);
    activeTask = null;
    state.nextTaskId = window.setTimeout(nextStation, 750);
    return true;
  }

  // 50:50 helper: disable two of the wrong answers.
  function removeTwoWrong() {
    if (!activeTask || !els.choices) return false;
    var wrong = [];
    els.choices.querySelectorAll(".choice").forEach(function (c) {
      if (!c.disabled && parseInt(c.textContent, 10) !== activeTask.answer) {
        wrong.push(c);
      }
    });
    if (wrong.length < 2) return false;
    for (var i = wrong.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var tmp = wrong[i];
      wrong[i] = wrong[j];
      wrong[j] = tmp;
    }
    wrong[0].disabled = true;
    wrong[0].classList.add("is-faded");
    wrong[1].disabled = true;
    wrong[1].classList.add("is-faded");
    showToast(t("fifty_used"), "i-cut");
    beep(520, 120, "sine");
    return true;
  }

  // Extra time: extend a running Blitz timer by five seconds.
  function addBlitzTime() {
    if (!activeTask || !activeTask.timed) {
      showToast(t("time_only_timed"), "i-hourglass");
      return false;
    }
    if (!state.timerId) return false;
    state.timerDeadline += 5000;
    state.timerBudget = (state.timerBudget || 5) + 5;
    refreshTimeWarning();
    showToast(t("time_added"), "i-hourglass");
    beep(600, 120, "sine");
    return true;
  }

  // Shield: arm protection that absorbs the next setback.
  function armShield() {
    if (!state.run || state.run.shieldArmed) return false;
    state.run.shieldArmed = true;
    showToast(t("shield_armed"), "i-shield");
    beep(560, 120, "sine");
    return true;
  }

  /* ---------------- Shop overlay ---------------- */
  function ensureShop() {
    if (els.shopOverlay) return;
    var ov = document.createElement("div");
    ov.id = "shop-overlay";
    ov.className = "overlay shop-overlay";
    ov.hidden = true;
    ov.innerHTML =
      '<div class="card shop-card">' +
      '<button class="btn btn--ghost shop-close" type="button" data-action="close-shop">' +
      iconSvg("i-close") +
      "</button>" +
      '<h2 class="shop-title"></h2>' +
      '<p class="shop-coins"></p>' +
      '<h3 class="shop-section-label shop-h-pu"></h3>' +
      '<div class="shop-list" id="shop-powerups"></div>' +
      '<h3 class="shop-section-label shop-h-cosm"></h3>' +
      '<div class="shop-grid" id="shop-cosmetics"></div>' +
      "</div>";
    document.body.appendChild(ov);
    els.shopOverlay = ov;
    els.shopPowerups = ov.querySelector("#shop-powerups");
    els.shopCosmetics = ov.querySelector("#shop-cosmetics");
    ov.addEventListener("click", function (event) {
      if (event.target === ov) closeShop();
    });
  }
  function openShop() {
    ensureShop();
    renderShop();
    els.shopOverlay.hidden = false;
    syncModalInert();
  }
  function closeShop() {
    if (els.shopOverlay) els.shopOverlay.hidden = true;
    syncModalInert();
  }
  function renderShop() {
    var ov = els.shopOverlay;
    ov.querySelector(".shop-title").textContent = t("shop_title");
    ov.querySelector(".shop-close").setAttribute("aria-label", t("btn_close"));
    var coins = ov.querySelector(".shop-coins");
    coins.innerHTML = iconSvg("i-coin") + '<span class="sr-only"></span> ';
    coins.querySelector(".sr-only").textContent = t("stat_coins");
    coins.appendChild(document.createTextNode(state.progress.coins));
    ov.querySelector(".shop-h-pu").textContent = t("shop_powerups");
    ov.querySelector(".shop-h-cosm").textContent = t("shop_cosmetics");
    // Tables mode has no power-ups, so the shop does not sell them.
    var noPowerups = state.settings.mainMode === "tables";
    ov.querySelector(".shop-h-pu").hidden = noPowerups;
    els.shopPowerups.hidden = noPowerups;
    renderCosmetics();
    els.shopPowerups.innerHTML = "";
    SHOP_POWERUPS.forEach(function (pu) {
      // Without setbacks there is nothing for a shield to absorb.
      if (pu.id === "shield" && !state.settings.setbacks) return;
      var row = document.createElement("div");
      row.className = "shop-item";
      row.setAttribute("data-powerup", pu.id);
      row.innerHTML =
        '<span class="shop-item-icon" aria-hidden="true">' +
        iconSvg(POWERUP_ICONS[pu.id]) +
        '</span><span class="shop-item-text"><span class="shop-item-name"></span><span class="shop-item-desc"></span></span>' +
        '<button class="btn btn--primary shop-buy" type="button"></button>';
      row.querySelector(".shop-item-name").textContent =
        shopLabel(pu) + " (" + inventoryCount(pu.id) + ")";
      row.querySelector(".shop-item-desc").textContent = shopDesc(pu);
      var buy = row.querySelector(".shop-buy");
      buy.textContent = t("shop_buy") + " · " + pu.price + " ";
      buy.insertAdjacentHTML("beforeend", iconSvg("i-coin"));
      buy.setAttribute(
        "aria-label",
        t("shop_buy") +
          " " +
          shopLabel(pu) +
          ", " +
          t("shop_price", { n: pu.price }),
      );
      buy.disabled = state.progress.coins < pu.price;
      buy.addEventListener("click", function () {
        buyPowerup(pu);
      });
      els.shopPowerups.appendChild(row);
    });
  }
  function buyPowerup(pu) {
    if (state.progress.coins < pu.price) {
      showToast(t("not_enough_coins"), "i-coin");
      return;
    }
    state.progress.coins -= pu.price;
    if (!state.progress.inventory) state.progress.inventory = {};
    state.progress.inventory[pu.id] = inventoryCount(pu.id) + 1;
    saveProfiles();
    beep(720, 120, "triangle");
    refreshMenuStats();
    renderShop();
    renderPowerups();
  }
  // The equipped cosmetics of the active player (defaults if none).
  // The still, calm face of that profile's own mascot. No data-mascot-view:
  // applyMascot would paint every one with the active player's.
  function profileMascot(profile) {
    var id = Mascots.normalizeMascot(profile.settings.mascot);
    var el = document.createElement("span");
    el.className = "profile-mascot";
    el.setAttribute("aria-hidden", "true");
    el.setAttribute("data-mascot-id", id);
    el.style.backgroundImage = "url(" + Mascots.sheetUrl(id) + ")";
    el.style.backgroundPosition = Mascots.cellPosition("neutral");
    return el;
  }
  function equipped() {
    return (state.progress && state.progress.equipped) || defaultEquipped();
  }
  function ownsCosmetic(c) {
    return (state.progress.cosmetics || []).indexOf(c.id) !== -1;
  }
  // What the article looks like: a note for a tune, or
  // the sea and land of a map theme.
  function cosmeticArt(c) {
    if (c.kind === "melody") return iconSvg("i-note");
    return '<span class="theme-swatch map--' + c.value + '"></span>';
  }
  function renderCosmetics() {
    els.shopCosmetics.innerHTML = "";
    SHOP_COSMETICS.forEach(function (c) {
      var owned = ownsCosmetic(c);
      var isOn = owned && equipped()[c.kind] === c.value;
      var card = document.createElement("button");
      card.type = "button";
      card.className = "cosmetic-card" + (isOn ? " is-equipped" : "");
      if (!owned && state.progress.coins < c.price) {
        card.classList.add("is-locked");
      }
      card.setAttribute("data-cosmetic-id", c.id);
      card.setAttribute("data-kind", c.kind);
      card.setAttribute("data-owned", owned ? "true" : "false");
      card.setAttribute("data-equipped", isOn ? "true" : "false");
      card.setAttribute("aria-pressed", isOn ? "true" : "false");
      card.innerHTML =
        '<span class="cosmetic-icon" aria-hidden="true">' +
        cosmeticArt(c) +
        '</span><span class="cosmetic-name"></span><span class="cosmetic-action"></span>';
      card.querySelector(".cosmetic-name").textContent = shopLabel(c);
      var action = isOn
        ? t("shop_unequip")
        : owned
          ? t("shop_equip")
          : c.price + " ";
      var actionNode = card.querySelector(".cosmetic-action");
      actionNode.textContent = action;
      if (!isOn && !owned) {
        actionNode.insertAdjacentHTML("beforeend", iconSvg("i-coin"));
      }
      card.setAttribute(
        "aria-label",
        shopLabel(c) +
          ", " +
          (isOn
            ? t("shop_equipped") + ", " + t("shop_unequip")
            : owned
              ? t("shop_equip")
              : t("shop_price", { n: c.price })),
      );
      card.addEventListener("click", function () {
        buyOrEquipCosmetic(c);
      });
      els.shopCosmetics.appendChild(card);
    });
  }
  // Not owned: buy (if affordable) and equip. Owned: equip. Equipped: remove.
  function buyOrEquipCosmetic(c) {
    var p = state.progress;
    if (!ownsCosmetic(c)) {
      if (p.coins < c.price) {
        showToast(t("not_enough_coins"), "i-coin");
        return;
      }
      p.coins -= c.price;
      if (!Array.isArray(p.cosmetics)) p.cosmetics = [];
      p.cosmetics.push(c.id);
      beep(720, 120, "triangle");
    }
    if (!isPlainObject(p.equipped)) p.equipped = defaultEquipped();
    if (p.equipped[c.kind] === c.value) {
      p.equipped[c.kind] = defaultEquipped()[c.kind];
    } else {
      p.equipped[c.kind] = c.value;
      if (c.kind === "melody") playVictoryMelody();
    }
    saveProfiles();
    applyMapTheme();
    renderHomeCharacters();
    refreshMenuStats();
    renderShop();
  }
  // Paint the round's map with the equipped theme (none for classic).
  function applyMapTheme() {
    if (!els.map) return;
    SHOP_COSMETICS.forEach(function (c) {
      if (c.kind === "theme") els.map.classList.remove("map--" + c.value);
    });
    var theme = equipped().theme;
    if (theme !== "classic") els.map.classList.add("map--" + theme);
  }
  // "My treasures": every treasure, collected ones with picture and name.
  function renderTreasures() {
    var have = state.progress.collection || [];
    var count = 0;
    els.treasureGrid.innerHTML = "";
    els.treasureGrid.setAttribute("role", "list");
    TREASURES.forEach(function (tr) {
      var tile = document.createElement("div");
      tile.setAttribute("role", "listitem");
      tile.setAttribute("data-treasure-id", tr.id);
      if (have.indexOf(tr.id) !== -1) {
        count++;
        tile.className = "treasure-tile";
        tile.setAttribute("aria-label", treasureName(tr));
        tile.innerHTML =
          '<span class="treasure-tile-img" aria-hidden="true">' +
          tr.svg +
          '</span><span class="treasure-tile-name" aria-hidden="true"></span>';
        tile.querySelector(".treasure-tile-name").textContent =
          treasureName(tr);
      } else {
        tile.className = "treasure-tile is-locked";
        tile.setAttribute("aria-label", t("treasure_locked"));
        tile.innerHTML =
          '<span class="treasure-tile-q" aria-hidden="true">?</span>';
      }
      els.treasureGrid.appendChild(tile);
    });
    els.treasureTotal.textContent = t("treasure_count", {
      n: count,
      total: TREASURES.length,
    });
    els.treasureTotal.setAttribute("data-count", String(count));
  }
  function openTreasures() {
    renderTreasures();
    showScreen("screen-treasures");
  }
  // "Choose your mascot": one card per animal, the chosen one marked.
  function renderMascotPicker() {
    var chosen = Mascots.normalizeMascot(state.settings.mascot);
    document.getElementById("mascots-title").textContent = state.profile
      ? t("mascots_title_for", { name: state.profile.name })
      : t("mascots_title");
    els.mascotGrid.innerHTML = "";
    Mascots.MASCOTS.forEach(function (m) {
      var name = m[state.lang] || m.en;
      var card = document.createElement("button");
      card.type = "button";
      card.className = "mascot-card";
      card.setAttribute("data-action", "choose-mascot");
      card.setAttribute("data-mascot-id", m.id);
      card.setAttribute("aria-label", name);
      card.setAttribute("aria-pressed", m.id === chosen ? "true" : "false");
      var img = document.createElement("span");
      img.className = "mascot-card-img";
      img.setAttribute("aria-hidden", "true");
      img.style.backgroundImage = "url(" + Mascots.sheetUrl(m.id) + ")";
      img.style.backgroundPosition = Mascots.cellPosition("delighted");
      var label = document.createElement("span");
      label.className = "mascot-card-name";
      label.setAttribute("aria-hidden", "true");
      label.textContent = name;
      card.appendChild(img);
      card.appendChild(label);
      els.mascotGrid.appendChild(card);
    });
  }
  function openMascots() {
    renderMascotPicker();
    showScreen("screen-mascots");
  }
  // Leaving the picker, by a card or by "Back", answers the first-entry
  // question: it is not asked again.
  function keepMascot() {
    state.settings.mascotChosen = true;
    saveProfiles();
    goHome();
  }
  function chooseMascot(id) {
    state.settings.mascot = Mascots.normalizeMascot(id);
    keepMascot();
    showReaction("delighted");
  }
  /* ---------------- Navigation helpers ---------------- */
  // Stop timers and any pending task transition before leaving a round.
  function leaveRun() {
    if (state.storeStale) {
      window.location.reload();
      return;
    }
    stopMelody();
    stopTimer();
    clearStageTimer();
    clearSparks();
    state.pausedStage = null;
    window.clearTimeout(state.nextTaskId);
    activeTask = null;
    state.awaitingNext = false;
    state.run = null;
  }
  // Say once how many coins came back for the retired accessories.
  function tellRefund() {
    var amount = state.progress.refundCoins;
    if (!(amount > 0)) return;
    // Long enough for a child to read: it is said only once.
    var notice = showToast(t("refund_notice", { n: amount }), "i-coin", 7000);
    if (notice) {
      notice.setAttribute("data-toast", "refund");
      notice.setAttribute("data-amount", amount);
    }
    state.progress.refundCoins = 0;
    saveProfiles();
  }
  // Home depends on the profile: tables home, or the classic menu with the
  // profile's main mode preselected.
  function goHome() {
    hideTableIntro();
    leaveRun();
    applyMascot();
    refreshMenuStats();
    if (state.settings.mainMode === "tables") {
      renderHomeGreeting();
      renderHomeCharacters();
      showScreen("screen-tables-home");
      tellRefund();
      return;
    }
    renderHomeGreeting();
    selectModeCard(state.settings.mainMode);
    showScreen("screen-menu");
    tellRefund();
  }
  // One card per table: the character, filled by mastered facts, and "n/10".
  function renderHomeCharacters() {
    var box = els.homeCharacters;
    if (!box || !state.profile) return;
    box.innerHTML = "";
    box.setAttribute("role", "group");
    box.setAttribute("aria-label", t("home_characters_label"));
    Characters.CHARACTERS.forEach(function (ch) {
      var fill = Tables.characterFill(state.profile.tables, ch.table);
      var card = document.createElement("button");
      card.type = "button";
      card.className = "char-card";
      card.setAttribute("data-table", ch.table);
      card.setAttribute("data-fill", fill);
      card.setAttribute(
        "aria-label",
        t("char_status", { name: ch.name, n: ch.table, fill: fill }),
      );
      card.innerHTML = Characters.characterSvg(ch.table, fill, true);
      var table = document.createElement("span");
      table.className = "char-table";
      table.textContent = t("table_label", { n: ch.table });
      var name = document.createElement("span");
      name.className = "char-name";
      name.textContent = ch.name;
      var count = document.createElement("span");
      count.className = "char-count";
      count.textContent = fill + "/10";
      card.appendChild(table);
      card.appendChild(name);
      card.appendChild(count);
      box.appendChild(card);
    });
  }
  // Tapping a character replays its table's introduction (marks nothing).
  function wireHomeCharacters() {
    if (!els.homeCharacters) return;
    els.homeCharacters.addEventListener("click", function (event) {
      var card = event.target.closest(".char-card");
      if (!card || !state.profile) return;
      var table = Number(card.getAttribute("data-table"));
      showTableIntro(table, function () {
        renderHomeCharacters();
        var again = els.homeCharacters.querySelector(
          '.char-card[data-table="' + table + '"]',
        );
        if (again) again.focus();
      });
    });
  }
  function renderHomeGreeting() {
    var greeting = t("home_greeting", {
      name: state.profile ? state.profile.name : "",
    });
    els.homeGreeting.textContent = greeting;
    els.menuTitle.textContent = greeting;
  }

  /* ---------------- Profiles ---------------- */
  function goToProfiles() {
    hideTableIntro();
    leaveRun();
    state.profile = null;
    state.settings = normalizeSettings();
    state.progress = defaultProgress();
    applyTheme();
    renderProfileGrid();
    showScreen("screen-profiles");
  }
  function renderProfileGrid() {
    els.profileGrid.innerHTML = "";
    state.store.profiles.forEach(function (profile) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "profile-btn";
      btn.setAttribute("data-profile-id", profile.id);
      var mascot = profileMascot(profile);
      var name = document.createElement("span");
      name.className = "profile-name";
      name.textContent = profile.name;
      btn.appendChild(mascot);
      btn.appendChild(name);
      btn.addEventListener("click", function () {
        useProfile(profile.id);
      });
      els.profileGrid.appendChild(btn);
    });
    els.whoEmpty.hidden = state.store.profiles.length > 0;
  }
  function useProfile(id) {
    var profile = state.store.profiles.filter(function (p) {
      return p.id === id;
    })[0];
    if (!profile) return;
    state.profile = profile;
    state.settings = profile.settings;
    state.progress = profile.progress;
    state.store.lastId = id;
    saveProfiles();
    applyTheme();
    applyMascot();
    refreshMenuStats();
    if (state.settings.mascotChosen) goHome();
    else openMascots();
  }

  /* ---------------- Mode + difficulty selection ---------------- */
  function selectModeCard(mode) {
    state.selectedMode = mode;
    // Column practice has no difficulty to choose (screens.css).
    document.getElementById("screen-modes").setAttribute("data-picked", mode);
    document.querySelectorAll(".mode-card").forEach(function (c) {
      var selected = c.dataset.mode === mode;
      c.classList.toggle("is-selected", selected);
      c.setAttribute("aria-checked", selected ? "true" : "false");
    });
    describeMode();
  }
  // The panel of the mode picker says what the chosen island practises.
  function describeMode() {
    var desc = document.querySelector(".mode-card.is-selected .mode-desc");
    document.getElementById("mode-summary").textContent = desc
      ? desc.textContent.trim()
      : "";
  }
  function wireModeSelection() {
    // The islands of the classic home open the mode picker on their mode.
    document
      .querySelector(".home-modes")
      .addEventListener("click", function (event) {
        var isle = event.target.closest("[data-home-mode]");
        if (!isle) return;
        selectModeCard(isle.getAttribute("data-home-mode"));
        showScreen("screen-modes");
      });
    document.querySelectorAll(".mode-card").forEach(function (card) {
      card.addEventListener("click", function () {
        selectModeCard(card.dataset.mode);
      });
    });
    document.querySelectorAll(".chip[data-diff]").forEach(function (chip) {
      chip.addEventListener("click", function () {
        state.selectedDiff = chip.dataset.diff;
        document.querySelectorAll(".chip[data-diff]").forEach(function (c) {
          var selected = c === chip;
          c.classList.toggle("is-selected", selected);
          c.setAttribute("aria-checked", selected ? "true" : "false");
        });
      });
    });
  }

  /* ---------------- Parents area ---------------- */
  // A grown-up gate guards the parents area; it opens only from who-plays.
  function openGate() {
    state.gateOpener = document.activeElement;
    state.gate = parentChallenge();
    els.gateQuestion.textContent = state.gate.text;
    els.gateInput.value = "";
    els.gateFeedback.hidden = true;
    els.parentGate.hidden = false;
    syncModalInert();
    els.gateInput.focus();
  }
  function closeGate(restoreFocus) {
    els.parentGate.hidden = true;
    syncModalInert();
    state.gate = null;
    var opener = state.gateOpener;
    state.gateOpener = null;
    if (restoreFocus && opener && opener.focus) opener.focus();
  }
  function checkGate() {
    if (!state.gate) return;
    if (parseInt(els.gateInput.value, 10) === state.gate.answer) {
      closeGate();
      goToParents();
      return;
    }
    var previous = state.gate.text;
    do {
      state.gate = parentChallenge();
    } while (state.gate.text === previous);
    els.gateQuestion.textContent = state.gate.text;
    els.gateFeedback.hidden = false;
    els.gateInput.value = "";
    els.gateInput.focus();
  }
  // Download every profile as one JSON file.
  function exportBackup() {
    var day = Tables.localDateKey(new Date());
    var blob = new Blob([buildBackup(state.store, day)], {
      type: "application/json",
    });
    var link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = "tablas-del-tesoro-" + day + ".json";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.setTimeout(function () {
      URL.revokeObjectURL(link.href);
    }, 1000);
    els.backupStatus.textContent = t("backup_saved");
    // The browser does not say when a download ends: the press counts.
    storageSet(STORAGE_KEYS.backupDate, day);
    renderDataSafety();
  }
  // The parents area says when the last copy was saved on this device and
  // whether the browser keeps the data when space runs out (H-61).
  function renderDataSafety() {
    var saved = storageGet(STORAGE_KEYS.backupDate, null);
    var parts = /^(\d{4})-(\d{2})-(\d{2})$/.exec(saved);
    // Built from the parts: new Date("YYYY-MM-DD") is UTC and shifts the day.
    var date = parts && new Date(+parts[1], parts[2] - 1, +parts[3]);
    els.backupLast.textContent =
      date && Tables.localDateKey(date) === saved
        ? t("backup_last", {
            date: date.toLocaleDateString(state.lang, {
              day: "numeric",
              month: "short",
              year: "numeric",
            }),
          })
        : t("backup_never");
    els.backupPersist.hidden = state.persisted === null;
    if (state.persisted !== null) {
      els.backupPersist.textContent = t(
        state.persisted ? "persist_yes" : "persist_no",
      );
    }
  }
  // Asked here and not at start-up: if the browser shows a prompt, an adult
  // answers it. A browser without the API leaves the line out.
  function askPersistence() {
    var storage = navigator.storage;
    if (!storage || !storage.persisted || !storage.persist) return;
    storage
      .persisted()
      .then(function (already) {
        return already || storage.persist();
      })
      .then(function (granted) {
        state.persisted = !!granted;
        renderDataSafety();
      })
      .catch(function () {
        state.persisted = null;
        renderDataSafety();
      });
  }
  // Replace every profile with the ones of a chosen file (after asking).
  function importBackup(file) {
    if (!file) return;
    // The message of an earlier action ("saved") must not pass for this one.
    els.backupStatus.textContent = "";
    var reader = new FileReader();
    reader.onload = function () {
      var result = parseBackup(String(reader.result));
      if (!result.ok) {
        els.backupStatus.textContent = t("backup_bad");
        return;
      }
      if (!window.confirm(t("backup_confirm"))) return;
      state.store = result.store;
      state.storeStale = false;
      if (!saveProfiles()) {
        els.backupStatus.textContent = t("backup_failed");
        return;
      }
      window.location.reload();
    };
    reader.onerror = function () {
      els.backupStatus.textContent = t("backup_bad");
    };
    reader.readAsText(file);
  }

  function goToParents() {
    els.backupStatus.textContent = "";
    state.editingId = "";
    // A theme previewed in the editor must not outlive it.
    applyTheme();
    renderParentProfiles();
    renderLanguageGrids();
    renderDataSafety();
    askPersistence();
    showScreen("screen-parents");
  }
  function renderParentProfiles() {
    els.parentProfiles.innerHTML = "";
    state.store.profiles.forEach(function (profile) {
      var row = document.createElement("li");
      row.className = "parent-profile";
      var mascot = profileMascot(profile);
      var name = document.createElement("span");
      name.className = "parent-profile-name";
      name.textContent = profile.name;
      var edit = document.createElement("button");
      edit.type = "button";
      edit.className = "btn btn--secondary parent-edit";
      edit.setAttribute("data-edit-id", profile.id);
      edit.setAttribute("data-i18n", "btn_edit");
      edit.textContent = t("btn_edit");
      edit.addEventListener("click", function () {
        openEditor(profile.id);
      });
      row.appendChild(mascot);
      row.appendChild(name);
      row.appendChild(edit);
      els.parentProfiles.appendChild(row);
    });
  }
  function addProfile() {
    var fallback = t("profile_default_name", {
      n: state.store.profiles.length + 1,
    });
    var profile = createProfile(
      fallback,
      state.store.profiles.map(function (p) {
        return p.id;
      }),
      fallback,
    );
    state.store.profiles.push(profile);
    saveProfiles();
    openEditor(profile.id);
  }
  function editingProfile() {
    return state.store.profiles.filter(function (p) {
      return p.id === state.editingId;
    })[0];
  }
  function openEditor(id) {
    state.editingId = id;
    var profile = editingProfile();
    if (!profile) return;
    els.editName.value = profile.name;
    syncToggles();
    showScreen("screen-profile-edit");
  }
  function deleteEditingProfile() {
    var profile = editingProfile();
    if (!profile) return;
    if (!window.confirm(t("delete_confirm", { name: profile.name }))) return;
    state.store.profiles = state.store.profiles.filter(function (p) {
      return p !== profile;
    });
    if (state.store.lastId === profile.id) state.store.lastId = "";
    saveProfiles();
    goToParents();
  }

  /* ---------------- Fact album (parents area) ---------------- */
  var ALBUM_STATES = ["new", "practicing", "almost", "mastered"];
  function albumCell(state, label, title) {
    var cell = document.createElement("div");
    cell.className = "album-cell";
    cell.setAttribute("data-state", state);
    cell.textContent = label;
    if (title) {
      cell.title = title;
      cell.setAttribute("role", "img");
      cell.setAttribute("aria-label", title);
    }
    return cell;
  }
  function albumHead(text) {
    var head = document.createElement("div");
    head.className = "album-head";
    head.textContent = text;
    return head;
  }
  function formatSeconds(ms) {
    var secs = Math.round(ms / 100) / 10;
    try {
      return secs.toLocaleString(state.lang, {
        minimumFractionDigits: 1,
        maximumFractionDigits: 1,
      });
    } catch (error) {
      return secs.toFixed(1);
    }
  }
  // 11 x 11 grid: a corner, column headers 1-10, then each row's header and
  // its ten facts coloured by state; the summary counts the 55 facts.
  function renderAlbum() {
    var profile = editingProfile();
    if (!profile) return;
    var tables = profile.tables;
    els.albumTitle.textContent = t("album_title", { name: profile.name });
    var mastered = 0;
    var practicing = 0;
    Object.keys(tables.facts).forEach(function (key) {
      var factState = tables.facts[key].state;
      if (factState === "mastered") mastered++;
      else if (factState === "practicing") practicing++;
    });
    els.albumSummary.textContent = t("album_summary", {
      m: mastered,
      p: practicing,
    });
    els.albumSummary.setAttribute("data-mastered", String(mastered));
    els.albumSummary.setAttribute("data-practicing", String(practicing));
    els.albumGrid.innerHTML = "";
    els.albumGrid.appendChild(albumHead("×"));
    for (var n = 1; n <= 10; n++) els.albumGrid.appendChild(albumHead(n));
    Tables.albumCells(tables).forEach(function (item) {
      if (item.b === 1) els.albumGrid.appendChild(albumHead(item.a));
      var fact = tables.facts[item.key];
      var q = item.a + " × " + item.b;
      var cell = albumCell(
        item.state,
        q,
        t("album_cell_detail", {
          q: q,
          seen: fact.seen,
          secs: fact.seen ? formatSeconds(fact.avgMs) : "–",
        }),
      );
      cell.setAttribute("data-a", String(item.a));
      cell.setAttribute("data-b", String(item.b));
      els.albumGrid.appendChild(cell);
    });
    els.albumLegend.innerHTML = "";
    ALBUM_STATES.forEach(function (key) {
      var row = document.createElement("li");
      row.className = "album-legend-item";
      var swatch = albumCell(key, "");
      swatch.setAttribute("aria-hidden", "true");
      row.appendChild(swatch);
      var label = document.createElement("span");
      label.textContent = t("album_" + key);
      row.appendChild(label);
      els.albumLegend.appendChild(row);
    });
  }
  function openAlbum() {
    if (!editingProfile()) return;
    renderAlbum();
    showScreen("screen-album");
  }

  /* ---------------- Profile editor controls ---------------- */
  var SETTING_TOGGLES = [
    ["toggleSound", "sound"],
    ["toggleMusic", "music"],
    ["toggleTimer", "timer"],
    ["toggleBlitz", "blitz"],
    ["toggleQuick", "quick"],
    ["toggleChoices", "choices"],
    ["toggleSetbacks", "setbacks"],
  ];
  // Copy the edited profile's settings into the editor controls.
  function syncToggles() {
    var profile = editingProfile();
    if (!profile) return;
    SETTING_TOGGLES.forEach(function (pair) {
      els[pair[0]].checked = profile.settings[pair[1]];
    });
    els.editMainMode.value = profile.settings.mainMode;
    els.editTheme.value = profile.settings.theme;
    els.editStations.value = String(profile.settings.tableStations);
  }
  function buildEditorSelects() {
    MAIN_MODES.forEach(function (mode) {
      var option = document.createElement("option");
      var key = mode === "tables" ? "mode_tables" : "m_" + mode;
      option.value = mode;
      option.setAttribute("data-i18n", key);
      option.textContent = t(key);
      els.editMainMode.appendChild(option);
    });
    THEME_OPTIONS.forEach(function (theme) {
      var option = document.createElement("option");
      option.value = theme;
      option.setAttribute("data-i18n", "theme_" + theme);
      option.textContent = t("theme_" + theme);
      els.editTheme.appendChild(option);
    });
    TABLE_STATION_OPTIONS.forEach(function (count) {
      var option = document.createElement("option");
      option.value = String(count);
      option.textContent = String(count);
      els.editStations.appendChild(option);
    });
  }
  // Every control writes straight into the edited profile and saves.
  function wireToggles() {
    function update(key, value) {
      var profile = editingProfile();
      if (!profile) return;
      profile.settings[key] = value;
      saveProfiles();
    }
    SETTING_TOGGLES.forEach(function (pair) {
      var input = els[pair[0]];
      input.addEventListener("change", function () {
        update(pair[1], input.checked);
      });
    });
    els.editMainMode.addEventListener("change", function () {
      update("mainMode", els.editMainMode.value);
    });
    els.editTheme.addEventListener("change", function () {
      update("theme", els.editTheme.value);
      applyTheme(editingProfile());
    });
    els.editStations.addEventListener("change", function () {
      update("tableStations", parseInt(els.editStations.value, 10));
    });
    // Saved while typing; a blank name keeps the old one only when leaving.
    els.editName.addEventListener("input", function () {
      var profile = editingProfile();
      if (!profile) return;
      profile.name = cleanProfileName(els.editName.value, profile.name);
      saveProfiles();
    });
    els.editName.addEventListener("blur", function () {
      var profile = editingProfile();
      if (!profile) return;
      profile.name = cleanProfileName(els.editName.value, profile.name);
      els.editName.value = profile.name;
      saveProfiles();
    });
    els.gateInput.addEventListener("keydown", function (event) {
      if (event.key === "Enter") {
        event.preventDefault();
        checkGate();
      } else if (event.key === "Escape") {
        event.preventDefault();
        closeGate(true);
      }
    });
  }

  // Reset the progress of the profile being edited (after confirmation).
  function resetProgress() {
    var profile = editingProfile();
    if (!profile) return;
    if (!window.confirm(t("reset_confirm"))) return;
    profile.progress = defaultProgress();
    profile.tables = Tables.normalizeTables();
    saveProfiles();
  }

  /* ---------------- Global action handling ---------------- */
  function handleAction(action) {
    switch (action) {
      case "go-modes":
        showScreen("screen-modes");
        break;
      case "go-menu":
        goHome();
        break;
      case "switch-player":
        goToProfiles();
        break;
      case "open-parents":
        openGate();
        break;
      case "gate-ok":
        checkGate();
        break;
      case "gate-cancel":
        closeGate(true);
        break;
      case "go-profiles":
        goToProfiles();
        break;
      case "back-parents":
        goToParents();
        break;
      case "add-profile":
        addProfile();
        break;
      case "backup-export":
        exportBackup();
        break;
      case "backup-import":
        els.backupFile.value = "";
        els.backupFile.click();
        break;
      case "delete-profile":
        deleteEditingProfile();
        break;
      case "open-album":
        openAlbum();
        break;
      case "back-edit":
        showScreen("screen-profile-edit");
        break;
      case "go-howto":
        renderHowto();
        showScreen("screen-howto");
        break;
      case "columns-check":
        submitColumns();
        break;
      case "start-run":
        if (state.selectedMode === "columns") startColumnsRun();
        else startRun();
        break;
      case "start-tables":
        startTablesRun();
        break;
      case "intro-replay":
        playTableIntro();
        break;
      case "intro-done":
        finishTableIntro();
        break;
      case "check":
        checkAnswer();
        break;
      case "tables-help":
        // Help on request: same hint as the fallback one, counted as a hint.
        if (!els.pauseOverlay.hidden || !els.introOverlay.hidden) break;
        if (
          state.run &&
          state.run.kind === "tables" &&
          state.run.stage === "ask"
        ) {
          enterHintStage();
        }
        break;
      case "pause":
        if (!els.pauseOverlay.hidden || !els.introOverlay.hidden) break;
        // A live timer has not timed out yet, even past its deadline: keep
        // one tick so the resume still does (H-49).
        state.pausedRemaining = state.timerId
          ? Math.max(0.1, (state.timerDeadline - Date.now()) / 1000)
          : 0;
        state.pausedAt = now();
        // Keep what is left of a pending hint/answer wait.
        state.pausedStage = state.stageTimerId
          ? {
              fn: state.stageFn,
              ms: Math.max(0, state.stageDeadline - Date.now()),
            }
          : null;
        clearStageTimer();
        window.clearTimeout(state.nextTaskId);
        stopTimer();
        state.pauseOpener = document.activeElement;
        els.pauseOverlay.hidden = false;
        syncModalInert();
        var resumeBtn = els.pauseOverlay.querySelector(
          '[data-action="resume"]',
        );
        if (resumeBtn) resumeBtn.focus();
        break;
      case "resume":
        els.pauseOverlay.hidden = true;
        syncModalInert();
        if (state.pauseOpener && state.pauseOpener.focus) {
          state.pauseOpener.focus();
        }
        state.pauseOpener = null;
        if (state.run) {
          state.run.taskStart += now() - state.pausedAt;
          if (activeTask) {
            restartTimer(true);
            if (state.pausedStage) {
              startStageTimer(state.pausedStage.ms, state.pausedStage.fn);
            }
          } else nextStation();
          state.pausedStage = null;
          renderPowerups();
        }
        break;
      case "quit":
        els.pauseOverlay.hidden = true;
        syncModalInert();
        state.pauseOpener = null;
        goHome();
        break;
      case "play-again":
        if (state.lastRunKind === "tables") startTablesRun();
        else if (state.lastRunKind === "columns") startColumnsRun();
        else startRun();
        break;
      case "reset":
        resetProgress();
        break;
      case "go-shop":
        openShop();
        break;
      case "close-shop":
        closeShop();
        break;
      case "go-treasures":
        openTreasures();
        break;
      case "mascots-back":
        keepMascot();
        break;
      case "go-mascots":
        openMascots();
        break;
      case "cycle-theme":
        cycleTheme();
        break;
      default:
        break;
    }
  }

  function wireActions() {
    // A tap anywhere closes the first-time power-up tip (it never blocks it).
    document.addEventListener(
      "pointerdown",
      function () {
        dismissPowerupTip();
      },
      true,
    );
    document.body.addEventListener("click", function (event) {
      var target = event.target.closest("[data-action]");
      if (!target) return;
      var action = target.getAttribute("data-action");
      if (action === "choose-mascot") {
        chooseMascot(target.getAttribute("data-mascot-id"));
        return;
      }
      handleAction(action);
    });

    // The mascot is a button, but only to make it react (no data-action).
    els.mascot.addEventListener("click", pokeMascot);
    els.homeMascot.addEventListener("click", pokeMascot);
    els.menuMascot.addEventListener("click", pokeMascot);
    [
      "col-mascot",
      "treasures-mascot",
      "mascots-mascot",
      "howto-mascot",
      "modes-mascot",
      "summary-mascot",
    ].forEach(function (id) {
      document.getElementById(id).addEventListener("click", pokeMascot);
    });
    if (canLook) {
      window.addEventListener(
        "pointermove",
        function (event) {
          pointer = { x: event.clientX, y: event.clientY };
          scheduleAim();
        },
        { passive: true },
      );
      window.addEventListener("scroll", scheduleAim, { passive: true });
    }

    // Chest can be opened by tap, click, Enter or Space.
    els.chest.addEventListener("click", openChest);
    els.chest.addEventListener("keydown", function (event) {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        openChest();
      }
    });

    // Tab loops inside the open dialog (the app behind it is inert, which
    // alone would let the focus slip out through the document).
    document.addEventListener("keydown", function (event) {
      if (event.key !== "Tab") return;
      var open = [
        els.shopOverlay,
        els.parentGate,
        els.introOverlay,
        els.pauseOverlay,
      ].filter(function (overlay) {
        return overlay && !overlay.hidden;
      })[0];
      if (!open) return;
      var items = Array.prototype.filter.call(
        open.querySelectorAll("button, input, select, textarea, a[href]"),
        function (el) {
          return !el.disabled && el.offsetParent;
        },
      );
      if (!items.length) return;
      var first = items[0];
      var last = items[items.length - 1];
      var at = document.activeElement;
      if (!open.contains(at)) {
        event.preventDefault();
        (event.shiftKey ? last : first).focus();
      } else if (event.shiftKey && at === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && at === last) {
        event.preventDefault();
        first.focus();
      }
    });

    // Physical keyboard for the column grid.
    document.addEventListener("keydown", function (event) {
      var screen = document.getElementById("screen-columns");
      if (!screen.classList.contains("is-active")) return;
      if (/^[0-9]$/.test(event.key)) handleColumnsKey(event.key);
      else if (event.key === "Backspace") handleColumnsKey("del");
      else if (event.key === "Enter") {
        // Enter on "Back" or on the mascot keeps doing its own thing.
        var at = document.activeElement;
        if (at && at.closest && at.closest(".col-head")) return;
        submitColumns();
      } else return;
      event.preventDefault();
    });

    // Physical keyboard support for the number pad.
    document.addEventListener("keydown", function (event) {
      if (
        !document.getElementById("screen-game").classList.contains("is-active")
      ) {
        return;
      }
      // A dialog is on top (introduction, pause, shop, parent gate): keys
      // belong to its buttons, not to the round behind it.
      if (
        !els.introOverlay.hidden ||
        !els.pauseOverlay.hidden ||
        (els.shopOverlay && !els.shopOverlay.hidden) ||
        (els.parentGate && !els.parentGate.hidden)
      )
        return;
      if (/^[0-9]$/.test(event.key)) {
        handleKey(event.key);
      } else if (event.key === "Backspace") {
        event.preventDefault();
        handleKey("del");
      } else if (event.key === "Enter") {
        event.preventDefault();
        checkAnswer();
      } else if (event.key === "Escape") {
        handleAction("pause");
      }
    });
  }

  /* ---------------- Service worker registration ---------------- */
  function registerServiceWorker() {
    if ("serviceWorker" in navigator) {
      window.addEventListener("load", function () {
        navigator.serviceWorker
          .register("service-worker.js")
          .catch(function () {
            /* Offline support is optional; ignore registration errors. */
          });
      });
    }
  }

  // A hidden page (tablet put down, tab switched) pauses the round, so the
  // hint and the answer never run on their own and nothing is recorded as
  // "needed the answer".
  function wireVisibilityPause() {
    document.addEventListener("visibilitychange", function () {
      if (!document.hidden || !state.run) return;
      if (
        !document.getElementById("screen-game").classList.contains("is-active")
      )
        return;
      if (!els.pauseOverlay.hidden || !els.introOverlay.hidden) return;
      handleAction("pause");
    });
  }

  // Two tabs (or the installed app and a tab) share the store, and each one
  // writes the whole of it. When the other one changes it, take its version:
  // reload now if no round is running, and after the round otherwise.
  function wireStorageSync() {
    window.addEventListener("storage", function (event) {
      if (event.key !== STORAGE_KEYS.profiles) return;
      if (state.run) {
        state.storeStale = true;
        return;
      }
      window.location.reload();
    });
  }

  /* ---------------- Theme ---------------- */
  // Day or night on <html>: the active profile's choice, or "auto" without one.
  // `preview` is a profile being edited in the parents area (no active one).
  function applyTheme(preview) {
    var profile = preview && preview.settings ? preview : state.profile;
    var setting = profile ? profile.settings.theme : "auto";
    var dark =
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-color-scheme: dark)").matches;
    document.documentElement.dataset.theme = resolveTheme(setting, dark);
    renderThemeToggles(setting);
  }
  // The home's theme button shows the setting: its icon and its name.
  function renderThemeToggles(setting) {
    var icon = { auto: "i-auto", day: "i-sun", night: "i-moon" }[setting];
    var name = t(setting === "auto" ? "theme_short_auto" : "theme_" + setting);
    document.querySelectorAll(".theme-toggle").forEach(function (button) {
      button.setAttribute("data-theme-setting", setting);
      button.setAttribute("aria-label", t("theme_button", { name: name }));
      button.querySelector("use").setAttribute("href", "#" + icon);
      button.querySelector(".theme-name").textContent = name;
    });
  }
  function cycleTheme() {
    if (!state.profile) return;
    state.settings.theme = nextTheme(state.settings.theme);
    saveProfiles();
    applyTheme();
  }
  function wireTheme() {
    if (typeof window.matchMedia !== "function") return;
    var query = window.matchMedia("(prefers-color-scheme: dark)");
    // In the profile editor the edited profile's theme is the one on show
    // (a fixed one stays fixed); elsewhere, the active profile's (H-44).
    var onChange = function () {
      var editing = document
        .getElementById("screen-profile-edit")
        .classList.contains("is-active");
      applyTheme(editing ? editingProfile() : undefined);
    };
    if (query.addEventListener) query.addEventListener("change", onChange);
    else if (query.addListener) query.addListener(onChange);
  }

  /* ---------------- Boot ---------------- */
  function init() {
    applyTheme();
    wireTheme();
    wireMapOrientation();
    wireMapRoom();
    wirePowerupTipPlacement();
    wireVisibilityPause();
    wireStorageSync();
    els.backupFile.addEventListener("change", function () {
      importBackup(els.backupFile.files[0]);
    });
    buildNumpad();
    wireModeSelection();
    buildEditorSelects();
    wireToggles();
    wireActions();
    wireHomeCharacters();
    renderLanguageGrids();
    refreshMenuStats();

    if (state.lang && I18N[state.lang]) {
      applyI18n();
      refreshDynamicText();
      goToProfiles();
    } else {
      state.lang = "es"; // default language
      applyI18n();
      refreshDynamicText();
      showScreen("screen-language");
    }

    registerServiceWorker();
  }

  init();
}

/* ================================================================== */
/* Bootstrap (browser) or export (Node test runner)                    */
/* ================================================================== */
// A missing engine file: say so in both languages instead of a blank page.
function showLoadError() {
  var box = document.createElement("p");
  box.id = "load-error";
  box.setAttribute("role", "alert");
  box.style.cssText = "margin:2rem 1rem;font-size:1.25rem;text-align:center";
  box.textContent = I18N.es.load_error + " / " + I18N.en.load_error;
  document.body.insertBefore(box, document.body.firstChild);
}

if (typeof document !== "undefined") {
  var bootApp =
    Tables && Characters && Mascots && Columns ? startApp : showLoadError;
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", bootApp);
  } else {
    bootApp();
  }
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = {
    DEFAULT_SETTINGS: DEFAULT_SETTINGS,
    THEME_OPTIONS: THEME_OPTIONS,
    resolveTheme: resolveTheme,
    nextTheme: nextTheme,
    TABLE_STATION_OPTIONS: TABLE_STATION_OPTIONS,
    MAIN_MODES: MAIN_MODES,
    PROFILE_NAME_MAX: PROFILE_NAME_MAX,
    defaultProgress: defaultProgress,
    normalizeSettings: normalizeSettings,
    cleanProfileName: cleanProfileName,
    createProfile: createProfile,
    Mascots: Mascots,
    normalizeProfile: normalizeProfile,
    normalizeProfileStore: normalizeProfileStore,
    migrateLegacyStorage: migrateLegacyStorage,
    parentChallenge: parentChallenge,
    LANGUAGES: LANGUAGES,
    I18N: I18N,
    randInt: randInt,
    clamp: clamp,
    generateAddition: generateAddition,
    generateSubtraction: generateSubtraction,
    generateMultiplication: generateMultiplication,
    generateDivision: generateDivision,
    createRoundModes: createRoundModes,
    normalizeLearning: normalizeLearning,
    migrateLearningStart: migrateLearningStart,
    START_LEVEL: START_LEVEL,
    JOURNEY_MAX_STOPS: JOURNEY_MAX_STOPS,
    journeyStops: journeyStops,
    journeyFraction: journeyFraction,
    journeyStopFor: journeyStopFor,
    updateLearning: updateLearning,
    validateAnswer: validateAnswer,
    answerRange: answerRange,
    buildSolution: buildSolution,
    generateTask: generateTask,
    validateTask: validateTask,
    buildHint: buildHint,
    generateChoices: generateChoices,
    choiceCountForLevel: choiceCountForLevel,
    computeTimeBudget: computeTimeBudget,
    timeWarningAt: timeWarningAt,
    planStorageLoad: planStorageLoad,
    buildBackup: buildBackup,
    parseBackup: parseBackup,
    countTreasures: countTreasures,
    earnedBadges: earnedBadges,
    updateAvgMs: updateAvgMs,
    TREASURES: TREASURES,
    SHOP_COSMETICS: SHOP_COSMETICS,
    VICTORY_MELODIES: VICTORY_MELODIES,
    dailyTreasureIndex: dailyTreasureIndex,
    taskDifficultyScore: taskDifficultyScore,
    vibrationForTask: vibrationForTask,
  };
}
