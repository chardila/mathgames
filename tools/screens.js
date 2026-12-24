"use strict";
// Captures every screen and dialog, by day and by night, to review the look.
// Usage: node tools/screens.js <prefix> [--home]
// --home: only the two home screens, at the tablet and phone sizes.
// Saves docs/screenshots/fase-2/<prefix>-<day|night>-<land|port>-<screen>.png
// Math.random is seeded and the clock is paused, so two runs give the same
// pictures and `compare -metric AE` can tell whether a screen changed.
const fs = require("node:fs");
const path = require("node:path");
const http = require("node:http");
const { chromium } = require("playwright");

const root = path.join(__dirname, "..");
// SCREENS_DIR: another folder, for throwaway comparisons.
const outDir =
  process.env.SCREENS_DIR || path.join(root, "docs", "screenshots", "fase-2");
const prefix = process.argv[2];
const homeOnly = process.argv[3] === "--home";
if (!prefix || !/^[\w.-]+$/.test(prefix)) {
  console.error("Usage: node tools/screens.js <prefix> [--home]");
  process.exit(1);
}
const mime = {
  ".html": "text/html",
  ".js": "application/javascript",
  ".css": "text/css",
  ".json": "application/json",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".webp": "image/webp",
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

const TODAY = "2026-12-21";
const progress = {
  coins: 120,
  lastPlayed: TODAY,
  badges: ["first_treasure"],
  collection: ["gem-ruby"],
  inventory: { joker: 1 },
};
const STORE = {
  version: 1,
  lastId: "p1",
  profiles: [
    {
      id: "p1",
      name: "Ana",
      settings: { mascotChosen: true, mainMode: "tables", sound: false },
      progress,
    },
    {
      id: "p2",
      name: "Leo",
      settings: {
        mascotChosen: true,
        mainMode: "mix",
        sound: false,
        quick: true,
      },
      progress,
    },
  ],
};
const VIEWPORTS = {
  land: { width: 1280, height: 800 },
  port: { width: 800, height: 1280 },
};
const HOME_VIEWPORTS = {
  short: { width: 1024, height: 600 },
  p600: { width: 600, height: 960 },
  phone: { width: 390, height: 844 },
};

async function openPage(browser, url, theme, size, language) {
  const context = await browser.newContext({
    viewport: VIEWPORTS[size] || HOME_VIEWPORTS[size],
    reducedMotion: "reduce",
    colorScheme: theme === "night" ? "dark" : "light",
    serviceWorkers: "block",
  });
  const page = await context.newPage();
  page.on("pageerror", (error) => {
    console.error("pageerror:", error.message);
    process.exitCode = 1;
  });
  await page.addInitScript(() => {
    let seed = 7;
    Math.random = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
  });
  await page.clock.install({ time: new Date(TODAY + "T09:59:00") });
  await page.goto(url);
  await page.clock.pauseAt(new Date(TODAY + "T10:00:00"));
  if (language) {
    await page.evaluate((value) => {
      localStorage.setItem("ms_lang", JSON.stringify("es"));
      localStorage.setItem("ms_profiles", JSON.stringify(value));
    }, STORE);
    await page.reload();
    await page.clock.runFor(1000);
  }
  const shot = async (name) => {
    // Let entrance animations, toasts and pending timeouts of the step finish.
    await page.clock.runFor(2500);
    await page.evaluate(() => document.fonts.ready);
    const file = path.join(
      outDir,
      [prefix, theme, size, name].join("-") + ".png",
    );
    await page.screenshot({
      path: file,
      fullPage: true,
      animations: "disabled",
    });
  };
  const click = async (selector) => {
    await page.locator(selector).first().click();
    await page.clock.runFor(500);
  };
  const action = (name) =>
    click('.screen.is-active [data-action="' + name + '"]');
  const pick = (name) =>
    click('#profile-grid .profile-btn:has-text("' + name + '")');
  const passGate = async () => {
    const [a, b, c, d] = (await page.locator("#gate-question").textContent())
      .match(/\d+/g)
      .map(Number);
    await page.locator("#gate-input").fill(String((a - b) * c + d));
    await click('[data-action="gate-ok"]');
  };
  const visible = (selector) => page.locator(selector).isVisible();
  return { context, page, shot, click, action, pick, passGate, visible };
}

// Answer every task of a quick classic round; the first one wrong.
async function playRound(p) {
  let missed = false;
  for (let i = 0; i < 80; i++) {
    if (!(await p.visible("#screen-game.is-active"))) return;
    if (await p.visible(".choice--continue")) {
      await p.click(".choice--continue");
      continue;
    }
    const text = await p.page.locator("#game-question").textContent();
    const numbers = (text.match(/\d+/g) || []).map(Number);
    const [x, y] = numbers;
    const answer = text.includes("÷")
      ? x / y
      : text.includes("×")
        ? x * y
        : text.includes("−")
          ? x - y
          : numbers.reduce((sum, n) => sum + n, 0);
    const choices = p.page.locator("#choices .choice:not([disabled])");
    const values = (await choices.allTextContents()).map((v) =>
      parseInt(v, 10),
    );
    const index = values.findIndex((v) => (v === answer) === missed);
    if (index < 0) {
      await p.page.clock.runFor(500);
      continue;
    }
    missed = true;
    await choices.nth(index).click();
    await p.page.clock.runFor(1500);
  }
  throw new Error("the round did not finish");
}

async function capture(browser, url, theme, size) {
  let p = await openPage(browser, url, theme, size, false);
  await p.shot("language");
  await p.context.close();

  p = await openPage(browser, url, theme, size, true);
  await p.shot("profiles");
  await p.pick("Ana");
  await p.shot("tables-home");
  await p.action("go-shop");
  await p.shot("shop");
  await p.click('[data-action="close-shop"]');
  await p.action("go-treasures");
  await p.shot("treasures");
  await p.action("go-menu");
  await p.action("go-mascots");
  await p.shot("mascots");
  await p.action("mascots-back");
  await p.click('.char-card[data-table="7"]');
  await p.shot("intro");
  await p.click('[data-action="intro-done"]');
  if (await p.visible("#screen-game.is-active")) {
    await p.click('[data-action="pause"]');
    await p.click('[data-action="quit"]');
  }
  await p.action("start-tables");
  if (await p.visible("#intro-overlay")) {
    await p.click('[data-action="intro-done"]');
  }
  await p.shot("game-tables");
  await p.context.close();

  p = await openPage(browser, url, theme, size, true);
  await p.pick("Leo");
  await p.shot("menu");
  await p.action("go-howto");
  await p.shot("howto");
  await p.action("go-menu");
  await p.action("go-modes");
  await p.shot("modes");
  await p.action("start-run");
  await p.shot("game-classic");
  await p.click('[data-action="pause"]');
  await p.shot("pause");
  await p.click('[data-action="resume"]');
  await playRound(p);
  await p.shot("summary");
  await p.context.close();

  p = await openPage(browser, url, theme, size, true);
  await p.click('[data-action="open-parents"]');
  await p.shot("gate");
  await p.passGate();
  await p.shot("parents");
  await p.click("#parent-profiles [data-edit-id]");
  await p.shot("profile-edit");
  await p.click('[data-action="open-album"]');
  await p.shot("album");
  await p.context.close();

  p = await openPage(browser, url, theme, size, true);
  await p.pick("Leo");
  await p.click('.screen.is-active [data-action="go-modes"]');
  await p.click('[data-mode="columns"]');
  await p.click('#screen-modes [data-action="start-run"]');
  await p.shot("columns");
  await p.context.close();
}

async function captureHomes(browser, url, theme, size) {
  for (const [name, screen] of [
    ["Ana", "tables-home"],
    ["Leo", "menu"],
  ]) {
    const p = await openPage(browser, url, theme, size, true);
    await p.pick(name);
    await p.shot(screen);
    await p.context.close();
  }
}

(async () => {
  fs.mkdirSync(outDir, { recursive: true });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const url = "http://127.0.0.1:" + server.address().port;
  const browser = await chromium.launch({ headless: true });
  try {
    for (const theme of ["day", "night"]) {
      const sizes = Object.keys(
        homeOnly ? { ...VIEWPORTS, ...HOME_VIEWPORTS } : VIEWPORTS,
      );
      for (const size of sizes) {
        await (homeOnly ? captureHomes : capture)(browser, url, theme, size);
        console.log("captured", theme, size);
      }
    }
  } finally {
    await browser.close();
    server.close();
  }
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
