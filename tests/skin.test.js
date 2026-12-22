"use strict";
// Guards for the day/night skin: colours live in theme.css, and the interface
// draws its own icons instead of emojis.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");
const read = (rel) => fs.readFileSync(path.join(root, rel), "utf8");
let checks = 0;
function check(value, message) {
  assert.ok(value, message);
  checks++;
}

const colours = /#[0-9a-fA-F]{3,8}\b|rgba?\(|hsla?\(/g;
for (const sheet of ["styles.css", "home.css", "screens.css"]) {
  const css = read(sheet).replace(/\/\*[\s\S]*?\*\//g, "");
  const found = (re) => JSON.stringify(css.match(re));
  check(!/--c-[a-z]/.test(css), sheet + ": no --c-* variables left");
  check(
    !css.match(colours),
    sheet + ": colours come from theme.css: " + found(colours),
  );
  check(
    !/backdrop-filter|blur\(|linear-gradient/.test(css),
    sheet + ": no blur, no linear gradients",
  );
}

const emoji = /\p{Extended_Pictographic}/u;
const html = read("index.html").replace(/&#x?([0-9a-f]+);/gi, (m, code) =>
  String.fromCodePoint(parseInt(code, m[2] === "x" ? 16 : 10)),
);
const inHtml = html.match(new RegExp(emoji.source, "gu"));
check(!inHtml, "no emoji in index.html: " + JSON.stringify(inHtml));

// Texts as the app evaluates them; only the language flags stay as emojis.
const texts = JSON.stringify(require("../i18n.js"), (key, value) =>
  key === "flag" ? undefined : value,
);
const inTexts = texts.match(new RegExp(emoji.source, "gu"));
check(!inTexts, "no emoji in the texts: " + JSON.stringify(inTexts));

const app = read("app.js").replace(/\\u([0-9a-fA-F]{4})/g, (m, code) =>
  String.fromCharCode(parseInt(code, 16)),
);
const inApp = app.match(new RegExp(emoji.source, "gu"));
check(!inApp, "no emoji in app.js: " + JSON.stringify(inApp));

console.log(checks + " skin checks passed.");
