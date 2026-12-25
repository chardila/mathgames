"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const http = require("node:http");
const { chromium, firefox, webkit } = require("playwright");
const root = path.join(__dirname, "..");
let checks = 0;
function check(value, message) {
  assert.ok(value, message);
  checks++;
}
const mime = {
  ".html": "text/html",
  ".js": "application/javascript",
  ".css": "text/css",
  ".json": "application/json",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".woff2": "font/woff2",
};
const server = http.createServer((request, response) => {
  const file = path.resolve(
    root,
    "." +
      new URL(request.url, "http://localhost").pathname.replace(
        /\/$/,
        "/index.html",
      ),
  );
  if (!file.startsWith(root + path.sep)) {
    response.writeHead(403).end();
    return;
  }
  fs.readFile(file, (error, data) => {
    response.writeHead(error ? 404 : 200, {
      "Content-Type": mime[path.extname(file)] || "application/octet-stream",
    });
    response.end(error ? "Not found" : data);
  });
});

(async () => {
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const url =
    process.env.TEST_BASE_URL || "http://127.0.0.1:" + server.address().port;
  const engine = process.env.TEST_BROWSER || "chromium";
  const browser = await { chromium, firefox, webkit }[engine].launch({
    headless: true,
    ...(process.env.BROWSER_CHANNEL
      ? { channel: process.env.BROWSER_CHANNEL }
      : {}),
  });
  try {
    const context = await browser.newContext({
      viewport: { width: 1024, height: 768 },
      reducedMotion: "reduce",
      hasTouch: true,
    });
    const page = await context.newPage();
    const errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    const store = (p = page) =>
      p.evaluate(() => JSON.parse(localStorage.getItem("ms_profiles")));
    const saved = async (p = page) => {
      const s = await store(p);
      return s.profiles.find((profile) => profile.id === s.lastId).progress;
    };
    // A profile the app created itself is asked for its mascot on first entry:
    // the helper keeps the marked one. The asking has its own checks below.
    const pickProfile = async (name, p = page) => {
      await p
        .locator("#profile-grid .profile-btn")
        .filter({
          has: p.locator(".profile-name", {
            hasText: new RegExp("^" + name + "$"),
          }),
        })
        .click();
      if (await isActive("#screen-mascots", p)) {
        await p.locator('.mascot-card[aria-pressed="true"]').click();
      }
    };
    const seedProfiles = async (profiles, lastId, p = page) => {
      const chosen = profiles.map((profile) => ({
        ...profile,
        settings: { mascotChosen: true, ...profile.settings },
      }));
      await p.evaluate(
        (value) => localStorage.setItem("ms_profiles", JSON.stringify(value)),
        { version: 1, lastId, profiles: chosen },
      );
      await p.reload();
    };
    // Change settings of the lastId profile in storage, reload and pick it.
    const setProfileSettings = async (changes, p = page) => {
      const name = await p.evaluate((value) => {
        const s = JSON.parse(localStorage.getItem("ms_profiles"));
        const profile = s.profiles.find((item) => item.id === s.lastId);
        Object.assign(profile.settings, value);
        localStorage.setItem("ms_profiles", JSON.stringify(s));
        return profile.name;
      }, changes);
      await p.reload();
      await pickProfile(name, p);
    };
    // Answer the open parent gate: "(A − B) × C + D = ?".
    const gateAnswer = async (p = page) => {
      const [a, b, c, d] = (await p.locator("#gate-question").textContent())
        .match(/\d+/g)
        .map(Number);
      return (a - b) * c + d;
    };
    const passGate = async (p = page) => {
      await p.locator("#gate-input").fill(String(await gateAnswer(p)));
      await p.locator('[data-action="gate-ok"]').click();
    };
    // A modal dialog traps the keyboard (H-41): the rest of the app is inert
    // while it is open, so Tab and Shift+Tab stay inside it.
    const trapsFocus = async (id, p = page) => {
      let inside = true;
      for (let i = 0; i < 14; i++) {
        await p.keyboard.press(i % 5 === 4 ? "Shift+Tab" : "Tab");
        inside =
          inside &&
          (await p.evaluate(
            (dialogId) =>
              document
                .getElementById(dialogId)
                .contains(document.activeElement),
            id,
          ));
      }
      return (
        inside && (await p.evaluate(() => document.getElementById("app").inert))
      );
    };
    const appFree = (p = page) =>
      p.evaluate(() => !document.getElementById("app").inert);
    const openParents = async (p = page) => {
      await p.locator('[data-action="open-parents"]').click();
      await passGate(p);
    };
    const editProfile = (name, p = page) =>
      p
        .locator("#parent-profiles .parent-profile")
        .filter({
          has: p.locator(".parent-profile-name", {
            hasText: new RegExp("^" + name + "$"),
          }),
        })
        .locator("[data-edit-id]")
        .click();
    const isActive = (selector, p = page) =>
      p.locator(selector).evaluate((el) => el.classList.contains("is-active"));
    // The visible button for an action on whichever screen is active.
    const activeAction = (action, p = page) =>
      p.locator('.screen.is-active [data-action="' + action + '"]');
    const noOverflow = (p = page) =>
      p.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      );
    await page.goto(url);
    await page.locator('#language-grid [data-lang="es"]').click();
    await page.evaluate(() => {
      localStorage.removeItem("ms_profiles");
      localStorage.removeItem("ms_migrated"); // as before the upgrade
      localStorage.setItem(
        "ms_settings",
        JSON.stringify({
          sound: false,
          timer: false,
          quick: false,
          blitz: false,
          choices: true,
        }),
      );
      localStorage.setItem(
        "ms_progress",
        JSON.stringify({
          coins: 500,
          stars: 77,
          treasures: 3,
          badges: ["first_treasure"],
          collection: ["existing-treasure"],
          bestStreak: 6,
          avgMs: 9000,
          totalCorrect: 9,
          inventory: { joker: 2, fifty: 2, time: 2, shield: 2 },
          buddies: ["kid"],
          buddy: "kid",
          learning: {
            div: {
              level: 3,
              successes: 0,
              attempts: 20,
              correct: 15,
              avgMs: 7000,
            },
          },
          customFutureField: "keep",
        }),
      );
    });
    await page.reload();
    await page.clock.install();
    check(
      (await page.locator("#profile-grid .profile-btn").count()) === 1 &&
        (await page.locator("#profile-grid").textContent()).includes(
          "Jugador 1",
        ),
      "who plays lists migrated profile",
    );
    check(
      (
        await page.evaluate(() =>
          JSON.parse(localStorage.getItem("ms_progress")),
        )
      ).coins === 500,
      "legacy keys untouched",
    );
    await pickProfile("Jugador 1");
    check(
      (await page.locator("#menu-coins").textContent()) === "500",
      "old coins retained",
    );
    check(
      (await saved()).customFutureField === "keep",
      "unknown progress retained",
    );
    check((await saved()).learning.div.level === 3, "learning retained");
    // The classic blocks below play from the classic menu.
    await setProfileSettings({ mainMode: "mix" });
    check(
      (await saved()).learning.add.level === 1.5,
      "raised initial adaptive level",
    );
    check(
      (await page
        .locator('#screen-menu [data-action="go-settings"]')
        .count()) === 0 &&
        (await page.locator("#screen-modes .switch-row").count()) === 0,
      "no settings on child screens",
    );
    await page.locator('#screen-menu [data-action="switch-player"]').click();
    // gate: wrong answer keeps it closed
    await page.locator('[data-action="open-parents"]').click();
    const gateBefore = await page.locator("#gate-question").textContent();
    check(
      /^\(\d+ − \d+\) × \d+ \+ \d+ = \?$/.test(gateBefore),
      "gate asks a multi-step question",
    );
    await page.locator("#gate-input").fill("1");
    await page.locator('[data-action="gate-ok"]').click();
    check(
      (await page.locator("#gate-feedback").isVisible()) &&
        (await page.locator("#gate-question").textContent()) !== gateBefore,
      "wrong gate answer shows feedback and a new question",
    );
    check(
      (await page.locator("#parent-gate").isVisible()) &&
        (await page.locator("#gate-input").inputValue()) === "" &&
        !(await page
          .locator("#screen-parents")
          .evaluate((el) => el.classList.contains("is-active"))),
      "gate rejects wrong answer",
    );
    // Escape closes the gate and gives the focus back (H-19)
    await page.locator("#gate-input").press("Escape");
    check(
      (await page.locator("#parent-gate").isHidden()) &&
        (await page.evaluate(
          () =>
            document.activeElement.getAttribute("data-action") ===
            "open-parents",
        )),
      "Escape closes the gate and returns the focus",
    );
    await page.locator('[data-action="open-parents"]').click();
    await passGate(); // -> #screen-parents active
    check(
      (await isActive("#screen-parents")) &&
        (await page.locator("#parent-gate").isHidden()),
      "gate opens parents area",
    );
    await editProfile("Jugador 1");
    check(
      !(await page.locator("#toggle-timer").isChecked()) &&
        !(await page.locator("#toggle-blitz").isChecked()),
      "optional timing",
    );
    await page.locator('[data-action="back-parents"]').click();
    check(await isActive("#screen-parents"), "back to parents without gate");
    await page.locator('#settings-language-grid [data-lang="en"]').click();
    check(
      (await page.locator("html").getAttribute("lang")) === "en",
      "language navigation",
    );
    check(
      (await page.locator("#chest").getAttribute("aria-label")) ===
        "Open the chest" &&
        (await page.locator("#powerups").getAttribute("aria-label")) ===
          "Power-ups" &&
        (await page.locator("#game-streak-chip").getAttribute("title")) ===
          "Streak" &&
        (await page.locator("#game-timer-chip").getAttribute("title")) ===
          "Time",
      "static accessible names follow the language",
    );
    check(
      (await page.locator("#hint").getAttribute("aria-live")) === "polite" &&
        (await page.locator("#numpad .key[data-key]").count()) === 12,
      "hint is announced and numpad keys have stable attributes",
    );
    await page.locator('#settings-language-grid [data-lang="es"]').click();
    // add + rename
    await page.locator('[data-action="add-profile"]').click();
    await page.locator("#edit-name").fill("Ana");
    check(
      (await store()).profiles.some((p) => p.name === "Ana"),
      "the name is saved while typing",
    );
    await page.locator("#edit-name").blur();
    await page
      .locator("#toggle-timer")
      .locator("xpath=ancestor::label")
      .click();
    const ana = (await store()).profiles.find((p) => p.name === "Ana");
    check(
      !("avatar" in ana) && ana.settings.timer === true,
      "editor saves to edited profile",
    );
    check(
      (await store()).profiles.find((p) => p.name === "Jugador 1").settings
        .timer === false,
      "other profile untouched",
    );
    await page.locator("#edit-stations").selectOption("20");
    await page.locator("#edit-main-mode").selectOption("mul");
    const anaEdited = (await store()).profiles.find((p) => p.name === "Ana");
    check(
      anaEdited.settings.tableStations === 20 &&
        anaEdited.settings.mainMode === "mul",
      "editor selects save",
    );
    await page.locator('[data-action="back-parents"]').click();
    await page.locator('#screen-parents [data-action="go-profiles"]').click();
    check(
      (await page.locator("#profile-grid .profile-btn").count()) === 2,
      "added profile listed in who plays",
    );
    await pickProfile("Jugador 1");
    await page.locator('#screen-menu [data-action="go-shop"]').click();
    check(
      (await page.locator("#shop-powerups").isVisible()) &&
        (await page.locator(".shop-h-pu").isVisible()) &&
        (await page.locator("#shop-cosmetics .cosmetic-card").count()) === 6,
      "classic profile shop sells power-ups and cosmetics",
    );
    check(
      await trapsFocus("shop-overlay"),
      "shop: Tab stays inside the open shop and the app behind is inert",
    );
    const oldCoins = (await saved()).coins;
    await page
      .locator('.shop-item[data-powerup="joker"]')
      .locator(".shop-buy")
      .click();
    check(
      (await saved()).coins < oldCoins && (await saved()).inventory.joker === 3,
      "shop purchase",
    );
    check(
      (await page
        .locator(".buddy-card, .shop-h-buddy, #shop-buddies")
        .count()) === 0,
      "the shop no longer sells buddies",
    );
    await page.locator('[data-action="close-shop"]').click();
    check(await appFree(), "shop: the app is not inert after closing it");

    async function start(mode, quick, diff = "adaptive", timer = false) {
      const s = await store();
      const active = s.profiles.find((p) => p.id === s.lastId).settings;
      if (active.quick !== quick || active.timer !== timer)
        await setProfileSettings({ quick, timer });
      if (
        await page
          .locator("#screen-summary")
          .evaluate((el) => el.classList.contains("is-active"))
      )
        await page.locator('#screen-summary [data-action="go-menu"]').click();
      await activeAction("go-modes").click();
      await page.locator('[data-mode="' + mode + '"]').click();
      await page.locator('[data-diff="' + diff + '"]').click();
      await page.locator('#screen-modes [data-action="start-run"]').click();
    }
    async function current() {
      const text = await page.locator("#game-question").textContent();
      const numbers = text.match(/\d+/g).map(Number);
      const type = text.includes("÷")
        ? "div"
        : text.includes("×")
          ? "mul"
          : text.includes("−")
            ? "sub"
            : "add";
      const answer =
        type === "div"
          ? numbers[0] / numbers[1]
          : type === "mul"
            ? numbers[0] * numbers[1]
            : type === "sub"
              ? numbers[0] - numbers[1]
              : numbers.reduce((sum, n) => sum + n, 0);
      return { type, numbers, answer, text };
    }
    async function solve() {
      const q = await current();
      await page
        .locator("#choices .choice")
        .filter({ hasText: new RegExp("^" + q.answer + "$") })
        .tap();
      await page.clock.runFor(800);
      return q;
    }
    async function quit() {
      await page.locator('[data-action="pause"]').click();
      await page.locator('[data-action="quit"]').click();
    }
    for (const [mode, quick] of [
      ["mix", false],
      ["mix", true],
      ["add", true],
      ["sub", true],
      ["mul", true],
      ["div", true],
    ]) {
      await start(mode, quick);
      check(
        !(await page.locator("#time-bar").isVisible()) &&
          !(await page.locator("#game-timer-chip").isVisible()) &&
          !(await page.locator("#blitz-tag").isVisible()),
        "untimed task hides all timer UI",
      );
      const total = quick ? 10 : 25;
      check(
        (await page.locator("#map-progress").getAttribute("data-total")) ===
          String(total),
        "round length",
      );
      const counts = { add: 0, sub: 0, mul: 0, div: 0 };
      for (let i = 0; i < total; i++) {
        const q = await solve();
        counts[q.type]++;
        if (i === 4)
          check(
            (await page.locator("#mascot-bubble").textContent()).includes("5"),
            "positive milestone",
          );
      }
      check(
        await page
          .locator("#screen-summary")
          .evaluate((el) => el.classList.contains("is-active")),
        "round completion",
      );
      check(
        (await page.locator("#sum-accuracy").textContent()) === "100%",
        "accuracy",
      );
      if (mode === "mix")
        check(
          Math.max(...Object.values(counts)) -
            Math.min(...Object.values(counts)) <=
            1,
          "mixed UI balance",
        );
      else check(counts[mode] === total, "individual mode");
      await page.locator("#chest").click();
      await page.clock.runFor(800);
      check(
        await page.locator("#treasure-reveal").isVisible(),
        "treasure reveal",
      );
      check(
        /^1 (of|de) 50 /.test(
          await page.locator("#treasure-reveal .treasure-count").textContent(),
        ),
        "treasure count ignores the orphan id",
      );
    }
    check(
      (await saved()).collection.includes("existing-treasure"),
      "old treasure retained",
    );
    check(
      (await saved()).badges.includes("first_treasure"),
      "old badge retained",
    );
    check(
      (await page.locator("#sum-streak-tile").isVisible()) &&
        (await page
          .locator("#game-streak-chip")
          .evaluate((el) => getComputedStyle(el).display)) !== "none",
      "classic round keeps the streak tile and chip",
    );
    await page.locator('#screen-summary [data-action="go-menu"]').click();
    for (const factor of [1, 10]) {
      await page.evaluate((value) => {
        window.originalTestRandom = Math.random;
        Math.random = () => (value === 1 ? 0 : 0.99999);
      }, factor);
      await start("mul", true, "adaptive");
      const initialProduct = await current();
      check(
        initialProduct.numbers.every((n) => n === factor) &&
          initialProduct.answer === factor * factor,
        "adaptive immediately permits " + factor + " × " + factor,
      );
      await page.evaluate(() => {
        Math.random = window.originalTestRandom;
        delete window.originalTestRandom;
      });
      await solve();
      await quit();
    }
    await setProfileSettings({
      choices: false,
      setbacks: false,
      music: false,
      sound: true,
    });
    await start("mul", true);
    check(
      (await page.locator("#numpad .key").count()) === 12 &&
        !(await page.locator("#choices").isVisible()),
      "typing mode",
    );
    check(
      (await page.locator('#powerups [data-powerup="joker"]').count()) === 1 &&
        (await page.locator('#powerups [data-powerup="fifty"]').count()) === 0,
      "no 50:50 button when typing",
    );
    const typedRound = async () => {
      for (let i = 0; i < 10; i++) {
        // half with on-screen keys + Check, half with keyboard digits + Enter
        const q = await current();
        if (i % 2) {
          await page.keyboard.type(String(q.answer));
          await page.keyboard.press("Enter");
        } else {
          for (const d of String(q.answer))
            await page
              .locator("#numpad .key", { hasText: new RegExp("^" + d + "$") })
              .click();
          await page.locator('[data-action="check"]').click();
        }
        await page.clock.runFor(800);
      }
    };
    await typedRound();
    check(
      (await page.locator("#sum-accuracy").textContent()) === "100%",
      "typed round completes",
    );
    // The victory tune needs only sound, not music (H-16).
    await page.evaluate(() => {
      window.__osc = 0;
      const orig = AudioContext.prototype.createOscillator;
      AudioContext.prototype.createOscillator = function () {
        window.__osc++;
        return orig.apply(this, arguments);
      };
    });
    await page.clock.runFor(3000);
    check(
      (await page.evaluate(() => window.__osc)) >= 3,
      "victory tune plays with music off and sound on",
    );
    // leaving the summary mid-tune silences it (H-22)
    await page.locator('#screen-summary [data-action="go-menu"]').click();
    await start("mul", true);
    await typedRound();
    await page.evaluate(() => {
      window.__osc = 0;
    });
    await page.locator('#screen-summary [data-action="go-menu"]').click();
    await page.clock.runFor(3000);
    check(
      (await page.evaluate(() => window.__osc)) === 0,
      "the victory tune stops when leaving the summary",
    );
    // wrong typed answer at station 5 with setbacks off: stays on 5, continue -> 6
    await start("mul", true);
    for (let i = 0; i < 4; i++) {
      const q = await current();
      await page.keyboard.type(String(q.answer));
      await page.keyboard.press("Enter");
      await page.clock.runFor(800);
    }
    const miss = await current();
    await page.keyboard.type(String(miss.answer === 1 ? 2 : 1));
    await page.keyboard.press("Enter");
    check(
      (await page.locator("#map-progress").getAttribute("data-station")) ===
        "5" &&
        (await page.locator("#choices .choice").count()) === 1 &&
        (await page.locator(".choice--continue").isVisible()) &&
        !(await page.locator("#numpad-wrap").isVisible()),
      "no setback when off; continue button shown while typing",
    );
    await page.locator(".choice--continue").click();
    check(
      (await page.locator("#map-progress").getAttribute("data-station")) ===
        "6" &&
        !(await page.locator("#choices").isVisible()) &&
        (await page.locator("#numpad-wrap").isVisible()),
      "continue after typed miss",
    );
    check(
      (await page.locator('#powerups [data-powerup="joker"]').count()) === 1 &&
        (await page.locator('#powerups [data-powerup="shield"]').count()) === 0,
      "shield hidden in tray when setbacks off",
    );
    await quit();
    await page.locator('#screen-menu [data-action="go-shop"]').click();
    check(
      (await page.locator('.shop-item[data-powerup="joker"]').count()) === 1 &&
        (await page.locator('.shop-item[data-powerup="shield"]').count()) === 0,
      "shield hidden in shop when setbacks off",
    );
    await page.locator('[data-action="close-shop"]').click();
    await setProfileSettings({ setbacks: true });
    await page.locator('#screen-menu [data-action="go-shop"]').click();
    check(
      (await page.locator('.shop-item[data-powerup="shield"]').count()) === 1,
      "shield back in shop when setbacks on",
    );
    await page.locator('[data-action="close-shop"]').click();
    // the setback and shield checks below need answer buttons and setbacks on
    await setProfileSettings({ choices: true, setbacks: true });
    await start("div", false, "hard");
    for (let i = 0; i < 4; i++) await solve();
    const q = await current();
    await page
      .locator("#choices .choice")
      .filter({ hasNotText: new RegExp("^" + q.answer + "$") })
      .first()
      .click();
    check(
      (await page.locator("#map-progress").getAttribute("data-station")) ===
        "2",
      "three-station setback",
    );
    check(
      (await page.locator("#hint").textContent()).includes(
        q.numbers[1] + " × " + q.answer + " = " + q.numbers[0],
      ),
      "inverse division solution",
    );
    const attempts = (await saved()).learning.div.attempts;
    await page.locator('[data-action="pause"]').click();
    await page.clock.runFor(40000);
    await page.locator('[data-action="resume"]').click();
    check(
      (await saved()).learning.div.attempts === attempts,
      "solution pause causes no duplicate failure",
    );
    await page.locator(".choice--continue").click();
    check(
      (await page.locator("#map-progress").getAttribute("data-station")) ===
        "3",
      "continue after explanation",
    );
    for (let i = 0; i < 2; i++) await solve();
    await page.locator('.powerup[data-powerup="shield"]').click();
    const beforeShield = await page.locator("#map-progress").textContent();
    const shieldQ = await current();
    await page
      .locator("#choices .choice")
      .filter({ hasNotText: new RegExp("^" + shieldQ.answer + "$") })
      .first()
      .click();
    check(
      (await page.locator("#map-progress").textContent()) === beforeShield,
      "shield prevents setback",
    );
    await page.locator(".choice--continue").click();
    const beforeJoker = (await saved()).learning.div.attempts;
    await page.locator('.powerup[data-powerup="joker"]').click();
    await page.clock.runFor(800);
    check(
      (await saved()).learning.div.attempts === beforeJoker,
      "joker does not inflate learning",
    );
    await quit();
    for (const mode of ["add", "sub", "mul", "div", "mix"]) {
      await start(mode, true, "adaptive", true);
      await page.locator("#game-timer-chip").waitFor({ state: "visible" });
      await page.locator("#time-bar").waitFor({ state: "visible" });
      check(
        (await page.locator("#game-timer-chip").isVisible()) &&
          (await page.locator("#time-bar").isVisible()),
        "countdown visible in " +
          mode +
          ": " +
          (await page.evaluate(() =>
            JSON.stringify({
              chip: document.getElementById("game-timer-chip").outerHTML,
              barHidden: document.getElementById("time-bar").hidden,
              settings: (
                JSON.parse(localStorage.getItem("ms_profiles")) || {
                  profiles: [],
                }
              ).profiles.map((profile) => profile.settings),
            }),
          )),
      );
      const initial = Number(await page.locator("#game-timer").textContent());
      await page.clock.runFor(1100);
      const remaining = Number(await page.locator("#game-timer").textContent());
      check(
        remaining < initial &&
          Number(
            await page.locator("#time-bar").getAttribute("aria-valuenow"),
          ) === remaining,
        "countdown ticks in " + mode,
      );
      await solve();
      check(
        await page.locator("#game-timer-chip").isVisible(),
        "countdown on next task in " + mode,
      );
      await quit();
    }
    // Time bar: a progressbar that drains with transform, one warning at 5 s.
    await start("mul", false, "hard", true);
    const bar = page.locator("#time-bar");
    const barState = () =>
      page.evaluate(() => {
        const b = document.getElementById("time-bar");
        const f = b.querySelector(".time-bar-fill");
        return {
          now: Number(b.getAttribute("aria-valuenow")),
          max: Number(b.getAttribute("aria-valuemax")),
          role: b.getAttribute("role"),
          label: b.getAttribute("aria-label"),
          hidden: b.getAttribute("aria-hidden"),
          width: f.getBoundingClientRect().width,
          transform: getComputedStyle(f).transform,
        };
      });
    check(await bar.isVisible(), "time bar visible with the Blitz timer");
    const bar0 = await barState();
    check(
      bar0.role === "progressbar" &&
        bar0.label === "Tiempo" &&
        bar0.hidden === null &&
        // The smallest product (1 × 1) gets 6 s, and a second may pass
        // before this read (H-60).
        bar0.max >= 6 &&
        bar0.now <= bar0.max &&
        bar0.now >= bar0.max - 1,
      "time bar is a labelled progressbar: " + JSON.stringify(bar0),
    );
    await page.clock.runFor(1100);
    const bar1 = await barState();
    check(
      bar1.now < bar0.now && bar1.width < bar0.width,
      "time bar drains over time: " + JSON.stringify([bar0, bar1]),
    );
    check(
      bar1.transform !== "none" &&
        Number(bar1.transform.match(/matrix\(([-\d.e]+)/)[1]) < 1 &&
        Number(bar1.transform.match(/matrix\(([-\d.e]+)/)[1]) > 0,
      "time bar drains with a transform (scaleX below 1), not the width: " +
        bar1.transform,
    );
    check(
      (await page.locator("#blitz-tag").isVisible()) &&
        (await page.evaluate(() => {
          const tag = document.getElementById("blitz-tag");
          // The tag heads the time row (H-36); in landscape that row hangs
          // under the bar's own box, so the top area is bar + centre.
          const bar = document
            .querySelector(".game-bar")
            .getBoundingClientRect();
          const mid = document
            .querySelector(".game-center")
            .getBoundingClientRect();
          const r = tag.getBoundingClientRect();
          return (
            !!tag.querySelector("svg[aria-hidden='true']") &&
            tag.parentElement.classList.contains("game-time") &&
            r.top >= bar.top &&
            r.bottom <= Math.max(bar.bottom, mid.bottom) &&
            r.left >= bar.left &&
            r.right <= bar.right
          );
        })),
      "Blitz tag has a bolt icon and sits in the time row of the top bar",
    );
    check(
      await page.evaluate(() => {
        for (
          let n = document.getElementById("game-timer");
          n;
          n = n.parentElement
        )
          if (n.hasAttribute("aria-live")) return false;
        return true;
      }),
      "no aria-live ancestor around the seconds",
    );
    check(
      (await page.locator("#time-warning").getAttribute("aria-live")) ===
        "polite",
      "the warning is a polite live region",
    );
    const warnBudget = bar0.max;
    const warnAt = Math.min(5, Math.ceil(warnBudget / 2));
    const warnText = (n) =>
      n === 1 ? "¡Queda 1 segundo!" : "¡Quedan " + n + " segundos!";
    const warnState = () =>
      page.evaluate(() => {
        const w = document.getElementById("time-warning");
        const r = w.getBoundingClientRect();
        const b = document.getElementById("time-bar");
        const g = document.querySelector(".game-time").getBoundingClientRect();
        const l = document.querySelector(".game-label").getBoundingClientRect();
        return {
          text: w.textContent,
          shown: r.width > 8 && r.height > 8,
          icon: !!w.querySelector("svg[aria-hidden='true']"),
          low: b.classList.contains("is-low"),
          layout: [g.top, g.bottom, l.top, l.bottom].join(),
        };
      });
    const warnBefore = await warnState();
    check(
      (await page.locator("#time-warning").textContent()) === "" &&
        !warnBefore.shown &&
        !warnBefore.low,
      "no warning and no red bar before the last seconds",
    );
    await page.clock.runFor((warnBudget - (warnAt + 1)) * 1000 - 1100);
    const warnNear = await warnState();
    check(
      warnNear.text === "" && !warnNear.shown && !warnNear.low,
      "still no warning with " + (warnAt + 1) + " s left",
    );
    await page.clock.runFor(1500);
    const warned = await warnState();
    check(
      warned.text === warnText(warnAt),
      "warning when " + warnAt + " s remain: " + warned.text,
    );
    check(
      warned.shown && warned.icon,
      "the warning is visible, with an icon, as it is announced",
    );
    check(
      warned.low && warned.layout === warnBefore.layout,
      "the bar turns red at the same moment and nothing moves",
    );
    await page.evaluate(() => {
      window.__warns = 0;
      new MutationObserver(() => window.__warns++).observe(
        document.getElementById("time-warning"),
        { childList: true, characterData: true, subtree: true },
      );
    });
    await page.clock.runFor(1000);
    // Pausing and resuming inside the last seconds does not repeat it.
    await page.locator('[data-action="pause"]').click();
    await page.locator('[data-action="resume"]').click();
    await page.clock.runFor(1000);
    check(
      (await page.evaluate(() => window.__warns)) === 0 &&
        (await warnState()).text === warnText(warnAt),
      "the warning is announced only once per task, also after pause",
    );
    // The next task starts clean and warns again at its own threshold.
    await solve();
    const nextTask = await warnState();
    check(
      nextTask.text === "" && !nextTask.shown && !nextTask.low,
      "a new task clears the warning and the red bar",
    );
    const nextMax = (await barState()).max;
    const nextAt = Math.min(5, Math.ceil(nextMax / 2));
    let again = await warnState();
    for (let i = 0; i < 400 && again.text === ""; i++) {
      await page.clock.runFor(100);
      again = await warnState();
    }
    check(
      again.text === warnText(nextAt) && again.shown && again.low,
      "the next task warns again: " + again.text,
    );
    await quit();
    await start("mul", false, "adaptive", false);
    check(
      !(await bar.isVisible()) &&
        (await page.locator("#time-warning").textContent()) === "",
      "untimed round: no time bar and no warning",
    );
    await quit();
    await start("div", false, "hard", true);
    const divisionTime = Number(
      await page.locator("#game-timer").textContent(),
    );
    check(divisionTime >= 10 && divisionTime <= 30, "actual division timer");
    await quit();
    await start("mul", false, "hard", true);
    let initialTime = Number(await page.locator("#game-timer").textContent());
    check(initialTime >= 6 && initialTime <= 20, "actual multiplication timer");
    await page.locator('.powerup[data-powerup="fifty"]').click();
    check((await page.locator("#choices .is-faded").count()) === 2, "50:50");
    const starsBefore = (await saved()).stars;
    await page.locator(".powerup--star").click();
    await page.clock.runFor(100);
    check((await saved()).stars === starsBefore - 3, "star time price");
    check(
      Number(await page.locator("#game-timer").textContent()) ===
        initialTime + 10,
      "star extra time",
    );
    await page.locator('.powerup[data-powerup="time"]').click();
    await page.clock.runFor(100);
    check(
      Number(await page.locator("#game-timer").textContent()) ===
        initialTime + 15,
      "coin extra time",
    );
    await page.keyboard.press("Escape");
    await page.keyboard.press("Escape");
    await page.clock.runFor(5000);
    await page.locator('[data-action="resume"]').click();
    check(
      Number(await page.locator("#game-timer").textContent()) ===
        initialTime + 15,
      "purchased time survives pause",
    );
    await page.clock.runFor(40000);
    check(await page.locator("#hint").isVisible(), "timeout shows solution");
    check(
      !(await page.locator("#time-warning").isVisible()),
      "classic timeout: the warning pill is gone with the time bar",
    );
    check(
      !(await page.locator('[data-action="tables-help"]').isVisible()),
      "no help button in the classic round",
    );
    await quit();
    // Buying time clears the warning and lets it warn again (H-38).
    await start("mul", false, "hard", true);
    {
      const pillShown = () =>
        page.evaluate(() => {
          const w = document.getElementById("time-warning");
          const r = w.getBoundingClientRect();
          return r.width > 8 && r.height > 8;
        });
      const runUntilWarned = async () => {
        for (
          let i = 0;
          i < 600 && (await page.locator("#time-warning").textContent()) === "";
          i++
        )
          await page.clock.runFor(100);
      };
      const overlap = () =>
        page.evaluate(() => {
          const a = document
            .getElementById("time-warning")
            .getBoundingClientRect();
          return [...document.querySelectorAll(".toast")].some((n) => {
            const b = n.getBoundingClientRect();
            return (
              a.width > 8 &&
              b.width > 0 &&
              a.left < b.right &&
              a.right > b.left &&
              a.top < b.bottom &&
              a.bottom > b.top
            );
          });
        });
      await runUntilWarned();
      check(await pillShown(), "the warning shows before buying time");
      await page.locator(".powerup--star").click();
      await page.clock.runFor(100);
      check(
        (await page.locator("#time-warning").textContent()) === "" &&
          !(await pillShown()) &&
          !(await overlap()),
        "star time clears the warning and the toast sits alone",
      );
      await runUntilWarned();
      check(
        (await pillShown()) && !(await overlap()),
        "the warning comes back when the new remaining time reaches it",
      );
      await page.locator('.powerup[data-powerup="time"]').click();
      await page.clock.runFor(100);
      check(
        (await page.locator("#time-warning").textContent()) === "" &&
          !(await pillShown()) &&
          !(await overlap()),
        "coin time clears the warning too",
      );
      await runUntilWarned();
      check(await pillShown(), "and it warns again after the coin time");
    }
    await quit();
    // Cancel a pending task transition when navigating away immediately.
    await start("add", true);
    const transitionQ = await current();
    await page
      .locator("#choices .choice")
      .filter({ hasText: new RegExp("^" + transitionQ.answer + "$") })
      .press("Enter");
    await quit();
    await page.clock.runFor(1000);
    check(
      await page
        .locator("#screen-menu")
        .evaluate((el) => el.classList.contains("is-active")),
      "safe navigation during transition",
    );
    const learningBeforeReload = JSON.stringify((await saved()).learning);
    await page.reload();
    await pickProfile("Jugador 1");
    check(
      JSON.stringify((await saved()).learning) === learningBeforeReload,
      "persisted learning reload",
    );
    await page.evaluate(async () => {
      await navigator.serviceWorker.ready;
    });
    await page.reload();
    await pickProfile("Jugador 1");
    check(
      await page.evaluate(() => !!navigator.serviceWorker.controller),
      "service worker controls page",
    );
    await context.setOffline(true);
    await page.reload();
    await pickProfile("Jugador 1");
    await start("div", true, "easy", false);
    await solve();
    check(
      await page
        .locator("#screen-game")
        .evaluate((el) => el.classList.contains("is-active")),
      "offline game works",
    );
    fs.mkdirSync(path.join(root, ".cache"), { recursive: true });
    await page.screenshot({
      path: path.join(root, ".cache", "tablet-game.png"),
      fullPage: true,
    });
    await quit();
    await page.setViewportSize({ width: 390, height: 844 });
    await page.locator('#screen-menu [data-action="go-modes"]').click();
    check(
      await page.locator('[data-mode="div"]').isVisible(),
      "division on mobile",
    );
    check(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
      "no horizontal mobile overflow",
    );
    await page.screenshot({
      path: path.join(root, ".cache", "mobile-modes.png"),
      fullPage: true,
    });
    // delete every profile -> who-plays shows the empty hint and the parents button still works
    await page.locator('#screen-modes [data-action="go-menu"]').click();
    await page.locator('#screen-menu [data-action="switch-player"]').click();
    await page.locator('[data-action="open-parents"]').click();
    check(await noOverflow(), "no mobile overflow in parent gate");
    await passGate();
    check(await noOverflow(), "no mobile overflow in parents area");
    await page.screenshot({
      path: path.join(root, ".cache", "mobile-parents.png"),
      fullPage: true,
    });
    let deleteRounds = 0;
    while (
      (await page.locator("#parent-profiles [data-edit-id]").count()) > 0
    ) {
      await page.locator("#parent-profiles [data-edit-id]").first().click();
      if (deleteRounds++ === 0) {
        check(await noOverflow(), "no mobile overflow in profile editor");
        await page.screenshot({
          path: path.join(root, ".cache", "mobile-profile-edit.png"),
          fullPage: true,
        });
      }
      page.once("dialog", (dialog) => dialog.accept());
      await page.locator('[data-action="delete-profile"]').click();
    }
    const emptied = await store();
    check(
      emptied.profiles.length === 0 && emptied.lastId === "",
      "deleting profiles clears lastId",
    );
    await page.locator('#screen-parents [data-action="go-profiles"]').click();
    check(
      (await page.locator("#who-empty").isVisible()) &&
        (await page.locator('[data-action="open-parents"]').isVisible()),
      "empty who-plays usable",
    );

    // ---- tables mode ----
    {
      await page.setViewportSize({ width: 1024, height: 768 });
      // Every table already introduced: these blocks test the stations, the
      // introduction song is tested on its own below.
      const allPresented = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
      await seedProfiles(
        [
          {
            id: "p1",
            name: "Ana",
            settings: {
              mainMode: "tables",
              setbacks: false,
              tableStations: 10,
              sound: false,
              timer: false,
            },
            tables: { presented: allPresented },
          },
        ],
        "p1",
      );
      await pickProfile("Ana");
      // Stop natural time flow: only runFor moves the clock from here on.
      await page.clock.pauseAt((await page.evaluate(() => Date.now())) + 1000);
      // On-screen keys + Check.
      const typeAnswer = async (n) => {
        for (const d of String(n))
          await page
            .locator("#numpad .key", { hasText: new RegExp("^" + d + "$") })
            .click();
        await page.locator('[data-action="check"]').click();
      };
      // Physical keyboard + Enter.
      const pressAnswer = async (n) => {
        await page.keyboard.type(String(n));
        await page.keyboard.press("Enter");
      };
      const factOf = (q) =>
        Math.min(q.numbers[0], q.numbers[1]) +
        "-" +
        Math.max(q.numbers[0], q.numbers[1]);
      const fact = async (key) => {
        const s = await store();
        return s.profiles.find((p) => p.id === s.lastId).tables.facts[key];
      };
      const station = async () =>
        Number(
          await page.locator("#map-progress").getAttribute("data-station"),
        );
      const hintStage = () => page.locator("#hint").getAttribute("data-stage");
      check(
        (await isActive("#screen-tables-home")) &&
          (await page.locator("#home-greeting").textContent()).includes("Ana"),
        "tables home for tables profile",
      );
      await page.locator('[data-action="start-tables"]').click();
      check(
        (await page.locator("#numpad .key").count()) === 12 &&
          !(await page.locator("#choices").isVisible()) &&
          !(await page.locator("#powerups").isVisible()) &&
          !(await page.locator("#time-bar").isVisible()) &&
          !(await page.locator("#game-timer-chip").isVisible()),
        "typing, no tray, no timer",
      );
      check(
        (await page.locator("#map-progress").getAttribute("data-total")) ===
          "10" && (await station()) === 1,
        "profile station count",
      );
      const mascotView = async () => ({
        id: await page.locator("#mascot").getAttribute("data-mascot"),
        reaction: await page.locator("#mascot").getAttribute("data-reaction"),
      });
      check(
        (await mascotView()).id === "fox" &&
          (await mascotView()).reaction === "neutral",
        "mascot starts as the neutral fox",
      );
      // 1) fast answer is recorded as fast
      let q = await current();
      await pressAnswer(q.answer);
      check(
        ["heart", "sparkle", "delighted"].includes(
          (await mascotView()).reaction,
        ),
        "mascot celebrates a correct answer",
      );
      await page.clock.runFor(800);
      check((await fact(factOf(q))).fast === 1, "fast answer recorded");
      {
        const first = (await fact(factOf(q))).recent[0];
        check(
          first.outcome === "fast" && first.wrong === 0 && first.typed === null,
          "fast attempt recorded without errors",
        );
      }
      // 2) silence: no hint at 5 s or 29.9 s, the fallback hint at 30 s
      q = await current();
      check(
        (await page.locator('[data-action="tables-help"]').isVisible()) &&
          (await hintStage()) === "ask",
        "help button visible in the ask stage",
      );
      await page.clock.runFor(5100);
      check(!(await page.locator("#hint").isVisible()), "no hint at 5 s");
      await page.clock.runFor(24800);
      check(!(await page.locator("#hint").isVisible()), "no hint at 29.9 s");
      await page.clock.runFor(200);
      check(
        (await page.locator("#hint").isVisible()) &&
          (await hintStage()) === "hint" &&
          (await page.locator("#hint .block").count()) === q.answer &&
          !(await page.locator('[data-action="tables-help"]').isVisible()),
        "fallback hint blocks at 30 s, help button gone",
      );
      // pausing during the 10 s wait freezes it
      await page.clock.runFor(4000);
      await page.locator('[data-action="pause"]').click();
      await page.clock.runFor(20000);
      await page.locator('[data-action="resume"]').click();
      check(
        (await hintStage()) === "hint" &&
          (await page.locator("#hint .hint-answer").count()) === 0,
        "pause freezes answer wait",
      );
      // 3) answer shown 10 s after the hint; a wrong entry there costs nothing;
      // then the fact returns 3-4 stations later
      await page.clock.runFor(6100);
      check(
        (await hintStage()) === "answer" &&
          (await page.locator("#hint .hint-answer").textContent()).includes(
            String(q.answer),
          ),
        "answer after +10 s",
      );
      const stationBefore = await station();
      await pressAnswer(q.answer === 1 ? 2 : 1);
      check(
        (await station()) === stationBefore &&
          (await page.locator("#game-question").textContent()) === q.text &&
          (await hintStage()) === "answer",
        "wrong in answer stage: same station",
      );
      await pressAnswer(q.answer);
      await page.clock.runFor(800);
      check(
        (await fact(factOf(q))).fast === 0,
        "needed answer resets fast count",
      );
      {
        const last = (await fact(factOf(q))).recent.slice(-1)[0];
        check(
          last.outcome === "answer" &&
            last.wrong === 1 &&
            last.typed === (q.answer === 1 ? 2 : 1),
          "wrong entry in answer stage recorded in the attempt",
        );
      }
      const upcoming = [];
      for (let i = 0; i < 4; i++) {
        const n = await current();
        upcoming.push(factOf(n));
        await pressAnswer(n.answer);
        await page.clock.runFor(800);
      }
      check(
        upcoming.slice(2).includes(factOf(q)),
        "missed fact returns 3-4 stations later",
      );
      // 4) wrong before the hint -> hint at once; no auto-submit
      q = await current();
      await pressAnswer(q.answer === 1 ? 2 : 1);
      check(
        (await page.locator("#hint").isVisible()) &&
          (await hintStage()) === "hint",
        "wrong answer shows hint immediately",
      );
      check(
        ["surprised", "bashful"].includes((await mascotView()).reaction),
        "mascot reacts gently to a wrong answer",
      );
      for (const d of String(q.answer))
        await page
          .locator("#numpad .key", { hasText: new RegExp("^" + d + "$") })
          .click();
      await page.clock.runFor(3000);
      check((await current()).text === q.text, "no auto-submit");
      check(
        (await mascotView()).reaction === "neutral",
        "mascot goes back to neutral after a moment",
      );
      await page.locator('[data-action="check"]').click();
      await page.clock.runFor(800);
      // 5) pause freezes the 30 s wait and is not counted as slowness
      q = await current();
      await page.clock.runFor(1000);
      await page.locator('[data-action="pause"]').click();
      await page.clock.runFor(40000);
      await page.locator('[data-action="resume"]').click();
      check(
        !(await page.locator("#hint").isVisible()),
        "pause freezes hint wait",
      );
      {
        // Poking the mascot only changes its face: 4 quick pokes make it dizzy.
        const before = { text: q.text, station: await station() };
        for (let i = 0; i < 4; i++) await page.locator("#mascot").click();
        check(
          (await mascotView()).reaction === "dizzy" &&
            (await current()).text === before.text &&
            (await station()) === before.station &&
            !(await page.locator("#hint").isVisible()),
          "poking the mascot is only a reaction (dizzy after 4)",
        );
      }
      const fastBefore = (await fact(factOf(q))).fast;
      await pressAnswer(q.answer);
      await page.clock.runFor(800);
      check(
        (await fact(factOf(q))).fast === fastBefore + 1,
        "paused time not counted",
      );
      // 5b) pausing during the 750 ms transition resumes into the tables round
      const stationAtPause = await station();
      q = await current();
      await pressAnswer(q.answer);
      await page.locator('[data-action="pause"]').click();
      await page.clock.runFor(2000);
      await page.locator('[data-action="resume"]').click();
      await page.clock.runFor(100);
      check(
        (await page.locator("#game-question").textContent()).includes("×") &&
          (await page.locator("#numpad .key").count()) === 12 &&
          (await station()) === stationAtPause + 1 &&
          (await hintStage()) === "ask",
        "resume after transition stays in tables mode",
      );
      // 6) quitting during a wait leaves no timer behind
      await page.clock.runFor(1000);
      await quit();
      check(await isActive("#screen-tables-home"), "quit goes to tables home");
      await page.locator('[data-action="start-tables"]').click();
      await page.clock.runFor(4500);
      check(
        !(await page.locator("#hint").isVisible()) &&
          (await hintStage()) === "ask",
        "no stray timers after quit",
      );
      await quit();
      // 6b) help on request, and the 30 s wait frozen by a pause (H-29)
      await page.locator('[data-action="start-tables"]').click();
      q = await current();
      await page.clock.runFor(25000);
      await page.locator('[data-action="pause"]').click();
      await page.clock.runFor(20000);
      await page.locator('[data-action="resume"]').click();
      await page.clock.runFor(4000);
      check(
        !(await page.locator("#hint").isVisible()),
        "25 s + pause + 4 s: still no hint",
      );
      await page.clock.runFor(1500);
      check(
        (await page.locator("#hint").isVisible()) &&
          (await hintStage()) === "hint",
        "fallback hint comes after the paused wait",
      );
      await pressAnswer(q.answer);
      await page.clock.runFor(800);
      // 2b) the help button and a slow unaided success (H-29)
      q = await current();
      await page.locator('[data-action="tables-help"]').click();
      check(
        (await hintStage()) === "hint" &&
          (await page.locator("#hint .block").count()) === q.answer &&
          !(await page.locator('[data-action="tables-help"]').isVisible()),
        "help button shows the hint and hides itself",
      );
      await pressAnswer(q.answer);
      await page.clock.runFor(800);
      {
        const helped = await fact(factOf(q));
        check(
          helped.recent.slice(-1)[0].outcome === "hint" && helped.unaided === 0,
          "asked-for hint counts as hint, not unaided",
        );
      }
      q = await current();
      const answerText = String(q.answer);
      await page.keyboard.type(answerText.slice(0, 1));
      await page.locator('[data-action="tables-help"]').click();
      check(
        (await hintStage()) === "hint" &&
          (await page.locator("#answer-display").textContent()).trim() ===
            answerText.slice(0, 1),
        "help keeps the digits already typed",
      );
      await pressAnswer(answerText.slice(1));
      await page.clock.runFor(800);
      q = await current();
      const unaidedBefore = (await fact(factOf(q))).unaided;
      const fastBeforeSlow = (await fact(factOf(q))).fast;
      await page.clock.runFor(8000);
      await pressAnswer(q.answer);
      await page.clock.runFor(800);
      {
        const slowOne = await fact(factOf(q));
        check(
          slowOne.recent.slice(-1)[0].outcome === "slow" &&
            slowOne.unaided === unaidedBefore + 1 &&
            slowOne.fast === fastBeforeSlow,
          "slow unaided success counts as unaided, not fast",
        );
      }
      await quit();
      // 6c) hiding the page pauses the round: a stage wait never runs on its
      // own while the tablet is put down (H-22)
      await page.locator('[data-action="start-tables"]').click();
      await page.clock.runFor(20000);
      await page.evaluate(() => {
        Object.defineProperty(document, "hidden", {
          configurable: true,
          get: () => true,
        });
        document.dispatchEvent(new Event("visibilitychange"));
      });
      await page.clock.runFor(60000);
      check(
        (await page.locator("#pause-overlay").isVisible()) &&
          !(await page.locator("#hint").isVisible()),
        "a hidden page pauses the tables round",
      );
      await page.evaluate(() => {
        Object.defineProperty(document, "hidden", {
          configurable: true,
          get: () => false,
        });
        document.dispatchEvent(new Event("visibilitychange"));
      });
      await page.locator('[data-action="resume"]').click();
      await page.clock.runFor(9000);
      check(
        !(await page.locator("#hint").isVisible()),
        "20 s + 9 s awake is still before the 30 s hint",
      );
      await quit();
      // 7) a full round: never moves back, summary shows progress not accuracy
      const beforeRound = await saved();
      await page.locator('[data-action="start-tables"]').click();
      let lastStation = 0;
      let neverBack = true;
      for (let i = 0; i < 40 && (await isActive("#screen-game")); i++) {
        const s = await station();
        if (s < lastStation) neverBack = false;
        lastStation = s;
        const n = await current();
        if (i === 7) {
          check(
            !(await page.locator("#combo-tag").isVisible()) &&
              !(await page.locator("#game-streak-chip").isVisible()),
            "tables: no combo tag and no streak chip",
          );
        }
        if (i % 4 === 1)
          await page.locator('[data-action="tables-help"]').click();
        if (i % 2) await pressAnswer(n.answer);
        else await typeAnswer(n.answer);
        await page.clock.runFor(800);
      }
      check(
        neverBack && lastStation === 10 && (await isActive("#screen-summary")),
        "tables round completes without moving back",
      );
      check(
        (await page.locator("#sum-accuracy-lbl").getAttribute("data-i18n")) ===
          "lbl_mastered_today" &&
          /^\d+$/.test(await page.locator("#sum-accuracy").textContent()) &&
          !(await page.locator("#review-box").isVisible()) &&
          (await page.locator("#sum-progress-line").isVisible()),
        "tables summary",
      );
      {
        const afterRound = await saved();
        const pressure = ["streak5", "streak10", "combo_master", "speedy"];
        check(
          pressure.every((id) => !afterRound.badges.includes(id)) &&
            !afterRound.badges.includes("perfect") &&
            afterRound.bestStreak === beforeRound.bestStreak &&
            (afterRound.bestCombo || 0) === (beforeRound.bestCombo || 0) &&
            (afterRound.blitzWins || 0) === (beforeRound.blitzWins || 0),
          "tables round leaves no streak, combo or speed record",
        );
        check(
          !(await page.locator("#sum-streak-tile").isVisible()),
          "tables summary hides the streak tile",
        );
      }
      // 8) phone width, with the hint blocks on screen
      await page.setViewportSize({ width: 390, height: 844 });
      await page.locator('[data-action="play-again"]').click();
      check(
        (await page.locator("#game-streak").textContent()) === "0" &&
          (await page.locator("#game-coins").textContent()) === "0",
        "counters restart with the round",
      );
      check(
        (await isActive("#screen-game")) &&
          (await page.locator("#numpad .key").count()) === 12 &&
          (await noOverflow()),
        "tables game fits 390 px",
      );
      await page.locator('[data-action="tables-help"]').click();
      check(
        (await page.locator("#hint .block").count()) > 0 &&
          (await noOverflow()),
        "hint blocks fit 390 px",
      );
      await page.screenshot({
        path: path.join(root, ".cache", "mobile-tables.png"),
        fullPage: true,
      });
      await quit();
      // 9) worst-case hint (10 × 10 = 100 blocks) still fits a 390 × 844 phone:
      // every fact mastered (review far off) except 10-10, which is practicing.
      const facts = {};
      for (let a = 1; a <= 10; a++)
        for (let b = a; b <= 10; b++)
          facts[a + "-" + b] = {
            state: "mastered",
            seen: 5,
            fast: 3,
            lastSeen: "2026-01-01",
            reviewStep: 3,
            nextReview: "2999-01-01",
          };
      facts["10-10"] = { state: "practicing", seen: 1, lastSeen: "2026-01-01" };
      await seedProfiles(
        [
          {
            id: "p1",
            name: "Ana",
            settings: {
              mainMode: "tables",
              setbacks: false,
              tableStations: 10,
              sound: false,
              timer: false,
            },
            tables: { facts, presented: allPresented },
          },
        ],
        "p1",
      );
      await pickProfile("Ana");
      await page.clock.pauseAt((await page.evaluate(() => Date.now())) + 1000);
      await page.locator('[data-action="start-tables"]').click();
      for (let i = 0; i < 10 && (await current()).answer !== 100; i++) {
        await pressAnswer((await current()).answer);
        await page.clock.runFor(800);
      }
      const loopSelectors = [
        "#game-question",
        "#hint",
        "#answer-display",
        "#numpad",
        '[data-action="check"]',
      ];
      const fitsViewport = () =>
        page.evaluate(
          (selectors) =>
            selectors.every((sel) => {
              const r = document.querySelector(sel).getBoundingClientRect();
              return (
                r.top >= 0 &&
                r.bottom <= window.innerHeight &&
                r.right <= window.innerWidth
              );
            }),
          loopSelectors,
        );
      const noScroll = () =>
        page.evaluate(
          () => document.documentElement.scrollHeight <= window.innerHeight,
        );
      // Where the question, hint slot, display, numpad and Check sit.
      const loopRects = () =>
        page.evaluate(
          (selectors) =>
            selectors
              .map((sel) => {
                const r = document.querySelector(sel).getBoundingClientRect();
                return Math.round(r.left) + "," + Math.round(r.top);
              })
              .join(" "),
          loopSelectors,
        );
      // Tablets in landscape, in portrait and a small one: the whole loop
      // fits without scrolling, and nothing moves when the hint appears.
      const tablets = [
        { width: 1024, height: 768 },
        { width: 768, height: 1024 },
        { width: 960, height: 600 },
      ];
      const askRects = {};
      const tabletStage = async (stage) => {
        for (const size of tablets) {
          const name = size.width + "x" + size.height;
          await page.setViewportSize(size);
          check(
            (await hintStage()) === stage &&
              (await noOverflow()) &&
              (await noScroll()) &&
              (await fitsViewport()),
            "10 × 10 " + stage + " stage fits " + name + " without scrolling",
          );
          if (stage === "ask") askRects[name] = await loopRects();
          else
            check(
              (await loopRects()) === askRects[name],
              "nothing moves when the hint appears at " + name,
            );
          await page.screenshot({
            path: path.join(
              root,
              ".cache",
              "tablet-tables-" + stage + "-" + name + ".png",
            ),
          });
        }
        await page.setViewportSize({ width: 390, height: 844 });
      };
      check((await current()).answer === 100, "worst-case fact reached");
      await tabletStage("ask");
      check(await fitsViewport(), "10 × 10 ask stage fits 390 × 844");
      const phoneAsk = await loopRects();
      await page.locator('[data-action="tables-help"]').click();
      check(
        (await page.locator("#hint .block").count()) === 100 &&
          (await noOverflow()) &&
          (await fitsViewport()),
        "10 × 10 hint fits 390 × 844 without scrolling",
      );
      check(
        (await loopRects()) === phoneAsk,
        "nothing moves when the hint appears at 390 × 844",
      );
      await tabletStage("hint");
      await page.clock.runFor(10000);
      check(
        (await hintStage()) === "answer" &&
          (await noOverflow()) &&
          (await fitsViewport()),
        "answer stage fits 390 × 844 without scrolling",
      );
      await pressAnswer(1);
      check(
        (await page.locator("#feedback").textContent()) !== "" &&
          (await noOverflow()) &&
          (await fitsViewport()),
        "wrong entry feedback still fits 390 × 844",
      );
      await page.screenshot({
        path: path.join(root, ".cache", "mobile-tables-hint.png"),
      });
      await quit();
      await page.setViewportSize({ width: 1024, height: 768 });
      // 10) setbacks: the answer stage sends her back 3 stations, the round
      // grows past its first 10 facts and still ends at station 10
      const seedLeo = async (settings) => {
        await seedProfiles(
          [
            {
              id: "p1",
              name: "Leo",
              settings: Object.assign(
                {
                  mainMode: "tables",
                  setbacks: false,
                  tableStations: 10,
                  sound: false,
                  timer: false,
                },
                settings,
              ),
              tables: { presented: allPresented },
            },
          ],
          "p1",
        );
        await pickProfile("Leo");
        await page.clock.pauseAt(
          (await page.evaluate(() => Date.now())) + 1000,
        );
        await page.locator('[data-action="start-tables"]').click();
      };
      const seenTotal = async () => {
        const s = await store();
        const facts = s.profiles.find((p) => p.id === s.lastId).tables.facts;
        return Object.keys(facts).reduce(
          (sum, k) => sum + (facts[k].seen || 0),
          0,
        );
      };
      await seedLeo({ setbacks: true });
      for (let i = 0; i < 4; i++) {
        await pressAnswer((await current()).answer);
        await page.clock.runFor(800);
      }
      check((await station()) === 5, "setbacks: four stations answered");
      q = await current();
      await page.clock.runFor(40100);
      check(
        (await hintStage()) === "answer" &&
          (await station()) === 2 &&
          (await page.locator("#game-question").textContent()) === q.text,
        "setback: answer stage sends back to station 2",
      );
      // a wrong entry in the answer stage sends her back no further
      await pressAnswer(q.answer === 1 ? 2 : 1);
      check((await station()) === 2, "one setback per station");
      for (let i = 0; i < 60 && (await isActive("#screen-game")); i++) {
        await pressAnswer((await current()).answer);
        await page.clock.runFor(800);
      }
      check(
        (await isActive("#screen-summary")) &&
          (await page
            .locator("#sum-accuracy-lbl")
            .getAttribute("data-i18n")) === "lbl_mastered_today",
        "setbacks round ends with the tables summary",
      );
      check((await seenTotal()) > 10, "setbacks round asked more than 10");
      await page.locator('#screen-summary [data-action="go-menu"]').click();
      // 10b) setbacks cannot keep a round going forever (H-14): after two
      // extra chunks the answer stage stops sending her back
      await seedLeo({ setbacks: true });
      let stations = 0;
      for (let i = 0; i < 80 && (await isActive("#screen-game")); i++) {
        await page.clock.runFor(40100);
        await pressAnswer((await current()).answer);
        await page.clock.runFor(800);
        stations++;
      }
      check(
        (await isActive("#screen-summary")) && stations <= 40,
        "a round that always needs the answer still ends",
      );
      await page.locator('#screen-summary [data-action="go-menu"]').click();
      // 11) visible timer: ring and chip; time up shows the hint first
      await seedLeo({ timer: true });
      check(
        (await page.locator("#time-bar").isVisible()) &&
          (await page.locator("#game-timer-chip").isVisible()) &&
          !(await page.locator("#blitz-tag").isVisible()) &&
          !(await page.locator("#powerups").isVisible()),
        "timer: ring and chip, no blitz tag, no tray",
      );
      q = await current();
      const budget = Number(await page.locator("#game-timer").textContent());
      await page.clock.runFor(budget * 1000 + 200);
      check(
        (await hintStage()) === "hint" &&
          (await page.locator("#hint .block").count()) === q.answer &&
          !(await page.locator("#time-bar").isVisible()),
        "time up: the hint comes first and the ring stops (H-14)",
      );
      check(
        (await page.locator("#mascot").getAttribute("data-reaction")) ===
          "sleepy",
        "time up: the mascot gets sleepy while the hint shows",
      );
      check(
        !(await page.locator("#time-warning").isVisible()),
        "time up in tables: the warning pill goes with the time bar",
      );
      // Pausing in the hint stage after a timeout must not start a 0 s timer
      // that jumps to the answer at once.
      await page.locator('[data-action="pause"]').click();
      await page.clock.runFor(1000);
      await page.locator('[data-action="resume"]').click();
      await page.clock.runFor(500);
      check(
        (await hintStage()) === "hint" &&
          !(await page.locator("#time-bar").isVisible()),
        "resume in the hint stage after a timeout keeps the hint",
      );
      await page.clock.runFor(10100);
      check(
        (await hintStage()) === "answer" &&
          (await page.locator("#hint .hint-answer").count()) === 1 &&
          (await page.locator("#hint .hint-answer").textContent()).includes(
            String(q.answer),
          ) &&
          (await page.locator("#feedback").textContent()) === "" &&
          (await station()) === 1 &&
          !(await page.locator("#time-bar").isVisible()),
        "then the answer, with no miss recorded",
      );
      // pausing in the answer stage does not restart the ring
      await page.locator('[data-action="pause"]').click();
      await page.clock.runFor(1000);
      await page.locator('[data-action="resume"]').click();
      await page.clock.runFor(500);
      check(
        !(await page.locator("#time-bar").isVisible()) &&
          (await page.locator("#hint .hint-answer").count()) === 1,
        "resume in answer stage keeps the ring off",
      );
      await pressAnswer(q.answer);
      check(
        !(await page.locator("#time-bar").isVisible()),
        "ring stops on a correct answer",
      );
      await page.clock.runFor(800);
      // the 3 s threshold is still measured: a quick answer counts as fast
      q = await current();
      check(
        await page.locator("#time-bar").isVisible(),
        "ring restarts on the next station",
      );
      const fastWas = (await fact(factOf(q))).fast || 0;
      await pressAnswer(q.answer);
      await page.clock.runFor(800);
      check(
        (await fact(factOf(q))).fast === fastWas + 1,
        "timer on: quick answer still fast",
      );
      check(
        (await page.locator("#game-coins").textContent()) === "1",
        "timer on in tables: no time bonus",
      );
      await quit();
      await page.clock.resume();
    }
    // switching player during a pending transition writes nothing into the next profile
    await seedProfiles(
      [
        { id: "p1", name: "A", progress: { coins: 10 } },
        { id: "p2", name: "B", progress: { coins: 99 } },
      ],
      "p1",
    );
    await pickProfile("A");
    await start("add", true);
    const pending = await current();
    await page
      .locator("#choices .choice")
      .filter({ hasText: new RegExp("^" + pending.answer + "$") })
      .click();
    await quit();
    await activeAction("switch-player").click();
    await pickProfile("B");
    const bBefore = JSON.stringify(
      (await store()).profiles.find((p) => p.name === "B").progress,
    );
    await page.clock.runFor(1000);
    check(
      JSON.stringify(
        (await store()).profiles.find((p) => p.name === "B").progress,
      ) === bBefore &&
        !(await page
          .locator("#screen-game")
          .evaluate((el) => el.classList.contains("is-active"))),
      "no cross-profile writes after switch",
    );
    check(errors.length === 0, "no browser errors: " + errors.join("; "));
    {
      // Accessibility pass: translated keys and pause, "Cómo jugar" by mode,
      // headings never empty, named screens and dialogs, focus in and out.
      const a11yErrors = [];
      const onError = (error) => a11yErrors.push(error.message);
      page.on("pageerror", onError);
      await page.setViewportSize({ width: 1024, height: 768 });
      await seedProfiles(
        [
          {
            id: "p1",
            name: "Ana",
            settings: {
              mainMode: "tables",
              setbacks: false,
              tableStations: 10,
              sound: false,
              timer: false,
            },
            tables: { presented: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] },
          },
          {
            id: "p2",
            name: "Leo",
            settings: { mainMode: "add", sound: false },
          },
        ],
        "p1",
      );
      const seen = new Set();
      // Language screen first: it is the first thing without a profile.
      await page.evaluate(() => localStorage.setItem("ms_lang", "es"));
      const audit = async (label) => {
        const info = await page.evaluate(() => {
          const out = { empty: [], screen: null, nameOk: false };
          const visible = (el) =>
            !!(el.offsetWidth || el.offsetHeight || el.getClientRects().length);
          document.querySelectorAll("h1, h2, h3").forEach((h) => {
            if (visible(h) && h.textContent.trim() === "")
              out.empty.push(h.id || h.className || h.tagName);
          });
          const active = document.querySelector(".screen.is-active");
          if (active) {
            out.screen = active.id;
            const ref = active.getAttribute("aria-labelledby");
            const named = ref ? document.getElementById(ref) : null;
            out.nameOk = !!(
              (named && named.textContent.trim() !== "") ||
              (active.getAttribute("aria-label") || "").trim() !== ""
            );
          }
          return out;
        });
        check(
          info.empty.length === 0,
          label + ": no empty visible heading " + info.empty.join(","),
        );
        check(info.nameOk, label + ": screen has an accessible name");
        seen.add(info.screen);
      };
      const dialogOk = (id) =>
        page.evaluate((dialogId) => {
          const d = document.getElementById(dialogId);
          const ref = d.getAttribute("aria-labelledby");
          const named = ref ? document.getElementById(ref) : null;
          return (
            d.getAttribute("role") === "dialog" &&
            d.getAttribute("aria-modal") === "true" &&
            !!named &&
            named.textContent.trim() !== "" &&
            [...d.querySelectorAll("h1,h2,h3")].every(
              (h) => h.textContent.trim() !== "",
            )
          );
        }, id);
      const focusIn = (id) =>
        page.evaluate(
          (dialogId) =>
            document.getElementById(dialogId).contains(document.activeElement),
          id,
        );
      const switchLang = (code) =>
        page.evaluate((c) => {
          document
            .querySelector('#settings-language-grid [data-lang="' + c + '"]')
            .click();
        }, code);

      await page.reload();
      // Headings are also audited the moment a screen or dialog shows, not
      // only once it has settled (H-44): an observer reads every visible
      // heading right after each change of screen or overlay.
      const watchHeadings = () =>
        page.evaluate(() => {
          window.__emptyHeadings = [];
          const read = () => {
            document.querySelectorAll("h1, h2, h3").forEach((h) => {
              const shown = !!(
                h.offsetWidth ||
                h.offsetHeight ||
                h.getClientRects().length
              );
              if (shown && h.textContent.trim() === "") {
                const where = h.closest(".screen, .overlay");
                window.__emptyHeadings.push(
                  (where ? where.id : "") + " " + (h.id || h.className),
                );
              }
            });
          };
          new MutationObserver(read).observe(document.body, {
            subtree: true,
            attributes: true,
            attributeFilter: ["class", "hidden"],
          });
        });
      const emptyHeadings = () => page.evaluate(() => window.__emptyHeadings);
      await watchHeadings();
      // The observer catches a heading that is empty when its screen shows.
      const probed = await page.evaluate(async () => {
        const screen = document.querySelector(".screen.is-active");
        const h = screen.querySelector("h1, h2");
        const text = h.textContent;
        h.textContent = "";
        screen.classList.add("is-probe");
        await new Promise((resolve) => setTimeout(resolve, 0));
        h.textContent = text;
        screen.classList.remove("is-probe");
        return screen.id;
      });
      check(
        (await emptyHeadings()).some((e) => e.startsWith(probed + " ")),
        "the heading observer sees an empty heading as the screen changes",
      );
      await page.evaluate(() => (window.__emptyHeadings = []));
      await audit("language screen");
      await page.locator('#language-grid [data-lang="es"]').click();
      await audit("who plays");
      check(
        (await page.locator("#who-empty").isHidden()) &&
          (await page.locator("#who-empty").getAttribute("hidden")) !== null,
        "who plays: the empty message is hidden when profiles exist",
      );
      // Parent gate: dialog, focus in, focus back on cancel.
      const parentsBtn = page.locator('[data-action="open-parents"]');
      await parentsBtn.focus();
      await parentsBtn.click();
      check(await dialogOk("parent-gate"), "gate is a named modal dialog");
      check(await focusIn("parent-gate"), "gate takes the focus");
      check(
        await trapsFocus("parent-gate"),
        "gate: Tab stays inside the gate and the app behind is inert",
      );
      await audit("gate over who plays");
      await page.locator('[data-action="gate-cancel"]').click();
      check(
        await page.evaluate(
          () =>
            document.activeElement.getAttribute("data-action") ===
            "open-parents",
        ),
        "gate gives the focus back on cancel",
      );
      check(await appFree(), "gate: the app is not inert after cancelling");
      await pickProfile("Ana");
      check(
        (await page.locator("#home-greeting").textContent()).includes("Ana"),
        "tables home greets before it shows",
      );
      await audit("tables home");
      // Introduction dialog: opened from a character card.
      const card = page.locator('.char-card[data-table="3"]');
      await card.focus();
      await card.click();
      check(
        (await dialogOk("intro-overlay")) && (await focusIn("intro-overlay")),
        "intro is a named modal dialog and takes the focus",
      );
      await audit("intro over tables home");
      await page.locator('[data-action="intro-done"]').click();
      check(
        await page.evaluate(
          () => document.activeElement.getAttribute("data-table") === "3",
        ),
        "intro gives the focus back to the card",
      );
      // Round: keys and pause in Spanish, then in English without reload.
      await page.locator('[data-action="start-tables"]').click();
      await page.clock.pauseAt((await page.evaluate(() => Date.now())) + 1000);
      await audit("game");
      const labels = () =>
        page.evaluate(() => ({
          clear: document
            .querySelector('[data-key="clear"]')
            .getAttribute("aria-label"),
          del: document
            .querySelector('[data-key="del"]')
            .getAttribute("aria-label"),
          pause: document
            .querySelector('[data-action="pause"]')
            .getAttribute("aria-label"),
        }));
      const es = await labels();
      check(
        es.clear === "Borrar todo" &&
          es.del === "Borrar" &&
          es.pause === "Pausa",
        "keys and pause are labelled in Spanish: " + JSON.stringify(es),
      );
      const pauseBtn = page.locator('[data-action="pause"]');
      await pauseBtn.focus();
      await pauseBtn.click();
      check(
        (await dialogOk("pause-overlay")) && (await focusIn("pause-overlay")),
        "pause is a named modal dialog and takes the focus",
      );
      await audit("pause over game");
      check(
        await trapsFocus("pause-overlay"),
        "pause: Tab stays inside the pause dialog and the app behind is inert",
      );
      await page.locator('[data-action="resume"]').click();
      check(
        await page.evaluate(
          () => document.activeElement.getAttribute("data-action") === "pause",
        ),
        "pause gives the focus back to its button",
      );
      check(await appFree(), "pause: the app is not inert after resuming");
      // Finish the round to reach the summary.
      for (let i = 0; i < 80 && (await isActive("#screen-game")); i++) {
        await page.keyboard.type(String((await current()).answer));
        await page.keyboard.press("Enter");
        await page.clock.runFor(800);
      }
      check(await isActive("#screen-summary"), "round ends in the summary");
      await audit("summary");
      await page.locator('#screen-summary [data-action="go-menu"]').click();
      // Other screens of the tables home.
      await activeAction("go-modes").click();
      await audit("modes");
      await activeAction("go-menu").click();
      await activeAction("go-treasures").click();
      await audit("treasures");
      await activeAction("go-menu").click();
      await activeAction("go-mascots").click();
      await audit("mascots");
      await activeAction("mascots-back").click();
      await activeAction("go-howto").click();
      await audit("how to play");
      check(
        (await page.locator(".howto-list").isHidden()) &&
          (await page.locator(".howto-body").textContent()) ===
            (await page.evaluate(() => TextCatalog.I18N.es.howto_body)),
        "tables profile: the how-to text is the tables one",
      );
      await activeAction("go-menu").click();
      await activeAction("switch-player").click();
      await openParents();
      await audit("parents");
      // Language change from the parents zone: keys and pause follow.
      await switchLang("en");
      const en = await labels();
      check(
        en.clear === "Clear" && en.del === "Delete" && en.pause === "Paused",
        "keys and pause follow the language without reload: " +
          JSON.stringify(en),
      );
      check(
        (await page.locator("#feedback").getAttribute("role")) === "status" &&
          (await page.locator("#game-timer").getAttribute("aria-live")) ===
            null,
        "the language switch keeps the feedback and timer live regions",
      );
      await switchLang("es");
      await editProfile("Ana");
      await audit("profile editor");
      await page.locator('[data-action="open-album"]').click();
      await audit("album");
      // Classic profile: its own "Cómo jugar", also after a language change.
      await page.locator('[data-action="back-edit"]').click();
      await page.locator('[data-action="back-parents"]').click();
      await page.locator('[data-action="go-profiles"]').click();
      await pickProfile("Leo");
      await audit("classic menu");
      await activeAction("go-modes").click();
      await page.locator('[data-mode="columns"]').click();
      await activeAction("start-run").click();
      await audit("column multiplication");
      await activeAction("go-menu").click();
      await activeAction("go-howto").click();
      await audit("how to play (classic)");
      const classicText = await page
        .locator(".howto-body")
        .evaluate((el) => el.textContent);
      const catalog = await page.evaluate(() => ({
        es: TextCatalog.I18N.es.howto_body_classic,
        en: TextCatalog.I18N.en.howto_body_classic,
      }));
      check(
        classicText === catalog.es &&
          (await page.locator(".howto-list").isVisible()),
        "classic profile: classic how-to text and the list of games",
      );
      await switchLang("en");
      check(
        (await page.locator(".howto-body").textContent()) === catalog.en &&
          (await page.locator(".howto-list").isVisible()),
        "classic profile: a language change keeps the classic how-to text",
      );
      await switchLang("es");
      check(
        (await emptyHeadings()).length === 0,
        "no heading is empty at the moment its screen or dialog shows: " +
          (await emptyHeadings()).join(", "),
      );
      // Empty who-plays shows its message.
      await activeAction("go-menu").click();
      await activeAction("switch-player").click();
      await page.evaluate(() => {
        const s = JSON.parse(localStorage.getItem("ms_profiles"));
        s.profiles = [];
        localStorage.setItem("ms_profiles", JSON.stringify(s));
      });
      await page.reload();
      check(
        await page.locator("#who-empty").isVisible(),
        "who plays: the empty message shows with no profiles",
      );
      const all = await page.evaluate(() =>
        [...document.querySelectorAll("section.screen")].map((el) => el.id),
      );
      check(
        all.every((id) => seen.has(id)),
        "every screen was audited; missing: " +
          all.filter((id) => !seen.has(id)).join(","),
      );
      check(
        a11yErrors.length === 0,
        "no browser errors (a11y): " + a11yErrors.join("; "),
      );
      page.off("pageerror", onError);
    }
    await context.close();
    // A damaged profile store is kept aside and never replaced by old data
    // (H-21).
    {
      const damagedContext = await browser.newContext();
      const damagedPage = await damagedContext.newPage();
      await damagedPage.goto(url);
      await damagedPage.evaluate(() => {
        localStorage.setItem("ms_progress", JSON.stringify({ coins: 77 }));
        localStorage.setItem("ms_profiles", "{broken");
        localStorage.setItem("ms_migrated", "1");
      });
      await damagedPage.reload();
      const kept = await damagedPage.evaluate(() => ({
        corrupt: localStorage.getItem("ms_profiles_corrupt"),
        coins: JSON.parse(localStorage.getItem("ms_profiles")).profiles[0]
          .progress.coins,
      }));
      check(
        kept.corrupt === "{broken" && kept.coins === 0,
        "a damaged store is saved aside and old progress does not come back",
      );
      await damagedContext.close();
    }
    // Two tabs of the same app: a change in one reloads the other (H-21).
    {
      const sharedContext = await browser.newContext();
      const tabA = await sharedContext.newPage();
      const tabB = await sharedContext.newPage();
      await tabA.goto(url);
      await tabA.locator('#language-grid [data-lang="es"]').click();
      await tabB.goto(url);
      await tabA.evaluate(() => {
        window.__same = true;
      });
      await tabB.evaluate(() => {
        const s = JSON.parse(localStorage.getItem("ms_profiles"));
        s.profiles[0].name = "Otra";
        localStorage.setItem("ms_profiles", JSON.stringify(s));
      });
      await tabA.waitForFunction(() => window.__same !== true, null, {
        timeout: 5000,
      });
      check(
        (
          await tabA.locator("#profile-grid .profile-btn").first().textContent()
        ).includes("Otra"),
        "another tab's change reaches this one",
      );
      await sharedContext.close();
    }
    // A change made in another tab during a round survives this tab's saves
    // (review of PR 7).
    {
      const midContext = await browser.newContext();
      const midA = await midContext.newPage();
      const midB = await midContext.newPage();
      await midA.goto(url);
      await midA.locator('#language-grid [data-lang="es"]').click();
      await midB.goto(url);
      await pickProfile("Jugador 1", midA);
      await midA.locator('[data-action="start-tables"]').click();
      await midB.evaluate(() => {
        const s = JSON.parse(localStorage.getItem("ms_profiles"));
        s.profiles[0].name = "Cambio ajeno";
        localStorage.setItem("ms_profiles", JSON.stringify(s));
      });
      await midA.waitForTimeout(300);
      const q = (await midA.locator("#game-question").textContent())
        .match(/\d+/g)
        .map(Number);
      for (const d of String(q[0] * q[1]))
        await midA.locator('#numpad [data-key="' + d + '"]').click();
      await midA.locator('[data-action="check"]').click();
      await midA.waitForTimeout(500);
      const merged = await midA.evaluate((q) => {
        const s = JSON.parse(localStorage.getItem("ms_profiles"));
        const key = Math.min(...q) + "-" + Math.max(...q);
        return {
          name: s.profiles[0].name,
          seen: s.profiles[0].tables.facts[key].seen,
        };
      }, q);
      check(
        merged.name === "Cambio ajeno" && merged.seen === 1,
        "a change from another tab survives saves made during a round",
      );
      await midContext.close();
    }
    // A restore that cannot be written says so and does not reload.
    {
      const failContext = await browser.newContext();
      const failPage = await failContext.newPage();
      await failPage.goto(url);
      await failPage.locator('#language-grid [data-lang="es"]').click();
      await openParents(failPage);
      const good = await failPage.evaluate(() =>
        localStorage.getItem("ms_profiles"),
      );
      await failPage.evaluate(() => {
        window.__reloaded = true;
        const real = Storage.prototype.setItem;
        Storage.prototype.setItem = function (k) {
          if (k === "ms_profiles") throw new Error("quota");
          return real.apply(this, arguments);
        };
      });
      failPage.once("dialog", (dialog) => dialog.accept());
      await failPage.setInputFiles("#backup-file", {
        name: "buena.json",
        mimeType: "application/json",
        buffer: Buffer.from(good),
      });
      await failPage.waitForFunction(
        () => document.getElementById("backup-status").textContent !== "",
      );
      check(
        (await failPage.evaluate(() => window.__reloaded)) === true &&
          (await failPage.locator("#backup-status").textContent()).includes(
            "No se pudo",
          ),
        "a restore that cannot be written warns and does not reload",
      );
      await failContext.close();
    }
    // A damaged store whose copy cannot be kept is not overwritten.
    {
      const fullContext = await browser.newContext();
      const fullPage = await fullContext.newPage();
      await fullPage.addInitScript(() => {
        if (sessionStorage.getItem("armed")) return;
        sessionStorage.setItem("armed", "1");
        localStorage.setItem("ms_profiles", "{broken");
        localStorage.setItem("ms_migrated", "1");
        const real = Storage.prototype.setItem;
        Storage.prototype.setItem = function (k) {
          if (k === "ms_profiles_corrupt") throw new Error("quota");
          return real.apply(this, arguments);
        };
      });
      await fullPage.goto(url);
      check(
        (await fullPage.evaluate(() => localStorage.getItem("ms_profiles"))) ===
          "{broken",
        "a damaged store is kept when its copy cannot be saved",
      );
      await fullContext.close();
    }
    // Backups: a restored file with the wrong field types is repaired.
    // Backup: save every profile to a file and load it back (H-10).
    {
      const backupContext = await browser.newContext({
        acceptDownloads: true,
      });
      const backupPage = await backupContext.newPage();
      await backupPage.goto(url);
      await backupPage.locator('#language-grid [data-lang="es"]').click();
      await seedProfiles(
        [{ id: "p1", name: "Ana", progress: { coins: 42 } }],
        "p1",
        backupPage,
      );
      await openParents(backupPage);
      const [download] = await Promise.all([
        backupPage.waitForEvent("download"),
        backupPage.locator('[data-action="backup-export"]').click(),
      ]);
      const copy = JSON.parse(fs.readFileSync(await download.path(), "utf8"));
      check(
        /^tablas-del-tesoro-\d{4}-\d{2}-\d{2}\.json$/.test(
          download.suggestedFilename(),
        ) &&
          copy.app === "tablas-del-tesoro" &&
          copy.store.profiles[0].name === "Ana" &&
          copy.store.profiles[0].progress.coins === 42,
        "the backup file holds every profile",
      );
      await backupPage.setInputFiles("#backup-file", {
        name: "mala.json",
        mimeType: "application/json",
        buffer: Buffer.from("esto no es una copia"),
      });
      // Wait for the message of THIS file: the export above left "saved".
      await backupPage.waitForFunction(() =>
        document
          .getElementById("backup-status")
          .textContent.includes("no es una copia"),
      );
      check(
        (await backupPage.locator("#backup-status").textContent()).includes(
          "no es una copia",
        ) && (await store(backupPage)).profiles[0].name === "Ana",
        "a bad file is refused and nothing changes",
      );
      copy.store.profiles[0].name = "Copia";
      copy.store.profiles[0].progress.coins = 7;
      backupPage.once("dialog", (dialog) => dialog.accept());
      await backupPage.setInputFiles("#backup-file", {
        name: "buena.json",
        mimeType: "application/json",
        buffer: Buffer.from(JSON.stringify(copy)),
      });
      await backupPage.waitForFunction(
        () =>
          JSON.parse(localStorage.getItem("ms_profiles")).profiles[0].name ===
          "Copia",
      );
      check(
        (await store(backupPage)).profiles[0].progress.coins === 7,
        "loading a copy replaces the profiles",
      );
      await backupContext.close();
    }
    // Column multiplication: writing it as in the notebook and checking.
    {
      const context = await browser.newContext({
        viewport: { width: 1280, height: 800 },
      });
      const p = await context.newPage();
      const errors = [];
      p.on("pageerror", (error) => errors.push(error.message));
      await p.clock.install();
      await p.goto(url);
      await p.locator('#language-grid [data-lang="es"]').click();
      await seedProfiles(
        [{ id: "p1", name: "Ana", settings: { mainMode: "mul" } }],
        "p1",
        p,
      );
      await pickProfile("Ana", p);
      const enter = async () => {
        await p.locator('.screen.is-active [data-action="go-modes"]').click();
        await p.locator('[data-mode="columns"]').click();
        await p.locator('#screen-modes [data-action="start-run"]').click();
        await p.locator("#screen-columns.is-active").waitFor();
      };
      await p.locator('.screen.is-active [data-action="go-modes"]').click();
      await p.locator('[data-mode="columns"]').click();
      check(
        await p.locator("#screen-modes .chip-row").isHidden(),
        "columns: no difficulty to choose",
      );
      await p.locator('#screen-modes [data-action="start-run"]').click();

      const box = (name) => p.locator('#col-grid [data-box="' + name + '"]');
      const key = (name) =>
        p.locator('#col-pad [data-key="' + name + '"]').click();
      const cursor = () =>
        p.locator("#col-grid .is-cursor").getAttribute("data-box");
      const feedback = () => p.locator("#col-feedback").textContent();
      const problem = () =>
        p.locator("#col-grid").evaluate((grid) => ({
          a: Number(grid.dataset.a),
          b: Number(grid.dataset.b),
        }));
      const digits = (n) => String(n).split("").reverse().map(Number);
      const write = async (name, value) => {
        await box(name).click();
        await key(String(value));
      };

      let q = await problem();
      check(q.a >= 12 && q.a <= 99 && q.b >= 2 && q.b <= 9, "columns: 2 x 1");
      check((await cursor()) === "r0", "columns: starts at the units");
      await p.locator("#col-check").click();
      check(
        (await feedback()) === "" &&
          (await p.locator("#col-grid .is-wrong").count()) === 0,
        "columns: an empty check does nothing",
      );
      await key("1");
      check((await cursor()) === "c1", "columns: then what we carry");
      await key("skip");
      check((await cursor()) === "r1", "columns: nothing to carry moves on");
      await key("del");
      check(
        (await cursor()) === "c1",
        "columns: delete on an empty box goes back",
      );
      await key("del");
      check(
        (await cursor()) === "r0" &&
          (await box("r0").textContent()).trim() === "",
        "columns: and clears the previous digit",
      );

      const answer = digits(q.a * q.b);
      const top = digits(q.a);
      const carry = Math.floor((top[0] * q.b) / 10);
      await write("r0", answer[0]);
      if (carry) await write("c1", carry);
      await write("r1", (answer[1] + 1) % 10);
      if (answer[2]) await write("r2", answer[2]);
      await p.locator("#col-check").click();
      check(
        (await box("r1").getAttribute("class")).includes("is-wrong") &&
          (await box("r1").locator(".mark").count()) === 1,
        "columns: the wrong step is marked, not only by colour",
      );
      check(
        (await feedback()) ===
          "Mira las decenas: " +
            q.b +
            " × " +
            top[1] +
            (carry ? ", más lo que llevas." : "."),
        "columns: the first miss names the step: " + (await feedback()),
      );
      await p.locator("#col-check").click();
      check(
        (await feedback()).includes("escribe " + ((top[1] * q.b + carry) % 10)),
        "columns: the second miss shows the sum: " + (await feedback()),
      );
      await write("r1", answer[1]);
      check(
        (await p.locator("#col-grid .is-wrong").count()) === 0,
        "columns: writing clears the mark",
      );
      await p.locator("#col-check").click();
      await p.clock.runFor(1300);
      check(
        (await p.locator("#col-progress").textContent()).includes("2 de 5"),
        "columns: a right answer moves on",
      );

      // The physical keyboard writes and checks.
      q = await problem();
      const next = digits(q.a * q.b);
      for (let i = 0; i < next.length; i++) {
        await box("r" + i).click();
        await p.keyboard.press(String(next[i]));
      }
      await p.keyboard.press("Enter");
      await p.clock.runFor(1300);
      check(
        (await p.locator("#col-progress").textContent()).includes("3 de 5"),
        "columns: the keyboard solves it",
      );

      // Keys pressed elsewhere do not reach the grid.
      await p.locator('#screen-columns [data-action="go-menu"]').click();
      await p.keyboard.press("5");
      await p.keyboard.press("Enter");
      await enter();
      check(
        (await box("r0").textContent()).trim() === "",
        "columns: a new round starts empty",
      );
      check(!errors.length, "no errors (columns): " + errors.join("; "));
      await context.close();
    }
    // Column multiplication: the end of a round, the level and the sizes.
    {
      const context = await browser.newContext({
        viewport: { width: 1280, height: 800 },
      });
      const p = await context.newPage();
      const errors = [];
      p.on("pageerror", (error) => errors.push(error.message));
      await p.clock.install();
      await p.goto(url);
      await p.locator('#language-grid [data-lang="es"]').click();
      const start = async (progress) => {
        await seedProfiles(
          [
            {
              id: "p1",
              name: "Ana",
              settings: { mainMode: "mul" },
              progress,
            },
          ],
          "p1",
          p,
        );
        await pickProfile("Ana", p);
        await p.locator('.screen.is-active [data-action="go-modes"]').click();
        await p.locator('[data-mode="columns"]').click();
        await p.locator('#screen-modes [data-action="start-run"]').click();
        await p.locator("#screen-columns.is-active").waitFor();
      };
      const top = () =>
        p.locator("#col-grid").evaluate((grid) => Number(grid.dataset.a));
      // Writes the right digits and checks, without waiting for the next one.
      const answer = async () => {
        const value = await p
          .locator("#col-grid")
          .evaluate((grid) => grid.dataset.a * grid.dataset.b);
        const digits = String(value).split("").reverse();
        for (let i = 0; i < digits.length; i++) {
          await p.locator('#col-grid [data-box="r' + i + '"]').click();
          await p.keyboard.press(digits[i]);
        }
        await p.locator("#col-check").click();
      };
      const solve = async () => {
        await answer();
        await p.clock.runFor(1300);
      };

      await start({ lastPlayed: "2000-01-01" });
      const before = (await saved(p)).coins;
      await answer();
      await p.keyboard.press("Enter");
      await p.keyboard.press("Enter");
      await p.clock.runFor(1300);
      check(
        (await p.locator("#col-progress").textContent()).includes("2 de 5"),
        "columns: repeated Enter moves on only once",
      );
      for (let i = 0; i < 4; i++) await solve();
      await p.locator("#screen-summary.is-active").waitFor();
      check(
        (await p.locator("#sum-coins").textContent()) === "5" &&
          (await p.locator("#sum-accuracy").textContent()) === "100%",
        "columns: five coins and 100 %",
      );
      const after = await saved(p);
      check(
        after.columns.level === 3 &&
          after.coins === before + 5 &&
          after.bestStreak === 0,
        "columns: level up, coins banked, no streak record: " +
          JSON.stringify([before, after.coins, after.columns]),
      );
      check(
        await p.locator("#sum-streak-tile").isHidden(),
        "columns: no streak tile",
      );
      await p.locator('[data-action="play-again"]').click();
      check(
        (await p.locator("#screen-columns.is-active").count()) === 1 &&
          (await top()) >= 102,
        "columns: again, now with three digits",
      );
      await answer();
      await p.locator('#screen-columns [data-action="go-menu"]').click();
      await p.clock.runFor(3000);
      check(
        (await p.locator("#screen-menu.is-active").count()) === 1,
        "columns: leaving between problems stays home",
      );

      for (const broken of [{ level: 9 }, "x", null]) {
        await start({ columns: broken });
        check(
          (await top()) <= 99,
          "columns: broken progress starts at two digits: " +
            JSON.stringify(broken),
        );
      }

      await start({ columns: { level: 3 } });
      for (const size of [
        { width: 1280, height: 800 },
        { width: 800, height: 1280 },
        { width: 1024, height: 600 },
        { width: 390, height: 844 },
      ]) {
        await p.setViewportSize(size);
        const r = await p.evaluate(() => {
          const rect = (el) => el.getBoundingClientRect();
          const grid = rect(document.getElementById("col-grid"));
          const button = rect(document.getElementById("col-check"));
          const keys = [...document.querySelectorAll("#col-pad .key")].map(
            rect,
          );
          const boxes = [...document.querySelectorAll("#col-grid .col-box")];
          return {
            wide: document.documentElement.scrollWidth <= innerWidth,
            button: button.bottom <= innerHeight && button.top >= 0,
            grid: grid.left >= 0 && grid.right <= innerWidth && grid.top >= 0,
            apart: grid.bottom <= keys[0].top || grid.right <= keys[0].left,
            touch: keys.every((k) => k.height >= 44 && k.width >= 44),
            boxes: boxes.every((b) => rect(b).width >= 40),
          };
        });
        check(
          Object.values(r).every(Boolean),
          "columns at " +
            size.width +
            "x" +
            size.height +
            ": " +
            JSON.stringify(r),
        );
      }
      // Where the miss is pointed at, and what is said (review of the branch).
      await p.setViewportSize({ width: 1280, height: 800 });
      // A chosen problem: Math.random is read twice, for a and then for b.
      const fixed = async (first, b) => {
        await seedProfiles(
          [{ id: "p1", name: "Ana", settings: { mainMode: "mul" } }],
          "p1",
          p,
        );
        await pickProfile("Ana", p);
        await p.locator('.screen.is-active [data-action="go-modes"]').click();
        await p.locator('[data-mode="columns"]').click();
        await p.evaluate(
          ([a, factor]) => {
            const real = Math.random;
            const queue = [(a - 12 + 0.5) / 88, (factor - 2 + 0.5) / 8];
            Math.random = () => {
              const next = queue.shift();
              if (!queue.length) Math.random = real;
              return next;
            };
          },
          [first, b],
        );
        await p.locator('#screen-modes [data-action="start-run"]').click();
        await p.locator("#screen-columns.is-active").waitFor();
      };
      const fill = async (boxes) => {
        for (const [name, value] of Object.entries(boxes)) {
          await p.locator('#col-grid [data-box="' + name + '"]').click();
          await p.keyboard.press(value);
        }
        await p.locator("#col-check").click();
      };
      const marked = () =>
        p
          .locator("#col-grid .is-wrong")
          .evaluateAll((list) =>
            list
              .map((el) => el.dataset.box)
              .sort()
              .join(),
          );
      const said = () => p.locator("#col-feedback").textContent();
      const says = async (text, label) =>
        check((await said()) === text, label + ": " + (await said()));

      await fixed(47, 6);
      await fill({ r0: "2", c1: "4", r1: "8", c2: "2" });
      check((await marked()) === "r2", "the forgotten last box is the mark");
      await says(
        "Falta bajar lo que llevas de las decenas.",
        "the last carry, first miss",
      );
      await p.locator("#col-check").click();
      await says(
        "Llevas 2: escríbelo en la casilla marcada.",
        "the last carry, second miss",
      );
      await fill({ r2: "2" });
      await says("¡Muy bien!", "a right answer says so");
      check(
        (await p.locator("#col-feedback .mark").count()) === 1,
        "a right answer has its tick",
      );

      await fixed(12, 3);
      await fill({ r0: "6", r1: "3", r2: "1" });
      check((await marked()) === "r2", "a digit too many is the mark");
      await p.locator("#col-check").click();
      await says("En la casilla marcada no va nada.", "nothing goes there");

      await fixed(47, 6);
      await fill({ r0: "2", c1: "3", r1: "7", r2: "2" });
      check((await marked()) === "c1,r1", "a bad carry marks what is wrong");
      await says(
        "Revisa lo que llevas de las unidades: 6 × 7.",
        "a bad carry",
      );

      await fixed(27, 4);
      await fill({ r0: "8", c1: "2", r1: "0" });
      await says(
        "Falta bajar lo que llevas de las decenas.",
        "the missing 1 of 27 x 4",
      );
      await fixed(27, 4);
      await fill({ r0: "8", c1: "2", r1: "0", c2: "3", r2: "3" });
      await says(
        "Revisa lo que llevas de las decenas: 4 × 2, más lo que llevas.",
        "a carry from a column that had one",
      );

      await fixed(12, 3);
      await fill({ r0: "6", c1: "1", r1: "4" });
      await p.locator("#col-check").click();
      await says(
        "3 × 2 = 6: escribe 6 y no llevas nada.",
        "nothing to carry is said",
      );
      check(!errors.length, "no errors (columns end): " + errors.join("; "));
      await context.close();
    }
    // H-49: a pause that lands after the deadline but before the next tick
    // must not swallow the timeout.
    {
      const context = await browser.newContext();
      const p = await context.newPage();
      await p.clock.install();
      await p.goto(url);
      await p.locator('#language-grid [data-lang="es"]').click();
      await seedProfiles(
        [{ id: "p1", name: "Ana", settings: { timer: true } }],
        "p1",
        p,
      );
      await pickProfile("Ana", p);
      await p.locator('.screen.is-active [data-action="go-modes"]').click();
      await p.locator('[data-mode="mul"]').click();
      await p.locator('#screen-modes [data-action="start-run"]').click();
      await p.locator("#time-bar").waitFor({ state: "visible" });
      const now = await p.evaluate(() => Date.now());
      await p.clock.pauseAt(now + 500);
      // The clock jumps past the deadline without firing the interval.
      await p.clock.setSystemTime(now + 120000);
      await p.locator('[data-action="pause"]').click();
      await p.locator('[data-action="resume"]').click();
      await p.clock.runFor(300);
      check(
        await p.locator(".choice--continue").isVisible(),
        "a pause at the deadline still times out on resume",
      );
      await context.close();
    }
    // Keeping the data (H-61): the parents area asks for persistent storage
    // and says when the last copy was saved.
    {
      const YES = "El navegador protege los datos: sí";
      const NO =
        "El navegador protege los datos: no. Guarda una copia de vez en cuando.";
      const NEVER = "Aún no has guardado ninguna copia.";
      const DAY = { day: "numeric", month: "short", year: "numeric" };
      const open = async (mode, options = {}) => {
        const context = await browser.newContext({
          acceptDownloads: true,
          ...options,
        });
        await context.addInitScript((kind) => {
          window.__asked = 0;
          const storage = {
            persisted: () =>
              kind === "rejects"
                ? Promise.reject(new Error("x"))
                : Promise.resolve(kind === "already"),
            persist: () => {
              window.__asked++;
              return Promise.resolve(kind === "granted");
            },
          };
          Object.defineProperty(navigator, "storage", {
            configurable: true,
            value: kind === "missing" ? undefined : storage,
          });
        }, mode);
        const p = await context.newPage();
        const errors = [];
        p.on("pageerror", (error) => errors.push(error.message));
        await p.goto(url);
        await p.locator('#language-grid [data-lang="es"]').click();
        await seedProfiles([{ id: "p1", name: "Ana" }], "p1", p);
        return { context, p, errors };
      };
      const asked = (p) => p.evaluate(() => window.__asked);
      const last = (p) => p.locator("#backup-last").textContent();
      const persist = (p) => p.locator("#backup-persist").textContent();
      const hidden = (p) => p.locator("#backup-persist").isHidden();

      {
        const { context, p, errors } = await open("granted");
        const before = await asked(p);
        await openParents(p);
        check(
          before === 0 && (await asked(p)) === 1,
          "persistence is asked only in the parents area",
        );
        check((await persist(p)) === YES, "granted storage says yes");
        check((await last(p)) === NEVER, "no copy yet is said");
        const today = await p.evaluate(
          (day) => new Date().toLocaleDateString("es", day),
          DAY,
        );
        await Promise.all([
          p.waitForEvent("download"),
          p.locator('[data-action="backup-export"]').click(),
        ]);
        check((await last(p)).includes(today), "backup date shows today");
        await p.reload();
        await openParents(p);
        check(
          (await last(p)).includes(today),
          "backup date survives a reload",
        );
        await p.locator('#settings-language-grid [data-lang="en"]').click();
        check(
          (await last(p)).startsWith("Last copy") &&
            (await persist(p)).startsWith("The browser"),
          "both lines follow the language",
        );
        check(!errors.length, "no errors (granted): " + errors.join("; "));
        await context.close();
      }
      for (const [mode, expected, count] of [
        ["already", YES, 0],
        ["denied", NO, 1],
        ["missing", null, 0],
        ["rejects", null, 0],
      ]) {
        const { context, p, errors } = await open(mode);
        await openParents(p);
        check(
          expected === null
            ? await hidden(p)
            : (await persist(p)) === expected,
          "storage line: " + mode,
        );
        check((await asked(p)) === count, "times asked: " + mode);
        check(!errors.length, "no errors (" + mode + "): " + errors);
        await context.close();
      }
      {
        // A broken date is ignored; a good one keeps its day west of UTC.
        const { context, p } = await open("already", {
          timezoneId: "America/Bogota",
        });
        for (const bad of ['"2026-13-45"', '"yesterday"', "{broken", "7"]) {
          await p.evaluate(
            (value) => localStorage.setItem("ms_backup_date", value),
            bad,
          );
          await p.reload();
          await openParents(p);
          check((await last(p)) === NEVER, "bad backup date: " + bad);
        }
        await p.evaluate(() =>
          localStorage.setItem("ms_backup_date", '"2026-01-01"'),
        );
        await p.reload();
        await openParents(p);
        const expected = await p.evaluate(
          (day) => new Date(2026, 0, 1).toLocaleDateString("es", day),
          DAY,
        );
        check(
          (await last(p)).includes(expected),
          "the saved day does not shift: " + (await last(p)),
        );
        // The copy downloads even when the date cannot be written.
        await p.evaluate(() => {
          const set = Storage.prototype.setItem;
          Storage.prototype.setItem = function (key, value) {
            if (key === "ms_backup_date") throw new Error("full");
            return set.call(this, key, value);
          };
        });
        await Promise.all([
          p.waitForEvent("download"),
          p.locator('[data-action="backup-export"]').click(),
        ]);
        check(
          (await p.locator("#backup-status").textContent()) ===
            "Copia guardada.",
          "the copy is saved even if its date is not",
        );
        await context.close();
      }
    }
    // Choosing a mascot (H-31): each profile keeps its own, it survives a
    // reload and a progress reset, and a broken id falls back to the fox.
    {
      const mascotContext = await browser.newContext({
        viewport: { width: 1024, height: 768 },
        reducedMotion: "reduce",
        hasTouch: true,
      });
      const mp = await mascotContext.newPage();
      const mascotErrors = [];
      mp.on("pageerror", (error) => mascotErrors.push(error.message));
      await mp.goto(url);
      await mp.locator('#language-grid [data-lang="es"]').click();
      await seedProfiles(
        [
          {
            id: "p1",
            name: "Ana",
            settings: { mainMode: "tables", sound: false },
            tables: { presented: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] },
          },
          {
            id: "p2",
            name: "Ben",
            settings: { mainMode: "mix", sound: false },
          },
        ],
        "p1",
        mp,
      );
      await pickProfile("Ana", mp);
      const home = mp.locator("#home-mascot");
      check(
        (await isActive("#screen-tables-home", mp)) &&
          (await home.getAttribute("data-mascot")) === "fox" &&
          (await home.getAttribute("data-reaction")) === "neutral",
        "tables home shows the neutral fox",
      );
      await home.click();
      check(
        (await home.getAttribute("data-reaction")) !== "neutral" &&
          (await isActive("#screen-tables-home", mp)),
        "touching the home mascot only changes its face",
      );
      // A new reaction cancels the previous return to neutral (1.2 s each):
      // 1.45 s after the first poke the second one is still showing.
      await mp.waitForTimeout(700);
      await home.click();
      await mp.waitForTimeout(750);
      check(
        (await home.getAttribute("data-reaction")) !== "neutral",
        "a new reaction cancels the previous return to neutral",
      );
      await mp
        .locator('#screen-tables-home [data-action="go-mascots"]')
        .click();
      check(
        (await isActive("#screen-mascots", mp)) &&
          (await mp.locator("#mascot-grid .mascot-card").count()) === 21 &&
          (await mp
            .locator('.mascot-card[data-mascot-id="fox"]')
            .getAttribute("aria-pressed")) === "true" &&
          (await mp
            .locator('.mascot-card[data-mascot-id="fox"]')
            .getAttribute("aria-label")) === "Zorro",
        "picker lists 21 mascots with the fox selected",
      );
      // The names follow the language while the picker is open.
      await mp.evaluate(() =>
        document
          .querySelector('#settings-language-grid [data-lang="en"]')
          .click(),
      );
      check(
        (await mp
          .locator('.mascot-card[data-mascot-id="fox"]')
          .getAttribute("aria-label")) === "Fox" &&
          (await home.getAttribute("aria-label")) === "Pet the mascot",
        "mascot names and labels follow the language",
      );
      await mp.evaluate(() =>
        document
          .querySelector('#settings-language-grid [data-lang="es"]')
          .click(),
      );
      await mp.locator('.mascot-card[data-mascot-id="panda"]').click();
      check(
        (await isActive("#screen-tables-home", mp)) &&
          (await home.getAttribute("data-mascot")) === "panda" &&
          (await home.getAttribute("data-reaction")) === "delighted" &&
          (await store(mp)).profiles[0].settings.mascot === "panda" &&
          (await store(mp)).profiles[1].settings.mascot !== "panda",
        "choosing a mascot saves it in that profile only",
      );
      await mp.locator('[data-action="start-tables"]').click();
      check(
        (await mp.locator("#mascot").getAttribute("data-mascot")) === "panda",
        "the round uses the chosen mascot",
      );
      // In tables mode the mascot peeks over the panel, inside the window,
      // and never covers the question.
      for (const [width, height] of [
        [360, 740],
        [390, 844],
        [800, 700],
        [1200, 800],
      ]) {
        await mp.setViewportSize({ width, height });
        const fit = await mp.evaluate(() => {
          const m = document.getElementById("mascot").getBoundingClientRect();
          const q = document
            .getElementById("game-question")
            .getBoundingClientRect();
          return {
            mascot: m.height,
            inside:
              m.left >= 0 &&
              m.top >= 0 &&
              m.right <= window.innerWidth &&
              m.bottom <= window.innerHeight,
            apart:
              m.right <= q.left ||
              m.left >= q.right ||
              m.bottom <= q.top ||
              m.top >= q.bottom,
          };
        });
        check(
          fit.mascot > 20 && fit.inside && fit.apart,
          "the tables mascot fits beside the question at " +
            width +
            " px: " +
            JSON.stringify(fit),
        );
      }
      await mp.setViewportSize({ width: 1024, height: 768 });
      await mp.reload();
      await pickProfile("Ana", mp);
      check(
        (await home.getAttribute("data-mascot")) === "panda",
        "the choice survives a reload",
      );
      // A progress reset keeps the mascot (it is a setting, not progress).
      await activeAction("switch-player", mp).click();
      await openParents(mp);
      await editProfile("Ana", mp);
      mp.once("dialog", (dialog) => dialog.accept());
      await mp.locator('[data-action="reset"]').click();
      check(
        (await store(mp)).profiles[0].settings.mascot === "panda",
        "resetting progress keeps the mascot",
      );
      // A classic profile reaches the picker from its menu and has its own.
      await mp.reload();
      await pickProfile("Ben", mp);
      check(
        (await mp.locator("#mascot").getAttribute("data-mascot")) === "fox",
        "another profile keeps the default",
      );
      await mp.locator('#screen-menu [data-action="go-mascots"]').click();
      await mp.locator('.mascot-card[data-mascot-id="cat"]').click();
      check(
        (await isActive("#screen-menu", mp)) &&
          (await store(mp)).profiles[1].settings.mascot === "cat" &&
          (await store(mp)).profiles[0].settings.mascot === "panda",
        "a classic profile can choose too",
      );
      // A damaged value falls back to the fox without errors.
      await mp.evaluate(() => {
        const s = JSON.parse(localStorage.getItem("ms_profiles"));
        s.profiles[0].settings.mascot = "dragon";
        s.lastId = "p1";
        localStorage.setItem("ms_profiles", JSON.stringify(s));
      });
      await mp.reload();
      await pickProfile("Ana", mp);
      check(
        (await home.getAttribute("data-mascot")) === "fox" &&
          mascotErrors.length === 0,
        "a damaged mascot id falls back to the fox: " + mascotErrors.join("; "),
      );
      await mascotContext.close();
      // With a mouse the head follows the cursor (H-32); with touch it never does.
      {
        const profiles = [
          {
            id: "p1",
            name: "Ana",
            settings: { mainMode: "tables", sound: false },
            tables: { presented: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] },
          },
        ];
        const lookRequests = [];
        const deskContext = await browser.newContext({
          viewport: { width: 1024, height: 768 },
          reducedMotion: "reduce",
        });
        const dp = await deskContext.newPage();
        dp.on("request", (r) => {
          if (r.url().includes("-look.webp")) lookRequests.push(r.url());
        });
        await dp.goto(url);
        await dp.locator('#language-grid [data-lang="es"]').click();
        await seedProfiles(profiles, "p1", dp);
        await pickProfile("Ana", dp);
        const dm = dp.locator("#home-mascot");
        const dbox = await dm.boundingBox();
        const cx = dbox.x + dbox.width / 2;
        const cy = dbox.y + dbox.height / 2;
        const looking = (direction) =>
          dp.waitForFunction(
            (d) =>
              document
                .getElementById("home-mascot")
                .getAttribute("data-look") === d,
            direction,
          );
        const sheet = () => dm.evaluate((el) => el.style.backgroundImage);
        await dp.mouse.move(cx + 300, cy);
        await looking("right");
        await dp.waitForFunction(() =>
          document
            .getElementById("home-mascot")
            .style.backgroundImage.includes("-look"),
        );
        check(
          (await sheet()).includes("fox-look.webp") &&
            (await dm.evaluate((el) => el.style.backgroundPosition)) ===
              "100% 50%",
          "with a mouse the mascot looks right at a cursor on its right",
        );
        // The row's width depends on the font, so keep the cursor inside the window.
        await dp.mouse.move(Math.max(5, cx - 300), cy);
        await looking("left");
        await dp.mouse.move(cx, cy + 300);
        await looking("down");
        await dp.mouse.move(cx + 20, cy + 10);
        await looking("center");
        check(
          !(await sheet()).includes("-look") &&
            (await dm.getAttribute("data-reaction")) === "neutral",
          "the cursor close by: it looks ahead with the normal sheet",
        );
        // A reaction wins over the look; afterwards it looks again.
        await dm.click();
        await dp.mouse.move(cx + 300, cy);
        await looking("right");
        check(
          (await dm.getAttribute("data-reaction")) !== "neutral" &&
            !(await sheet()).includes("-look"),
          "a reaction wins over looking at the cursor",
        );
        await dp.waitForFunction(
          () =>
            document
              .getElementById("home-mascot")
              .getAttribute("data-reaction") === "neutral",
        );
        check(
          (await sheet()).includes("fox-look.webp"),
          "after the reaction it looks at the cursor again",
        );
        check(
          lookRequests.length > 0 &&
            lookRequests.every((u) => u.includes("fox-look.webp")),
          "only the chosen mascot's look sheet is requested",
        );
        await deskContext.close();

        const touchRequests = [];
        const touchContext = await browser.newContext({
          viewport: { width: 390, height: 844 },
          isMobile: true,
          hasTouch: true,
          reducedMotion: "reduce",
        });
        const tp = await touchContext.newPage();
        tp.on("request", (r) => {
          if (r.url().includes("-look.webp")) touchRequests.push(r.url());
        });
        await tp.goto(url);
        await tp.locator('#language-grid [data-lang="es"]').click();
        await seedProfiles(profiles, "p1", tp);
        await pickProfile("Ana", tp);
        await tp.mouse.move(300, 200);
        await tp.mouse.move(40, 600);
        check(
          (await tp.locator("#home-mascot").getAttribute("data-look")) ===
            null && touchRequests.length === 0,
          "with touch the mascot never looks around and nothing extra is downloaded",
        );
        await touchContext.close();
      }
      // Without mascots.js the app says so instead of showing a blank page.
      const brokenContext = await browser.newContext();
      const broken = await brokenContext.newPage();
      const brokenErrors = [];
      broken.on("pageerror", (error) => brokenErrors.push(error.message));
      await broken.route("**/mascots.js", (route) => route.abort());
      await broken.goto(url);
      check(
        (await broken.locator("#load-error").count()) === 1 &&
          brokenErrors.length === 0,
        "a missing mascots.js shows the load error, no crash: " +
          brokenErrors.join("; "),
      );
      await brokenContext.close();
      const noColumns = await browser.newContext();
      const page2 = await noColumns.newPage();
      const errors2 = [];
      page2.on("pageerror", (error) => errors2.push(error.message));
      await page2.route("**/columns.js", (route) => route.abort());
      await page2.goto(url);
      check(
        (await page2.locator("#load-error").count()) === 1 &&
          errors2.length === 0,
        "a missing columns.js shows the load error, no crash: " +
          errors2.join("; "),
      );
      await noColumns.close();
    }
    // Fresh installation uses untimed practice by default.
    const fresh = await browser.newContext();
    const freshPage = await fresh.newPage();
    await freshPage.goto(url);
    await freshPage.locator('#language-grid [data-lang="es"]').click();
    await openParents(freshPage);
    await editProfile("Jugador 1", freshPage);
    check(
      !(await freshPage.locator("#toggle-timer").isChecked()) &&
        !(await freshPage.locator("#toggle-blitz").isChecked()),
      "new installation defaults",
    );
    await freshPage.evaluate(() => {
      localStorage.setItem(
        "ms_settings",
        JSON.stringify({ timer: true, blitz: true, sound: false }),
      );
      localStorage.setItem("ms_progress", "{broken");
      localStorage.removeItem("ms_profiles");
      localStorage.removeItem("ms_migrated"); // an upgrade from before H-21
    });
    await freshPage.reload();
    await pickProfile("Jugador 1", freshPage);
    await activeAction("switch-player", freshPage).click();
    await openParents(freshPage);
    await editProfile("Jugador 1", freshPage);
    check(
      (await freshPage.locator("#toggle-timer").isChecked()) &&
        (await freshPage.locator("#toggle-blitz").isChecked()),
      "existing timer preferences retained",
    );
    check(
      (await freshPage.locator("#menu-coins").textContent()) === "0",
      "corrupt storage recovers",
    );
    freshPage.once("dialog", (dialog) => dialog.accept());
    await freshPage.locator('[data-action="reset"]').click();
    const reset = await saved(freshPage);
    check(
      reset.coins === 0 &&
        reset.stars === 0 &&
        Object.values(reset.learning).every((r) => r.level === 1.5),
      "explicit reset clears learning and rewards",
    );
    // Two seeded profiles: A (coins 10), B (coins 99, classic: the shop
    // sells power-ups only outside tables mode)
    await seedProfiles(
      [
        { id: "p1", name: "A", progress: { coins: 10 } },
        {
          id: "p2",
          name: "B",
          settings: { mainMode: "mix" },
          progress: { coins: 99 },
        },
      ],
      "p1",
      freshPage,
    );
    await pickProfile("A", freshPage);
    check(
      (await freshPage.locator("#menu-coins").textContent()) === "10",
      "profile A coins",
    );
    await activeAction("switch-player", freshPage).click();
    check(
      (await freshPage.locator("#profile-grid .profile-btn").count()) === 2,
      "switch player shows who plays",
    );
    await pickProfile("B", freshPage);
    check(
      (await freshPage.locator("#menu-coins").textContent()) === "99",
      "profile B coins",
    );
    // buy a joker as B -> A still has 10 coins in the store
    await activeAction("go-shop", freshPage).click();
    await freshPage
      .locator('.shop-item[data-powerup="joker"] .shop-buy')
      .click();
    await freshPage.locator('[data-action="close-shop"]').click();
    check(
      (await store(freshPage)).profiles.find((p) => p.name === "B").progress
        .coins === 89 &&
        (await store(freshPage)).profiles.find((p) => p.name === "B").progress
          .inventory.joker === 1 &&
        (await store(freshPage)).profiles.find((p) => p.name === "A").progress
          .coins === 10,
      "profiles isolated",
    );
    await seedProfiles([], "", freshPage);
    check(
      (await freshPage.locator("#profile-grid .profile-btn").count()) === 0 &&
        (await freshPage.locator("#who-empty").isVisible()),
      "who-empty shown without profiles",
    );
    // ms_profiles = "{broken" and no legacy keys -> one "Jugador 1" with 0 coins
    await freshPage.evaluate(() => {
      localStorage.clear();
      localStorage.setItem("ms_lang", '"es"');
      localStorage.setItem("ms_profiles", "{broken");
    });
    await freshPage.reload();
    check(
      (await freshPage.locator("#profile-grid .profile-btn").count()) === 1 &&
        (await store(freshPage)).profiles[0].name === "Jugador 1" &&
        (await store(freshPage)).profiles[0].progress.coins === 0,
      "corrupt profile store recovers",
    );
    check(
      await freshPage.locator("#who-empty").isHidden(),
      "who-empty hidden with profiles",
    );
    await fresh.close();
    const privateContext = await browser.newContext();
    await privateContext.addInitScript(() => {
      Storage.prototype.getItem = () => {
        throw Error("storage unavailable");
      };
      Storage.prototype.setItem = () => {
        throw Error("storage unavailable");
      };
    });
    const privatePage = await privateContext.newPage();
    await privatePage.goto(url);
    await privatePage.locator('#language-grid [data-lang="es"]').click();
    await pickProfile("Jugador 1", privatePage);
    await activeAction("go-modes", privatePage).click();
    await privatePage
      .locator('#screen-modes [data-action="start-run"]')
      .click();
    check(
      (await privatePage.locator("#choices .choice").count()) >= 4,
      "game without storage",
    );
    await privateContext.close();
    // Characters: one per table on the tables home, filled by mastered facts.
    // Ana has mastered everything except 7-8, one fast answer away (fast 2,
    // the earlier fast day yesterday).
    const charContext = await browser.newContext({
      viewport: { width: 390, height: 844 },
      reducedMotion: "reduce",
      hasTouch: true,
    });
    const charPage = await charContext.newPage();
    const charErrors = [];
    charPage.on("pageerror", (error) => charErrors.push(error.message));
    await charPage.clock.install({ time: new Date(2026, 9, 25, 10, 0) });
    await charPage.goto(url);
    await charPage.locator('#language-grid [data-lang="es"]').click();
    const charFacts = {};
    for (let a = 1; a <= 10; a++)
      for (let b = a; b <= 10; b++)
        charFacts[a + "-" + b] = {
          state: "mastered",
          everMastered: true,
          seen: 5,
          fast: 3,
          fastDays: ["2026-10-01", "2026-10-02"],
          lastSeen: "2026-10-02",
          reviewStep: 3,
          nextReview: "2999-01-01",
        };
    charFacts["7-8"] = {
      state: "practicing",
      seen: 3,
      fast: 2,
      fastDays: ["2026-10-24"],
      lastSeen: "2026-10-24",
    };
    await seedProfiles(
      [
        {
          id: "p1",
          name: "Ana",
          settings: {
            mainMode: "tables",
            setbacks: false,
            tableStations: 10,
            sound: false,
            timer: false,
          },
          tables: { facts: charFacts },
        },
      ],
      "p1",
      charPage,
    );
    await pickProfile("Ana", charPage);
    const card = (n) => charPage.locator('.char-card[data-table="' + n + '"]');
    check(
      (await isActive("#screen-tables-home", charPage)) &&
        (await charPage.locator("#home-characters .char-card").count()) ===
          10 &&
        (await charPage.locator("#home-characters .char-svg").count()) === 10,
      "ten characters on the tables home",
    );
    check(
      (await card(7).getAttribute("data-fill")) === "9" &&
        (await card(7).locator(".char-svg").getAttribute("data-fill")) ===
          "9" &&
        (await card(7).locator(".char-count").textContent()) === "9/10" &&
        (await card(1).getAttribute("data-fill")) === "10",
      "table 7 character is 9/10",
    );
    check(
      (await noOverflow(charPage)) &&
        (await charPage.evaluate(() => {
          const r = document
            .querySelector('#screen-tables-home [data-action="start-tables"]')
            .getBoundingClientRect();
          return r.bottom <= window.innerHeight;
        })),
      "characters fit the 390 × 844 tables home",
    );
    await charPage.screenshot({
      path: path.join(root, ".cache", "tables-home.png"),
    });
    // The status is in the card's label; tapping opens the introduction.
    check(
      (await card(7).getAttribute("aria-label")).includes("Nube") &&
        (await card(7).getAttribute("aria-label")).includes("9"),
      "character status in the card label",
    );
    await card(7).click();
    check(
      (await charPage.locator("#intro-overlay").getAttribute("data-table")) ===
        "7" && (await charPage.locator("#fx-layer .toast").count()) === 0,
      "tapping a character opens its introduction, no toast",
    );
    await charPage.locator('[data-action="intro-done"]').click();
    await charPage.clock.runFor(2500);
    await charPage.clock.pauseAt(
      (await charPage.evaluate(() => Date.now())) + 1000,
    );
    await charPage.locator('[data-action="start-tables"]').click();
    const charCurrent = async () => {
      const n = (await charPage.locator("#game-question").textContent())
        .match(/\d+/g)
        .map(Number);
      return { a: n[0], b: n[1], answer: n[0] * n[1] };
    };
    let fullToast = false;
    let reached = false;
    for (let i = 0; i < 40 && (await isActive("#screen-game", charPage)); i++) {
      const q = await charCurrent();
      await charPage.keyboard.type(String(q.answer));
      await charPage.keyboard.press("Enter");
      if (q.answer === 56 && !reached) {
        reached = true;
        fullToast =
          (await charPage
            .locator('#fx-layer .toast[data-milestone="full"][data-table="7"]')
            .count()) === 1;
        check(
          (await charPage
            .locator(
              '#fx-layer .toast[data-milestone="full"][data-table="7"] svg use',
            )
            .count()) === 1,
          "the milestone notice draws its own icon",
        );
      }
      await charPage.clock.runFor(800);
    }
    check(reached && fullToast, "completing table 7 is announced");
    if (await isActive("#screen-summary", charPage))
      await charPage.locator('#screen-summary [data-action="go-menu"]').click();
    else {
      await charPage.locator('[data-action="pause"]').click();
      await charPage.locator('[data-action="quit"]').click();
    }
    check(
      (await isActive("#screen-tables-home", charPage)) &&
        (await card(7).getAttribute("data-fill")) === "10" &&
        (await card(7).locator(".char-count").textContent()) === "10/10",
      "table 7 character is full after the round",
    );
    check(
      charErrors.length === 0,
      "no browser errors (characters): " + charErrors.join("; "),
    );
    await charContext.close();
    // Album: 100 cells in the parents area, coloured by each fact's state.
    const albumContext = await browser.newContext({
      viewport: { width: 390, height: 844 },
      reducedMotion: "reduce",
      hasTouch: true,
    });
    const albumPage = await albumContext.newPage();
    const albumErrors = [];
    albumPage.on("pageerror", (error) => albumErrors.push(error.message));
    await albumPage.goto(url);
    await albumPage.locator('#language-grid [data-lang="es"]').click();
    await seedProfiles(
      [
        {
          id: "p1",
          name: "Ana",
          settings: { mainMode: "tables", sound: false },
          tables: {
            facts: {
              "7-9": {
                state: "mastered",
                everMastered: true,
                seen: 6,
                fast: 3,
                avgMs: 2400,
                nextReview: "2999-01-01",
              },
              "3-4": { state: "practicing", seen: 2, fast: 1, avgMs: 3100 },
              "2-2": { state: "practicing", seen: 1, fast: 0, avgMs: 5000 },
            },
          },
        },
      ],
      "p1",
      albumPage,
    );
    check(
      (await albumPage.locator('[data-action="open-album"]').count()) === 1 &&
        (await albumPage
          .locator('#screen-profile-edit [data-action="open-album"]')
          .count()) === 1,
      "album button only in the profile editor",
    );
    await openParents(albumPage);
    await editProfile("Ana", albumPage);
    await albumPage.locator('[data-action="open-album"]').click();
    const cell = (a, b) =>
      albumPage.locator(
        '#album-grid .album-cell[data-a="' + a + '"][data-b="' + b + '"]',
      );
    check(
      (await albumPage
        .locator("#album-grid .album-cell[aria-label]:not([role='img'])")
        .count()) === 0 &&
        (await albumPage
          .locator("#album-grid .album-cell[role='img']")
          .count()) > 0 &&
        (await cell(7, 9).evaluate(
          (el) => parseFloat(getComputedStyle(el).fontSize) >= 8,
        )) &&
        (await cell(7, 9).evaluate((el) => {
          const lum = (c) =>
            c
              .match(/\d+/g)
              .slice(0, 3)
              .map((v) => {
                const s = v / 255;
                return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
              })
              .reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i], 0);
          const css = getComputedStyle(el);
          const [hi, lo] = [lum(css.color), lum(css.backgroundColor)].sort(
            (a, b) => b - a,
          );
          return (hi + 0.05) / (lo + 0.05) >= 4.5;
        })),
      "album cells are images with a name, readable size and contrast",
    );
    check(
      (await isActive("#screen-album", albumPage)) &&
        (await albumPage.locator("#album-grid .album-cell").count()) === 100,
      "album shows 100 cells",
    );
    check(
      (await cell(7, 9).getAttribute("data-state")) === "mastered" &&
        (await cell(9, 7).getAttribute("data-state")) === "mastered" &&
        (await cell(4, 3).getAttribute("data-state")) === "almost" &&
        (await cell(2, 2).getAttribute("data-state")) === "practicing" &&
        (await cell(5, 5).getAttribute("data-state")) === "new",
      "album cells show each fact's state",
    );
    check(
      (await albumPage.locator("#album-title").textContent()).includes("Ana") &&
        (await albumPage
          .locator("#album-summary")
          .getAttribute("data-mastered")) === "1" &&
        (await albumPage
          .locator("#album-summary")
          .getAttribute("data-practicing")) === "2" &&
        (await albumPage.locator("#album-legend .album-cell").count()) === 4 &&
        (await cell(7, 9).getAttribute("title")).includes("6") &&
        (await cell(7, 9).getAttribute("title")).includes("2,4"),
      "album title, summary, legend and cell detail",
    );
    check(await noOverflow(albumPage), "album fits a 390 px screen");
    await albumPage.screenshot({
      path: path.join(root, ".cache", "album.png"),
      fullPage: true,
    });
    await albumPage.locator('#screen-album [data-action="back-edit"]').click();
    check(
      (await isActive("#screen-profile-edit", albumPage)) &&
        (await albumPage.locator("#edit-name").inputValue()) === "Ana",
      "back from the album returns to the editor",
    );
    check(
      albumErrors.length === 0,
      "no browser errors (album): " + albumErrors.join("; "),
    );
    await albumContext.close();
    // Table introduction song: shown before the first station of a round with
    // new facts of a table not presented yet, and on demand from the home.
    const introContext = await browser.newContext({
      viewport: { width: 390, height: 844 },
      reducedMotion: "reduce",
      hasTouch: true,
    });
    await introContext.addInitScript(() => {
      window.__osc = 0;
      if (window.AudioContext) {
        const orig = AudioContext.prototype.createOscillator;
        AudioContext.prototype.createOscillator = function () {
          window.__osc++;
          return orig.apply(this, arguments);
        };
      }
    });
    const introPage = await introContext.newPage();
    const introErrors = [];
    introPage.on("pageerror", (error) => introErrors.push(error.message));
    await introPage.clock.install({ time: new Date(2026, 9, 25, 10, 0) });
    await introPage.goto(url);
    await introPage.locator('#language-grid [data-lang="es"]').click();
    const introFacts = {};
    for (let b = 1; b <= 10; b++)
      introFacts["1-" + b] = {
        state: "mastered",
        everMastered: true,
        seen: 5,
        fast: 3,
        fastDays: ["2026-10-01", "2026-10-02"],
        lastSeen: "2026-10-02",
        reviewStep: 3,
        nextReview: "2999-01-01",
      };
    await seedProfiles(
      [
        {
          id: "p1",
          name: "Ana",
          settings: {
            mainMode: "tables",
            setbacks: false,
            tableStations: 10,
            sound: true,
            music: true,
            timer: false,
          },
          tables: {
            facts: introFacts,
            probes: { 2: { introduce: true } },
            presented: [],
          },
        },
      ],
      "p1",
      introPage,
    );
    await pickProfile("Ana", introPage);
    await introPage.clock.pauseAt(
      (await introPage.evaluate(() => Date.now())) + 1000,
    );
    const introOverlay = introPage.locator("#intro-overlay");
    const introNumber = () => introPage.locator("#intro-number").textContent();
    const introDone = () =>
      introPage.locator('[data-action="intro-done"]').click();
    const presented = async () => {
      const s = await store(introPage);
      return s.profiles.find((p) => p.id === s.lastId).tables.presented;
    };
    await introPage.locator('[data-action="start-tables"]').click();
    check(
      (await introOverlay.isVisible()) &&
        (await introOverlay.getAttribute("role")) === "dialog" &&
        (await introOverlay.getAttribute("data-table")) === "2" &&
        (await introPage.locator("#intro-title").getAttribute("data-table")) ===
          "2" &&
        (await introPage.evaluate(
          () =>
            document.activeElement.getAttribute("data-action") === "intro-done",
        )),
      "new table 2 is introduced before the first station",
    );
    check(
      await trapsFocus("intro-overlay", introPage),
      "intro: Tab stays inside the introduction and the app behind is inert",
    );
    check(
      (await introPage.locator("#intro-character .char-svg").count()) === 1 &&
        (await introPage.locator('[data-action="intro-replay"]').count()) === 1,
      "introduction shows the character and a replay button",
    );
    await introPage.clock.runFor(6000);
    check(
      (await introNumber()) === "20" &&
        (await introPage.locator("#intro-blocks .intro-block").count()) ===
          20 &&
        (await introPage.evaluate(() => window.__osc)) > 0,
      "introduction counts to 20 with music",
    );
    check(await noOverflow(introPage), "introduction fits a 390 px screen");
    await introPage.screenshot({
      path: path.join(root, ".cache", "table-intro.png"),
    });
    await introDone();
    check(
      !(await introOverlay.isVisible()) &&
        (await isActive("#screen-game", introPage)) &&
        (await presented()).includes(2),
      "after the introduction the round starts and table 2 is presented",
    );
    check(await appFree(introPage), "intro: the app is not inert afterwards");
    check(
      await introPage.evaluate(
        () => document.activeElement.id === "game-question",
      ),
      "intro opened from Empezar: the focus goes to the question on close",
    );
    await introPage.locator('[data-action="pause"]').click();
    await introPage.locator('[data-action="quit"]').click();
    await introPage.locator('[data-action="start-tables"]').click();
    check(
      !(await introOverlay.isVisible()) &&
        (await isActive("#screen-game", introPage)),
      "a presented table is not introduced again",
    );
    await introPage.locator('[data-action="pause"]').click();
    await introPage.locator('[data-action="quit"]').click();
    await introPage.locator('.char-card[data-table="7"]').click();
    check(
      (await introOverlay.isVisible()) &&
        (await introOverlay.getAttribute("data-table")) === "7",
      "tapping a character replays its introduction",
    );
    await introDone();
    check(
      !(await introOverlay.isVisible()) &&
        (await isActive("#screen-tables-home", introPage)) &&
        !(await presented()).includes(7),
      "on-demand introduction returns home and marks nothing",
    );
    await setProfileSettings({ music: false }, introPage);
    await introPage.evaluate(() => {
      window.__osc = 0;
    });
    await introPage.locator('.char-card[data-table="7"]').click();
    await introPage.clock.runFor(6000);
    check(
      (await introPage.evaluate(() => window.__osc)) === 0 &&
        (await introNumber()) === "70",
      "without music the count still runs, silently",
    );
    await introDone();
    // The introduction shows short characters at a useful size and follows the
    // language (H-16).
    await introPage.locator('.char-card[data-table="1"]').click();
    check(
      (await introPage
        .locator("#intro-character .cb--empty")
        .first()
        .evaluate((el) => el.getBoundingClientRect().height)) >= 35,
      "the table 1 character is not tiny in the introduction",
    );
    await introPage.evaluate(() => {
      [...document.querySelectorAll("#settings-language-grid button")]
        .find((b) => b.textContent.includes("English"))
        .click();
    });
    check(
      (await introPage.locator("#intro-title").textContent()) ===
        "Meet the 1 times table",
      "the introduction title follows the language",
    );
    await introDone();
    // Two tables to meet in one round: only one is introduced (H-16).
    {
      const masteredFact = {
        state: "mastered",
        everMastered: true,
        seen: 5,
        fast: 3,
        fastDays: ["2026-10-01", "2026-10-02"],
        lastSeen: "2026-10-02",
        reviewStep: 3,
        nextReview: "2999-01-01",
      };
      const twoFacts = Object.assign({}, introFacts);
      for (let b = 2; b <= 9; b++) twoFacts["2-" + b] = masteredFact;
      await seedProfiles(
        [
          {
            id: "p1",
            name: "Ana",
            settings: {
              mainMode: "tables",
              setbacks: false,
              tableStations: 10,
              sound: false,
              timer: false,
            },
            tables: {
              facts: twoFacts,
              probes: { 2: { introduce: true }, 3: { introduce: true } },
              presented: [1],
            },
          },
        ],
        "p1",
        introPage,
      );
      await pickProfile("Ana", introPage);
      await introPage.locator('[data-action="start-tables"]').click();
      check(
        (await introOverlay.isVisible()) &&
          (await introOverlay.getAttribute("data-table")) === "2",
        "two new tables: the first one is introduced",
      );
      await introDone();
      check(
        !(await introOverlay.isVisible()) &&
          (await isActive("#screen-game", introPage)) &&
          (await presented()).join() === "1,2",
        "two new tables: only one introduction in the round",
      );
    }
    check(
      introErrors.length === 0,
      "no browser errors (intro): " + introErrors.join("; "),
    );
    await introContext.close();
    // After a miss in a round with choices, "Next" can be tapped: nothing
    // sits on it or on the right answer (H-59).
    {
      const missContext = await browser.newContext({
        viewport: { width: 600, height: 960 },
        reducedMotion: "reduce",
        hasTouch: true,
      });
      const mp = await missContext.newPage();
      await mp.goto(url);
      await mp.locator('#language-grid [data-lang="es"]').click();
      for (const mode of ["add", "div"]) {
        await seedProfiles(
          [
            {
              id: "p1",
              name: "Leo",
              settings: {
                mainMode: "mix",
                sound: false,
                timer: false,
                choices: true,
              },
              progress: { inventory: { joker: 1 } },
            },
          ],
          "p1",
          mp,
        );
        await mp.locator(".profile-btn").first().click();
        await activeAction("go-modes", mp).click();
        await mp.locator('.mode-card[data-mode="' + mode + '"]').click();
        await mp.locator('.chip[data-diff="hard"]').click();
        await activeAction("start-run", mp).click();
        const numbers = (
          (await mp.locator("#game-question").textContent()).match(/\d+/g) || []
        ).map(Number);
        const answer =
          mode === "div"
            ? numbers[0] / numbers[1]
            : numbers.reduce((sum, n) => sum + n, 0);
        const choices = mp.locator("#choices .choice");
        const wrong = (await choices.allTextContents()).findIndex(
          (v) => parseInt(v, 10) !== answer,
        );
        await choices.nth(wrong).click();
        await mp.locator(".choice--continue").waitFor();
        for (const [width, height] of [
          [600, 960],
          [768, 1024],
          [390, 844],
          [800, 1280],
          [1280, 800],
          [1024, 600],
        ]) {
          await mp.setViewportSize({ width, height });
          const bad = await mp.evaluate(() => {
            const sheet = document.querySelector("#screen-game .sheet");
            const floor = Math.min(
              sheet.getBoundingClientRect().bottom,
              window.innerHeight,
            );
            return [".choice--continue", ".choice.is-reveal"].filter((sel) => {
              const e = document.querySelector(sel);
              const box = e.getBoundingClientRect();
              return (
                box.bottom > floor + 0.5 ||
                [
                  [0.5, 0.5],
                  [0.5, 0.9],
                  [0.1, 0.5],
                  [0.9, 0.5],
                ].some(
                  ([x, y]) =>
                    !e.contains(
                      document.elementFromPoint(
                        box.x + box.width * x,
                        box.y + box.height * y,
                      ),
                    ),
                )
              );
            });
          });
          check(
            bad.length === 0,
            mode + " miss " + width + "x" + height + " covered: " + bad.join(),
          );
        }
        await mp.setViewportSize({ width: 600, height: 960 });
        await mp.locator(".choice--continue").click();
        check(
          await mp.locator("#powerups").isVisible(),
          "the power-ups are back on the next task",
        );
      }
      await missContext.close();
    }
    // The child screens take the whole window, with big pieces to tap.
    {
      const childContext = await browser.newContext({
        viewport: { width: 1280, height: 800 },
        reducedMotion: "reduce",
        hasTouch: true,
      });
      const cp = await childContext.newPage();
      const childErrors = [];
      cp.on("pageerror", (error) => childErrors.push(error.message));
      const fullSizes = [
        [1280, 800],
        [800, 1280],
        [1024, 600],
        [600, 960],
      ];
      // The screen takes the window, nothing sticks out sideways, every button
      // is at least 64 px, and the main action shows without scrolling.
      const fullChecks = async (p, screen, main, label) => {
        for (const [width, height] of [...fullSizes, [390, 844]]) {
          await p.setViewportSize({ width, height });
          const found = await p.evaluate(
            ({ screen, main }) => {
              const root = document.querySelector(screen);
              const box = (e) => e.getBoundingClientRect();
              const small = [...root.querySelectorAll("button, [role=button]")]
                .filter((e) => box(e).width > 0)
                .filter((e) => box(e).width < 63.5 || box(e).height < 63.5)
                .map(
                  (e) =>
                    e.className +
                    " " +
                    Math.round(box(e).width) +
                    "x" +
                    Math.round(box(e).height),
                );
              return {
                width: box(root).width,
                wide: document.documentElement.scrollWidth > window.innerWidth,
                small,
                main: box(root.querySelector(main)).bottom,
              };
            },
            { screen, main },
          );
          const at = label + " " + width + "x" + height + " ";
          check(
            found.width >= width - 1 && !found.wide,
            at + "takes the window",
          );
          check(
            found.small.length === 0,
            at + "64 px targets: " + found.small.join(),
          );
          if (width > 480)
            check(found.main <= height + 0.5, at + "main action in view");
        }
        await p.setViewportSize({ width: 1280, height: 800 });
      };
      const sizeOf = (p, selector) => p.locator(selector).first().boundingBox();
      await cp.goto(url);
      for (const lang of ["es", "en"]) {
        await cp.evaluate(() => localStorage.clear());
        await cp.reload();
        await fullChecks(
          cp,
          "#screen-language",
          "#language-grid button",
          lang + " language",
        );
        check(
          (await cp.locator("#language-title").textContent()) ===
            "Elige tu idioma · Choose your language",
          "the language title speaks both languages",
        );
        const flag = await sizeOf(cp, "#language-grid button");
        check(flag.width >= 240 && flag.height >= 240, "big language islands");
        await cp.locator('#language-grid [data-lang="' + lang + '"]').click();
        await seedProfiles(
          [1, 2, 3, 4].map((n) => ({
            id: "p" + n,
            name: "Maximilianoarredon" + n + "x",
            settings: { mainMode: n === 1 ? "tables" : "mix", sound: false },
          })),
          "p1",
          cp,
        );
        await fullChecks(cp, "#screen-profiles", ".profile-btn", lang + " who");
        const island = await sizeOf(cp, ".profile-btn");
        check(
          island.width >= 240 && island.height >= 240,
          "big player islands",
        );
        check(
          (await sizeOf(cp, "#profile-grid .profile-mascot")).width >= 160,
          "big mascots on who plays at 1280x800",
        );
        await cp.locator(".profile-btn").first().click();
        await cp
          .locator('#screen-tables-home [data-action="go-howto"]')
          .click();
        await fullChecks(
          cp,
          "#screen-howto",
          '[data-action="go-menu"]',
          lang + " how to",
        );
      }
      // Panel at the right when wide, below when upright.
      const split = async (screen) => {
        for (const [width, height] of [
          [1280, 800],
          [800, 1280],
        ]) {
          await cp.setViewportSize({ width, height });
          const map = await sizeOf(cp, screen + " .split-map");
          const panel = await sizeOf(cp, screen + " .split-panel");
          check(
            width > height
              ? panel.x >= map.x + map.width - 1
              : panel.y >= map.y + map.height - 1,
            screen + " panel beside the map at " + width + "x" + height,
          );
          check(
            await cp.evaluate((sel) => {
              const m = document.querySelector(sel + " .split-map");
              return (
                m.scrollHeight <= m.clientHeight + 1 &&
                document.documentElement.scrollHeight <= window.innerHeight
              );
            }, screen),
            screen + " the collection fits at " + width + "x" + height,
          );
        }
        await cp.setViewportSize({ width: 1280, height: 800 });
      };
      const all = require("../app.js").TREASURES.map((tr) => tr.id);
      for (const lang of ["es", "en"]) {
        await cp.evaluate(
          (code) => localStorage.setItem("ms_lang", JSON.stringify(code)),
          lang,
        );
        await seedProfiles(
          [
            {
              id: "p1",
              name: "Ana",
              settings: { mainMode: "tables", mascot: "panda", sound: false },
              progress: { collection: all },
            },
          ],
          "p1",
          cp,
        );
        await cp.locator(".profile-btn").first().click();
        await activeAction("go-treasures", cp).click();
        await fullChecks(
          cp,
          "#screen-treasures",
          '[data-action="go-menu"]',
          lang + " treasures",
        );
        await split("#screen-treasures");
        check(
          await cp.evaluate(() =>
            [...document.querySelectorAll(".treasure-tile")].every(
              (t) => t.scrollWidth <= t.clientWidth,
            ),
          ),
          lang + " every treasure name stays in its tile",
        );
        await activeAction("go-menu", cp).click();
        await activeAction("go-mascots", cp).click();
        await fullChecks(
          cp,
          "#screen-mascots",
          '[data-action="mascots-back"]',
          lang + " mascots",
        );
        await split("#screen-mascots");
        check(
          (await cp.locator("#mascots-mascot").getAttribute("data-mascot")) ===
            "panda",
          "the panel shows the chosen mascot",
        );
        await cp.locator("#mascots-mascot").click();
        check(
          (await isActive("#screen-mascots", cp)) &&
            (await cp
              .locator("#mascots-mascot")
              .getAttribute("data-reaction")) !== "neutral",
          "petting it only changes its face",
        );
        await activeAction("mascots-back", cp).click();
        await activeAction("go-howto", cp).click();
        check(
          (await cp.locator("#howto-mascot").getAttribute("data-mascot")) ===
            "panda",
          "how to play shows the mascot",
        );
      }
      // Mode picker and end of round, also map and panel.
      const badgeIds = Object.keys(require("../i18n.js").BADGE_LABELS);
      const oldBadges = badgeIds.filter(
        (id) => !["coins100", "streak5", "combo_master"].includes(id),
      );
      // Answer the whole round, missing the first task so there is a review.
      const playRound = async () => {
        let missed = false;
        for (let i = 0; i < 80; i++) {
          if (!(await isActive("#screen-game", cp))) return;
          if (await cp.locator(".choice--continue").isVisible()) {
            await cp.locator(".choice--continue").click();
            continue;
          }
          const text = await cp.locator("#game-question").textContent();
          const numbers = (text.match(/\d+/g) || []).map(Number);
          const [x, y] = numbers;
          const answer = text.includes("÷")
            ? x / y
            : text.includes("×")
              ? x * y
              : text.includes("−")
                ? x - y
                : numbers.reduce((sum, n) => sum + n, 0);
          const choices = cp.locator("#choices .choice:not([disabled])");
          const values = (await choices.allTextContents()).map((v) =>
            parseInt(v, 10),
          );
          const index = values.findIndex((v) => (v === answer) === missed);
          if (index < 0) {
            await cp.waitForTimeout(200);
            continue;
          }
          missed = true;
          await choices.nth(index).click();
          await cp.waitForTimeout(900);
        }
      };
      for (const lang of ["es", "en"]) {
        await cp.evaluate(
          (code) => localStorage.setItem("ms_lang", JSON.stringify(code)),
          lang,
        );
        await seedProfiles(
          [
            {
              id: "p1",
              name: "Leo",
              settings: {
                mainMode: "mix",
                mascot: "panda",
                sound: false,
                quick: true,
                choices: true,
              },
              progress: { badges: oldBadges },
            },
          ],
          "p1",
          cp,
        );
        await cp.locator(".profile-btn").first().click();
        await activeAction("go-modes", cp).click();
        await fullChecks(
          cp,
          "#screen-modes",
          '[data-action="start-run"]',
          lang + " modes",
        );
        await split("#screen-modes");
        for (const [width, height] of fullSizes) {
          await cp.setViewportSize({ width, height });
          check(
            await cp.evaluate(() => {
              const m = document.querySelector("#screen-modes .split-map");
              return m.scrollHeight <= m.clientHeight + 1;
            }),
            "every mode island shows at " + width + "x" + height,
          );
        }
        await cp.setViewportSize({ width: 1280, height: 800 });
        const described = async () =>
          (await cp.locator("#mode-summary").textContent()) ===
          (await cp.locator(".mode-card.is-selected .mode-desc").textContent());
        check(await described(), "the panel describes the preselected mode");
        await cp.locator('.mode-card[data-mode="div"]').click();
        check(
          (await described()) &&
            (await cp
              .locator('.mode-card[data-mode="div"]')
              .getAttribute("aria-checked")) === "true",
          "the panel describes the chosen mode, the island stays a radio",
        );
        await cp.locator('.mode-card[data-mode="add"]').click();
        await activeAction("start-run", cp).click();
        await playRound();
        check(await isActive("#screen-summary", cp), "the round ends");
        check(
          (await cp.locator("#review-list li").count()) > 0 &&
            (await cp.locator("#badge-shelf .badge").count()) >
              oldBadges.length,
          "the summary shows the review and every badge",
        );
        check(
          await cp.evaluate(() => {
            const fresh = [
              ...document.querySelectorAll("#badge-shelf .badge"),
            ].map((b) => b.classList.contains("badge--new"));
            const count = fresh.filter(Boolean).length;
            return count > 0 && fresh.slice(0, count).every(Boolean);
          }),
          "the new badges come first, where they are seen",
        );
        await fullChecks(
          cp,
          "#screen-summary",
          '[data-action="play-again"]',
          lang + " summary",
        );
        for (const [width, height] of fullSizes) {
          await cp.setViewportSize({ width, height });
          const chest = await sizeOf(cp, "#chest");
          check(
            chest.y >= 0 && chest.y + chest.height <= height,
            "the chest is in view at " + width + "x" + height,
          );
        }
        await cp.setViewportSize({ width: 1280, height: 800 });
        check(
          (await sizeOf(cp, "#chest")).width >= 200,
          "a big chest on a big screen",
        );
        await cp.locator("#chest").press("Enter");
        check(
          await cp.locator("#treasure-reveal").isVisible(),
          "the chest still opens from the keyboard",
        );
        for (const [width, height] of fullSizes) {
          await cp.setViewportSize({ width, height });
          check(
            await cp.evaluate(() => {
              const map = document.querySelector("#screen-summary .split-map");
              const name = document.querySelector(".treasure-count");
              map.scrollTop = 0;
              return (
                name.getBoundingClientRect().bottom <=
                map.getBoundingClientRect().bottom + 1
              );
            }),
            "the opened treasure shows at " + width + "x" + height,
          );
        }
        await cp.setViewportSize({ width: 1280, height: 800 });
      }
      // Shop and table introduction, the two dialogs a child uses.
      // The card fits the width and the way out can be tapped without
      // scrolling.
      const dialogChecks = async (card, way, label) => {
        for (const [width, height] of [
          [800, 1280],
          [1024, 600],
        ]) {
          await cp.setViewportSize({ width, height });
          const box = await sizeOf(cp, card);
          const out = await sizeOf(cp, way);
          check(
            box.x >= 0 &&
              box.x + box.width <= width &&
              out.y >= 0 &&
              out.y + out.height <= height &&
              out.height >= 63.5 &&
              out.width >= 63.5,
            label + " usable at " + width + "x" + height,
          );
        }
        await cp.setViewportSize({ width: 1280, height: 800 });
      };
      await seedProfiles(
        [
          {
            id: "p1",
            name: "Ana",
            settings: { mainMode: "tables", sound: false },
            progress: { coins: 500 },
          },
        ],
        "p1",
        cp,
      );
      await cp.locator(".profile-btn").first().click();
      await activeAction("go-shop", cp).click();
      check(
        (await sizeOf(cp, ".shop-card")).width >= 800,
        "a wide shop on a big screen",
      );
      check(
        await cp.evaluate(() =>
          [...document.querySelectorAll(".cosmetic-card")].every(
            (c) => c.getBoundingClientRect().height >= 160,
          ),
        ),
        "big cosmetic cards",
      );
      await dialogChecks(".shop-card", ".shop-close", "shop");
      await cp.locator(".shop-close").click();
      await cp.locator("#screen-tables-home .char-card").first().click();
      check(
        (await sizeOf(cp, ".intro-character .char-svg")).height >= 300,
        "a big table character",
      );
      await dialogChecks(
        ".intro-card",
        '[data-action="intro-done"]',
        "table introduction",
      );
      // Four or six players still show at once on a tablet.
      for (const count of [4, 6]) {
        await seedProfiles(
          Array.from({ length: count }, (_, n) => ({
            id: "p" + (n + 1),
            name: count === 4 ? "Maximilianoarredon" + n + "x" : "Ana" + n,
            settings: { mainMode: "tables", sound: false },
          })),
          "p1",
          cp,
        );
        for (const [width, height] of fullSizes) {
          await cp.setViewportSize({ width, height });
          check(
            await cp.evaluate(
              (limit) =>
                [
                  ...document.querySelectorAll(
                    '.profile-btn, [data-action="open-parents"]',
                  ),
                ].every((e) => e.getBoundingClientRect().bottom <= limit),
              height + 0.5,
            ),
            count + " players all show at " + width + "x" + height,
          );
        }
        await cp.setViewportSize({ width: 1280, height: 800 });
      }
      await seedProfiles(
        [
          {
            id: "p1",
            name: "Ana",
            settings: { mainMode: "tables", sound: false },
          },
        ],
        "p1",
        cp,
      );
      await cp.locator(".profile-btn").first().click();
      for (const [width, height] of [
        [600, 960],
        [390, 844],
      ]) {
        await cp.setViewportSize({ width, height });
        for (let table = 1; table <= 10; table++) {
          await cp
            .locator(
              '#screen-tables-home .char-card[data-table="' + table + '"]',
            )
            .click();
          check(
            await cp.evaluate(() => {
              const card = document.querySelector(".intro-card");
              return card.scrollWidth <= card.clientWidth;
            }),
            "table " + table + " introduction fits at " + width,
          );
          await cp.locator('[data-action="intro-done"]').click();
        }
      }
      check(childErrors.length === 0, "child screens: " + childErrors.join());
      await childContext.close();
    }
    // Cosmetic shop in tables mode, map themes and "My treasures".
    const shopContext = await browser.newContext({
      viewport: { width: 390, height: 844 },
      reducedMotion: "reduce",
      hasTouch: true,
    });
    const shopPage = await shopContext.newPage();
    const shopErrors = [];
    shopPage.on("pageerror", (error) => shopErrors.push(error.message));
    await shopPage.goto(url);
    await shopPage.locator('#language-grid [data-lang="es"]').click();
    const realTreasures = require("../app.js").TREASURES;
    const tablesAna = (progress) => ({
      id: "p1",
      name: "Ana",
      settings: {
        mainMode: "tables",
        setbacks: false,
        tableStations: 10,
        sound: false,
        timer: false,
      },
      progress,
      tables: { presented: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] },
    });
    await seedProfiles(
      [
        tablesAna({
          coins: 200,
          // Already played today: no daily bonus to blur the coin counts.
          lastPlayed: require("../tables.js").localDateKey(new Date()),
        }),
      ],
      "p1",
      shopPage,
    );
    await pickProfile("Ana", shopPage);
    // "How to play" opens from the tables home too (H-20)
    await activeAction("go-howto", shopPage).click();
    check(
      (await isActive("#screen-howto", shopPage)) &&
        !(await shopPage.locator(".howto-list").isVisible()) &&
        (await shopPage.locator("#howto-title").isVisible()),
      "tables home opens the how-to without the other-games list",
    );
    await shopPage.locator('#screen-howto [data-action="go-menu"]').click();
    check(
      await isActive("#screen-tables-home", shopPage),
      "the how-to goes back to the tables home",
    );
    // A classic profile reads the generic text, not the tables journey.
    await setProfileSettings({ mainMode: "mix" }, shopPage);
    await activeAction("go-howto", shopPage).click();
    check(
      (await shopPage.locator(".howto-list").isVisible()) &&
        !(await shopPage.locator(".howto-body").textContent()).includes(
          "Ayuda",
        ) &&
        !(await shopPage.locator(".howto-body").textContent()).includes(
          "personaje",
        ),
      "a classic profile reads the generic how-to text",
    );
    await shopPage.locator('#screen-howto [data-action="go-menu"]').click();
    await setProfileSettings({ mainMode: "tables" }, shopPage);
    const cosmetic = (id) =>
      shopPage.locator('.cosmetic-card[data-cosmetic-id="' + id + '"]');
    await activeAction("go-shop", shopPage).click();
    check(
      !(await shopPage.locator("#shop-powerups").isVisible()) &&
        !(await shopPage.locator(".shop-h-pu").isVisible()) &&
        (await shopPage.locator(".shop-h-cosm").isVisible()) &&
        (await shopPage.locator("#shop-cosmetics .cosmetic-card").count()) ===
          6,
      "tables shop hides power-ups and sells cosmetics",
    );
    check(
      (await cosmetic("theme-ocean").getAttribute("data-owned")) === "false" &&
        (await cosmetic("theme-ocean").getAttribute("aria-label")).includes(
          "60",
        ),
      "cosmetic card labelled with name and price",
    );
    await cosmetic("theme-ocean").click();
    check(
      (await saved(shopPage)).coins === 140 &&
        (await saved(shopPage)).equipped.theme === "ocean" &&
        (await cosmetic("theme-ocean").getAttribute("data-equipped")) ===
          "true",
      "buy and equip ocean theme",
    );
    await shopPage.locator("#shop-overlay").screenshot({
      path: path.join(root, ".cache", "shop-tables.png"),
    });
    await shopPage.locator('[data-action="close-shop"]').click();
    await shopPage.locator('[data-action="start-tables"]').click();
    check(
      await shopPage
        .locator("#screen-game .map")
        .evaluate((el) => el.classList.contains("map--ocean")),
      "ocean theme on the map",
    );
    await shopPage.locator('[data-action="pause"]').click();
    await shopPage.locator('[data-action="quit"]').click();
    await activeAction("go-shop", shopPage).click();
    await cosmetic("theme-galaxy").click();
    check(
      (await saved(shopPage)).coins === 140 &&
        (await saved(shopPage)).equipped.theme === "ocean" &&
        (await cosmetic("theme-galaxy").getAttribute("data-owned")) === "false",
      "cannot buy without coins",
    );
    await shopPage.locator('[data-action="close-shop"]').click();
    // Accessories are retired: the coins come back, announced once.
    await seedProfiles(
      [
        tablesAna({
          coins: 20,
          cosmetics: ["acc-crown"],
          equipped: { accessory: "crown" },
          lastPlayed: require("../tables.js").localDateKey(new Date()),
        }),
      ],
      "p1",
      shopPage,
    );
    await pickProfile("Ana", shopPage);
    const notice = shopPage.locator('.toast[data-toast="refund"]');
    check(
      (await notice.getAttribute("data-amount")) === "120" &&
        (await notice.textContent()).includes("120"),
      "the refund is announced",
    );
    // Long enough for a child to read it, unlike the other notices.
    await shopPage.waitForTimeout(4000);
    check(
      (await notice.count()) === 1 &&
        !(await notice.getAttribute("class")).includes("is-out"),
      "the refund notice stays readable",
    );
    check(
      (await saved(shopPage)).coins === 140 &&
        (await saved(shopPage)).refundCoins === 0,
      "refunded and notice spent",
    );
    await shopPage.reload();
    await pickProfile("Ana", shopPage);
    check(
      (await shopPage.locator(".toast").count()) === 0 &&
        (await saved(shopPage)).coins === 140,
      "announced and refunded only once",
    );
    // Each button shows that profile's own mascot.
    await seedProfiles(
      ["panda", "cat", "owl", "fox"].map((mascot, i) => ({
        id: "p" + (i + 1),
        name: "Nombre muy largo " + (i + 1) + "xx",
        settings: { mascot },
      })),
      "p1",
      shopPage,
    );
    const pics = shopPage.locator("#profile-grid .profile-mascot");
    check(
      (
        await pics.evaluateAll((els) =>
          els.map(
            (e) => e.style.backgroundImage.match(/mascots\/(\w+)\.webp/)[1],
          ),
        )
      ).join() === "panda,cat,owl,fox",
      "who plays shows each profile's mascot",
    );
    check(
      (await pics.evaluateAll((els) =>
        els.every((e) => {
          const b = e.getBoundingClientRect();
          return b.width >= 64 && Math.abs(b.width - b.height) < 1;
        }),
      )) && (await noOverflow(shopPage)),
      "square mascots, no overflow at 390 px",
    );
    await openParents(shopPage);
    check(
      (await shopPage.locator("#parent-profiles .profile-mascot").count()) ===
        4,
      "parents list shows the mascots",
    );
    await shopPage.locator("#parent-profiles [data-edit-id]").first().click();
    check(
      (await shopPage.locator("#edit-avatars, .avatar-btn").count()) === 0,
      "the editor has no avatar row",
    );
    // The mascot is asked for once, on the first entry.
    const ask = (extra, progress) => [
      {
        id: "p1",
        name: "Ana",
        settings: {
          mascot: "panda",
          mascotChosen: false,
          mainMode: "tables",
          sound: false,
          ...extra,
        },
        progress,
      },
    ];
    const enter = () =>
      shopPage.locator("#profile-grid .profile-btn").first().click();
    await seedProfiles(ask(), "p1", shopPage);
    await enter();
    check(
      (await isActive("#screen-mascots", shopPage)) &&
        (await shopPage
          .locator('.mascot-card[data-mascot-id="panda"]')
          .getAttribute("aria-pressed")) === "true",
      "first entry asks for a mascot, current one marked",
    );
    await shopPage.reload();
    await enter();
    check(
      await isActive("#screen-mascots", shopPage),
      "asked again if it was never answered",
    );
    await shopPage.locator('.mascot-card[data-mascot-id="panda"]').click();
    check(
      await isActive("#screen-tables-home", shopPage),
      "tapping the marked one is enough",
    );
    await shopPage.reload();
    await enter();
    check(await isActive("#screen-tables-home", shopPage), "asked only once");
    await seedProfiles(ask({ mainMode: "mix" }), "p1", shopPage);
    await enter();
    await shopPage
      .locator('#screen-mascots [data-action="mascots-back"]')
      .click();
    check(
      (await isActive("#screen-menu", shopPage)) &&
        (await store(shopPage)).profiles[0].settings.mascotChosen === true,
      "back keeps the current mascot and does not ask again",
    );
    await seedProfiles(
      ask({}, { coins: 0, cosmetics: ["acc-hat"] }),
      "p1",
      shopPage,
    );
    await enter();
    const refundToast = shopPage.locator(
      '.toast[data-toast="refund"][data-amount="40"]',
    );
    check(
      (await refundToast.count()) === 0,
      "no refund notice over the mascot picker",
    );
    await shopPage.locator('.mascot-card[data-mascot-id="cat"]').click();
    check(
      (await refundToast.count()) === 1,
      "the refund notice follows the choice",
    );
    // One screenshot per map theme, to check legibility by eye.
    const allThemes = ["ocean", "forest", "sunset", "galaxy"];
    // "classic" is the plain day or night map, with no theme bought.
    for (const theme of ["classic", ...allThemes]) {
      await seedProfiles(
        [
          tablesAna({
            coins: 0,
            lastPlayed: require("../tables.js").localDateKey(new Date()),
            cosmetics: allThemes.map((name) => "theme-" + name),
            equipped: { theme },
          }),
        ],
        "p1",
        shopPage,
      );
      await pickProfile("Ana", shopPage);
      await shopPage.locator('[data-action="start-tables"]').click();
      const map = shopPage.locator("#screen-game .map");
      check(
        await map.evaluate(
          (el, name) =>
            name === "classic"
              ? !/map--/.test(el.className)
              : el.classList.contains("map--" + name),
          theme,
        ),
        theme + " theme applied",
      );
      // A few stations done, so trail and done stations show too.
      for (let i = 1; i <= 3; i++) {
        const nums = (await shopPage.locator("#game-question").textContent())
          .match(/\d+/g)
          .map(Number);
        await shopPage.keyboard.type(String(nums[0] * nums[1]));
        await shopPage.keyboard.press("Enter");
        await shopPage.waitForFunction(
          (n) =>
            Number(
              document
                .getElementById("map-progress")
                .getAttribute("data-station"),
            ) === n,
          i + 1,
        );
      }
      // Each map theme is a variant of the day and of the night tokens: a
      // flat sea under islands of the same family, and the numbers, the
      // trail and the marker stay readable on it (H-33).
      for (const scheme of ["light", "dark"]) {
        await shopPage.emulateMedia({ colorScheme: scheme });
        await shopPage.waitForFunction(
          (want) =>
            document.documentElement.getAttribute("data-theme") === want,
          scheme === "dark" ? "night" : "day",
        );
        const c = await map.evaluate((el) => {
          const rgb = (value) => value.match(/[\d.]+/g).map(Number);
          const lum = (value) => {
            const [r, g, b] = rgb(value)
              .slice(0, 3)
              .map((v) => v / 255)
              .map((v) =>
                v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4),
              );
            return 0.2126 * r + 0.7152 * g + 0.0722 * b;
          };
          const ratio = (a, b) => {
            const x = lum(a);
            const y = lum(b);
            return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
          };
          const css = (sel, prop) =>
            getComputedStyle(el.querySelector(sel)).getPropertyValue(prop);
          const sea = getComputedStyle(el).backgroundColor;
          const future = ".map-station.is-future:not(.is-chest)";
          return {
            sea,
            seaAlpha: rgb(sea)[3] === undefined ? 1 : rgb(sea)[3],
            gradient: /gradient/.test(getComputedStyle(el).backgroundImage)
              ? getComputedStyle(el).backgroundImage.includes("linear")
              : false,
            number: ratio(
              css(future + " .map-station-num", "fill"),
              css(future + " .map-station-dot", "fill"),
            ),
            current: ratio(
              css(".map-station.is-current .map-station-num", "fill"),
              css(".map-station.is-current .map-station-dot", "fill"),
            ),
            check: ratio(
              css(".map-station.is-done .map-station-check", "stroke"),
              css(".map-station.is-done .map-station-dot", "fill"),
            ),
            trail: ratio(css(".map-trail", "stroke"), sea),
            marker: Math.max(
              ratio(css(".map-marker-pin", "fill"), sea),
              ratio(css(".map-marker-pin", "stroke"), sea),
            ),
          };
        });
        const tag = theme + " (" + scheme + ")";
        check(
          c.seaAlpha === 1 && !c.gradient,
          tag + ": a flat sea colour from the tokens, " + c.sea,
        );
        check(c.number >= 4.5, tag + ": station numbers ≥ 4.5:1");
        check(c.current >= 4.5, tag + ": current station number ≥ 4.5:1");
        check(c.check >= 3, tag + ": done tick ≥ 3:1");
        check(c.trail >= 3, tag + ": trail ≥ 3:1 on the sea");
        check(c.marker >= 3, tag + ": marker ≥ 3:1 on the sea");
        await map.screenshot({
          path: path.join(
            root,
            ".cache",
            "theme-" +
              theme +
              "-" +
              (scheme === "dark" ? "night" : "day") +
              ".png",
          ),
        });
      }
      await shopPage.emulateMedia({ colorScheme: "light" });
      await shopPage.locator('[data-action="pause"]').click();
      await shopPage.locator('[data-action="quit"]').click();
    }
    // My treasures, from the tables home.
    await seedProfiles(
      [
        tablesAna({
          collection: [realTreasures[0].id, realTreasures[7].id, "gone"],
        }),
      ],
      "p1",
      shopPage,
    );
    await pickProfile("Ana", shopPage);
    await activeAction("go-treasures", shopPage).click();
    check(
      (await isActive("#screen-treasures", shopPage)) &&
        (await shopPage.locator("#treasure-grid .treasure-tile").count()) ===
          50 &&
        (await shopPage
          .locator("#treasure-grid .treasure-tile.is-locked")
          .count()) === 48 &&
        (await shopPage
          .locator("#treasure-total")
          .getAttribute("data-count")) === "2" &&
        (await shopPage.locator("#treasure-total").textContent()) ===
          "2 de 50 tesoros",
      "my treasures shows 2 of 50",
    );
    check(
      (await shopPage
        .locator("#treasure-grid .treasure-tile:not(.is-locked) svg")
        .count()) === 2 &&
        (await shopPage
          .locator("#treasure-grid .treasure-tile.is-locked")
          .first()
          .getAttribute("aria-label")) === "Tesoro por descubrir",
      "collected tiles show the treasure, locked ones are labelled",
    );
    check(await noOverflow(shopPage), "my treasures fits a 390 px screen");
    await shopPage.screenshot({
      path: path.join(root, ".cache", "treasures.png"),
      fullPage: true,
    });
    await activeAction("go-menu", shopPage).click();
    check(
      await isActive("#screen-tables-home", shopPage),
      "back from treasures goes home",
    );
    check(
      shopErrors.length === 0,
      "no browser errors (shop): " + shopErrors.join("; "),
    );
    await shopContext.close();
    // Daily bonus follows the local date (H-06): at 20:30 in Bogotá it is already
    // the next day in UTC, but today's bonus was given.
    {
      const bogota = await browser.newContext({
        viewport: { width: 390, height: 844 },
        timezoneId: "America/Bogota",
      });
      const bogotaPage = await bogota.newPage();
      await bogotaPage.clock.install({
        time: new Date("2026-10-27T01:30:00Z"),
      });
      await bogotaPage.goto(url);
      await bogotaPage.locator('#language-grid [data-lang="es"]').click();
      await seedProfiles(
        [
          {
            id: "p1",
            name: "Ana",
            settings: { mainMode: "tables", sound: false, timer: false },
            progress: { coins: 10, lastPlayed: "2026-10-26" },
            tables: { presented: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] },
          },
        ],
        "p1",
        bogotaPage,
      );
      await pickProfile("Ana", bogotaPage);
      await bogotaPage.locator('[data-action="start-tables"]').click();
      check(
        (await saved(bogotaPage)).coins === 10,
        "no second daily bonus on the same local day in UTC-5",
      );
      await bogota.close();
    }
    {
      // Full-screen map: milestones, position marker and rebuild on rotation.
      const mapContext = await browser.newContext({
        viewport: { width: 1280, height: 800 },
        reducedMotion: "reduce",
        hasTouch: true,
      });
      const mp = await mapContext.newPage();
      const mapErrors = [];
      mp.on("pageerror", (error) => mapErrors.push(error.message));
      await mp.goto(url);
      await mp.locator('#language-grid [data-lang="es"]').click();
      const sizes = [
        { width: 1280, height: 800 },
        { width: 800, height: 1280 },
        { width: 1024, height: 600 },
        { width: 600, height: 960 },
        { width: 768, height: 1024 },
        { width: 390, height: 844 },
      ];
      const mapState = () =>
        mp.evaluate(() => {
          const box = (el) => {
            const b = el.getBoundingClientRect();
            return {
              l: b.left,
              t: b.top,
              r: b.right,
              b: b.bottom,
              cx: (b.left + b.right) / 2,
              cy: (b.top + b.bottom) / 2,
            };
          };
          const svg = document.getElementById("map-svg");
          const stations = [
            ...document.querySelectorAll("#map-stations .map-station"),
          ];
          const marker = document.querySelector("#map-marker .map-marker-pin");
          const trail = document.getElementById("map-trail");
          const len = trail.getTotalLength();
          const progress = document.getElementById("map-progress");
          const ctm = svg.getScreenCTM();
          const tipAt = trail.getPointAtLength(
            len - parseFloat(trail.style.strokeDashoffset),
          );
          return {
            tip: {
              x: ctm.a * tipAt.x + ctm.c * tipAt.y + ctm.e,
              y: ctm.b * tipAt.x + ctm.d * tipAt.y + ctm.f,
            },
            map: box(svg),
            vw: window.innerWidth,
            vh: window.innerHeight,
            viewBox: svg.getAttribute("viewBox"),
            count: stations.length,
            currents: stations
              .map((s, i) => (s.classList.contains("is-current") ? i : -1))
              .filter((i) => i >= 0),
            chest:
              stations.length > 0 &&
              stations[stations.length - 1].classList.contains("is-chest"),
            stations: stations.map((s) =>
              box(s.querySelector(".map-station-dot")),
            ),
            marker: marker ? box(marker) : null,
            trail: (len - parseFloat(trail.style.strokeDashoffset)) / len,
            walker: !!document.getElementById("map-walker"),
            fx: !!document.getElementById("map-stations-fx"),
            emoji: /\u{1F9D2}|\u{1F6A9}|\u{1F3C1}|\u{1F3DD}/u.test(
              document.getElementById("screen-game").innerHTML,
            ),
            station: Number(progress.getAttribute("data-station")),
            total: Number(progress.getAttribute("data-total")),
          };
        });
      const checkMap = async (label, total) => {
        const s = await mapState();
        const index = s.station - 1;
        const stops = await mp.evaluate(
          (n) => GameLogic.journeyStops(n),
          total,
        );
        const want = await mp.evaluate(
          ([i, n]) => GameLogic.journeyStopFor(i, n),
          [index, total],
        );
        const inMap = (b) =>
          b.l >= s.map.l - 1 &&
          b.r <= s.map.r + 1 &&
          b.t >= s.map.t - 1 &&
          b.b <= s.map.b + 1;
        check(s.total === total, label + ": real total in #map-progress");
        check(
          s.map.l >= -1 &&
            s.map.t >= -1 &&
            s.map.r <= s.vw + 1 &&
            s.map.b <= s.vh + 1,
          label + ": map inside the window",
        );
        check(s.count === stops, label + ": " + stops + " milestones");
        check(s.chest, label + ": the last milestone is the chest");
        check(
          s.currents.length === 1 && s.currents[0] === want,
          label + ": current milestone is journeyStopFor(" + index + ")",
        );
        check(
          s.stations.every(inMap),
          label + ": every milestone inside the map",
        );
        const st = s.stations[want];
        // The pin stands just over the trail tip: same x, its point a stop's
        // radius above, so the number there stays readable (H-51).
        check(
          s.marker &&
            inMap(s.marker) &&
            Math.abs(s.marker.cx - s.tip.x) <= 2 &&
            s.marker.b <= s.tip.y + 1 &&
            s.marker.b >= s.tip.y - 40,
          label + ": marker hangs from the trail tip",
        );
        if (total <= stops) {
          check(
            Math.abs(s.tip.x - st.cx) <= 2 && Math.abs(s.tip.y - st.cy) <= 2,
            label + ": every station is a stop, the tip is on the current one",
          );
        }
        // The trail ends where the pin is: the journey fraction (H-48).
        const frac = await mp.evaluate(
          ([i, n]) => GameLogic.journeyFraction(i, n),
          [index, total],
        );
        check(
          Math.abs(s.trail - frac) < 0.005,
          label + ": trail filled to journeyFraction",
        );
        check(
          !s.walker && !s.fx && !s.emoji,
          label + ": no walker, flags or island emoji",
        );
        return s;
      };
      const answerOf = (text) => {
        const n = text.match(/\d+/g).map(Number);
        if (text.includes("÷")) return n[0] / n[1];
        if (text.includes("×")) return n[0] * n[1];
        if (text.includes("−")) return n[0] - n[1];
        return n.reduce((sum, x) => sum + x, 0);
      };
      const stationNow = () =>
        mp.locator("#map-progress").getAttribute("data-station").then(Number);
      const answerRight = async (tables) => {
        const before = await stationNow();
        const answer = answerOf(
          await mp.locator("#game-question").textContent(),
        );
        if (tables) {
          await mp.keyboard.type(String(answer));
          await mp.keyboard.press("Enter");
        } else {
          await mp
            .locator("#choices .choice")
            .filter({ hasText: new RegExp("^" + answer + "$") })
            .tap();
        }
        await mp.waitForFunction(
          (n) =>
            Number(
              document
                .getElementById("map-progress")
                .getAttribute("data-station"),
            ) === n,
          before + 1,
        );
        // Wait for the next question to be on screen.
        await mp.waitForFunction(() =>
          /\d/.test(document.getElementById("game-question").textContent),
        );
      };
      // setViewportSize resolves before the orientation change event rebuilds
      // the map, so wait for the viewBox of the new orientation.
      const resizeMap = async (size) => {
        await mp.setViewportSize(size);
        const want = size.width > size.height ? "0 0 820 800" : "0 0 800 560";
        await mp.waitForFunction(
          (v) =>
            document.getElementById("map-svg").getAttribute("viewBox") === v,
          want,
        );
      };
      const allPresented = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
      for (const kind of ["classic", "tables"]) {
        await seedProfiles(
          [
            {
              id: "p1",
              name: "Ana",
              settings:
                kind === "tables"
                  ? {
                      mainMode: "tables",
                      tableStations: 15,
                      setbacks: false,
                      sound: false,
                      timer: false,
                    }
                  : {
                      mainMode: "mix",
                      quick: false,
                      sound: false,
                      timer: false,
                    },
              tables: { presented: allPresented },
            },
          ],
          "p1",
          mp,
        );
        await mp.setViewportSize(sizes[0]);
        await pickProfile("Ana", mp);
        if (kind === "tables") {
          await mp.locator('[data-action="start-tables"]').click();
        } else {
          await activeAction("go-modes", mp).click();
          await mp.locator('[data-mode="mix"]').click();
          await mp.locator('[data-diff="adaptive"]').click();
          await mp.locator('#screen-modes [data-action="start-run"]').click();
        }
        const total = kind === "tables" ? 15 : 25;
        for (const size of sizes) {
          await resizeMap(size);
          await checkMap(kind + " " + size.width + "x" + size.height, total);
        }
        // Two right answers (classic: three, so the marker moves a milestone).
        const rights = kind === "tables" ? 2 : 3;
        for (let i = 0; i < rights; i++) await answerRight(kind === "tables");
        const moved = await checkMap(kind + " after right answers", total);
        check(
          moved.currents[0] >= 1,
          kind + ": the marker left the first milestone",
        );
        // Rotating rebuilds the map for the new orientation, same round.
        await resizeMap(sizes[0]);
        check(
          (await checkMap(kind + " rotated to landscape", total)).viewBox ===
            "0 0 820 800",
          kind + ": landscape map",
        );
        await resizeMap(sizes[1]);
        check(
          (await checkMap(kind + " rotated to portrait", total)).viewBox ===
            "0 0 800 560",
          kind + ": portrait map",
        );
        check(
          (await stationNow()) === rights + 1,
          kind + ": rotation keeps the round",
        );
        await mp.locator('[data-action="pause"]').click();
        await mp.locator('[data-action="quit"]').click();
      }
      {
        // The pin and the trail advance with EVERY correct answer, to the
        // same point of the path (H-48), in any orientation.
        const pinState = () =>
          mp.evaluate(() => {
            const svg = document.getElementById("map-svg");
            const trail = document.getElementById("map-trail");
            const path = document.getElementById("map-path");
            const marker = document.getElementById("map-marker");
            const len = trail.getTotalLength();
            const frac = (len - parseFloat(trail.style.strokeDashoffset)) / len;
            const p = path.getPointAtLength(frac * len);
            const m = new DOMMatrix(getComputedStyle(marker).transform);
            const scale = svg.getScreenCTM().a;
            const stations = [
              ...document.querySelectorAll("#map-stations .map-station"),
            ];
            return {
              frac: frac,
              gap: Math.hypot(m.e - p.x, m.f - p.y) * scale,
              x: m.e,
              y: m.f,
              current: stations.findIndex((s) =>
                s.classList.contains("is-current"),
              ),
              stops: stations.length,
              station: Number(
                document
                  .getElementById("map-progress")
                  .getAttribute("data-station"),
              ),
            };
          });
        const answerWrong = async () => {
          const answer = answerOf(
            await mp.locator("#game-question").textContent(),
          );
          await mp
            .locator("#choices .choice")
            .filter({ hasNotText: new RegExp("^" + answer + "$") })
            .first()
            .tap();
          await mp.waitForFunction(() =>
            document.querySelector("#choices .choice.is-reveal"),
          );
        };
        await seedProfiles(
          [
            {
              id: "p1",
              name: "Ana",
              settings: {
                mainMode: "mix",
                quick: false,
                sound: false,
                timer: false,
                setbacks: true,
                choices: true,
              },
            },
          ],
          "p1",
          mp,
        );
        await mp.setViewportSize(sizes[0]);
        await pickProfile("Ana", mp);
        await activeAction("go-modes", mp).click();
        await mp.locator('[data-mode="mix"]').click();
        await mp.locator('[data-diff="adaptive"]').click();
        await mp.locator('#screen-modes [data-action="start-run"]').click();
        await resizeMap(sizes[0]);
        let last = await pinState();
        check(
          Math.abs(last.frac) < 1e-4 && last.current === 0,
          "25 stations: starts at 0, first stop",
        );
        let missed = false;
        for (let i = 1; i <= 24; i++) {
          if (i === 12) await resizeMap(sizes[1]);
          if (i === 18) await resizeMap(sizes[0]);
          if (i === 7 && !missed) {
            missed = true;
            // A wrong answer takes the pin back along the path.
            const before = await pinState();
            await answerWrong();
            const back = await pinState();
            check(
              back.frac < before.frac - 0.1 && back.gap < 1,
              "going back on a miss moves the pin and trail back together",
            );
            await mp.locator("#choices .choice--continue").tap();
            await mp.waitForFunction(
              (n) =>
                Number(
                  document
                    .getElementById("map-progress")
                    .getAttribute("data-station"),
                ) === n &&
                !document.querySelector("#choices .choice--continue"),
              back.station + 1,
            );
            last = await pinState();
            i = last.station - 1;
            continue;
          }
          await answerRight(false);
          const s = await pinState();
          check(
            s.frac > last.frac && s.gap < 1,
            "25 stations: answer " + i + " moves the pin and trail together",
          );
          check(
            s.current === Math.floor(s.frac * (s.stops - 1) + 1e-4),
            "25 stations: stop " + s.current + " lit at " + s.frac.toFixed(3),
          );
          check(
            (s.current === s.stops - 1) === (i === 24),
            "25 stations: the chest is reached only at the end",
          );
          last = s;
        }
        check(
          last.frac > 0.9999,
          "25 stations: the trail ends full at the end",
        );
        await mp.locator('[data-action="pause"]').click();
        await mp.locator('[data-action="quit"]').click();
        // 10 stations: every station is a stop, the pin lands on each.
        await seedProfiles(
          [
            {
              id: "p1",
              name: "Ana",
              settings: {
                mainMode: "tables",
                tableStations: 10,
                setbacks: false,
                sound: false,
                timer: false,
              },
              tables: { presented: allPresented },
            },
          ],
          "p1",
          mp,
        );
        await pickProfile("Ana", mp);
        await mp.locator('[data-action="start-tables"]').click();
        await resizeMap(sizes[1]);
        for (let i = 1; i <= 9; i++) {
          await answerRight(true);
          const s = await pinState();
          const c = await checkMap("10 stations answer " + i, 10);
          check(
            s.gap < 1 && s.current === i && c.currents[0] === i,
            "10 stations: the pin lands on stop " + i,
          );
        }
        await mp.locator('[data-action="pause"]').click();
        await mp.locator('[data-action="quit"]').click();
      }
      check(
        mapErrors.length === 0,
        "no browser errors (map): " + mapErrors.join("; "),
      );
      await mapContext.close();
    }
    {
      // Rotating the tablet redraws the map at the current progress: the
      // trail and the marker do not replay from the start (H-44). Motion on,
      // so the transitions are real.
      const rotContext = await browser.newContext({
        viewport: { width: 1280, height: 800 },
        hasTouch: true,
      });
      const rp = await rotContext.newPage();
      const rotErrors = [];
      rp.on("pageerror", (error) => rotErrors.push(error.message));
      await rp.goto(url);
      await rp.locator('#language-grid [data-lang="es"]').click();
      await seedProfiles(
        [
          {
            id: "p1",
            name: "Ana",
            settings: {
              mainMode: "tables",
              tableStations: 10,
              setbacks: false,
              sound: false,
              timer: false,
            },
            tables: { presented: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] },
          },
        ],
        "p1",
        rp,
      );
      await pickProfile("Ana", rp);
      await rp.locator('[data-action="start-tables"]').click();
      for (let i = 1; i <= 3; i++) {
        const nums = (await rp.locator("#game-question").textContent())
          .match(/\d+/g)
          .map(Number);
        await rp.keyboard.type(String(nums[0] * nums[1]));
        await rp.keyboard.press("Enter");
        await rp.waitForFunction(
          (n) =>
            Number(
              document
                .getElementById("map-progress")
                .getAttribute("data-station"),
            ) === n,
          i + 1,
        );
      }
      await rp.waitForTimeout(800);
      // H-45: the endless map animations stop behind a dialog.
      const loops = () =>
        rp.evaluate(() =>
          [".map-marker-bob", ".map-station.is-current .map-station-pulse"]
            .map((sel) => {
              const list = document.querySelector(sel).getAnimations();
              return list.map((a) => a.playState).join("+");
            })
            .join(","),
        );
      check((await loops()) === "running,running", "map loops run in play");
      await rp.locator('[data-action="pause"]').click();
      check((await loops()) === "paused,paused", "map loops pause in a dialog");
      await rp.locator('[data-action="resume"]').click();
      check((await loops()) === "running,running", "map loops resume");
      for (const size of [
        { width: 800, height: 1280 },
        { width: 1280, height: 800 },
      ]) {
        await rp.setViewportSize(size);
        await rp.waitForFunction(
          (v) =>
            document.getElementById("map-svg").getAttribute("viewBox") === v,
          size.width > size.height ? "0 0 820 800" : "0 0 800 560",
        );
        const r = await rp.evaluate(() => {
          const trail = document.getElementById("map-trail");
          const marker = document.getElementById("map-marker");
          const moving = (el) =>
            el
              .getAnimations()
              .filter(
                (a) => a instanceof CSSTransition && a.playState !== "finished",
              ).length;
          const len = trail.getTotalLength();
          return {
            moving: moving(trail) + moving(marker),
            filled:
              (len - parseFloat(getComputedStyle(trail).strokeDashoffset)) /
              len,
            duration: getComputedStyle(trail).transitionDuration,
          };
        });
        const label = "rotation to " + size.width + "x" + size.height;
        check(r.moving === 0, label + ": the trail and marker do not replay");
        check(
          Math.abs(r.filled - 3 / 9) < 0.01,
          label + ": the trail is drawn at the current milestone",
        );
        check(
          r.duration === "0.6s",
          label + ": the trail still animates the next step",
        );
      }
      check(
        rotErrors.length === 0,
        "no browser errors (rotation): " + rotErrors.join("; "),
      );
      await rotContext.close();
    }
    {
      // Question panel: bar, sheet, mascot and answer area over the map, the
      // same for classic and tables rounds, at the tablet sizes and a phone.
      const qpContext = await browser.newContext({
        viewport: { width: 1280, height: 800 },
        reducedMotion: "reduce",
        hasTouch: true,
      });
      const qp = await qpContext.newPage();
      const qpErrors = [];
      qp.on("pageerror", (error) => qpErrors.push(error.message));
      await qp.clock.install();
      await qp.goto(url);
      await qp.locator('#language-grid [data-lang="es"]').click();
      const sizes = [
        { width: 1280, height: 800 },
        { width: 800, height: 1280 },
        { width: 1024, height: 600 },
        { width: 600, height: 960 },
        { width: 768, height: 1024 },
        { width: 390, height: 844 },
      ];
      const panelState = () =>
        qp.evaluate(() => {
          const box = (el) => {
            const b = el.getBoundingClientRect();
            return { l: b.left, t: b.top, r: b.right, b: b.bottom };
          };
          const shown = (el) =>
            !!el &&
            el.getClientRects().length > 0 &&
            getComputedStyle(el).visibility !== "hidden";
          const sheet = document.querySelector("#screen-game .sheet");
          const parts = [
            "#game-question",
            "#feedback",
            ".hint-slot",
            "#answer-display",
            "#numpad",
            '#screen-game [data-action="check"]',
            "#choices",
            "#powerups",
          ]
            .map((sel) => [sel, document.querySelector(sel)])
            .filter(([, el]) => shown(el))
            .map(([sel, el]) => [sel, box(el)]);
          const visible = (sel) =>
            [...document.querySelectorAll(sel)].filter(shown).map(box);
          const bubble = document.getElementById("mascot-bubble");
          const hint = document.getElementById("hint");
          const screen = document.getElementById("screen-game");
          return {
            entry: screen.getAttribute("data-entry"),
            timed: screen.hasAttribute("data-timed"),
            mapContent: [
              ...document.querySelectorAll(
                "#map-stations .map-station-dot, #map-marker .map-marker-pin",
              ),
            ].map(box),
            barParts: visible(
              "#screen-game .game-pause, #screen-game .game-label," +
                " #screen-game .game-time > *, #screen-game .game-stats > *",
            ),
            hintClip: shown(hint) ? hint.scrollHeight - hint.clientHeight : 0,
            vw: window.innerWidth,
            vh: window.innerHeight,
            docW: document.documentElement.scrollWidth,
            docH: document.documentElement.scrollHeight,
            sheet: sheet ? box(sheet) : null,
            clipped: sheet ? sheet.scrollHeight - sheet.clientHeight : 0,
            map: box(document.getElementById("map-svg")),
            bar: box(document.querySelector("#screen-game .game-bar")),
            mascot: box(document.getElementById("mascot")),
            bubble: shown(bubble) && bubble.textContent ? box(bubble) : null,
            parts,
            choices: visible("#choices .choice"),
            keys: visible("#numpad .key"),
            checkBtn: visible('#screen-game [data-action="check"]'),
            powerups: shown(document.getElementById("powerups")),
            streak: shown(document.getElementById("game-streak-chip")),
            hint: shown(document.getElementById("hint")),
          };
        });
      const overlap = (a, b) =>
        Math.max(0, Math.min(a.r, b.r) - Math.max(a.l, b.l)) *
        Math.max(0, Math.min(a.b, b.b) - Math.max(a.t, b.t));
      const inside = (a, b) =>
        a.l >= b.l - 1 && a.r <= b.r + 1 && a.t >= b.t - 1 && a.b <= b.b + 1;
      const checkPanel = async (label, kind) => {
        const s = await panelState();
        const win = { l: 0, t: 0, r: s.vw, b: s.vh };
        check(
          s.docW <= s.vw && s.docH <= s.vh,
          label + ": the document does not scroll",
        );
        check(!!s.sheet && inside(s.sheet, win), label + ": sheet in window");
        check(overlap(s.map, s.sheet) <= 1, label + ": map and sheet apart");
        check(overlap(s.bar, s.sheet) <= 1, label + ": bar and sheet apart");
        check(s.clipped <= 1, label + ": nothing clipped inside the sheet");
        for (const [sel, b] of s.parts)
          check(
            inside(b, s.sheet) && inside(b, win),
            label + ": " + sel + " inside the sheet",
          );
        check(inside(s.mascot, win), label + ": mascot in window");
        check(!s.bubble || inside(s.bubble, win), label + ": bubble in window");
        check(s.hintClip <= 1, label + ": nothing clipped inside the hint");
        // The bar: every pill, the label and the time row in the window,
        // apart from each other and from the mascot and its bubble.
        for (let i = 0; i < s.barParts.length; i++) {
          const a = s.barParts[i];
          check(inside(a, win), label + ": bar part " + i + " in window");
          check(
            overlap(a, s.mascot) <= 1 &&
              (!s.bubble || overlap(a, s.bubble) <= 1),
            label + ": bar part " + i + " clear of the mascot",
          );
          for (let j = i + 1; j < s.barParts.length; j++)
            check(
              overlap(a, s.barParts[j]) <= 1,
              label + ": bar parts " + i + " and " + j + " apart",
            );
        }
        for (const c of s.choices)
          check(c.b - c.t >= 64, label + ": answer buttons ≥ 64 px high");
        for (let i = 0; i < s.choices.length; i++)
          for (let j = i + 1; j < s.choices.length; j++) {
            const a = s.choices[i];
            const b = s.choices[j];
            const gapX = Math.max(b.l - a.r, a.l - b.r);
            const gapY = Math.max(b.t - a.b, a.t - b.b);
            check(
              Math.max(gapX, gapY) >= 12 - 0.5,
              label + ": answer buttons ≥ 12 px apart",
            );
          }
        for (const k of s.keys)
          check(
            k.r - k.l >= 48 && k.b - k.t >= 48,
            label + ": keys ≥ 48 × 48 px",
          );
        // The rows of the pad can overflow its own box: every key in the
        // sheet, apart from the others and clear of Check: above it when wide,
        // beside it when upright (H-36, H-46).
        for (let i = 0; i < s.keys.length; i++) {
          const k = s.keys[i];
          check(inside(k, s.sheet), label + ": key " + i + " inside the sheet");
          for (const c of s.checkBtn)
            check(
              overlap(k, c) <= 1 && (k.b <= c.t + 1 || k.r <= c.l + 1),
              label + ": key " + i + " clear of Check",
            );
          for (let j = i + 1; j < s.keys.length; j++)
            check(
              overlap(k, s.keys[j]) <= 1,
              label + ": keys " + i + " and " + j + " apart",
            );
        }
        // The bar never covers a milestone, the chest or the marker (H-36).
        for (const m of s.mapContent)
          for (const b of s.barParts)
            check(
              overlap(m, b) <= 1,
              label + ": the bar is clear of the map's milestones and marker",
            );
        // Portrait: the map keeps a fair share of the height (H-36). On a
        // tablet ~38 % with answer buttons (a timed bar takes a little of
        // it); the number pad (48 px keys) and Check need more room, so a
        // typed round keeps about 31 % (28 % timed), up from 24 % before.
        // A phone (secondary) keeps less: [buttons, timed, typed, typed timed].
        if (s.vw < s.vh) {
          const ratio = (s.map.b - s.map.t) / s.vh;
          const floors =
            s.vw >= 600 ? [0.38, 0.37, 0.3, 0.27] : [0.37, 0.33, 0.24, 0.2];
          const want =
            floors[(s.entry === "typed" ? 2 : 0) + (s.timed ? 1 : 0)];
          check(
            ratio >= want,
            label + ": map " + ratio.toFixed(3) + " of the height ≥ " + want,
          );
        }
        for (const c of s.checkBtn)
          check(c.b - c.t >= 56, label + ": Check ≥ 56 px high");
        if (kind === "tables")
          check(
            !s.powerups && !s.streak,
            label + ": no power-ups or streak in tables",
          );
        else {
          // Upright and short, after a miss, "Next" takes their room (H-59).
          const yields = label.includes("wrong") && s.vw < s.vh && s.vh <= 1100;
          check(
            s.powerups !== yields,
            label + ": power-ups shown in classic, or gone for Next",
          );
        }
        return s;
      };
      const answerOf = (text) => {
        const n = text.match(/\d+/g).map(Number);
        if (text.includes("÷")) return n[0] / n[1];
        if (text.includes("×")) return n[0] * n[1];
        if (text.includes("−")) return n[0] - n[1];
        return n.reduce((sum, x) => sum + x, 0);
      };
      const startClassic = async (settings, diff) => {
        await seedProfiles(
          [
            {
              id: "p1",
              name: "Ana",
              settings: {
                mainMode: "mix",
                sound: false,
                timer: false,
                ...settings,
              },
            },
          ],
          "p1",
          qp,
        );
        await qp.setViewportSize(sizes[0]);
        await pickProfile("Ana", qp);
        await activeAction("go-modes", qp).click();
        await qp.locator('[data-mode="mix"]').click();
        await qp.locator('[data-diff="' + diff + '"]').click();
        await qp.locator('#screen-modes [data-action="start-run"]').click();
        await qp.locator("#game-question").waitFor();
      };
      const allSizes = async (label, kind, extra = []) => {
        for (const size of [...sizes, ...extra]) {
          await qp.setViewportSize(size);
          await checkPanel(label + " " + size.width + "x" + size.height, kind);
        }
      };
      const quitRound = async () => {
        await qp.locator('[data-action="pause"]').click();
        await qp.locator('[data-action="quit"]').click();
      };
      // 1) Classic, hard: six answer buttons, then a wrong one adds the
      // worked solution and the continue button.
      await startClassic({ choices: true }, "hard");
      check(
        (await qp.locator("#choices .choice").count()) === 6,
        "hard classic round shows six answers",
      );
      await allSizes("classic 6 answers", "classic");
      const right = answerOf(await qp.locator("#game-question").textContent());
      await qp
        .locator("#choices .choice")
        .filter({ hasNotText: new RegExp("^" + right + "$") })
        .first()
        .tap();
      await qp.locator(".choice--continue").waitFor();
      await allSizes("classic wrong answer", "classic");
      await quitRound();
      // 2) Classic, typed: the number pad and Check, then a wrong entry.
      await startClassic({ choices: false }, "adaptive");
      await allSizes("classic typed", "classic");
      await qp.keyboard.type(
        String(answerOf(await qp.locator("#game-question").textContent()) + 1),
      );
      await qp.keyboard.press("Enter");
      await qp.locator(".choice--continue").waitFor();
      await allSizes("classic typed wrong", "classic");
      await quitRound();
      // 2b) Classic, timed: the label, the Blitz tag, the seconds and the
      // ring join the bar (clock paused, so the time does not run out).
      await qp.clock.pauseAt((await qp.evaluate(() => Date.now())) + 1000);
      await startClassic({ choices: true, timer: true }, "adaptive");
      check(
        (await qp.locator("#time-bar").isVisible()) &&
          (await qp.locator("#game-timer-chip").isVisible()) &&
          (await qp.locator("#blitz-tag").isVisible()),
        "timed classic round shows the timer and the Blitz tag",
      );
      await allSizes("classic timed", "classic");
      await quitRound();
      // 3) Tables, worst-case hint (10 × 10): the question and the number pad
      // keep their place when the hint and then the answer appear.
      const facts = {};
      for (let a = 1; a <= 10; a++)
        for (let b = a; b <= 10; b++)
          facts[a + "-" + b] = {
            state: "mastered",
            seen: 5,
            fast: 3,
            lastSeen: "2026-01-01",
            reviewStep: 3,
            nextReview: "2999-01-01",
          };
      facts["10-10"] = { state: "practicing", seen: 1, lastSeen: "2026-01-01" };
      await seedProfiles(
        [
          {
            id: "p1",
            name: "Ana",
            settings: {
              mainMode: "tables",
              setbacks: false,
              tableStations: 10,
              sound: false,
              timer: false,
            },
            tables: {
              facts,
              presented: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
            },
          },
        ],
        "p1",
        qp,
      );
      await qp.setViewportSize(sizes[0]);
      await pickProfile("Ana", qp);
      await qp.clock.pauseAt((await qp.evaluate(() => Date.now())) + 1000);
      await qp.locator('[data-action="start-tables"]').click();
      const question = () => qp.locator("#game-question").textContent();
      for (let i = 0; i < 10 && answerOf(await question()) !== 100; i++) {
        await qp.keyboard.type(String(answerOf(await question())));
        await qp.keyboard.press("Enter");
        await qp.clock.runFor(800);
      }
      check(answerOf(await question()) === 100, "panel: 10 × 10 reached");
      const anchors = () =>
        qp.evaluate(() =>
          ["#game-question", "#numpad", "#answer-display"]
            .map((sel) => {
              const b = document.querySelector(sel).getBoundingClientRect();
              return [b.left, b.top, b.width, b.height]
                .map(Math.round)
                .join(",");
            })
            .join(" "),
        );
      const askAnchors = {};
      const tablesStage = async (stage) => {
        for (const size of sizes) {
          const name = size.width + "x" + size.height;
          await qp.setViewportSize(size);
          const s = await checkPanel("tables " + stage + " " + name, "tables");
          check(
            s.hint === (stage !== "ask"),
            "tables " + stage + " " + name + ": hint shown only after asking",
          );
          if (stage === "ask") askAnchors[name] = await anchors();
          else
            check(
              (await anchors()) === askAnchors[name],
              "tables " + stage + " " + name + ": question and keys stay put",
            );
        }
      };
      await tablesStage("ask");
      await qp.locator('[data-action="tables-help"]').click();
      check(
        (await qp.locator("#hint .block").count()) === 100,
        "panel: 10 × 10 hint blocks",
      );
      await tablesStage("hint");
      await qp.clock.runFor(10000);
      check(
        (await qp.locator("#hint").getAttribute("data-stage")) === "answer",
        "panel: answer stage reached",
      );
      await tablesStage("answer");
      await quitRound();
      // 4) Tables, the longest hint text (4 × 8: "El doble del doble...")
      // at the answer stage, also on a phone, with the timer on.
      delete facts["10-10"];
      facts["4-8"] = { state: "practicing", seen: 1, lastSeen: "2026-01-01" };
      await seedProfiles(
        [
          {
            id: "p1",
            name: "Ana",
            settings: {
              mainMode: "tables",
              setbacks: false,
              tableStations: 10,
              sound: false,
              timer: true,
            },
            tables: { facts, presented: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] },
          },
        ],
        "p1",
        qp,
      );
      await qp.setViewportSize(sizes[0]);
      await pickProfile("Ana", qp);
      await qp.clock.pauseAt((await qp.evaluate(() => Date.now())) + 1000);
      await qp.locator('[data-action="start-tables"]').click();
      for (let i = 0; i < 10 && answerOf(await question()) !== 32; i++) {
        await qp.keyboard.type(String(answerOf(await question())));
        await qp.keyboard.press("Enter");
        await qp.clock.runFor(800);
      }
      check(answerOf(await question()) === 32, "panel: 4 × 8 reached");
      await allSizes("tables timed ask", "tables");
      await qp.locator('[data-action="tables-help"]').click();
      await qp.clock.runFor(10000);
      check(
        (await qp.locator("#hint").getAttribute("data-stage")) === "answer",
        "panel: 4 × 8 answer stage reached",
      );
      await allSizes("tables long hint", "tables");
      await quitRound();
      check(
        qpErrors.length === 0,
        "no browser errors (panel): " + qpErrors.join("; "),
      );
      await qpContext.close();
    }
    {
      // Power-ups: 64 px buttons with their own icon, empty ones disabled, and
      // a one-time tip that floats over the tray and is remembered.
      const puContext = await browser.newContext({
        viewport: { width: 1280, height: 800 },
        hasTouch: true,
      });
      const pp = await puContext.newPage();
      const puErrors = [];
      pp.on("pageerror", (error) => puErrors.push(error.message));
      await pp.clock.install();
      await pp.goto(url);
      await pp.locator('#language-grid [data-lang="es"]').click();
      const startPu = async (progress, settings = {}) => {
        await seedProfiles(
          [
            {
              id: "p1",
              name: "Ana",
              settings: {
                mainMode: "mix",
                sound: false,
                timer: false,
                choices: true,
                ...settings,
              },
              progress,
            },
          ],
          "p1",
          pp,
        );
        await pickProfile("Ana", pp);
        await activeAction("go-modes", pp).click();
        await pp.locator('[data-mode="mix"]').click();
        await pp.locator('[data-diff="adaptive"]').click();
        await pp.locator('#screen-modes [data-action="start-run"]').click();
        await pp.locator("#game-question").waitFor();
      };
      const rectsOf = () =>
        pp.evaluate(() =>
          ["#choices", "#game-question"].map((sel) => {
            const b = document.querySelector(sel).getBoundingClientRect();
            return [b.left, b.top, b.width, b.height].join(",");
          }),
        );
      const seenIds = () =>
        pp.evaluate(
          () =>
            JSON.parse(localStorage.getItem("ms_profiles")).profiles[0].progress
              .seenPowerups,
        );
      await startPu(
        { inventory: { joker: 0, fifty: 1, time: 0, shield: 1 } },
        {
          setbacks: true,
        },
      );
      const tip = pp.locator("#powerup-tip");
      check(
        (await tip.isVisible()) &&
          (await tip.getAttribute("role")) === "note" &&
          (await tip.textContent()) === "La tijera quita 2 respuestas malas.",
        "power-ups: the first-time tip explains the scissors",
      );
      check(
        (await pp.locator("#powerup-tip:visible").count()) === 1,
        "power-ups: one tip at a time",
      );
      const tray = await pp.evaluate(() =>
        [...document.querySelectorAll("#powerups .powerup")].map((b) => {
          const r = b.getBoundingClientRect();
          return {
            id: b.getAttribute("data-powerup"),
            w: r.width,
            h: r.height,
            icon: !!b.querySelector("svg use"),
            emoji: /[^\x00-\x7f]/.test(
              b.querySelector(".powerup-icon").textContent,
            ),
            count: !!b.querySelector(".powerup-count"),
            off: b.disabled,
            aria: b.getAttribute("aria-disabled"),
            empty: b.classList.contains("is-empty"),
            label: b.getAttribute("aria-label"),
          };
        }),
      );
      check(
        tray.length === 5 &&
          tray.every(
            (b) => b.w === 64 && b.h === 64 && b.icon && !b.emoji && b.count,
          ),
        "power-ups: five 64 px buttons with an svg icon and a count",
      );
      const byId = Object.fromEntries(tray.map((b) => [b.id, b]));
      check(
        byId.joker.aria === "true" &&
          byId.joker.aria === "true" &&
          byId.joker.empty &&
          byId.time.aria === "true" &&
          byId.star.aria === "true" &&
          !byId.fifty.off &&
          !byId.joker.off &&
          !byId.star.off &&
          byId.fifty.aria === null &&
          !byId.fifty.empty &&
          byId.fifty.label === "50:50 (1)" &&
          byId.shield.label === "Escudo (1)",
        "power-ups: empty ones are aria-disabled and dashed, not disabled; owned ones are not",
      );
      // The tip floats: it changes nothing else, and it is above the tray.
      const withTip = await rectsOf();
      await tip.evaluate((el) => (el.hidden = true));
      check(
        JSON.stringify(withTip) === JSON.stringify(await rectsOf()),
        "power-ups: the tip does not move the choices or the question",
      );
      await tip.evaluate((el) => (el.hidden = false));
      const above = await pp.evaluate(() => {
        const a = document
          .getElementById("powerup-tip")
          .getBoundingClientRect();
        const b = document.getElementById("powerups").getBoundingClientRect();
        const sheet = document.querySelector(".sheet").getBoundingClientRect();
        return (
          a.bottom <= b.top &&
          a.left >= sheet.left &&
          a.right <= sheet.right &&
          a.top >= sheet.top
        );
      });
      check(above, "power-ups: the tip sits above the tray, inside the sheet");
      // At every test size the tip leaves the answers, the question, the
      // mascot and its bubble uncovered: above the tray when there is room,
      // else over the map just above the panel (H-44). The bubble can still
      // hold the last round's words when a new tip shows.
      await pp.evaluate(() => {
        document.getElementById("mascot-bubble").textContent = "¡Muy bien!";
      });
      for (const size of [
        { width: 1280, height: 800 },
        { width: 800, height: 1280 },
        { width: 1024, height: 600 },
        { width: 600, height: 960 },
        { width: 768, height: 1024 },
        { width: 390, height: 844 },
      ]) {
        await pp.setViewportSize(size);
        // The resize event (which places the tip again) runs before the
        // next frames.
        await pp.evaluate(
          () =>
            new Promise((resolve) =>
              requestAnimationFrame(() => requestAnimationFrame(resolve)),
            ),
        );
        const g = await pp.evaluate(() => {
          const box = (el) => el.getBoundingClientRect();
          const tipBox = box(document.getElementById("powerup-tip"));
          const hits = (b, lift = 0) =>
            tipBox.left < b.right - 1 &&
            tipBox.right > b.left + 1 &&
            tipBox.top < b.bottom + lift - 1 &&
            tipBox.bottom > b.top + 1;
          return {
            choices: [...document.querySelectorAll("#choices .choice")].some(
              (el) => hits(box(el), 6),
            ),
            question: hits(box(document.getElementById("game-question"))),
            mascot:
              hits(box(document.getElementById("mascot"))) ||
              hits(box(document.getElementById("mascot-bubble"))),
            inWindow:
              tipBox.left >= 0 &&
              tipBox.top >= 0 &&
              tipBox.right <= window.innerWidth &&
              tipBox.bottom <= window.innerHeight,
            overMap: document
              .getElementById("powerup-tip")
              .classList.contains("is-over-map"),
          };
        });
        const name = size.width + "x" + size.height;
        check(
          !g.choices && !g.question && !g.mascot && g.inWindow,
          "power-ups " +
            name +
            ": the tip covers no answer, question, mascot or bubble",
        );
        check(
          g.overMap === (size.width < size.height && size.width < 800),
          "power-ups " +
            name +
            ": the tip " +
            (g.overMap ? "floats over the map" : "sits above the tray"),
        );
      }
      await pp.setViewportSize({ width: 1280, height: 800 });
      await pp.evaluate(() => {
        document.getElementById("mascot-bubble").textContent = "";
      });
      check(
        (await seenIds()).length === 0,
        "power-ups: nothing saved before the tap",
      );
      // A tap anywhere closes it and remembers it.
      await pp.locator("#game-question").tap();
      check(!(await tip.isVisible()), "power-ups: a tap closes the tip");
      check(
        (await seenIds()).join() === "fifty",
        "power-ups: the explained id is saved",
      );
      // The next owned power-up gets its own tip, then none are left.
      await pp.reload();
      await pickProfile("Ana", pp);
      await activeAction("go-modes", pp).click();
      await pp.locator('[data-mode="mix"]').click();
      await pp.locator('[data-diff="adaptive"]').click();
      await pp.locator('#screen-modes [data-action="start-run"]').click();
      await pp.locator("#game-question").waitFor();
      check(
        (await tip.isVisible()) &&
          (await tip.textContent()) === "El escudo evita un retroceso.",
        "power-ups: after a reload only the unexplained power-up has a tip",
      );
      // Using the power-up also closes its tip.
      await pp.locator('.powerup[data-powerup="shield"]').click();
      check(
        !(await tip.isVisible()) && (await seenIds()).join() === "fifty,shield",
        "power-ups: using a power-up closes and remembers its tip",
      );
      await pp.reload();
      await pickProfile("Ana", pp);
      await activeAction("go-modes", pp).click();
      await pp.locator('[data-mode="mix"]').click();
      await pp.locator('[data-diff="adaptive"]').click();
      await pp.locator('#screen-modes [data-action="start-run"]').click();
      await pp.locator("#game-question").waitFor();
      check(
        !(await tip.isVisible()),
        "power-ups: no tip comes back after a reload",
      );
      await pp.locator('[data-action="pause"]').click();
      await pp.locator('[data-action="quit"]').click();
      // English text.
      await pp.evaluate(() => {
        const s = JSON.parse(localStorage.getItem("ms_profiles"));
        s.profiles[0].progress.seenPowerups = [];
        s.profiles[0].progress.inventory.fifty = 2;
        localStorage.setItem("ms_profiles", JSON.stringify(s));
        localStorage.setItem("ms_lang", '"en"');
      });
      await pp.reload();
      await pickProfile("Ana", pp);
      await activeAction("go-modes", pp).click();
      await pp.locator('[data-mode="mix"]').click();
      await pp.locator('[data-diff="adaptive"]').click();
      await pp.locator('#screen-modes [data-action="start-run"]').click();
      await pp.locator("#game-question").waitFor();
      check(
        (await tip.textContent()) === "The scissors remove 2 wrong answers.",
        "power-ups: the tip is translated",
      );
      await pp.locator('[data-action="pause"]').click();
      await pp.locator('[data-action="quit"]').click();
      // An old profile without the field still loads and shows the tip.
      await pp.evaluate(() => {
        const s = JSON.parse(localStorage.getItem("ms_profiles"));
        delete s.profiles[0].progress.seenPowerups;
        localStorage.setItem("ms_profiles", JSON.stringify(s));
        localStorage.setItem("ms_lang", '"es"');
      });
      await pp.reload();
      await pickProfile("Ana", pp);
      await activeAction("go-modes", pp).click();
      await pp.locator('[data-mode="mix"]').click();
      await pp.locator('[data-diff="adaptive"]').click();
      await pp.locator('#screen-modes [data-action="start-run"]').click();
      await pp.locator("#game-question").waitFor();
      check(
        (await tip.isVisible()) &&
          (await tip.textContent()) === "La tijera quita 2 respuestas malas.",
        "power-ups: a profile saved without seenPowerups loads and shows the tip",
      );
      // Tapping an empty power-up explains why and changes nothing.
      const snapshot = () =>
        pp.evaluate(() => {
          const p = JSON.parse(localStorage.getItem("ms_profiles")).profiles[0]
            .progress;
          return JSON.stringify([
            p.inventory,
            p.stars,
            document.querySelectorAll("#choices .is-faded").length,
            document.querySelectorAll("#choices .choice").length,
            document.getElementById("game-question").textContent,
          ]);
        });
      const before = await snapshot();
      for (const [id, text] of [
        ["joker", "Primero cómpralo en la tienda"],
        ["time", "Primero cómpralo en la tienda"],
        ["star", "Solo en tareas con tiempo"],
      ]) {
        await pp
          .locator('.powerup[data-powerup="' + id + '"]')
          .tap({ force: true });
        check(
          (await pp.locator(".toast", { hasText: text }).count()) > 0,
          "power-ups: tapping the empty " + id + " explains why",
        );
      }
      check(
        (await snapshot()) === before,
        "power-ups: tapping empty ones changes no inventory, stars or answers",
      );
      // A stocked time power-up in a round without a timer (H-39): it says so
      // and keeps the stock.
      await pp.evaluate(() => {
        const s = JSON.parse(localStorage.getItem("ms_profiles"));
        s.profiles[0].progress.inventory.time = 2;
        s.profiles[0].settings.timer = false;
        localStorage.setItem("ms_profiles", JSON.stringify(s));
      });
      await pp.locator('[data-action="pause"]').click();
      await pp.locator('[data-action="quit"]').click();
      await pp.reload();
      await pickProfile("Ana", pp);
      await activeAction("go-modes", pp).click();
      await pp.locator('[data-mode="mix"]').click();
      await pp.locator('[data-diff="adaptive"]').click();
      await pp.locator('#screen-modes [data-action="start-run"]').click();
      await pp.locator("#game-question").waitFor();
      await pp.locator('.powerup[data-powerup="time"]').tap();
      check(
        (await pp
          .locator(".toast", { hasText: "Solo en tareas con tiempo" })
          .count()) > 0 &&
          (await pp.evaluate(
            () =>
              JSON.parse(localStorage.getItem("ms_profiles")).profiles[0]
                .progress.inventory.time,
          )) === 2,
        "power-ups: a stocked time power-up in an untimed round explains and keeps the stock",
      );
      // Tables mode: no tray and no tip.
      await seedProfiles(
        [
          {
            id: "p1",
            name: "Ana",
            settings: { mainMode: "tables", sound: false, timer: false },
            progress: { inventory: { joker: 1, fifty: 1, time: 1, shield: 1 } },
            tables: { presented: [1, 2, 3] },
          },
        ],
        "p1",
        pp,
      );
      await pickProfile("Ana", pp);
      await pp.locator('[data-action="start-tables"]').click();
      await pp.locator("#game-question").waitFor();
      check(
        !(await pp.locator("#powerups").isVisible()) &&
          !(await pp.locator("#powerup-tip").isVisible()),
        "power-ups: neither tray nor tip in tables mode",
      );
      check(
        puErrors.length === 0,
        "no browser errors (power-ups): " + puErrors.join("; "),
      );
      await puContext.close();
    }
    // Effects land next to what they belong to (H-35, H-37): the daily bonus
    // toast sits under the top bar, clear of the chest, and the "+1" starts at
    // the coin counter instead of floating over the map.
    for (const [width, height] of [
      [800, 1280],
      [1280, 800],
    ]) {
      const fxContext = await browser.newContext({
        viewport: { width, height },
        reducedMotion: "no-preference",
        hasTouch: true,
      });
      const fx = await fxContext.newPage();
      const fxErrors = [];
      fx.on("pageerror", (error) => fxErrors.push(error.message));
      await fx.goto(url);
      await fx.locator('#language-grid [data-lang="es"]').click();
      await seedProfiles(
        [
          {
            id: "p1",
            name: "Ana",
            settings: {
              mainMode: "mix",
              sound: false,
              timer: false,
              choices: true,
            },
          },
        ],
        "p1",
        fx,
      );
      await pickProfile("Ana", fx);
      await activeAction("go-modes", fx).click();
      await fx.locator('[data-mode="mul"]').click();
      await fx.locator('[data-diff="adaptive"]').click();
      await fx.locator('#screen-modes [data-action="start-run"]').click();
      await fx.locator("#game-question").waitFor();
      await fx.locator("#fx-layer .toast").waitFor();
      // The orientation rebuilds the map after the viewport settles.
      await fx.waitForFunction(() =>
        document.querySelector(".map-station.is-chest"),
      );
      const where = await fx.evaluate(() => {
        const box = (el) => {
          const r = el.getBoundingClientRect();
          return { l: r.left, t: r.top, r: r.right, b: r.bottom };
        };
        return {
          toast: box(document.querySelector("#fx-layer .toast")),
          chest: box(document.querySelector(".map-station.is-chest")),
          bar: box(document.querySelector(".game-bar")),
        };
      });
      const apart = (a, b) =>
        a.r <= b.l || b.r <= a.l || a.b <= b.t || b.b <= a.t;
      check(
        apart(where.toast, where.chest) && where.toast.t >= where.bar.b - 1,
        "toast: under the top bar and clear of the chest at " +
          width +
          "x" +
          height +
          ": " +
          JSON.stringify(where),
      );
      const qText = await fx.locator("#game-question").textContent();
      const [fa, fb] = qText.match(/\d+/g).map(Number);
      await fx
        .locator("#choices .choice")
        .filter({ hasText: new RegExp("^" + fa * fb + "$") })
        .tap();
      await fx.locator(".float-coin").waitFor();
      const coin = await fx.evaluate(() => {
        const c = document.querySelector(".float-coin").getBoundingClientRect();
        const p = document
          .querySelector(".game-pill--coins")
          .getBoundingClientRect();
        return {
          cx: (c.left + c.right) / 2,
          cy: (c.top + c.bottom) / 2,
          pill: { l: p.left, r: p.right, t: p.top, b: p.bottom },
        };
      });
      check(
        coin.cx >= coin.pill.l - 20 &&
          coin.cx <= coin.pill.r + 20 &&
          coin.cy >= coin.pill.t - 20 &&
          coin.cy <= coin.pill.b + 70,
        "coin: the +1 starts at the coin counter at " +
          width +
          "x" +
          height +
          ": " +
          JSON.stringify(coin),
      );
      // Leaving the round mid-burst drops the spark and its timer (H-42).
      await fx.locator(".spark").first().waitFor({ state: "attached" });
      await fx.locator('[data-action="pause"]').click();
      await fx.locator('[data-action="quit"]').click();
      check(
        (await fx.locator(".spark").count()) === 0,
        "spark: leaving a round mid-burst leaves no spark behind",
      );
      await fx.waitForTimeout(800);
      check(
        fxErrors.length === 0,
        "no browser errors (effects): " + fxErrors.join("; "),
      );
      await fxContext.close();
    }
    {
      // Behind the pause overlay the keyboard belongs to its buttons, and with
      // reduced motion the "+n" sits under the coin counter, not over it.
      const rmContext = await browser.newContext({
        viewport: { width: 1280, height: 800 },
        reducedMotion: "reduce",
        hasTouch: true,
      });
      const rm = await rmContext.newPage();
      const rmErrors = [];
      rm.on("pageerror", (error) => rmErrors.push(error.message));
      await rm.goto(url);
      await rm.locator('#language-grid [data-lang="es"]').click();
      await seedProfiles(
        [
          {
            id: "p1",
            name: "Ana",
            settings: {
              mainMode: "mix",
              sound: false,
              timer: false,
              choices: false,
            },
          },
        ],
        "p1",
        rm,
      );
      await pickProfile("Ana", rm);
      await activeAction("go-modes", rm).click();
      await rm.locator('[data-mode="mul"]').click();
      await rm.locator('[data-diff="adaptive"]').click();
      await rm.locator('#screen-modes [data-action="start-run"]').click();
      await rm.locator("#game-question").waitFor();
      const shownAnswer = () => rm.locator("#answer-display").textContent();
      const answerBefore = await shownAnswer();
      await rm.locator('[data-action="pause"]').click();
      await rm.keyboard.type("12");
      check(
        (await shownAnswer()) === answerBefore,
        "pause: digits do not reach the answer behind the overlay",
      );
      await rm.keyboard.press("Enter");
      check(
        await rm.locator("#pause-overlay").isHidden(),
        "pause: Enter on Continuar resumes the round",
      );
      const rmText = await rm.locator("#game-question").textContent();
      const [ra, rb] = rmText.match(/\d+/g).map(Number);
      await rm.keyboard.type(String(ra * rb));
      await rm.keyboard.press("Enter");
      await rm.locator(".float-coin").waitFor();
      const still = await rm.evaluate(() => {
        const c = document.querySelector(".float-coin").getBoundingClientRect();
        const p = document
          .querySelector(".game-pill--coins")
          .getBoundingClientRect();
        return {
          top: c.top,
          pillBottom: p.bottom,
          left: c.left,
          right: c.right,
        };
      });
      check(
        still.top >= still.pillBottom - 1,
        "reduced motion: the +n sits below the coin counter: " +
          JSON.stringify(still),
      );
      check(
        rmErrors.length === 0,
        "no browser errors (pause keys): " + rmErrors.join("; "),
      );
      await rmContext.close();
    }
    // The Blitz tag shrinks to its bolt on narrow screens so the draining bar
    // keeps room (H-46), and its words stay for screen readers.
    for (const [width, height] of [
      [600, 960],
      [390, 844],
    ]) {
      const bzContext = await browser.newContext({
        viewport: { width, height },
        reducedMotion: "reduce",
        hasTouch: true,
      });
      const bz = await bzContext.newPage();
      await bz.goto(url);
      await bz.locator('#language-grid [data-lang="es"]').click();
      await seedProfiles(
        [
          {
            id: "p1",
            name: "Ana",
            settings: {
              mainMode: "mix",
              sound: false,
              timer: true,
              choices: true,
            },
          },
        ],
        "p1",
        bz,
      );
      await pickProfile("Ana", bz);
      await activeAction("go-modes", bz).click();
      await bz.locator('[data-mode="mul"]').click();
      await bz.locator('[data-diff="adaptive"]').click();
      await bz.locator('#screen-modes [data-action="start-run"]').click();
      await bz.locator("#time-bar").waitFor({ state: "visible" });
      const tag = await bz.evaluate(() => {
        const t = document.getElementById("blitz-tag");
        const label = t.querySelector("[data-i18n='blitz_tag']");
        const lr = label.getBoundingClientRect();
        return {
          bar: document.getElementById("time-bar").getBoundingClientRect()
            .width,
          visible: t.getBoundingClientRect().width > 0,
          textWidth: lr.width,
          text: t.textContent,
          bolt: !!t.querySelector("svg"),
        };
      });
      check(
        tag.bar >= 120 &&
          tag.visible &&
          tag.bolt &&
          tag.textWidth <= 1 &&
          tag.text.includes("Relámpago"),
        "blitz tag is icon-only and the bar keeps 120 px at " +
          width +
          "x" +
          height +
          ": " +
          JSON.stringify(tag),
      );
      await bzContext.close();
    }
    {
      // Answer states: right, wrong and revealed, each with an icon and a kind
      // sentence; a short spark only when motion is allowed.
      const answerOf = (text) => {
        const n = text.match(/\d+/g).map(Number);
        if (text.includes("÷")) return n[0] / n[1];
        if (text.includes("×")) return n[0] * n[1];
        if (text.includes("−")) return n[0] - n[1];
        return n.reduce((sum, x) => sum + x, 0);
      };
      const openStates = async (reducedMotion, settings, tables) => {
        const context = await browser.newContext({
          viewport: { width: 1280, height: 800 },
          reducedMotion,
          hasTouch: true,
        });
        const sp = await context.newPage();
        const errors = [];
        sp.on("pageerror", (error) => errors.push(error.message));
        await sp.clock.install();
        await sp.goto(url);
        await sp.locator('#language-grid [data-lang="es"]').click();
        await seedProfiles(
          [
            {
              id: "p1",
              name: "Ana",
              settings: {
                mainMode: tables ? "tables" : "mix",
                sound: false,
                timer: false,
                setbacks: false,
                ...settings,
              },
              tables: { presented: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] },
            },
          ],
          "p1",
          sp,
        );
        await pickProfile("Ana", sp);
        if (tables) {
          await sp.locator('[data-action="start-tables"]').click();
        } else {
          await activeAction("go-modes", sp).click();
          await sp.locator('[data-mode="mix"]').click();
          await sp.locator('[data-diff="adaptive"]').click();
          await sp.locator('#screen-modes [data-action="start-run"]').click();
        }
        await sp.locator("#game-question").waitFor();
        return { sp, context, errors };
      };
      const question = (sp) => sp.locator("#game-question").textContent();
      const stateOf = (sp, sel) =>
        sp.evaluate((s) => {
          const el = document.querySelector(s);
          return {
            classes: el.className,
            mark: !!el.querySelector("svg.mark[aria-hidden='true']"),
          };
        }, sel);
      // 1) Classic with answer buttons, motion allowed.
      {
        const { sp, context, errors } = await openStates(
          "no-preference",
          { choices: true },
          false,
        );
        check(
          (await sp.locator("#feedback").getAttribute("role")) === "status",
          "states: #feedback is a status region",
        );
        const q1 = await question(sp);
        const a1 = answerOf(q1);
        const right = sp
          .locator("#choices .choice")
          .filter({ hasText: new RegExp("^" + a1 + "$") });
        await right.tap();
        const rs = await stateOf(sp, "#choices .choice.is-right");
        check(rs.mark, "states: right answer has the check icon");
        check(
          (await sp.locator("#choices .choice.is-right").count()) === 1 &&
            (await sp.locator("#choices .choice.is-wrong").count()) === 0,
          "states: exactly one right button, none wrong",
        );
        check(
          (await sp.locator("#feedback").textContent()) ===
            "¡Correcto! " + q1.replace(/\s*=\s*$/, "") + " = " + a1,
          "states: kind sentence after a right answer",
        );
        const sparks = await sp.evaluate(() => {
          const el = document.querySelector(".spark");
          if (!el) return null;
          const pieces = [...el.children];
          return {
            n: pieces.length,
            ms: Math.max(
              ...pieces.map(
                (c) =>
                  parseFloat(getComputedStyle(c).animationDuration) * 1000 +
                  parseFloat(getComputedStyle(c).animationDelay) * 1000,
              ),
            ),
            props: [
              ...new Set(pieces.map((c) => getComputedStyle(c).animationName)),
            ],
          };
        });
        check(sparks && sparks.n === 5, "states: the spark has 5 pieces");
        check(
          sparks && sparks.ms <= 600,
          "states: the spark lasts 600 ms or less",
        );
        const dim = await sp.evaluate(() => {
          const off = [
            ...document.querySelectorAll("#choices .choice:disabled"),
          ].find((c) => !/is-right|is-wrong|is-reveal/.test(c.className));
          const cs = getComputedStyle(off);
          return { style: cs.borderTopStyle, opacity: Number(cs.opacity) };
        });
        check(
          dim.style === "dashed" && dim.opacity < 1,
          "states: locked answers are dashed and dimmed, not only recoloured",
        );
        await sp.clock.runFor(800);
        check(
          (await sp.locator(".spark").count()) === 0,
          "states: the spark is removed afterwards",
        );
        // Wrong answer on the next question.
        const q2 = await question(sp);
        const a2 = answerOf(q2);
        await sp
          .locator("#choices .choice")
          .filter({ hasNotText: new RegExp("^" + a2 + "$") })
          .first()
          .tap();
        const ws = await stateOf(sp, "#choices .choice.is-wrong");
        check(ws.mark, "states: wrong answer has the cross icon");
        check(
          (await sp.locator("#choices .choice.is-wrong").count()) === 1,
          "states: only the tapped button is wrong",
        );
        const rv = await stateOf(sp, "#choices .choice.is-reveal");
        check(rv.mark, "states: the correct answer is revealed with the check");
        check(
          (await sp.locator("#choices .choice.is-reveal").textContent()) ===
            String(a2),
          "states: the revealed button is the correct one",
        );
        check(
          (await sp.locator("#feedback").textContent()) ===
            "Casi. La respuesta es " + a2,
          "states: kind sentence after a miss",
        );
        check(
          (await sp.locator(".spark").count()) === 0,
          "states: no spark after a miss",
        );
        check(
          errors.length === 0,
          "no browser errors (states): " + errors.join("; "),
        );
        await context.close();
      }
      // 2) Classic typed, and tables: the answer box uses the same states.
      for (const tables of [false, true]) {
        const { sp, context } = await openStates(
          "no-preference",
          { choices: false },
          tables,
        );
        const q = await question(sp);
        await sp.keyboard.type(String(answerOf(q)));
        await sp.keyboard.press("Enter");
        const ok = await stateOf(sp, "#answer-display");
        check(
          /\bis-right\b/.test(ok.classes) && ok.mark,
          (tables ? "tables" : "classic") +
            ": typed right answer shows is-right and the check",
        );
        check(
          /^¡Correcto! /.test(await sp.locator("#feedback").textContent()),
          (tables ? "tables" : "classic") + ": kind sentence when typed",
        );
        await sp.clock.runFor(900);
        await sp.keyboard.type(String(answerOf(await question(sp)) + 1));
        await sp.keyboard.press("Enter");
        const bad = await stateOf(sp, "#answer-display");
        check(
          /\bis-wrong\b/.test(bad.classes) && bad.mark,
          (tables ? "tables" : "classic") +
            ": typed wrong answer shows is-wrong and the cross",
        );
        check(
          (await sp.locator("#feedback").textContent()) !== "",
          (tables ? "tables" : "classic") + ": feedback after a typed miss",
        );
        await context.close();
      }
      // 3) Reduced motion: no spark and no running animation.
      {
        const { sp, context } = await openStates(
          "reduce",
          { choices: true },
          false,
        );
        const a = answerOf(await question(sp));
        await sp
          .locator("#choices .choice")
          .filter({ hasText: new RegExp("^" + a + "$") })
          .tap();
        check(
          (await sp.locator("#choices .choice.is-right svg.mark").count()) ===
            1,
          "reduced motion: the icon is still there",
        );
        check(
          (await sp.locator(".spark").count()) === 0,
          "reduced motion: no spark",
        );
        check(
          (await sp.evaluate(
            () =>
              document
                .getElementById("choices")
                .getAnimations({ subtree: true }).length,
          )) === 0,
          "reduced motion: no animation on the answers",
        );
        await context.close();
      }
    }
    {
      // Themes: auto follows the system, a fixed choice wins and survives reload.
      const themeOf = (p) =>
        p.evaluate(() => document.documentElement.dataset.theme);
      const prof = (settings) => [
        {
          id: "p1",
          name: "Ana",
          settings: { mainMode: "tables", sound: false, ...settings },
          progress: { coins: 10 },
        },
      ];
      const dark = await browser.newContext({
        viewport: { width: 1024, height: 768 },
        colorScheme: "dark",
        reducedMotion: "reduce",
      });
      const darkPage = await dark.newPage();
      const themeErrors = [];
      darkPage.on("pageerror", (error) => themeErrors.push(error.message));
      await darkPage.goto(url);
      check(
        (await themeOf(darkPage)) === "night",
        "language screen without profile follows a dark system",
      );
      await darkPage.locator('#language-grid [data-lang="es"]').click();
      await seedProfiles(prof({}), "p1", darkPage);
      await pickProfile("Ana", darkPage);
      check(
        (await themeOf(darkPage)) === "night",
        "auto theme is night with a dark system",
      );
      await darkPage.emulateMedia({ colorScheme: "light" });
      await darkPage.waitForFunction(
        () => document.documentElement.dataset.theme === "day",
      );
      check(
        (await themeOf(darkPage)) === "day",
        "auto theme follows the system change event",
      );
      await activeAction("switch-player", darkPage).click();
      await openParents(darkPage);
      await editProfile("Ana", darkPage);
      await darkPage.locator("#edit-theme").selectOption("night");
      check(
        (await themeOf(darkPage)) === "night",
        "fixed night wins over a light system",
      );
      check(
        (await store(darkPage)).profiles[0].settings.theme === "night",
        "theme saved in the profile",
      );
      // A system change while the editor is open keeps the edited profile's
      // fixed theme; it does not fall back to auto (H-44).
      // Media queries are evaluated once per frame: wait for one between
      // the two changes so each fires its change event.
      const frames = () =>
        darkPage.evaluate(
          () =>
            new Promise((resolve) =>
              requestAnimationFrame(() => requestAnimationFrame(resolve)),
            ),
        );
      const changes = () => darkPage.evaluate(() => window.__themeChanges || 0);
      await darkPage.evaluate(() => {
        window.__themeChanges = 0;
        matchMedia("(prefers-color-scheme: dark)").addEventListener(
          "change",
          () => window.__themeChanges++,
        );
      });
      await darkPage.emulateMedia({ colorScheme: "dark" });
      await frames();
      await darkPage.emulateMedia({ colorScheme: "light" });
      await frames();
      check(
        (await changes()) === 2,
        "the system scheme changed twice with the editor open",
      );
      check(
        (await themeOf(darkPage)) === "night",
        "a system change in the editor keeps the edited fixed theme",
      );
      await darkPage
        .locator('#screen-profile-edit [data-action="back-parents"]')
        .click();
      check(
        (await isActive("#screen-parents", darkPage)) &&
          (await themeOf(darkPage)) === "day",
        "a theme previewed in the editor does not stay after leaving it",
      );
      await darkPage.reload();
      await pickProfile("Ana", darkPage);
      check(
        (await themeOf(darkPage)) === "night",
        "fixed theme kept after reload",
      );
      // Open a round under an auto profile and flip the system scheme mid-round.
      await darkPage.evaluate(() => {
        const p = JSON.parse(localStorage.getItem("ms_profiles"));
        p.profiles[0].settings.theme = "auto";
        localStorage.setItem("ms_profiles", JSON.stringify(p));
      });
      await darkPage.emulateMedia({ colorScheme: "light" });
      await darkPage.reload();
      await pickProfile("Ana", darkPage);
      await darkPage.locator('[data-action="start-tables"]').click();
      check(
        (await themeOf(darkPage)) === "day",
        "auto theme is day in a round",
      );
      const roundOf = async () => ({
        station: await darkPage
          .locator("#map-progress")
          .getAttribute("data-station"),
        question: await darkPage.locator("#game-question").textContent(),
      });
      const roundBefore = await roundOf();
      await darkPage.emulateMedia({ colorScheme: "dark" });
      await darkPage.waitForFunction(
        () => document.documentElement.dataset.theme === "night",
      );
      const roundAfter = await roundOf();
      check(
        roundAfter.station === roundBefore.station &&
          roundAfter.question === roundBefore.question &&
          (await isActive("#screen-game", darkPage)),
        "a theme change does not touch the open round",
      );
      check(
        (
          await darkPage.evaluate(() =>
            getComputedStyle(document.documentElement).getPropertyValue(
              "--r-md",
            ),
          )
        ).trim() === "20px",
        "theme.css tokens are loaded",
      );
      check(
        themeErrors.length === 0,
        "no browser errors (themes): " + themeErrors.join("; "),
      );
      await dark.close();
    }
    {
      // Contrast on the non-game screens in both themes: text over fixed light
      // cards, selected cards, badges and gradient buttons must stay legible.
      // Returns text elements below AA in the page (visible, inside root selector).
      const scanContrast = (rootSel) => {
        const cv = document.createElement("canvas");
        cv.width = cv.height = 1;
        const cx = cv.getContext("2d", { willReadFrequently: true });
        const parse = (c) => {
          cx.clearRect(0, 0, 1, 1);
          cx.fillStyle = "#000";
          cx.fillStyle = c;
          cx.fillRect(0, 0, 1, 1);
          const d = cx.getImageData(0, 0, 1, 1).data;
          return [d[0], d[1], d[2], d[3] / 255];
        };
        const lum = ([r, g, b]) => {
          const f = (v) => {
            v /= 255;
            return v <= 0.03928
              ? v / 12.92
              : Math.pow((v + 0.055) / 1.055, 2.4);
          };
          return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
        };
        const ratio = (a, b) => {
          const x = lum(a),
            y = lum(b);
          return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
        };
        const over = (top, bottom) => {
          const a = top[3];
          return [0, 1, 2]
            .map((i) => top[i] * a + bottom[i] * (1 - a))
            .concat([1]);
        };
        // candidate backgrounds: list of opaque colors
        const backgrounds = (el) => {
          let layers = [];
          let n = el;
          let cands = [[255, 255, 255, 1]];
          const chain = [];
          while (n && n.nodeType === 1) {
            chain.push(n);
            const cs = getComputedStyle(n);
            const bg = parse(cs.backgroundColor);
            if (bg[3] === 1 && cs.backgroundImage === "none") break;
            if (bg[3] === 1) break;
            n = n.parentElement;
          }
          // walk from base to top
          chain.reverse();
          let bases = [
            parse(getComputedStyle(document.documentElement).backgroundColor),
          ];
          if (bases[0][3] < 1) bases = [over(bases[0], [255, 255, 255, 1])];
          for (const node of chain) {
            const cs = getComputedStyle(node);
            const bg = parse(cs.backgroundColor);
            let next = bases.map((b) => (bg[3] > 0 ? over(bg, b) : b));
            if (cs.backgroundImage !== "none") {
              const cols = (
                cs.backgroundImage.match(/rgba?\([^)]*\)|#[0-9a-f]{3,8}/gi) ||
                []
              ).map(parse);
              if (cols.length) {
                next = [];
                for (const c of cols)
                  for (const b of bases)
                    next.push(over(c, bg[3] > 0 ? over(bg, b) : b));
              }
            }
            bases = next;
          }
          return bases;
        };
        const out = [];
        const root = document.querySelector(rootSel);
        const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
        const seen = new Set();
        let tn;
        while ((tn = walker.nextNode())) {
          if (!/[\p{L}\p{N}]/u.test(tn.nodeValue)) continue;
          const el = tn.parentElement;
          if (seen.has(el)) continue;
          seen.add(el);
          const cs = getComputedStyle(el);
          const r = el.getBoundingClientRect();
          if (
            cs.display === "none" ||
            cs.visibility === "hidden" ||
            r.width === 0 ||
            r.height === 0
          )
            continue;
          if (el.closest("[hidden]")) continue;
          let op = 1;
          for (let n = el; n; n = n.parentElement)
            op *= parseFloat(getComputedStyle(n).opacity);
          const fs = parseFloat(cs.fontSize);
          const bold = parseInt(cs.fontWeight, 10) >= 700;
          const large = fs >= 24 || (fs >= 18.66 && bold);
          const need = large ? 3 : 4.5;
          let fg = parse(cs.color);
          let worst = Infinity;
          if (
            fg[3] === 0 &&
            /text/.test(cs.webkitBackgroundClip || cs.backgroundClip)
          ) {
            const stops = (
              cs.backgroundImage.match(/rgba?\([^)]*\)|#[0-9a-f]{3,8}/gi) || []
            ).map(parse);
            for (const bg of backgrounds(el.parentElement))
              for (const st of stops)
                worst = Math.min(worst, ratio(over(st, bg), bg));
            if (worst < need)
              out.push({
                text: tn.nodeValue.trim().slice(0, 30),
                cls: el.className,
                ratio: Math.round(worst * 100) / 100,
                need,
                op,
              });
            continue;
          }
          for (const bg of backgrounds(el)) {
            const f = over([fg[0], fg[1], fg[2], fg[3] * op], bg);
            worst = Math.min(worst, ratio(f, bg));
          }
          if (worst < need)
            out.push({
              text: tn.nodeValue.trim().slice(0, 30),
              cls:
                el.className && el.className.baseVal === undefined
                  ? el.className
                  : el.tagName,
              ratio: Math.round(worst * 100) / 100,
              need,
              op,
            });
        }
        return out;
      };
      for (const [theme, size] of [
        ["night", { width: 1280, height: 800 }],
        ["day", { width: 1280, height: 800 }],
        ["night", { width: 390, height: 844 }],
        ["day", { width: 390, height: 844 }],
      ]) {
        const cp = await browser.newPage({
          viewport: size,
          reducedMotion: "reduce",
        });
        const contrastErrors = [];
        cp.on("pageerror", (error) => contrastErrors.push(error.message));
        await cp.goto(url);
        await cp.locator('#language-grid [data-lang="es"]').click();
        await seedProfiles(
          [
            {
              id: "p1",
              name: "Ana",
              settings: { mainMode: "mix", sound: false, theme },
              progress: { coins: 200, badges: ["first_treasure"] },
            },
          ],
          "p1",
          cp,
        );
        const low = async (name, selector) => {
          const found = await cp.evaluate(scanContrast, selector);
          check(
            found.length === 0,
            theme +
              " " +
              size.width +
              " contrast on " +
              name +
              ": " +
              JSON.stringify(found),
          );
        };
        await low("the profile list", "#screen-profiles");
        await pickProfile("Ana", cp);
        await low("the menu", "#screen-menu");
        await cp.locator('#screen-menu [data-action="go-shop"]').click();
        await low("the shop", "#shop-overlay");
        await cp.locator('[data-action="close-shop"]').click();
        await cp.locator('#screen-menu [data-action="go-mascots"]').click();
        await low("the mascot picker", "#screen-mascots");
        await cp
          .locator('#screen-mascots [data-action="mascots-back"]')
          .click();
        await cp.locator('#screen-menu [data-action="go-modes"]').click();
        await cp.locator('[data-mode="mix"]').click();
        await cp.locator('[data-diff="adaptive"]').click();
        await low("the mode picker with a selected card", "#screen-modes");
        await cp.locator('#screen-modes [data-action="start-run"]').click();
        if (size.width === 1280 && theme === "night") {
          // The decorative sky is hidden (not just paused) behind the game.
          const scene = () =>
            cp.evaluate(() => {
              const el = document.querySelector(".bg-scene");
              return {
                display: getComputedStyle(el).display,
                animations: el.getAnimations({ subtree: true }).length,
              };
            });
          const inGame = await scene();
          check(
            inGame.display === "none" && inGame.animations === 0,
            "the sky is gone behind the game: " + JSON.stringify(inGame),
          );
        }
        for (let i = 0; i < 60 && (await isActive("#screen-game", cp)); i++) {
          const n = (await cp.locator("#game-question").textContent()).match(
            /\d+/g,
          );
          const text = await cp.locator("#game-question").textContent();
          const [x, y] = n.map(Number);
          const answer = text.includes("÷")
            ? x / y
            : text.includes("×")
              ? x * y
              : text.includes("−")
                ? x - y
                : x + y;
          await cp
            .locator("#choices .choice")
            .filter({ hasText: new RegExp("^" + answer + "$") })
            .first()
            .click();
          await cp.waitForTimeout(900);
        }
        check(await isActive("#screen-summary", cp), "contrast round ends");
        check(
          (await cp.locator("#badge-shelf .badge").count()) > 0,
          "the summary shows a badge",
        );
        check(
          (await cp.evaluate(
            () => getComputedStyle(document.querySelector(".bg-scene")).display,
          )) !== "none",
          "the sky is back on the summary screen",
        );
        await low("the summary", "#screen-summary");
        await cp.locator('#screen-summary [data-action="go-menu"]').click();
        await cp.locator('#screen-menu [data-action="switch-player"]').click();
        await cp.locator('[data-action="open-parents"]').click();
        await low("the parent gate", ".overlay:not([hidden]) .overlay-card");
        await passGate(cp);
        await low("the parents list", "#screen-parents");
        await cp.locator("[data-edit-id]").first().click();
        await low("the profile editor", "#screen-profile-edit");
        check(
          contrastErrors.length === 0,
          "no browser errors (contrast): " + contrastErrors.join("; "),
        );
        await cp.close();
      }
      // The rest of the screens and dialogs, by day and by night. The theme is
      // forced against the system one, so nothing may follow the system.
      for (const [theme, width, coins] of [
        ["night", 1280, 200],
        ["day", 1280, 200],
        ["night", 390, 0],
        ["day", 390, 0],
      ]) {
        const sp = await browser.newPage({
          viewport: { width, height: width === 390 ? 844 : 800 },
          reducedMotion: "reduce",
          colorScheme: theme === "night" ? "light" : "dark",
        });
        const skinErrors = [];
        sp.on("pageerror", (error) => skinErrors.push(error.message));
        await sp.goto(url);
        const label = theme + " " + width + " ";
        const low = async (name, selector) => {
          const found = await sp.evaluate(scanContrast, selector);
          check(
            found.length === 0,
            label + "contrast on " + name + ": " + JSON.stringify(found),
          );
        };
        // Selected items carry a tick, not only a colour.
        const ticked = async (name, items, selected) => {
          const marks = await sp
            .locator(items)
            .evaluateAll(
              (nodes, sel) =>
                nodes.map((node) => [
                  node.matches(sel),
                  getComputedStyle(node, "::after").content.includes("\u2713"),
                ]),
              selected,
            );
          check(
            marks.some(([on]) => on) &&
              marks.every(([on, tick]) => on === tick),
            label + "only the chosen " + name + " is ticked",
          );
        };
        const action = (name) =>
          sp.locator('.screen.is-active [data-action="' + name + '"]').click();
        await low("the language screen", "#screen-language");
        // A broken selector silently drops the rule after it.
        const brand = await sp.evaluate(() => ({
          size: parseFloat(
            getComputedStyle(document.querySelector(".brand-badge")).fontSize,
          ),
          bob: [...document.styleSheets].some((sheet) =>
            [...sheet.cssRules].some((rule) => rule.name === "bob"),
          ),
        }));
        check(
          brand.size >= 48 && brand.bob,
          label +
            "the brand icon and the bob survive: " +
            JSON.stringify(brand),
        );
        await sp.locator('#language-grid [data-lang="es"]').click();
        await seedProfiles(
          [
            {
              id: "p1",
              name: "Ana",
              settings: { mainMode: "tables", sound: false, theme },
              progress: { coins },
            },
            {
              id: "p2",
              name: "Leo",
              settings: { mainMode: "mix", sound: false, theme, quick: true },
              progress: { coins, badges: ["first_treasure", "invented"] },
            },
          ],
          "p1",
          sp,
        );
        await pickProfile("Ana", sp);
        check(
          await sp.evaluate(() => {
            const scene = document.querySelector(".bg-scene");
            return (
              !!scene.querySelector("svg") &&
              scene.getAnimations({ subtree: true }).length === 0
            );
          }),
          label + "the background is a still drawing",
        );
        check(
          await sp.evaluate(() => {
            const probe = document.createElement("div");
            probe.style.background = "var(--surface)";
            document.body.appendChild(probe);
            const want = getComputedStyle(probe).backgroundColor;
            probe.remove();
            const card = document.querySelector(".screen.is-active .card");
            return getComputedStyle(card).backgroundColor === want;
          }),
          label + "the card follows the chosen theme",
        );
        await low("the tables home", "#screen-tables-home");
        // Every menu button draws its own icon, also after changing language.
        const iconed = async (name, screen) => {
          const found = await sp
            .locator(screen + " .menu-buttons .btn")
            .evaluateAll((buttons) =>
              buttons.map((button) => {
                const use = button.querySelector("svg use");
                const id = use && use.getAttribute("href");
                return !!id && !!document.querySelector("symbol" + id);
              }),
            );
          check(
            found.length > 0 && found.every(Boolean),
            label + "icons on " + name + ": " + found.join(),
          );
        };
        const coinsName = () =>
          sp.locator("#screen-tables-home .stat-chip .sr-only").textContent();
        await iconed("the tables home", "#screen-tables-home");
        check((await coinsName()) === "Monedas", label + "coins have a name");
        await action("go-shop");
        await low("the shop", "#shop-overlay");
        check(await noOverflow(sp), label + "the shop fits");
        const shop = await sp.evaluate(() => {
          const emoji = /\p{Extended_Pictographic}/u;
          return {
            drawn: [
              ...document.querySelectorAll(
                "#shop-overlay .shop-item, #shop-overlay .cosmetic-card",
              ),
            ].map(
              (item) =>
                !!item.querySelector("svg, .theme-swatch") &&
                !emoji.test(item.textContent),
            ),
            close: document
              .querySelector(".shop-close")
              .getAttribute("aria-label"),
            coins: document.querySelector(".shop-coins .sr-only").textContent,
            price: document
              .querySelector('[data-cosmetic-id="mel-marimba"]')
              .getAttribute("aria-label"),
          };
        });
        check(
          shop.drawn.length >= 6 && shop.drawn.every(Boolean),
          label + "every shop article is drawn: " + shop.drawn.join(),
        );
        check(
          shop.close === "Cerrar" &&
            shop.coins === "Monedas" &&
            shop.price.includes("50 monedas"),
          label + "shop names: " + JSON.stringify(shop),
        );
        await sp.locator('[data-action="close-shop"]').click();
        await action("go-treasures");
        await low("the treasures", "#screen-treasures");
        await action("go-menu");
        await sp.locator('.char-card[data-table="7"]').click();
        await low("the table introduction", "#intro-overlay .overlay-card");
        await sp.locator('[data-action="intro-done"]').click();
        await sp.reload();
        await pickProfile("Leo", sp);
        await action("go-howto");
        await low("how to play", "#screen-howto");
        await action("go-menu");
        await action("go-mascots");
        await ticked("mascot", ".mascot-card", '[aria-pressed="true"]');
        await action("mascots-back");
        await action("go-modes");
        await ticked("mode", ".mode-card", ".is-selected");
        await ticked("difficulty", "#screen-modes .chip", ".is-selected");
        await action("start-run");
        await sp.locator('[data-action="pause"]').click();
        await low("the pause dialog", "#pause-overlay .overlay-card");
        await sp.locator('[data-action="resume"]').click();
        let missed = false;
        for (let i = 0; i < 60 && (await isActive("#screen-game", sp)); i++) {
          const next = sp.locator(".choice--continue");
          if (await next.count()) {
            // Dispatched: on narrow screens the power-up tray covers it (H-53).
            await next.evaluate((button) => button.click());
            await sp.waitForTimeout(300);
            continue;
          }
          const text = await sp.locator("#game-question").textContent();
          const n = text.match(/\d+/g).map(Number);
          const answer = text.includes("\u00f7")
            ? n[0] / n[1]
            : text.includes("\u00d7")
              ? n[0] * n[1]
              : text.includes("\u2212")
                ? n[0] - n[1]
                : n.reduce((sum, v) => sum + v, 0);
          const choices = sp.locator("#choices .choice:not([disabled])");
          const values = (await choices.allTextContents()).map((v) =>
            parseInt(v, 10),
          );
          const index = values.findIndex((v) => (v === answer) === missed);
          if (index >= 0) {
            missed = true;
            await choices.nth(index).click();
          }
          await sp.waitForTimeout(900);
        }
        check(
          await sp.locator("#review-box").isVisible(),
          label + "the summary reviews the miss",
        );
        await low("the summary with its review", "#screen-summary");
        const shelf = await sp
          .locator("#badge-shelf .badge")
          .evaluateAll((badges) =>
            badges.map((badge) => ({
              text: badge.textContent,
              icon: !!badge.querySelector("svg use"),
            })),
          );
        check(
          shelf[0].icon &&
            !shelf[0].text.match(/\p{Extended_Pictographic}/u) &&
            shelf.some((b) => b.text === "invented" && !b.icon),
          label +
            "badges draw icons, unknown ids stay text: " +
            JSON.stringify(shelf),
        );
        await action("go-menu");
        await action("switch-player");
        await sp.locator('[data-action="open-parents"]').click();
        await low("the parent gate", "#parent-gate .overlay-card");
        await passGate(sp);
        await low("the parents list", "#screen-parents");
        await ticked("language", "#screen-parents .lang-btn", ".is-selected");
        await sp.locator('#screen-parents [data-lang="en"]').click();
        await action("go-profiles");
        await pickProfile("Ana", sp);
        await iconed("the tables home in English", "#screen-tables-home");
        check((await coinsName()) === "Coins", label + "coins name in English");
        await action("switch-player");
        await pickProfile("Leo", sp);
        await iconed("the menu in English", "#screen-menu");
        await sp.locator('#screen-menu [data-action="go-shop"]').click();
        // The coin is the price's unit: its ring stands out (3:1) on the
        // yellow buy buttons and on the cards she cannot afford yet.
        const coinRings = await sp.evaluate(() => {
          const canvas = document.createElement("canvas").getContext("2d", {
            willReadFrequently: true,
          });
          const lum = (colour) => {
            canvas.fillStyle = colour;
            canvas.fillRect(0, 0, 1, 1);
            const [r, g, b] = [...canvas.getImageData(0, 0, 1, 1).data].map(
              (v) => {
                const c = v / 255;
                return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
              },
            );
            return 0.2126 * r + 0.7152 * g + 0.0722 * b;
          };
          return [
            ...document.querySelectorAll(
              "#shop-overlay .shop-buy, #shop-overlay .cosmetic-card",
            ),
          ]
            .filter((box) => box.querySelector('use[href="#i-coin"]'))
            .map((box) => {
              const icon = box.querySelector('use[href="#i-coin"]').parentNode;
              const [hi, lo] = [
                lum(getComputedStyle(icon).getPropertyValue("--coin-edge")),
                lum(getComputedStyle(box).backgroundColor),
              ].sort((x, y) => y - x);
              return Math.round(((hi + 0.05) / (lo + 0.05)) * 100) / 100;
            });
        });
        check(
          coinRings.length > 3 && coinRings.every((ratio) => ratio >= 3),
          label + "coin rings on prices: " + coinRings.join(),
        );
        const buy = await sp
          .locator('.shop-item[data-powerup="joker"] .shop-buy')
          .getAttribute("aria-label");
        check(buy === "Buy Joker, 10 coins", label + "buy name: " + buy);
        check(
          (await sp.locator(".shop-close").getAttribute("aria-label")) ===
            "Close",
          label + "close is named in English",
        );
        await sp.locator('[data-action="close-shop"]').click();
        await action("switch-player");
        await sp.locator('[data-action="open-parents"]').click();
        await passGate(sp);
        await sp.locator('#screen-parents [data-lang="es"]').click();
        await sp.locator("[data-edit-id]").first().click();
        await low("the profile editor", "#screen-profile-edit");
        check(await noOverflow(sp), label + "the profile editor fits");
        await sp.locator('[data-action="open-album"]').click();
        await low("the album", "#screen-album");
        check(await noOverflow(sp), label + "the album fits");
        const shapes = await sp
          .locator("#album-legend .album-cell")
          .evaluateAll((cells) =>
            cells.map((cell) => {
              const css = getComputedStyle(cell);
              return css.borderTopStyle + " " + css.borderTopWidth;
            }),
          );
        check(
          new Set(shapes).size === 4,
          label + "album states differ by shape too: " + shapes.join(", "),
        );
        check(
          skinErrors.length === 0,
          "no browser errors (skin): " + skinErrors.join("; "),
        );
        await sp.close();
      }
      // The home screens: a map of islands to tap and a panel, at every
      // tablet size, with nothing cut or on top of something else.
      const homeSizes = [
        [1280, 800],
        [800, 1280],
        [1024, 600],
        [600, 960],
        [768, 1024],
      ];
      const measureHome = (screen) => {
        const root = document.querySelector(screen);
        const rect = (node) => node.getBoundingClientRect();
        const targets = [
          ...root.querySelectorAll(".home-map button, .home-panel .btn"),
        ].map(rect);
        const bad = [];
        targets.forEach((a, i) => {
          if (a.width < 64 || a.height < 64) {
            bad.push("small " + i + " " + [a.width, a.height].join("x"));
          }
          if (
            a.left < -0.5 ||
            a.top < -0.5 ||
            a.right > window.innerWidth + 0.5 ||
            a.bottom > window.innerHeight + 0.5
          ) {
            bad.push("outside " + i);
          }
          targets.slice(i + 1).forEach((b, j) => {
            if (
              a.left < b.right - 0.5 &&
              b.left < a.right - 0.5 &&
              a.top < b.bottom - 0.5 &&
              b.top < a.bottom - 0.5
            ) {
              bad.push("overlap " + i + "/" + (i + 1 + j));
            }
          });
        });
        const map = rect(root.querySelector(".home-map"));
        const panel = rect(root.querySelector(".home-panel"));
        return {
          count: targets.length,
          bad,
          wide: panel.left >= map.right - 0.5,
          below: panel.top >= map.bottom - 0.5,
          panelWidth: panel.width,
        };
      };
      // Blocks high of each table's character (two columns from table 6 on).
      const rowsOf = (i) => (i < 5 ? i + 1 : Math.ceil((i + 1) / 2));
      const measureCharacters = () => {
        const cards = [...document.querySelectorAll(".char-card")];
        const bodies = cards.map(
          (card) =>
            card.querySelector(".char-empty").getBoundingClientRect().height,
        );
        const inside = cards.every((card) => {
          const box = card.querySelector(".char-svg").getBoundingClientRect();
          const body = card.querySelector(".char-empty");
          const r = body.getBoundingClientRect();
          return (
            r.top >= box.top - 0.5 &&
            r.bottom <= box.bottom + 0.5 &&
            r.left >= box.left - 0.5 &&
            r.right <= box.right + 0.5
          );
        });
        return {
          bodies,
          inside,
          labels: cards.map(
            (card) => card.querySelector(".char-table").textContent,
          ),
          counts: cards.map(
            (card) => card.querySelector(".char-count").textContent,
          ),
        };
      };
      const sizeChecks = async (hp, screen, label, targets) => {
        for (const [width, height] of homeSizes) {
          await hp.setViewportSize({ width, height });
          const found = await hp.evaluate(measureHome, screen);
          const at = label + width + "x" + height + " " + screen + " ";
          check(
            found.count === targets && found.bad.length === 0,
            at + "targets: " + found.count + " " + found.bad.join(", "),
          );
          check(
            width > height ? found.wide : found.below,
            at + "the panel is beside the map, or under it",
          );
          if (width >= 1280) {
            check(
              Math.abs(found.panelWidth - 480) < 1,
              at + "panel of 480: " + found.panelWidth,
            );
          }
        }
        await hp.setViewportSize({ width: 390, height: 844 });
        check(await noOverflow(hp), label + screen + " 390 no sideways scroll");
        check(
          await hp.evaluate(
            (root) =>
              [...document.querySelectorAll(root + " .home-map button")].every(
                (node) => {
                  const r = node.getBoundingClientRect();
                  return r.left >= 0 && r.right <= window.innerWidth;
                },
              ) &&
              document
                .querySelector(root + " .home-panel .btn--primary")
                .getBoundingClientRect().bottom <= window.innerHeight,
            screen,
          ),
          label + screen + " 390: islands whole, main button without scrolling",
        );
      };
      for (const [lang, label7] of [
        ["es", "Tabla del 7"],
        ["en", "7 times table"],
      ]) {
        const hp = await browser.newPage({
          viewport: { width: 1280, height: 800 },
          reducedMotion: "reduce",
          colorScheme: "light",
        });
        const homeErrors = [];
        hp.on("pageerror", (error) => homeErrors.push(error.message));
        await hp.goto(url);
        await hp.locator('#language-grid [data-lang="' + lang + '"]').click();
        const owner = (theme) => [
          {
            id: "p1",
            name: "Maximilianoarredondo",
            settings: { mainMode: "tables", sound: false, theme },
            progress: {
              coins: 99999,
            },
          },
        ];
        await seedProfiles(owner("day"), "p1", hp);
        await pickProfile("Maximilianoarredondo", hp);
        const label = "home " + lang + " ";
        // 10 islands, theme, start, 3 tiles, 3 links.
        await sizeChecks(hp, "#screen-tables-home", label, 18);
        for (const [width, height] of [...homeSizes, [390, 844]]) {
          await hp.setViewportSize({ width, height });
          const found = await hp.evaluate(measureCharacters);
          const at = label + width + "x" + height + " ";
          check(
            found.bodies.length === 10 &&
              found.bodies[0] >= found.bodies[9] * 0.5 &&
              found.bodies.every((h, a) =>
                found.bodies.every(
                  (other, b) => rowsOf(a) > rowsOf(b) || h <= other + 0.5,
                ),
              ),
            at + "characters grow with their table: " + found.bodies.join(),
          );
          check(found.inside, at + "characters are whole");
          check(
            found.labels[6] === label7 &&
              found.counts.every((text) => /^\d+\/10$/.test(text)),
            at + "island texts: " + found.labels[6] + " " + found.counts[0],
          );
        }
        // Turning the tablet keeps the screen and every island.
        await hp.setViewportSize({ width: 1280, height: 800 });
        await hp.setViewportSize({ width: 800, height: 1280 });
        const turned = await hp.evaluate(measureHome, "#screen-tables-home");
        check(
          turned.below && turned.count === 18,
          label + "turning the tablet moves the panel under the map",
        );
        for (const theme of ["day", "night"]) {
          await seedProfiles(owner(theme), "p1", hp);
          await pickProfile("Maximilianoarredondo", hp);
          const found = await hp.evaluate(scanContrast, "#screen-tables-home");
          check(
            found.length === 0,
            label + theme + " contrast: " + JSON.stringify(found),
          );
        }
        // The classic home: the same panel, with the modes as islands.
        const classic = (theme) => [
          {
            ...owner(theme)[0],
            settings: { mainMode: "mix", sound: false, theme },
            progress: { coins: 99999, treasures: 3 },
          },
        ];
        await hp.setViewportSize({ width: 1280, height: 800 });
        await seedProfiles(classic("day"), "p1", hp);
        await pickProfile("Maximilianoarredondo", hp);
        // 5 islands, theme, start, 3 tiles, 2 links.
        await sizeChecks(hp, "#screen-menu", label, 12);
        await hp.setViewportSize({ width: 1280, height: 800 });
        for (const mode of ["add", "sub", "mul", "div", "mix"]) {
          await hp.locator('[data-home-mode="' + mode + '"]').click();
          check(
            (await isActive("#screen-modes", hp)) &&
              (await hp
                .locator('.mode-card[data-mode="' + mode + '"]')
                .getAttribute("aria-checked")) === "true",
            label + "the " + mode + " island opens its mode",
          );
          await hp.locator('#screen-modes [data-action="go-menu"]').click();
        }
        check(
          (await hp.locator("#menu-title").textContent()).includes(
            "Maximilianoarredondo",
          ) &&
            (await hp.locator("#menu-title").textContent()).startsWith(
              lang === "es" ? "¡Hola" : "Hi",
            ),
          label + "the classic home greets by name",
        );
        check(
          (await hp.locator("#menu-coins").textContent()) === "99999" &&
            (await hp.locator("#menu-treasures").textContent()) === "3" &&
            (await hp.locator("#menu-badges").textContent()) === "0",
          label + "the classic home keeps its counters",
        );
        await hp.locator("#menu-mascot").click();
        check(
          (await hp.locator("#menu-mascot").getAttribute("data-reaction")) !==
            "neutral",
          label + "the classic home's mascot answers a poke",
        );
        for (const theme of ["day", "night"]) {
          await seedProfiles(classic(theme), "p1", hp);
          await pickProfile("Maximilianoarredondo", hp);
          const found = await hp.evaluate(scanContrast, "#screen-menu");
          check(
            found.length === 0,
            label + theme + " menu contrast: " + JSON.stringify(found),
          );
        }
        // The theme button cycles day, night and automatic, on both homes.
        const names =
          lang === "es"
            ? { auto: "Automático", day: "Día", night: "Noche" }
            : { auto: "Automatic", day: "Day", night: "Night" };
        const themeState = (screen) =>
          hp.evaluate((root) => {
            const button = document.querySelector(root + " .theme-toggle");
            const use = button.querySelector("use").getAttribute("href");
            return {
              setting: button.getAttribute("data-theme-setting"),
              shown: button.textContent.trim(),
              named: button.getAttribute("aria-label"),
              icon: use,
              drawn: !!document.querySelector("symbol" + use),
              theme: document.documentElement.dataset.theme,
              focused: document.activeElement === button,
              here: document
                .querySelector(root)
                .classList.contains("is-active"),
            };
          }, screen);
        const themeIs = async (screen, setting, theme, what) => {
          const found = await themeState(screen);
          const icon = { auto: "#i-auto", day: "#i-sun", night: "#i-moon" };
          check(
            found.here &&
              found.setting === setting &&
              found.theme === theme &&
              found.shown === names[setting] &&
              found.named.endsWith(": " + names[setting]) &&
              found.icon === icon[setting] &&
              found.drawn,
            label + screen + " " + what + ": " + JSON.stringify(found),
          );
          return found;
        };
        for (const [screen, profiles] of [
          ["#screen-tables-home", owner],
          ["#screen-menu", classic],
        ]) {
          const other = {
            ...owner("night")[0],
            id: "p2",
            name: "Leo",
          };
          await seedProfiles([...profiles("auto"), other], "p1", hp);
          await pickProfile("Maximilianoarredondo", hp);
          await themeIs(screen, "auto", "day", "starts automatic");
          await hp.emulateMedia({ colorScheme: "dark" });
          await hp.waitForFunction(
            (want) => document.documentElement.dataset.theme === want,
            "night",
          );
          await themeIs(screen, "auto", "night", "follows the system");
          await hp.emulateMedia({ colorScheme: "light" });
          await hp.waitForFunction(
            (want) => document.documentElement.dataset.theme === want,
            "day",
          );
          await themeIs(screen, "auto", "day", "follows the system back");
          const toggle = hp.locator(screen + " .theme-toggle");
          for (const [setting, theme] of [
            ["day", "day"],
            ["night", "night"],
            ["auto", "day"],
            ["day", "day"],
            ["night", "night"],
          ]) {
            await toggle.click();
            const found = await themeIs(screen, setting, theme, "tap");
            check(
              found.focused,
              label + screen + " the button keeps the focus",
            );
          }
          await hp.reload();
          await pickProfile("Maximilianoarredondo", hp);
          await themeIs(screen, "night", "night", "survives a reload");
          await hp.locator(screen + ' [data-action="switch-player"]').click();
          await hp.locator('[data-action="open-parents"]').click();
          await passGate(hp);
          await hp.locator('[data-edit-id="p1"]').click();
          check(
            (await hp.locator("#edit-theme").inputValue()) === "night",
            label + "the parents' editor shows the chosen theme",
          );
          await seedProfiles([...profiles("day"), other], "p1", hp);
          await pickProfile("Leo", hp);
          check(
            (await themeState("#screen-tables-home")).setting === "night",
            label + "each profile shows its own theme",
          );
        }
        // A second tap lands on the theme button again: it never moves, not
        // even with long counters that leave the row nearly full.
        await hp.setViewportSize({ width: 1280, height: 800 });
        const rich = classic("auto");
        rich[0].progress = { coins: 99999, treasures: 999 };
        await seedProfiles(rich, "p1", hp);
        await pickProfile("Maximilianoarredondo", hp);
        const boxes = [];
        for (let i = 0; i < 3; i++) {
          const box = await hp
            .locator("#screen-menu .theme-toggle")
            .boundingBox();
          boxes.push([box.x, box.y, box.width].map(Math.round).join("/"));
          await hp.locator("#screen-menu .theme-toggle").click();
        }
        check(
          new Set(boxes).size === 1,
          label + "the theme button stays put: " + boxes.join(" "),
        );
        check(
          homeErrors.length === 0,
          "no browser errors (home): " + homeErrors.join("; "),
        );
        await hp.close();
      }
    }
    console.log(
      checks +
        " browser checks passed in " +
        engine +
        (process.env.BROWSER_CHANNEL
          ? " (" + process.env.BROWSER_CHANNEL + ")"
          : "") +
        " " +
        browser.version() +
        ": rounds, learning, rewards, shop, navigation, pause, timeout, offline and mobile.",
    );
  } finally {
    await browser.close();
  }
})()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => server.close());
