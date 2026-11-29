// CLI: node tools/validate-curriculum.js [curriculum-folder]
// Prints errors and warnings; exits 1 if there are errors.
"use strict";

var path = require("path");
var validator = require("./curriculum-validator.js");

var root = process.argv[2]
  ? path.resolve(process.argv[2])
  : path.join(__dirname, "..", "curriculum");
var data = validator.loadCurriculum(root);
var result = validator.validateCurriculum(data);

result.warnings.forEach(function (w) {
  console.log("WARN  " + w.rule + " " + w.message);
});
result.errors.forEach(function (e) {
  console.log("ERROR " + e.rule + " " + e.message);
});
console.log(
  "curriculum: " +
    data.skills.length +
    " skills, " +
    data.exercises.length +
    " exercises, " +
    data.groups.length +
    " groups, " +
    data.domains.length +
    " domains; " +
    result.errors.length +
    " error(s), " +
    result.warnings.length +
    " warning(s)",
);
process.exit(result.errors.length ? 1 : 0);
