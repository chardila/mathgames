"use strict";
// Captures the game screen (classic and tables rounds) for visual comparison.
// Usage: node tools/screenshots.js <prefix> [day|night] [sizes] [mapTheme] [--timer] [--typed]
// sizes: comma-separated names from VIEWPORTS (default "land,port");
// mapTheme: a shop map theme id (ocean, forest, sunset, galaxy) to equip.
// Saves docs/screenshots/fase-1/<prefix>-<day|night>-<clasico|tablas>-<size>.png
const fs = require("node:fs");
const path = require("node:path");
const http = require("node:http");
const { chromium } = require("playwright");

const root = path.join(__dirname, "..");
const outDir = path.join(root, "docs", "screenshots", "fase-1");
// --timer turns the per-task timer on (the time row shows in the bar).
const timed = process.argv.includes("--timer");
// --typed: the classic round is answered on the number pad.
const typed = process.argv.includes("--typed");
const args = process.argv
  .slice(2)
  .filter((arg) => arg !== "--timer" && arg !== "--typed");
const prefix = args[0];
const theme = args[1] || "day";
const VIEWPORTS = {
  land: { width: 1280, height: 800 },
  port: { width: 800, height: 1280 },
  short: { width: 1024, height: 600 },
  p600: { width: 600, height: 960 },
  p768: { width: 768, height: 1024 },
  phone: { width: 390, height: 844 },
};
const sizes = (args[2] || "land,port").split(",");
const mapTheme = args[3] || "";
if (
  !prefix ||
  !["day", "night"].includes(theme) ||
  !sizes.every((size) => VIEWPORTS[size])
) {
  console.error(
    "Usage: node tools/screenshots.js <prefix> [day|night] [sizes] [mapTheme] [--timer] [--typed]",
  );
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

function profileStore(mainMode) {
  return {
    version: 1,
    lastId: "p1",
    profiles: [
      {
        id: "p1",
        name: "Ana",
        settings: {
          mascotChosen: true,
          mainMode,
          sound: false,
          timer: timed,
          choices: !typed,
        },
        progress: mapTheme
          ? {
              cosmetics: ["theme-" + mapTheme],
              equipped: { theme: mapTheme },
            }
          : undefined,
      },
    ],
  };
}

async function capture(browser, url, kind, orientation) {
  const context = await browser.newContext({
    viewport: VIEWPORTS[orientation],
    reducedMotion: "reduce",
    colorScheme: theme === "night" ? "dark" : "light",
    serviceWorkers: "block",
  });
  const page = await context.newPage();
  page.on("pageerror", (error) => console.error("pageerror:", error.message));
  await page.emulateMedia({
    colorScheme: theme === "night" ? "dark" : "light",
    reducedMotion: "reduce",
  });
  await page.goto(url);
  await page.evaluate(() =>
    localStorage.setItem("ms_lang", JSON.stringify("es")),
  );
  const store = profileStore(kind === "tablas" ? "tables" : "mul");
  // Already played today: no daily-bonus toast over the bar.
  await page.evaluate((value) => {
    const profile = value.profiles[0];
    profile.progress = Object.assign({}, profile.progress, {
      lastPlayed: TablesEngine.localDateKey(new Date()),
    });
    localStorage.setItem("ms_profiles", JSON.stringify(value));
  }, store);
  await page.reload();
  await page
    .locator("#profile-grid .profile-btn")
    .filter({ hasText: "Ana" })
    .click();
  if (kind === "tablas") {
    await page.locator('[data-action="start-tables"]').click();
  } else {
    await page.locator('.screen.is-active [data-action="go-modes"]').click();
    await page.locator('[data-mode="mul"]').click();
    await page.locator('#screen-modes [data-action="start-run"]').click();
  }
  await page.locator("#screen-game.is-active").waitFor();
  await page.waitForTimeout(600);
  const file = path.join(
    outDir,
    [prefix, theme, kind === "tablas" ? "tablas" : "clasico", orientation].join(
      "-",
    ) + ".png",
  );
  await page.screenshot({ path: file });
  console.log("saved", path.relative(root, file));
  await context.close();
}

(async () => {
  fs.mkdirSync(outDir, { recursive: true });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const url = "http://127.0.0.1:" + server.address().port;
  const browser = await chromium.launch({ headless: true });
  try {
    for (const kind of ["clasico", "tablas"]) {
      for (const orientation of sizes) {
        await capture(browser, url, kind, orientation);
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
