/*
 * Tablas del Tesoro - columns.js
 * Column multiplication by one digit, as in the notebook: the steps, which one
 * went wrong and when to move to three digits. Pure: no DOM, no storage.
 * Columns are counted from the right: index 0 is the units.
 */
"use strict";

var ColumnsEngine = (function () {
  var ROUND_SIZE = 5;
  var TOP_RANGE = { 2: [12, 99], 3: [102, 999] };

  // The level is the number of digits of the top number.
  function normalizeLevel(value) {
    return value === 3 ? 3 : 2;
  }

  // Four of five at the first try move up; one or none move back down.
  function nextLevel(level, firstTryCount) {
    if (normalizeLevel(level) === 2) return firstTryCount >= 4 ? 3 : 2;
    return firstTryCount <= 1 ? 2 : 3;
  }

  function generateProblem(level, random) {
    var rand = random || Math.random;
    var range = TOP_RANGE[normalizeLevel(level)];
    function between(min, max) {
      return min + Math.floor(rand() * (max - min + 1));
    }
    return { a: between(range[0], range[1]), b: between(2, 9) };
  }

  function digitsOf(n) {
    return String(n).split("").reverse().map(Number);
  }

  function steps(a, b) {
    var carry = 0;
    return digitsOf(a).map(function (digit) {
      var product = digit * b + carry;
      var step = {
        digit: digit,
        carryIn: carry,
        product: product,
        write: product % 10,
        carryOut: Math.floor(product / 10),
      };
      carry = step.carryOut;
      return step;
    });
  }

  // result[i] and carry[i] are what was written in column i ("" = empty). Only
  // the result decides; the carry boxes only help to point at the step.
  function check(a, b, result, carry) {
    var list = steps(a, b);
    var expected = digitsOf(a * b);
    var width = list.length + 1;
    for (var i = 0; i < width; i++) {
      // Above the product's highest digit an empty box reads as 0.
      var written =
        result[i] === "" && i >= expected.length ? "0" : String(result[i]);
      if (written === String(expected[i] || 0)) continue;
      var carryIn = i > 0 ? list[i - 1].carryOut : 0;
      if (i > 0 && carry[i] !== "" && Number(carry[i]) !== carryIn) {
        return { ok: false, column: i - 1, kind: "carry" };
      }
      // The last box only holds what was carried down: it is its own step.
      if (i === list.length) return { ok: false, column: i, kind: "last" };
      return { ok: false, column: i, kind: "digit" };
    }
    return { ok: true };
  }

  return {
    ROUND_SIZE: ROUND_SIZE,
    normalizeLevel: normalizeLevel,
    nextLevel: nextLevel,
    generateProblem: generateProblem,
    steps: steps,
    check: check,
  };
})();

if (typeof module !== "undefined" && module.exports) {
  module.exports = ColumnsEngine;
}
