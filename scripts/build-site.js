// Assembles the files GitHub Pages publishes: only what the app needs to run.
// The list comes from PRECACHE_URLS in service-worker.js, plus the worker
// itself, so a file the app caches offline is always published too.
// Usage: node scripts/build-site.js [output-folder]   (default: _site)
"use strict";

var fs = require("fs");
var path = require("path");

// URLs listed in PRECACHE_URLS of the service worker source.
function precacheUrls(source) {
  var block = /PRECACHE_URLS\s*=\s*\[([\s\S]*?)\]/.exec(source);
  if (!block) throw new Error("PRECACHE_URLS not found in service-worker.js");
  var urls = [];
  var re = /"([^"]+)"/g;
  var m;
  while ((m = re.exec(block[1]))) urls.push(m[1]);
  return urls;
}

// mascots/<id>-look.webp: head directions, loaded on demand with a mouse.
function lookSheets(root) {
  var dir = path.join(root, "mascots");
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir)
    .filter(function (name) {
      return /-look\.webp$/.test(name);
    })
    .map(function (name) {
      return "mascots/" + name;
    });
}

// Copy the app files from `root` into `out`; returns the relative paths copied.
function buildSite(root, out) {
  var source = fs.readFileSync(path.join(root, "service-worker.js"), "utf8");
  var list = precacheUrls(source)
    .map(function (u) {
      return u === "./" ? "index.html" : u.replace(/^\.\//, "");
    })
    .concat(["service-worker.js"])
    // The font licence is not needed offline, but it must ship with the font.
    .concat(["fonts/OFL.txt"])
    // Not precached (only devices with a mouse request them), but served.
    .concat(lookSheets(root));
  var copied = [];
  list.forEach(function (rel) {
    if (copied.indexOf(rel) !== -1) return;
    var from = path.join(root, rel);
    if (!fs.existsSync(from)) throw new Error("missing file: " + rel);
    var to = path.join(out, rel);
    fs.mkdirSync(path.dirname(to), { recursive: true });
    fs.copyFileSync(from, to);
    copied.push(rel);
  });
  return copied;
}

module.exports = { buildSite: buildSite, precacheUrls: precacheUrls };

if (require.main === module) {
  var root = path.join(__dirname, "..");
  var out = path.resolve(process.argv[2] || path.join(root, "_site"));
  fs.rmSync(out, { recursive: true, force: true });
  var files = buildSite(root, out);
  console.log("site: " + files.length + " files in " + out);
}
