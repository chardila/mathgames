"use strict";
// Browser checks for the small findings of docs/BACKLOG.md (H-46 to H-62).
// Apart from browser.test.js so they run in seconds.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const http = require("node:http");
const { chromium } = require("playwright");
const root = path.join(__dirname, "..");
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

// Every check runs, so one failure does not hide the rest.
let checks = 0;
const failures = [];
function check(value, message) {
  checks++;
  if (!value) failures.push(message);
}

(async () => {
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const url = "http://127.0.0.1:" + server.address().port;
  const browser = await chromium.launch({ headless: true });

  // A page with one saved profile, already inside its home.
  // Each one closes the last: many open contexts run out of resources.
  let previous = null;
  async function open(width, height, options = {}) {
    if (previous) await previous.close();
    const context = await browser.newContext({
      viewport: { width, height },
      reducedMotion: options.motion ? "no-preference" : "reduce",
      serviceWorkers: "block",
    });
    previous = context;
    const page = await context.newPage();
    page.on("pageerror", (error) => failures.push(error.message));
    await page.goto(url);
    await page.evaluate(
      ([lang, profile]) => {
        localStorage.setItem("ms_lang", lang);
        localStorage.setItem(
          "ms_profiles",
          JSON.stringify({ version: 1, lastId: "p1", profiles: [profile] }),
        );
      },
      [
        options.lang || "es",
        {
          id: "p1",
          name: options.name || "Ana",
          settings: {
            mascotChosen: true,
            mainMode: "mul",
            ...options.settings,
          },
          progress: { lastPlayed: "2026-01-01", ...options.progress },
        },
      ],
    );
    await page.reload();
    await page
      .locator('#language-grid [data-lang="' + (options.lang || "es") + '"]')
      .click();
    await page.locator("#profile-grid .profile-btn").first().click();
    return page;
  }
  const act = (page, action) =>
    page.locator('.screen.is-active [data-action="' + action + '"]').click();
  const startMode = async (page, mode) => {
    await act(page, "go-modes");
    await page.locator('.mode-card[data-mode="' + mode + '"]').click();
    await act(page, "start-run");
  };
  const rect = (page, selector) =>
    page
      .locator(selector)
      .first()
      .evaluate((el) => el.getBoundingClientRect().toJSON());
  const noScroll = (page) =>
    page.evaluate(
      () =>
        document.documentElement.scrollHeight - window.innerHeight <= 0 &&
        document.documentElement.scrollWidth - window.innerWidth <= 0,
    );

  try {
    /* H-62: columns */
    {
      const p = await open(1280, 800);
      await startMode(p, "columns");
      await p.locator("#col-mascot").click();
      check(
        (await p.locator("#col-mascot").getAttribute("data-reaction")) !==
          "neutral",
        "H-62: touching the columns mascot makes it react",
      );
    }
    {
      const p = await open(1280, 800);
      // 99 × 9: both columns carry.
      await p.evaluate(() => (Math.random = () => 0.9999));
      await startMode(p, "columns");
      const write = async (name, value) => {
        await p.locator('#col-grid [data-box="' + name + '"]').click();
        await p.locator('#col-pad [data-key="' + value + '"]').click();
      };
      const submit = () => p.locator("#col-check").click();
      const feedback = () => p.locator("#col-feedback").textContent();
      await write("r0", 1);
      await write("r1", 0);
      await submit();
      await write("r1", 9);
      await write("c2", 7);
      await write("r2", 7);
      await submit();
      check(
        !/escribe|write/.test(await feedback()),
        "H-62: a first carry miss is a hint, not the sum: " +
          (await feedback()),
      );
    }
    {
      const p = await open(1280, 800);
      // 12 × 2: nothing is carried.
      await p.evaluate(() => (Math.random = () => 0));
      await startMode(p, "columns");
      await p.locator('#col-grid [data-box="r0"]').click();
      await p.locator('#col-pad [data-key="4"]').click();
      await p.locator('#col-grid [data-box="r1"]').click();
      await p.locator('#col-pad [data-key="7"]').click();
      await p.locator("#col-check").click();
      const text = await p.locator("#col-feedback").textContent();
      check(
        /decenas/.test(text) && !/llevas/.test(text),
        "H-62: no carry, no mention of it: " + text,
      );
      await p
        .locator('#settings-language-grid [data-lang="en"]')
        .evaluate((el) => el.click());
      const labels = await p
        .locator('[data-key="del"]')
        .evaluateAll((list) => list.map((el) => el.getAttribute("aria-label")));
      check(
        labels.every((label) => label === "Delete"),
        "H-62: every delete key follows the language: " + labels,
      );
    }
    {
      const p = await open(1280, 800);
      await act(p, "go-howto");
      check(
        (await p.locator("#screen-howto .howto-list").textContent()).includes(
          "como en el cuaderno",
        ),
        "H-62: how to play names Columns",
      );
    }

    /* H-57: the mascot as identity */
    {
      const p = await open(1280, 800, { name: "Leo" });
      await act(p, "go-mascots");
      check(
        (await p.locator("#mascots-title").textContent()).includes("Leo"),
        "H-57: the picker says whose mascot it is",
      );
    }
    {
      const p = await open(1280, 800, {
        settings: { mainMode: "tables" },
        progress: { cosmetics: ["acc-hat"] },
      });
      check(
        (await p.locator('[data-toast="refund"]').count()) === 1,
        "H-57: the refund is announced",
      );
      await act(p, "start-tables");
      check(
        (await p.locator('[data-toast="refund"]').count()) === 0,
        "H-57: the refund notice does not follow into the round",
      );
    }

    /* H-54: the homes */
    for (const [w, h] of [
      [601, 880],
      [481, 850],
    ]) {
      const p = await open(w, h, { name: "Maximilianoarredondo" });
      check(await noScroll(p), "H-54: classic home fits " + w + "x" + h);
    }
    {
      const p = await open(1280, 721, { settings: { mainMode: "tables" } });
      check(await noScroll(p), "H-54: tables home fits 1280x721");
    }
    for (const [w, h] of [
      [667, 375],
      [740, 360],
    ]) {
      const p = await open(w, h, { settings: { mainMode: "tables" } });
      const widths = await p
        .locator(".char-card")
        .evaluateAll((list) =>
          list.map((el) => el.getBoundingClientRect().width),
        );
      check(
        Math.min(...widths) >= 64,
        "H-54: table islands are 64px wide at " +
          w +
          "x" +
          h +
          ": " +
          Math.min(...widths),
      );
    }
    {
      const p = await open(1280, 800);
      const group = p.locator(".home-modes");
      check(
        (await group.getAttribute("role")) === "group" &&
          !!(await group.getAttribute("aria-label")),
        "H-54: the mode islands are a named group",
      );
    }

    /* H-58: full-window screens */
    for (const screen of ["treasures", "mascots"]) {
      const p = await open(800, 1280);
      await act(p, "go-" + screen);
      const grid = await rect(
        p,
        "#screen-" + screen + " .split-map > :last-child",
      );
      const map = await rect(p, "#screen-" + screen + " .split-map");
      check(
        grid.height >= map.height * 0.75,
        "H-58: upright, " +
          screen +
          " fills the sea: " +
          Math.round(grid.height) +
          " of " +
          Math.round(map.height),
      );
      check(await noScroll(p), "H-58: and " + screen + " still fits");
    }
    {
      const p = await open(390, 844);
      await act(p, "go-shop");
      await p
        .locator(".shop-overlay:not([hidden]) .shop-card")
        .evaluate((card) => (card.scrollTop = card.scrollHeight));
      const close = await rect(p, ".shop-card .shop-close");
      const card = await rect(p, ".shop-overlay:not([hidden]) .shop-card");
      check(
        close.top >= card.top && close.bottom <= card.bottom,
        "H-58: the shop's close button stays while scrolling",
      );
    }
    {
      const p = await open(390, 844, { lang: "en" });
      await act(p, "go-modes");
      const split = await p
        .locator(".mode-card .mode-name")
        .evaluateAll((list) =>
          list
            .filter((el) => {
              const range = document.createRange();
              range.selectNodeContents(el);
              return range.getClientRects().length > 1;
            })
            .map((el) => el.textContent),
        );
      check(!split.length, "H-58: no mode name is split: " + split);
      check(
        (await p
          .locator(".mode-card .mode-desc")
          .first()
          .evaluate((el) => getComputedStyle(el).display)) !== "none",
        "H-58: screen readers keep the mode description",
      );
    }
    {
      const p = await open(1024, 600, { settings: { mainMode: "tables" } });
      // The summary with its chest open and a review, without playing it.
      await p.evaluate(() => {
        document
          .querySelectorAll(".screen")
          .forEach((s) => s.classList.remove("is-active"));
        document.getElementById("screen-summary").classList.add("is-active");
        document.body.classList.add("is-full");
        document.getElementById("treasure-reveal").hidden = false;
        document.getElementById("treasure-reveal").innerHTML =
          '<div class="treasure-reveal-name">Gema de Rubí</div>';
        document.getElementById("sum-streak-tile").hidden = true;
        document.getElementById("review-box").hidden = false;
        document.getElementById("review-list").innerHTML =
          "<li>6 × 7 = 42</li><li>8 × 7 = 56</li><li>6 × 8 = 48</li>";
      });
      const review = await rect(p, "#review-box");
      const map = await rect(p, "#screen-summary .split-map");
      check(
        review.bottom <= map.bottom + 1,
        "H-58: at 1024x600 the review is in view: " +
          Math.round(review.bottom) +
          " of " +
          Math.round(map.bottom),
      );
      const tiles = await p
        .locator("#screen-summary .summary-tile:visible")
        .evaluateAll((list) =>
          list.map((el) => el.getBoundingClientRect().toJSON()),
        );
      const grid = await rect(p, "#screen-summary .summary-grid");
      const lastRow = tiles.filter(
        (tile) => tile.top === tiles[tiles.length - 1].top,
      );
      check(
        Math.max(...lastRow.map((tile) => tile.right)) >= grid.right - 1,
        "H-58: three figures leave no hole",
      );
    }

    /* H-51: the marker does not cover the number it stands on */
    for (const [w, h] of [
      [1280, 800],
      [800, 1280],
    ]) {
      const p = await open(w, h);
      await startMode(p, "add");
      const pin = await rect(p, ".map-marker-pin");
      const num = await rect(p, ".map-station.is-current .map-station-num");
      check(
        pin.bottom <= num.top + 1,
        "H-51: the pin clears the number at " +
          w +
          "x" +
          h +
          ": " +
          Math.round(pin.bottom) +
          " vs " +
          Math.round(num.top),
      );
    }

    /* H-52: the marker follows the curve while it moves */
    {
      const p = await open(1280, 800, {
        motion: true,
        settings: { choices: true },
      });
      await startMode(p, "add");
      const off = await p.evaluate(async () => {
        const marker = document.getElementById("map-marker");
        const path = document.getElementById("map-path");
        const length = path.getTotalLength();
        let worst = 0;
        // Draw the route's stations one by one, as answers would.
        for (let step = 0; step < 4; step++) {
          const text = document.getElementById("game-question").textContent;
          const sum = text.match(/\d+/g).reduce((a, b) => a + Number(b), 0);
          [...document.querySelectorAll("#choices button")]
            .find((b) => b.textContent.trim() === String(sum))
            .click();
          await new Promise((r) => setTimeout(r, 100));
          const moving = marker.getAnimations();
          if (!moving.length) return 999;
          moving.forEach((a) => {
            a.pause();
            a.currentTime = 300;
          });
          const m = new DOMMatrix(getComputedStyle(marker).transform);
          let best = Infinity;
          for (let i = 0; i <= 2000; i++) {
            const q = path.getPointAtLength((i / 2000) * length);
            best = Math.min(best, Math.hypot(q.x - m.e, q.y - m.f));
          }
          worst = Math.max(worst, best);
          moving.forEach((a) => a.play());
          await new Promise((r) => setTimeout(r, 2500));
        }
        return worst;
      });
      check(off < 2, "H-52: mid-move the marker is on the path: " + off);
    }

    /* A main button never splits a word on a phone */
    for (const [w, h, settings, selector] of [
      [390, 844, { choices: false }, "#numpad-wrap .check-btn"],
      [667, 375, { mainMode: "tables" }, ".screen.is-active .btn--xl"],
    ]) {
      const p = await open(w, h, { settings });
      if (settings.choices === false) await startMode(p, "add");
      const whole = await p
        .locator(selector)
        .first()
        .evaluate((el) => {
          const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
          const range = document.createRange();
          let ok = true;
          for (let node; (node = walker.nextNode()); ) {
            for (const word of node.textContent.matchAll(/\S+/g)) {
              range.setStart(node, word.index);
              range.setEnd(node, word.index + word[0].length);
              ok = ok && range.getClientRects().length === 1;
            }
          }
          return ok;
        });
      check(whole, "no split word in the main button at " + w + "x" + h);
    }

    /* H-46: typing upright leaves the map room */
    for (const [w, h, share] of [
      [600, 960, 0.34],
      [768, 1024, 0.38],
    ]) {
      const p = await open(w, h, { settings: { choices: false } });
      await startMode(p, "add");
      const map = await rect(p, "#map-svg");
      check(
        map.height / h >= share,
        "H-46: typed map share at " +
          w +
          "x" +
          h +
          ": " +
          (map.height / h).toFixed(2),
      );
      const keys = await p
        .locator("#numpad .key")
        .evaluateAll((list) =>
          list.map((el) => el.getBoundingClientRect().toJSON()),
        );
      const button = await rect(p, "#numpad-wrap .check-btn");
      check(
        keys.every(
          (k) => k.height >= 48 && k.width >= 48 && k.right <= button.left,
        ) && button.bottom <= h,
        "H-46: keys and Check are side by side, keys 48px at " + w + "x" + h,
      );
    }
  } finally {
    await browser.close();
    server.close();
  }
  if (failures.length) {
    console.error(failures.join("\n"));
    console.error(failures.length + " of " + checks + " checks failed");
    process.exitCode = 1;
  } else {
    console.log(checks + " detail checks passed");
  }
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
