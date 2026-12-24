"use strict";
// Performance sweep of the classic round with the CPU slowed down 4x.
// Usage: node tools/perf-check.js
// Plays about 10 s of a timed (blitz) classic round at 1280x800, answering
// right and wrong, and reports long tasks (>50 ms), slow frames and the most
// CSS animations running at once (information only, H-45). Exits with 1 above
// the limits (a long task over 100 ms, or more than 5 % of the frames over
// 34 ms). It does not measure a real tablet's GPU.
const fs = require("node:fs");
const path = require("node:path");
const http = require("node:http");
const { chromium } = require("playwright");

const root = path.join(__dirname, "..");
const MAX_LONG_TASK_MS = 100;
const SLOW_FRAME_MS = 34; // two missed frames at 60 Hz
const MAX_SLOW_FRAMES = 0.05;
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

const store = {
  version: 1,
  lastId: "p1",
  profiles: [
    {
      id: "p1",
      name: "Ana",
      settings: {
        mascotChosen: true,
        mainMode: "mul",
        sound: false,
        timer: true,
        blitz: true,
      },
    },
  ],
};

(async () => {
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const url = "http://127.0.0.1:" + server.address().port;
  const browser = await chromium.launch({ headless: true });
  let failed = false;
  try {
    const context = await browser.newContext({
      viewport: { width: 1280, height: 800 },
      serviceWorkers: "block",
    });
    const page = await context.newPage();
    page.on("pageerror", (error) => console.error("pageerror:", error.message));
    const cdp = await context.newCDPSession(page);
    await page.goto(url);
    await page.evaluate((value) => {
      localStorage.setItem("ms_lang", JSON.stringify("es"));
      localStorage.setItem("ms_profiles", JSON.stringify(value));
    }, store);
    await page.reload();
    await page
      .locator("#profile-grid .profile-btn")
      .filter({ hasText: "Ana" })
      .click();
    await page.locator('.screen.is-active [data-action="go-modes"]').click();
    await page.locator('[data-mode="mul"]').click();
    await page.locator('#screen-modes [data-action="start-run"]').click();
    await page.locator("#screen-game.is-active").waitFor();

    await page.evaluate((slowMs) => {
      window.__perf = {
        longTasks: [],
        maxAnimations: 0,
        frames: 0,
        slowFrames: 0,
        worstFrame: 0,
      };
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          window.__perf.longTasks.push(Math.round(entry.duration));
        }
      }).observe({ entryTypes: ["longtask"] });
      let last = performance.now();
      const frame = (time) => {
        const gap = time - last;
        last = time;
        window.__perf.frames++;
        if (gap > slowMs) window.__perf.slowFrames++;
        window.__perf.worstFrame = Math.max(window.__perf.worstFrame, gap);
        requestAnimationFrame(frame);
      };
      requestAnimationFrame(frame);
      setInterval(() => {
        const running = document
          .getAnimations()
          .filter((animation) => animation.playState === "running").length;
        const names = document
          .getAnimations()
          .filter((a) => a.playState === "running")
          .map(
            (a) =>
              (a.animationName || a.transitionProperty) +
              "@" +
              ((a.effect &&
                a.effect.target &&
                (a.effect.target.id || a.effect.target.className)) ||
                ""),
          );
        if (names.length > window.__perf.maxAnimations)
          window.__perf.peak = names;
        window.__perf.maxAnimations = Math.max(
          window.__perf.maxAnimations,
          running,
        );
      }, 50);
    }, SLOW_FRAME_MS);
    await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });

    const start = Date.now();
    let answered = 0;
    while (Date.now() - start < 10000) {
      const question = await page.locator("#game-question").innerText();
      const match = question.match(/(\d+)\s*[×x]\s*(\d+)/);
      const choices = page.locator("#choices .choice");
      if (match && (await choices.count())) {
        const right = String(Number(match[1]) * Number(match[2]));
        // Every third answer is wrong to exercise the error path too.
        const target =
          answered % 3 === 2
            ? choices.filter({ hasNotText: new RegExp("^" + right + "$") })
            : choices.filter({ hasText: new RegExp("^" + right + "$") });
        await target
          .first()
          .click({ timeout: 3000 })
          .catch(() => {});
        answered++;
      }
      await page.waitForTimeout(700);
    }
    await page.waitForTimeout(800);
    const result = await page.evaluate(() => window.__perf);
    await cdp.send("Emulation.setCPUThrottlingRate", { rate: 1 });
    const worst = Math.max(0, ...result.longTasks);
    console.log("answers given:", answered);
    console.log(
      "long tasks (>50 ms):",
      result.longTasks.length,
      result.longTasks,
    );
    console.log("peak:", JSON.stringify(result.peak));
    console.log("worst long task (ms):", worst);
    const slow = result.frames ? result.slowFrames / result.frames : 1;
    console.log(
      "slow frames (>" + SLOW_FRAME_MS + " ms):",
      result.slowFrames + "/" + result.frames,
      "worst (ms):",
      Math.round(result.worstFrame),
    );
    console.log("max simultaneous running animations:", result.maxAnimations);
    if (worst > MAX_LONG_TASK_MS) {
      console.log("FLAG: long task over", MAX_LONG_TASK_MS, "ms");
      failed = true;
    }
    if (slow > MAX_SLOW_FRAMES) {
      console.log("FLAG: more than", MAX_SLOW_FRAMES * 100, "% slow frames");
      failed = true;
    }
    await context.close();
  } finally {
    await browser.close();
    server.close();
  }
  if (failed) process.exitCode = 1;
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
