"use strict";
const assert = require("node:assert/strict");
const app = require("../app.js");
let checks = 0;
function check(value, message) {
  assert.ok(value, message);
  checks++;
}
// normalizeSettings
assert.deepEqual(app.normalizeSettings({}), app.DEFAULT_SETTINGS);
const s = app.normalizeSettings({
  tableStations: 13,
  mainMode: "x",
  timer: "yes",
  quick: true,
  extra: 1,
});
check(
  s.tableStations === 15 &&
    s.mainMode === "tables" &&
    s.timer === false &&
    s.quick === true,
  "settings coerced",
);
check(
  app.normalizeSettings({ tableStations: 25, mainMode: "div" })
    .tableStations === 25,
  "valid stations kept",
);
// settings.mascot (H-31)
check(
  app.normalizeSettings({}).mascot === "fox" &&
    app.normalizeSettings({ mascot: "panda" }).mascot === "panda",
  "mascot default and valid",
);
check(
  ["dragon", "", 7, null, {}].every(
    (v) => app.normalizeSettings({ mascot: v }).mascot === "fox",
  ),
  "invalid mascot -> fox",
);
check(
  app.normalizeProfile({ id: "p9", name: "Eva", settings: { mascot: 3 } })
    .settings.mascot === "fox",
  "profile with a broken mascot gets fox",
);
// defaultProgress
const p1 = app.defaultProgress(),
  p2 = app.defaultProgress();
check(p1 !== p2 && p1.learning !== p2.learning, "fresh objects");
check(
  p1.coins === 0 &&
    p1.buddies[0] === "kid" &&
    p1.learningStartVersion === 1 &&
    Object.values(p1.learning).every((r) => r.level === 1.5),
  "default progress",
);
// seenPowerups: the ids of the power-ups already explained to the player
check(
  Array.isArray(p1.seenPowerups) &&
    p1.seenPowerups.length === 0 &&
    p1.seenPowerups !== p2.seenPowerups,
  "default progress has a fresh empty seenPowerups",
);
check(
  app.normalizeProfile({ id: "p7", progress: {} }).progress.seenPowerups
    .length === 0,
  "progress without seenPowerups normalizes to []",
);
check(
  app.normalizeProfile({ id: "p7", progress: { seenPowerups: "fifty" } })
    .progress.seenPowerups.length === 0,
  "a wrong-typed seenPowerups falls back to []",
);
check(
  app.normalizeProfile({
    id: "p7",
    progress: { coins: 5, inventory: { fifty: 2 }, seenPowerups: ["fifty"] },
  }).progress.seenPowerups[0] === "fifty",
  "a saved seenPowerups is kept",
);
const legacyStore = app.normalizeProfileStore({
  version: 1,
  lastId: "p1",
  profiles: [{ id: "p1", name: "Ana", progress: { coins: 9 } }],
});
check(
  legacyStore.profiles[0].progress.coins === 9 &&
    legacyStore.profiles[0].progress.seenPowerups.length === 0,
  "an old profile without seenPowerups loads",
);
// createProfile / cleanProfileName
const ana = app.createProfile("  Ana  ", ["p1", "p2"], "Jugador");
check(
  ana.name === "Ana" && !("avatar" in ana) && !["p1", "p2"].includes(ana.id),
  "create profile",
);
assert.deepEqual(ana.settings, app.DEFAULT_SETTINGS);
check(app.cleanProfileName("x".repeat(40), "J").length === 20, "name max 20");
check(
  app.cleanProfileName("   ", "Jugador 2") === "Jugador 2",
  "empty name fallback",
);
check(
  !("avatar" in app.normalizeProfile({ id: "p1", avatar: "🐼" })) &&
    app.PROFILE_AVATARS === undefined,
  "there is no avatar any more",
);
// normalizeProfile
check(
  app.normalizeProfile(null) === null &&
    app.normalizeProfile({ name: "x" }) === null,
  "invalid profile",
);
const np = app.normalizeProfile({
  id: "p7",
  name: "",
  progress: { coins: 5, customFutureField: "keep" },
});
check(
  np.progress.coins === 5 &&
    np.progress.customFutureField === "keep" &&
    np.progress.learning.add.level === 1.5,
  "progress kept + learning normalized",
);
check(np.name.length > 0, "nameless profile gets a name");
// ids and cosmetic names that clash with Object.prototype (H-19)
{
  const odd = app.normalizeProfileStore({
    lastId: "constructor",
    profiles: [
      { id: "constructor", name: "A" },
      { id: "__proto__", name: "B" },
    ],
  });
  check(
    odd.profiles.length === 2 && odd.lastId === "constructor",
    "profile ids like constructor are kept",
  );
  const cos = app.normalizeProfile({
    id: "x",
    name: "X",
    progress: {
      cosmetics: ["constructor", "toString"],
      equipped: { theme: "constructor", melody: "classic" },
    },
  });
  check(
    cos.progress.cosmetics.length === 0 &&
      cos.progress.equipped.theme === "classic",
    "cosmetic ids like constructor are unknown",
  );
}
// backup file (H-10)
{
  const store = app.normalizeProfileStore({
    lastId: "p1",
    profiles: [
      { id: "p1", name: "Ana", progress: { coins: 12, collection: ["a"] } },
    ],
  });
  const text = app.buildBackup(store, "2026-12-20");
  const file = JSON.parse(text);
  check(
    file.app === "tablas-del-tesoro" &&
      file.exported === "2026-12-20" &&
      file.store.profiles[0].progress.coins === 12,
    "backup carries the app, the date and the store",
  );
  const back = app.parseBackup(text);
  assert.deepEqual(back.store, store);
  check(back.ok, "a backup restores to the same store");
  check(!app.parseBackup("{broken").ok, "broken text is not a backup");
  check(
    !app.parseBackup(JSON.stringify({ app: "other", store })).ok,
    "another app's file is refused",
  );
  check(
    !app.parseBackup(
      JSON.stringify({ app: "tablas-del-tesoro", store: { profiles: [] } }),
    ).ok,
    "a backup without any profile is refused",
  );
  check(
    app.parseBackup(JSON.stringify(store)).ok,
    "the bare store (copied from storage) is also accepted",
  );
}
// progress fields of the wrong type are repaired (review of PR 7)
{
  const fixed = app.normalizeProfile({
    id: "p1",
    progress: {
      coins: "x",
      badges: "x",
      inventory: null,
      collection: 5,
      buddy: 7,
      customFutureField: "keep",
    },
  });
  check(
    fixed.progress.coins === 0 &&
      Array.isArray(fixed.progress.badges) &&
      app.defaultProgress().inventory !== undefined &&
      typeof fixed.progress.inventory === "object" &&
      fixed.progress.inventory !== null &&
      Array.isArray(fixed.progress.collection) &&
      typeof fixed.progress.buddy === "string" &&
      fixed.progress.customFutureField === "keep",
    "wrong-typed progress fields fall back to their defaults",
  );
}
// storage load plan (H-21)
{
  const good = JSON.stringify({ profiles: [] });
  assert.deepEqual(app.planStorageLoad(null, false), {
    damaged: false,
    useLegacy: true,
  });
  assert.deepEqual(app.planStorageLoad(null, true), {
    damaged: false,
    useLegacy: false,
  });
  assert.deepEqual(app.planStorageLoad(good, false), {
    damaged: false,
    useLegacy: false,
  });
  assert.deepEqual(app.planStorageLoad("{broken", false), {
    damaged: true,
    useLegacy: false,
  });
  assert.deepEqual(app.planStorageLoad('{"profiles":7}', true), {
    damaged: true,
    useLegacy: false,
  });
  assert.deepEqual(app.planStorageLoad('"text"', false), {
    damaged: true,
    useLegacy: false,
  });
  checks += 6;
}
// normalizeProfileStore
assert.deepEqual(app.normalizeProfileStore("garbage"), {
  version: 1,
  lastId: "",
  profiles: [],
});
const st = app.normalizeProfileStore({
  lastId: "p9",
  profiles: [{ id: "p1", name: "A" }, { id: "p1", name: "B" }, 3],
});
check(
  st.profiles.length === 1 && st.profiles[0].name === "A" && st.lastId === "",
  "dedupe, drop invalid, reset unknown lastId",
);
// migrateLegacyStorage
const legacyProgress = {
  coins: 500,
  learning: { div: { level: 3 } },
  customFutureField: "keep",
};
const legacySettings = { timer: true, sound: false, quick: true };
const frozen = JSON.stringify([legacyProgress, legacySettings]);
const m = app.migrateLegacyStorage(
  null,
  legacyProgress,
  legacySettings,
  "Jugador 1",
);
check(
  m.profiles.length === 1 &&
    m.profiles[0].name === "Jugador 1" &&
    m.lastId === m.profiles[0].id,
  "one migrated profile",
);
const mp = m.profiles[0];
check(
  mp.progress.coins === 500 &&
    mp.progress.learning.div.level === 3 &&
    mp.progress.learning.add.level === 1.5 &&
    mp.progress.customFutureField === "keep",
  "legacy progress migrated",
);
check(
  mp.settings.timer === true &&
    mp.settings.sound === false &&
    mp.settings.quick === true &&
    mp.settings.setbacks === false &&
    mp.settings.mainMode === "tables" &&
    mp.settings.tableStations === 15,
  "legacy settings migrated",
);
check(
  JSON.stringify([legacyProgress, legacySettings]) === frozen,
  "legacy inputs not mutated",
);
assert.deepEqual(
  app.migrateLegacyStorage(m, { coins: 1 }, null, "X"),
  app.normalizeProfileStore(m),
); // idempotent
const empty = app.migrateLegacyStorage(null, null, null, "Jugador 1");
check(
  empty.profiles.length === 1 && empty.profiles[0].progress.coins === 0,
  "fresh install default profile",
);
check(
  app.migrateLegacyStorage(null, 42, [], "J").profiles[0].progress.coins === 0,
  "non-object legacy ignored",
);
check(
  app.migrateLegacyStorage(
    { version: 1, lastId: "", profiles: [] },
    legacyProgress,
    null,
    "J",
  ).profiles.length === 0,
  "an existing empty store stays empty (all profiles deleted)",
);
check(
  Object.keys(app.createProfile("A", [], "J").tables.facts).length === 55,
  "profile has tables",
);
// parentChallenge
for (let i = 0; i < 500; i++) {
  const c = app.parentChallenge();
  const m = /^\((\d+) − (\d+)\) × (\d+) \+ (\d+) = \?$/.exec(c.text);
  check(m !== null, "parent challenge text shape");
  const [A, B, C, D] = m.slice(1).map(Number);
  check(
    A >= 11 &&
      A <= 19 &&
      B >= 3 &&
      B <= 9 &&
      C >= 3 &&
      C <= 6 &&
      D >= 2 &&
      D <= 9,
    "parent challenge operand ranges",
  );
  check(
    c.answer === (A - B) * C + D &&
      Number.isInteger(c.answer) &&
      c.answer >= 8 &&
      c.answer <= 105,
    "parent challenge answer",
  );
  check(
    c.text.startsWith("(") &&
      c.text.endsWith(" = ?") &&
      !/^\d+ × \d+ = \?$/.test(c.text),
    "parent challenge is not a plain product",
  );
}
// cosmetics
check(
  app.SHOP_COSMETICS.length === 6 &&
    new Set(app.SHOP_COSMETICS.map((c) => c.id)).size === 6 &&
    app.SHOP_COSMETICS.every(
      (c) =>
        ["theme", "melody"].includes(c.kind) &&
        c.price >= 40 &&
        c.price <= 150 &&
        c.es &&
        c.en,
    ),
  "cosmetic catalogue",
);
check(
  app.SHOP_COSMETICS.filter((c) => c.kind === "melody").every((c) =>
    Array.isArray(app.VICTORY_MELODIES[c.value]),
  ) && Array.isArray(app.VICTORY_MELODIES.classic),
  "melodies exist",
);
assert.deepEqual(app.defaultProgress().equipped, {
  theme: "classic",
  melody: "classic",
});
const eq = (cosmetics, equipped) =>
  app.normalizeProfile({ id: "p1", progress: { cosmetics, equipped } }).progress
    .equipped;
check(
  eq([], { theme: "ocean" }).theme === "classic" &&
    eq(["theme-ocean"], { theme: "ocean" }).theme === "ocean",
  "equipped must be owned",
);
check(
  eq(["theme-ocean"], { theme: "ocean" }).melody === "classic" &&
    eq(["theme-ocean"], "broken").theme === "classic",
  "missing or broken equipped keys fall back",
);
check(
  JSON.stringify(
    app.normalizeProfile({
      id: "p1",
      progress: { cosmetics: ["theme-ocean", "theme-ocean", "nope", 3] },
    }).progress.cosmetics,
  ) === '["theme-ocean"]' &&
    app.normalizeProfile({ id: "p1", progress: { cosmetics: "x" } }).progress
      .cosmetics.length === 0,
  "cosmetics keep known ids once",
);
// accessories are retired: what was paid comes back, once
const refund = (progress) =>
  app.normalizeProfile({ id: "p1", progress }).progress;
const one = refund({
  coins: 120,
  cosmetics: ["acc-hat", "theme-ocean"],
  equipped: { accessory: "hat", theme: "ocean" },
});
check(one.coins === 160 && one.refundCoins === 40, "one accessory refunded");
check(
  JSON.stringify(one.cosmetics) === '["theme-ocean"]' &&
    one.equipped.theme === "ocean" &&
    !("accessory" in one.equipped),
  "accessory removed, theme kept",
);
const all = refund({
  coins: 0,
  cosmetics: ["acc-hat", "acc-glasses", "acc-scarf", "acc-crown", "acc-hat"],
});
check(
  all.coins === 270 && all.refundCoins === 270,
  "each accessory refunded once",
);
const again = refund(JSON.parse(JSON.stringify(all)));
check(
  again.coins === 270 && again.refundCoins === 270,
  "a second load refunds nothing and keeps the pending notice",
);
check(
  refund({ coins: 5, refundCoins: -40 }).refundCoins === 0,
  "a negative pending refund is never announced",
);
const odd = refund({
  coins: "x",
  cosmetics: ["__proto__", "constructor", "acc-hat"],
});
check(
  odd.coins === 40 && odd.refundCoins === 40,
  "damaged data never gives NaN",
);
check(
  refund({ coins: 5 }).coins === 5 && refund({ coins: 5 }).refundCoins === 0,
  "nothing bought, nothing changes",
);
const old = app.parseBackup(
  app.buildBackup(
    {
      version: 1,
      lastId: "p1",
      profiles: [
        {
          id: "p1",
          name: "A",
          progress: { coins: 10, cosmetics: ["acc-crown"] },
        },
      ],
    },
    "2026-12-22",
  ),
);
check(
  old.ok && old.store.profiles[0].progress.coins === 130,
  "an old backup is refunded on import",
);
// the mascot is asked for once
check(
  app.normalizeSettings({}).mascotChosen === false &&
    app.normalizeSettings({ mascotChosen: true }).mascotChosen === true &&
    app.normalizeSettings({ mascotChosen: "si" }).mascotChosen === false,
  "mascotChosen is a validated flag",
);
// theme setting
check(
  app.normalizeSettings({}).theme === "auto" &&
    app.normalizeSettings({ theme: "night" }).theme === "night" &&
    app.normalizeSettings({ theme: "day" }).theme === "day" &&
    app.normalizeSettings({ theme: "rojo" }).theme === "auto" &&
    app.normalizeSettings({ theme: 3 }).theme === "auto",
  "theme setting is validated",
);
check(
  app.THEME_OPTIONS.join() === "auto,day,night",
  "theme options are auto, day, night",
);
check(
  app.resolveTheme("auto", true) === "night" &&
    app.resolveTheme("auto", false) === "day" &&
    app.resolveTheme("day", true) === "day" &&
    app.resolveTheme("night", false) === "night" &&
    app.resolveTheme("x", true) === "night" &&
    app.resolveTheme("x", false) === "day",
  "resolveTheme follows the setting, auto follows the system",
);
check(app.nextTheme("auto") === "day", "auto -> day");
check(app.nextTheme("day") === "night", "day -> night");
check(app.nextTheme("night") === "auto", "night -> auto");
check(app.nextTheme("bogus") === "day", "unknown counts as auto");
{
  const old = app.normalizeProfile({
    id: "p1",
    name: "Ana",
    settings: { sound: false },
  });
  check(old.settings.theme === "auto", "old profile gets theme auto");
}

console.log(
  checks + " profile model, migration and parent challenge checks passed.",
);
