"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { buildSite, precacheUrls } = require("../scripts/build-site.js");

const root = path.join(__dirname, "..");
const out = fs.mkdtempSync(path.join(os.tmpdir(), "site-"));
let checks = 0;
function check(value, message) {
  assert.ok(value, message);
  checks++;
}

const files = buildSite(root, out);
const exists = (rel) => fs.existsSync(path.join(out, rel));

// Everything the service worker precaches is in the site, plus the worker itself.
const urls = precacheUrls(
  fs.readFileSync(path.join(root, "service-worker.js"), "utf8"),
);
check(urls.length >= 10, "precache list is read from service-worker.js");
urls.forEach((u) =>
  check(exists(u === "./" ? "index.html" : u), "site has " + u),
);
check(exists("service-worker.js"), "site has the service worker");
check(exists("fonts/OFL.txt"), "site ships the font licence");

// Every file index.html loads is in the site.
const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
const refs = [...html.matchAll(/(?:src|href)="([^"#?]+)"/g)]
  .map((m) => m[1])
  .filter((r) => !/^(https?:|data:|mailto:)/.test(r));
check(refs.length > 0, "index.html references local files");
refs.forEach((r) => check(exists(r), "index.html reference is served: " + r));

// The look sheets are not precached, but the app requests them with a mouse:
// the site must still serve them (otherwise they would 404 in production).
const looks = fs
  .readdirSync(path.join(root, "mascots"))
  .filter((f) => /-look\.webp$/.test(f));
check(looks.length >= 21, "the repository has the look sheets");
looks.forEach((f) =>
  check(exists("mascots/" + f), "site serves the look sheet " + f),
);
check(
  !precacheUrls(
    fs.readFileSync(path.join(root, "service-worker.js"), "utf8"),
  ).some((u) => u.includes("-look")),
  "look sheets stay out of the precache",
);

// Planning notes, tests and tooling are not published.
[
  "docs",
  "curriculum",
  "tools",
  "tests",
  "scripts",
  "Books",
  ".github",
  "node_modules",
  "CLAUDE.md",
  "package.json",
].forEach((p) => check(!exists(p), "not published: " + p));
check(
  files.includes("index.html") && files.includes("service-worker.js"),
  "returns the copied files",
);

fs.rmSync(out, { recursive: true, force: true });
console.log(checks + " site build checks passed.");
