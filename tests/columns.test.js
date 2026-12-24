"use strict";
const assert = require("node:assert/strict");
const C = require("../columns.js");
let checks = 0;
function same(actual, expected, message) {
  assert.deepEqual(actual, expected, message);
  checks++;
}
const wrong = (column, kind) => ({ ok: false, column, kind });

same(
  C.steps(47, 6).map((s) => [s.digit, s.carryIn, s.product, s.write, s.carryOut]),
  [
    [7, 0, 42, 2, 4],
    [4, 4, 28, 8, 2],
  ],
);
for (const [name, args, expected] of [
  ["right", [47, 6, ["2", "8", "2"], ["", "4", "2"]], { ok: true }],
  ["bad carry, right result", [47, 6, ["2", "8", "2"], ["", "9", ""]], { ok: true }],
  ["wrong tens", [47, 6, ["2", "7", "2"], ["", "4", ""]], wrong(1, "digit")],
  ["wrong carry written", [47, 6, ["2", "7", "2"], ["", "3", ""]], wrong(0, "carry")],
  ["last carry missing", [47, 6, ["2", "8", ""], ["", "4", ""]], wrong(2, "last")],
  ["not brought down", [47, 6, ["2", "8", ""], ["", "4", "2"]], wrong(2, "last")],
  ["wrong last digit", [47, 6, ["2", "8", "3"], ["", "4", "2"]], wrong(2, "last")],
  ["extra last digit", [12, 3, ["6", "3", "1"], ["", "", ""]], wrong(2, "last")],
  ["wrong last carry", [47, 6, ["2", "8", "3"], ["", "4", "3"]], wrong(1, "carry")],
  ["the zero is written", [45, 2, ["", "9", ""], ["", "", ""]], wrong(0, "digit")],
  ["spare box empty", [12, 2, ["4", "2", ""], ["", "", ""]], { ok: true }],
  ["spare box zero", [12, 2, ["4", "2", "0"], ["", "", ""]], { ok: true }],
  ["zero inside", [205, 4, ["0", "2", "8", ""], ["", "2", "", ""]], { ok: true }],
  ["two carries", [99, 9, ["1", "9", "8"], ["", "8", "8"]], { ok: true }],
]) {
  same(C.check(...args), expected, name);
}
same(C.ROUND_SIZE, 5);
same(
  [C.nextLevel(2, 4), C.nextLevel(2, 3), C.nextLevel(3, 1), C.nextLevel(3, 2)],
  [3, 2, 2, 3],
);
same(["x", 9, undefined, null, 3, 2].map(C.normalizeLevel), [2, 2, 2, 2, 3, 2]);
same(C.generateProblem(2, () => 0), { a: 12, b: 2 });
same(C.generateProblem(2, () => 0.9999), { a: 99, b: 9 });
same(C.generateProblem(3, () => 0), { a: 102, b: 2 });
same(C.generateProblem(3, () => 0.9999), { a: 999, b: 9 });

console.log(`columns.test.js: ${checks} checks passed`);
