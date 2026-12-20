"use strict";
const assert = require("node:assert/strict");
const path = require("node:path");
const V = require("../tools/curriculum-validator.js");

let checks = 0;
function check(value, message) {
  assert.ok(value, message);
  checks++;
}

const ROOT = path.join(__dirname, "..", "curriculum");
const loaded = () => V.loadCurriculum(ROOT);
// The rule tests start from a draft curriculum (where gaps are warnings) and
// raise a status themselves; the real, approved files are checked separately.
const real = () => {
  const c = loaded();
  ["skills", "exercises", "groups", "domains"].forEach((kind) =>
    (c[kind] || []).forEach((f) => {
      f.data.status = "draft";
    }),
  );
  return c;
};
const clone = (x) => JSON.parse(JSON.stringify(x));
const skill = (c, id) => c.skills.find((f) => f.data.id === id).data;
const exercise = (c, id) => c.exercises.find((f) => f.data.id === id).data;
// Rule ids of everything reported.
const rules = (r) => r.errors.map((e) => e.rule).sort();
const has = (r, rule) => r.errors.some((e) => e.rule === rule);
const warns = (r, rule) => r.warnings.some((e) => e.rule === rule);

// The real curriculum is clean, and approved as a whole (D14.24).
{
  const c = loaded();
  check(
    ["skills", "exercises", "groups", "domains"].every((kind) =>
      c[kind].every((f) => f.data.status === "approved"),
    ),
    "every node, exercise, group and domain is approved",
  );
  const r = V.validateCurriculum(c);
  assert.deepEqual(r.errors, []);
  check(
    r.warnings.every((w) => w.rule === "V16"),
    "approved curriculum: only the declared-root warnings remain",
  );
}

// The same curriculum as a draft is clean too.
{
  const r = V.validateCurriculum(real());
  assert.deepEqual(r.errors, []);
  check(r.errors.length === 0, "real curriculum has no errors");
  check(
    r.warnings.every((w) => w.rule === "V16"),
    "only the declared-root warnings remain",
  );
}

// V1 schema.
{
  const c = clone(real());
  delete skill(c, "ns.count.one_to_one").name;
  check(has(V.validateCurriculum(c), "V1"), "V1 missing required field");
  const d = clone(real());
  skill(d, "ns.count.one_to_one").status = "finished";
  check(has(V.validateCurriculum(d), "V1"), "V1 bad enum");
  const e = clone(real());
  skill(e, "ns.count.one_to_one").surprise = 1;
  check(has(V.validateCurriculum(e), "V1"), "V1 unknown property");
}

// V2 ids.
{
  const c = clone(real());
  c.skills.push({
    file: "copy.json",
    data: clone(skill(c, "ns.count.one_to_one")),
  });
  check(has(V.validateCurriculum(c), "V2"), "V2 duplicate id");
  const d = clone(real());
  d.skills.find((f) => f.data.id === "ns.count.one_to_one").file = "other.json";
  check(has(V.validateCurriculum(d), "V2"), "V2 filename differs from id");
}

// V3 references.
{
  const c = clone(real());
  skill(c, "ns.count.cardinality").prerequisites[0].skill = "ns.nope";
  check(has(V.validateCurriculum(c), "V3"), "V3 missing prerequisite");
  const d = clone(real());
  d.groups[0].data.members.push("ns.nope");
  check(has(V.validateCurriculum(d), "V3"), "V3 missing group member");
  const e = clone(real());
  exercise(e, "ex.count.cardinality").skills.push("ns.nope");
  check(has(V.validateCurriculum(e), "V3"), "V3 missing exercise skill");
  const f = clone(real());
  skill(f, "ns.count.cardinality").assessment.criteria[0].probeExercises = [
    "ex.nope",
  ];
  check(has(V.validateCurriculum(f), "V3"), "V3 missing probe exercise");
}

// V4 self and repeated prerequisites.
{
  const c = clone(real());
  const s = skill(c, "ns.count.cardinality");
  s.prerequisites.push({
    skill: "ns.count.cardinality",
    strength: "soft",
    rationale: { es: "x", en: "x" },
  });
  check(has(V.validateCurriculum(c), "V4"), "V4 self prerequisite");
  const d = clone(real());
  const t = skill(d, "ns.count.cardinality");
  t.prerequisites.push(clone(t.prerequisites[0]));
  check(has(V.validateCurriculum(d), "V4"), "V4 repeated prerequisite");
}

// V5 cycles, with the path in the message.
{
  const c = clone(real());
  skill(c, "ns.count.one_to_one").prerequisites.push({
    skill: "ns.count.on_and_back",
    strength: "soft",
    rationale: { es: "x", en: "x" },
  });
  const r = V.validateCurriculum(c);
  check(has(r, "V5"), "V5 cycle");
  const msg = r.errors.find((e) => e.rule === "V5").message;
  check(
    msg.includes("ns.count.one_to_one") &&
      msg.includes("ns.count.on_and_back") &&
      msg.includes("->"),
    "V5 prints the path",
  );
  // A cycle through an anyOf member also counts.
  const d = clone(real());
  const f = skill(d, "ar.mul.facts_foundational");
  const ex = f.prerequisites.find((p) => p.anyOf);
  skill(d, "ar.mul.repeated_addition").prerequisites.push({
    skill: "ar.mul.facts_foundational",
    strength: "soft",
    rationale: { es: "x", en: "x" },
  });
  check(ex.anyOf.includes("ar.mul.repeated_addition"), "fixture sanity");
  check(has(V.validateCurriculum(d), "V5"), "V5 cycle through anyOf");
}

// V6 extends cycles.
{
  const c = clone(real());
  const a = skill(c, "ns.count.sequence");
  const b = skill(c, "ns.count.skip_count");
  a.related = (a.related || []).concat([
    { skill: b.id, relation: "extends", note: { es: "x", en: "x" } },
  ]);
  b.related = (b.related || []).concat([
    { skill: a.id, relation: "extends", note: { es: "x", en: "x" } },
  ]);
  check(has(V.validateCurriculum(c), "V6"), "V6 extends cycle");
}

// V7 alternative_to symmetry.
{
  const c = clone(real());
  const s = skill(c, "ar.addsub.make_ten");
  s.related = s.related.filter((r) => r.relation !== "alternative_to");
  check(has(V.validateCurriculum(c), "V7"), "V7 asymmetric alternative_to");
}

// V8 domain and subdomain.
{
  const c = clone(real());
  skill(c, "ns.count.one_to_one").subdomain = "nope";
  check(has(V.validateCurriculum(c), "V8"), "V8 unknown subdomain");
  const d = clone(real());
  skill(d, "ns.count.one_to_one").domain = "fractions-proportions";
  check(has(V.validateCurriculum(d), "V8"), "V8 skill in a planned domain");
}

// V9 approved depends on draft.
{
  const c = clone(real());
  skill(c, "ns.count.cardinality").status = "approved";
  check(
    has(V.validateCurriculum(c), "V9"),
    "V9 approved over a draft hard prerequisite",
  );
}

// V10 requires vs mastery dimensions.
{
  const c = clone(real());
  const s = skill(c, "ar.mul.derive_by_doubling");
  s.prerequisites.find((p) => p.requires).requires = ["fluency", "retention"];
  const target = skill(c, "ar.mul.facts_foundational");
  delete target.mastery.retention;
  target.evidence = target.evidence.filter((e) => e.dimension !== "retention");
  check(
    has(V.validateCurriculum(c), "V10"),
    "V10 requires a dimension the prerequisite lacks",
  );
}

// V11 mastery dimension without evidence.
{
  const c = clone(real());
  const s = skill(c, "ns.count.cardinality");
  s.evidence = s.evidence.filter((e) => e.dimension !== "transfer");
  check(has(V.validateCurriculum(c), "V11"), "V11 mastery without evidence");
}

// V12 and V13 exercise links.
{
  const c = clone(real());
  exercise(c, "ex.count.cardinality").evidenceMap[0].evidence = "e_nope";
  check(
    has(V.validateCurriculum(c), "V12"),
    "V12 evidence id not in the skill",
  );
  const d = clone(real());
  exercise(d, "ex.count.cardinality").distractorErrors = [
    { rule: "answer = quantity + 1", misconception: "nope" },
  ];
  check(has(V.validateCurriculum(d), "V13"), "V13 unknown misconception");
}

// V14 skill without exercise (warning, since nothing is approved).
{
  const c = clone(real());
  c.exercises = c.exercises.filter((f) => f.data.id !== "ex.count.cardinality");
  const r = V.validateCurriculum(c);
  check(warns(r, "V14") && !has(r, "V14"), "V14 is a warning while draft");
  skill(c, "ns.count.cardinality").status = "approved";
  check(has(V.validateCurriculum(c), "V14"), "V14 is an error once approved");
}

// V19 a probe exercise gives evidence of the dimension it probes (H-25).
{
  const c = clone(real());
  const ex = exercise(c, "ex.mul.repeated_addition");
  check(
    !warns(V.validateCurriculum(c), "V19"),
    "V19 quiet when probes give the evidence they claim",
  );
  ex.evidenceMap = ex.evidenceMap.filter((m) => m.evidence !== "e_conc");
  const r = V.validateCurriculum(c);
  check(warns(r, "V19") && !has(r, "V19"), "V19 is a warning while draft");
  skill(c, "ar.mul.repeated_addition").status = "approved";
  check(has(V.validateCurriculum(c), "V19"), "V19 is an error once approved");
}

// Every exercise offers at least two representations, as the conceptual
// threshold asks for two (H-25).
{
  const c = real();
  check(
    c.exercises.every((f) => f.data.representations.length >= 2),
    "every exercise has two or more representations",
  );
  check(
    c.skills.every((f) =>
      f.data.assessment.criteria
        .filter((cr) => ["conceptual", "procedural"].includes(cr.dimension))
        .every((cr) => (cr.probeExercises || []).length > 0),
    ),
    "every conceptual and procedural criterion has a probe exercise",
  );
}

// V15, V16, V17, V18 warnings.
{
  const c = clone(real());
  const s = skill(c, "ar.mul.arrays");
  s.prerequisites.push({
    skill: "ns.count.cardinality",
    strength: "hard",
    rationale: { es: "x", en: "x" },
  });
  check(
    warns(V.validateCurriculum(c), "V15"),
    "V15 redundant hard prerequisite",
  );
  const d = clone(real());
  const r = skill(d, "ar.mul.arrays");
  r.prerequisites = [];
  check(warns(V.validateCurriculum(d), "V16"), "V16 unexpected root");
  const e = clone(real());
  skill(e, "ns.count.cardinality").age.typical = [9, 10];
  check(
    warns(V.validateCurriculum(e), "V17"),
    "V17 prerequisite clearly older",
  );
  const f = clone(real());
  const g = skill(f, "ar.addsub.facts_to_20");
  g.prerequisites.push(clone(g.prerequisites[0]));
  check(warns(V.validateCurriculum(f), "V18"), "V18 repeated anyOf set");
}

// V19 text.
{
  const c = clone(real());
  skill(c, "ns.count.one_to_one").name.en = "";
  check(has(V.validateCurriculum(c), "V19"), "V19 empty text");
}

// V20 fact sets.
{
  const FLUENCY = {
    minCorrectUnaided: 3,
    minDistinctDays: 2,
    timeMayRaiseButNeverLower: true,
  };
  const withFactSets = () => {
    const c = clone(real());
    const f = skill(c, "ar.mul.facts_foundational");
    f.factSet = { operation: "multiplication", homeTables: [1, 2, 5, 10] };
    f.mastery.fluency = {
      ...FLUENCY,
      coverage: {
        unit: "factor_table",
        tables: [1, 2, 5, 10],
        minTables: 4,
        factLevel: "derivable",
      },
    };
    const d = skill(c, "ar.mul.facts_derived");
    d.factSet = { operation: "multiplication", homeTables: [3, 4, 9, 6, 7, 8] };
    d.mastery.fluency = {
      ...FLUENCY,
      coverage: {
        unit: "factor_table",
        tables: [3, 4, 6, 7, 8, 9],
        minTables: 4,
        factLevel: "derivable",
      },
    };
    return c;
  };
  const v20 = (c) => V.validateCurriculum(c);

  const ok = v20(withFactSets());
  check(!has(ok, "V20") && !has(ok, "V1"), "V20 valid fact sets are clean");

  const a = withFactSets();
  skill(a, "ns.count.one_to_one").factSet = skill(
    a,
    "ar.mul.facts_derived",
  ).factSet;
  delete skill(a, "ar.mul.facts_derived").factSet;
  delete skill(a, "ar.mul.facts_derived").mastery.fluency.coverage;
  check(
    v20(a).errors.some(
      (x) => x.rule === "V20" && x.message.includes("factSet only belongs on"),
    ),
    "V20 factSet only on fact_set",
  );

  const b = withFactSets();
  const retention = skill(b, "ar.mul.facts_derived").mastery.retention;
  retention.coverage = clone(
    skill(b, "ar.mul.facts_derived").mastery.fluency.coverage,
  );
  check(has(v20(b), "V20"), "V20 coverage only in fluency");

  const c1 = clone(real());
  delete skill(c1, "ar.mul.facts_derived").factSet;
  check(
    v20(c1).errors.some(
      (x) => x.rule === "V20" && x.message.includes("coverage needs a factSet"),
    ),
    "V20 coverage needs factSet",
  );

  const e = withFactSets();
  skill(e, "ar.mul.facts_derived").mastery.fluency.coverage.minTables = 7;
  check(has(v20(e), "V20"), "V20 minTables above tables");

  const g = withFactSets();
  skill(g, "ar.mul.facts_derived").mastery.fluency.coverage.tables = [
    3, 3, 4, 6,
  ];
  check(has(v20(g), "V20"), "V20 repeated coverage tables");

  const h = withFactSets();
  skill(h, "ar.mul.facts_derived").factSet.homeTables = [3, 3, 4, 9, 6, 7, 8];
  check(has(v20(h), "V20"), "V20 repeated homeTables");

  const i = withFactSets();
  skill(i, "ar.mul.facts_derived").mastery.fluency.coverage.tables = [0, 3];
  check(has(v20(i), "V1"), "V1 coverage table out of range");

  const j = withFactSets();
  skill(j, "ar.mul.facts_derived").factSet.homeTables = [3, 4, 9, 6, 7];
  check(has(v20(j), "V20"), "V20 homeTables must add up to TABLE_ORDER");

  const k = withFactSets();
  delete skill(k, "ar.mul.facts_foundational").factSet;
  delete skill(k, "ar.mul.facts_foundational").mastery.fluency.coverage;
  check(has(v20(k), "V20"), "V20 only one multiplication fact set declared");

  const m = withFactSets();
  skill(m, "ar.mul.facts_foundational").factSet.homeTables = [1, 2, 5, 10, 3];
  check(has(v20(m), "V20"), "V20 homeTables overlap");
}

// Coverage declared on the real multiplication fact sets.
{
  const Tables = require("../tables.js");
  const c = real();
  const derived = skill(c, "ar.mul.facts_derived");
  const found = skill(c, "ar.mul.facts_foundational");
  check(
    JSON.stringify(derived.factSet.homeTables) ===
      JSON.stringify([3, 4, 9, 6, 7, 8]),
    "facts_derived home tables",
  );
  const dc = derived.mastery.fluency.coverage;
  check(
    dc.minTables === 4 &&
      JSON.stringify(dc.tables) === JSON.stringify([3, 4, 6, 7, 8, 9]),
    "facts_derived covers 4 of 6 factor tables",
  );
  check(
    JSON.stringify(found.factSet.homeTables) === JSON.stringify([1, 2, 5, 10]),
    "facts_foundational home tables",
  );
  check(
    found.mastery.fluency.coverage.minTables === 4,
    "facts_foundational needs all 4 tables",
  );
  const r = V.validateCurriculum(c);
  check(r.errors.length === 0, "declared coverage has no errors");
  check(
    r.warnings.every((w) => w.rule === "V16"),
    "declared coverage adds no warnings",
  );
  const keys = Tables.factKeys();
  const inNode = (n) =>
    keys.filter((k) => n.factSet.homeTables.includes(Tables.homeTable(k)));
  check(
    inNode(found).length === 34 &&
      inNode(derived).length === 21 &&
      inNode(found).length + inNode(derived).length === keys.length,
    "the two nodes split the 55 facts 34 + 21",
  );
}

// Nothing the validator does mutates its input.
{
  const c = real();
  const before = JSON.stringify(c);
  V.validateCurriculum(c);
  check(JSON.stringify(c) === before, "validator does not mutate input");
}

console.log(checks + " curriculum validator checks passed.");
