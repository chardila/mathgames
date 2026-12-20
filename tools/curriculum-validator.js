// Validates the curriculum JSON (rules V1-V20 of docs/KNOWLEDGE_GRAPH_DESIGN.md).
// Node only: a development tool, not shipped to the browser or precached.
// Pure core (`validateCurriculum`) plus a loader that reads a folder.
"use strict";

var fs = require("fs");
var path = require("path");
var TABLE_ORDER = require("../tables.js").TABLE_ORDER;

// Skills with no prerequisites are expected only in these subdomains.
var ROOT_SUBDOMAINS = ["counting", "representation"];
var SCHEMA_FOR = {
  domains: "domain.schema.json",
  skills: "skill.schema.json",
  exercises: "exercise.schema.json",
  groups: "group.schema.json",
};

// V20: fact sets of multiplication declare their tables coherently.
function validateFactSets(skills, err) {
  function dup(list) {
    return list.some(function (n, i) {
      return list.indexOf(n) !== i;
    });
  }
  var declared = [];
  skills.forEach(function (s) {
    var id = s.id;
    var fluency = (s.mastery && s.mastery.fluency) || {};
    if (s.factSet && s.type !== "fact_set") {
      err("V20", id + ": factSet only belongs on a fact_set");
    }
    Object.keys(s.mastery || {}).forEach(function (dim) {
      if (dim !== "fluency" && s.mastery[dim] && s.mastery[dim].coverage) {
        err("V20", id + ": coverage belongs to fluency, not " + dim);
      }
    });
    if (fluency.coverage) {
      if (!s.factSet) err("V20", id + ": coverage needs a factSet");
      if (dup(fluency.coverage.tables || [])) {
        err("V20", id + ": coverage tables repeat");
      }
      if (fluency.coverage.minTables > (fluency.coverage.tables || []).length) {
        err("V20", id + ": coverage minTables exceeds its tables");
      }
    }
    if (s.factSet) {
      if (dup(s.factSet.homeTables || [])) {
        err("V20", id + ": factSet homeTables repeat");
      }
      if (s.factSet.operation === "multiplication") declared.push(s);
    }
  });
  if (!declared.length) return;
  var seen = [];
  declared.forEach(function (s) {
    s.factSet.homeTables.forEach(function (t) {
      if (seen.indexOf(t) !== -1) {
        err("V20", s.id + ": home table " + t + " is declared twice");
      } else seen.push(t);
    });
  });
  var same =
    seen.length === TABLE_ORDER.length &&
    TABLE_ORDER.every(function (t) {
      return seen.indexOf(t) !== -1;
    });
  if (!same) {
    err(
      "V20",
      "multiplication fact sets must add up to TABLE_ORDER (" +
        TABLE_ORDER.join(", ") +
        "), got " +
        seen.join(", "),
    );
  }
}

// ---- Loading ----

function readJsonDir(dir) {
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir)
    .filter(function (f) {
      return f.endsWith(".json");
    })
    .sort()
    .map(function (f) {
      return {
        file: f,
        data: JSON.parse(fs.readFileSync(path.join(dir, f), "utf8")),
      };
    });
}

// Read a curriculum folder into the shape validateCurriculum expects.
function loadCurriculum(root) {
  var schemas = {};
  readJsonDir(path.join(root, "schema")).forEach(function (f) {
    schemas[f.file] = f.data;
  });
  return {
    schemas: schemas,
    domains: readJsonDir(path.join(root, "domains")),
    skills: readJsonDir(path.join(root, "skills")),
    exercises: readJsonDir(path.join(root, "exercises")),
    groups: readJsonDir(path.join(root, "groups")),
  };
}

// ---- JSON Schema (the subset the curriculum schemas use) ----

function resolveRef(ref, current, schemas) {
  var parts = ref.split("#");
  var file = parts[0] || current;
  var node = schemas[file];
  var frag = parts[1] ? parts[1].split("/").filter(Boolean) : [];
  for (var i = 0; i < frag.length && node; i++) node = node[frag[i]];
  return { node: node, file: file };
}

function typeOf(v) {
  return Array.isArray(v) ? "array" : v === null ? "null" : typeof v;
}

function checkSchema(v, s, cur, p, errs, schemas) {
  if (!s) {
    errs.push(p + ": schema not found");
    return;
  }
  if (s.$ref) {
    var r = resolveRef(s.$ref, cur, schemas);
    checkSchema(v, r.node, r.file, p, errs, schemas);
    return;
  }
  if (s.oneOf) {
    var matched = s.oneOf.filter(function (sub) {
      var e = [];
      checkSchema(v, sub, cur, p, e, schemas);
      return e.length === 0;
    }).length;
    if (matched !== 1) errs.push(p + ": must match exactly one alternative");
  }
  if (s.enum && s.enum.indexOf(v) === -1) {
    errs.push(p + ": not one of " + JSON.stringify(s.enum));
  }
  if (s.type) {
    var ty = typeOf(v);
    var ok = s.type === "integer" ? Number.isInteger(v) : ty === s.type;
    if (!ok) {
      errs.push(p + ": expected " + s.type);
      return;
    }
  }
  if (typeof v === "string") {
    if (s.minLength && v.length < s.minLength) errs.push(p + ": too short");
    if (s.pattern && !new RegExp(s.pattern).test(v)) {
      errs.push(p + ": does not match " + s.pattern);
    }
  }
  if (typeof v === "number") {
    if (s.minimum !== undefined && v < s.minimum)
      errs.push(p + ": below minimum");
    if (s.maximum !== undefined && v > s.maximum)
      errs.push(p + ": above maximum");
  }
  if (Array.isArray(v)) {
    if (s.minItems && v.length < s.minItems) errs.push(p + ": too few items");
    if (s.maxItems && v.length > s.maxItems) errs.push(p + ": too many items");
    if (s.items) {
      v.forEach(function (x, i) {
        checkSchema(x, s.items, cur, p + "[" + i + "]", errs, schemas);
      });
    }
  }
  if (v && typeof v === "object" && !Array.isArray(v)) {
    (s.required || []).forEach(function (k) {
      if (!(k in v)) errs.push(p + ": missing " + k);
    });
    if (s.minProperties && Object.keys(v).length < s.minProperties) {
      errs.push(p + ": too few properties");
    }
    Object.keys(v).forEach(function (k) {
      if (s.properties && s.properties[k]) {
        checkSchema(v[k], s.properties[k], cur, p + "." + k, errs, schemas);
      } else if (s.additionalProperties === false) {
        errs.push(p + ": unexpected property " + k);
      } else if (
        s.additionalProperties &&
        typeof s.additionalProperties === "object"
      ) {
        checkSchema(
          v[k],
          s.additionalProperties,
          cur,
          p + "." + k,
          errs,
          schemas,
        );
      }
    });
  }
}

// ---- Graph helpers ----

function prereqIds(p) {
  return p.skill ? [p.skill] : p.anyOf || [];
}

function allPrereqIds(skill) {
  var out = [];
  (skill.prerequisites || []).forEach(function (p) {
    out = out.concat(prereqIds(p));
  });
  return out;
}

// Depth-first search with three colours; returns the first cycle as a list of
// ids (first id repeated at the end), or null.
function findCycle(ids, edgesOf) {
  var colour = {};
  var stack = [];
  var found = null;
  function dfs(id) {
    colour[id] = 1;
    stack.push(id);
    var next = edgesOf(id);
    for (var i = 0; i < next.length && !found; i++) {
      var q = next[i];
      if (colour[q] === 1) {
        found = stack.slice(stack.indexOf(q)).concat([q]);
      } else if (!colour[q] && ids.indexOf(q) !== -1) {
        dfs(q);
      }
    }
    stack.pop();
    colour[id] = 2;
  }
  for (var i = 0; i < ids.length && !found; i++) {
    if (!colour[ids[i]]) dfs(ids[i]);
  }
  return found;
}

// Hard prerequisites reachable from `id`, ignoring one direct edge.
function hardClosure(skills, id, skipDirect) {
  var out = {};
  (function go(x, direct) {
    var s = skills[x];
    if (!s) return;
    (s.prerequisites || []).forEach(function (p) {
      if (p.strength !== "hard" || !p.skill) return;
      if (direct && p.skill === skipDirect) return;
      if (!out[p.skill]) {
        out[p.skill] = true;
        go(p.skill, false);
      }
    });
  })(id, true);
  return out;
}

function eachBilingual(node, p, fn) {
  if (Array.isArray(node)) {
    node.forEach(function (x, i) {
      eachBilingual(x, p + "[" + i + "]", fn);
    });
  } else if (node && typeof node === "object") {
    if ("es" in node && "en" in node) fn(node, p);
    Object.keys(node).forEach(function (k) {
      eachBilingual(node[k], p + "." + k, fn);
    });
  }
}

// ---- Validation ----

// curriculum: { schemas, domains, skills, exercises, groups }; the last four are
// lists of { file, data }. Returns { errors, warnings }, each [{ rule, message }].
function validateCurriculum(c) {
  var errors = [];
  var warnings = [];
  function err(rule, msg) {
    errors.push({ rule: rule, message: msg });
  }
  function warn(rule, msg) {
    warnings.push({ rule: rule, message: msg });
  }

  // V1 schema, V2 filename = id.
  Object.keys(SCHEMA_FOR).forEach(function (kind) {
    (c[kind] || []).forEach(function (f) {
      var errs = [];
      checkSchema(
        f.data,
        c.schemas[SCHEMA_FOR[kind]],
        SCHEMA_FOR[kind],
        kind + "/" + f.file,
        errs,
        c.schemas,
      );
      errs.forEach(function (m) {
        err("V1", m);
      });
      if (kind !== "domains" && f.file !== f.data.id + ".json") {
        err(
          "V2",
          kind + "/" + f.file + ": file name differs from id " + f.data.id,
        );
      }
    });
  });

  // V2 unique ids.
  var kindOf = {};
  [
    ["skills", "skill"],
    ["exercises", "exercise"],
    ["groups", "group"],
  ].forEach(function (pair) {
    (c[pair[0]] || []).forEach(function (f) {
      if (kindOf[f.data.id]) err("V2", "duplicate id " + f.data.id);
      kindOf[f.data.id] = pair[1];
    });
  });

  var skills = {};
  (c.skills || []).forEach(function (f) {
    skills[f.data.id] = f.data;
  });
  var exercises = {};
  (c.exercises || []).forEach(function (f) {
    exercises[f.data.id] = f.data;
  });
  var domains = {};
  (c.domains || []).forEach(function (f) {
    domains[f.data.id] = f.data;
  });
  var skillIds = Object.keys(skills);

  skillIds.forEach(function (id) {
    var s = skills[id];
    if (!Array.isArray(s.prerequisites)) return; // V1 already reported it

    // V8 domain and subdomain.
    var d = domains[s.domain];
    if (!d) err("V8", id + ": unknown domain " + s.domain);
    else {
      if (d.phase !== "active")
        err("V8", id + ": domain " + s.domain + " is not active");
      var subs = (d.subdomains || []).map(function (x) {
        return x.id;
      });
      if (subs.indexOf(s.subdomain) === -1)
        err("V8", id + ": unknown subdomain " + s.subdomain);
    }

    // V3, V4 prerequisites.
    var seen = {};
    s.prerequisites.forEach(function (p) {
      prereqIds(p).forEach(function (q) {
        if (kindOf[q] !== "skill")
          err("V3", id + ": missing prerequisite " + q);
        if (q === id) err("V4", id + ": is its own prerequisite");
        if (seen[q]) err("V4", id + ": repeats prerequisite " + q);
        seen[q] = true;
      });

      // V10 requires vs the prerequisite's mastery dimensions.
      if (p.requires) {
        prereqIds(p).forEach(function (q) {
          var t = skills[q];
          if (!t || !t.mastery) return;
          p.requires.forEach(function (dim) {
            if (!t.mastery[dim]) {
              err(
                "V10",
                id +
                  ": requires " +
                  dim +
                  " of " +
                  q +
                  ", which does not define it",
              );
            }
          });
        });
      }

      // V9 approved over a non-approved hard prerequisite.
      if (s.status === "approved" && p.strength === "hard") {
        prereqIds(p).forEach(function (q) {
          if (skills[q] && skills[q].status !== "approved") {
            err(
              "V9",
              id +
                ": approved but hard prerequisite " +
                q +
                " is " +
                skills[q].status,
            );
          }
        });
      }
    });

    // V3, V7 related.
    (s.related || []).forEach(function (r) {
      if (kindOf[r.skill] !== "skill") {
        err("V3", id + ": missing related skill " + r.skill);
      } else if (r.relation === "alternative_to") {
        var back = (skills[r.skill].related || []).some(function (x) {
          return x.skill === id && x.relation === "alternative_to";
        });
        if (!back)
          err("V7", id + ": alternative_to " + r.skill + " is not symmetric");
      }
    });

    // V11 mastery dimension needs evidence of that dimension.
    var evidence = s.evidence || [];
    Object.keys(s.mastery || {}).forEach(function (dim) {
      if (
        !evidence.some(function (e) {
          return e.dimension === dim;
        })
      ) {
        err(
          "V11",
          id + ": mastery " + dim + " has no evidence of that dimension",
        );
      }
    });

    // V3 probe exercises (and that they list this skill).
    ((s.assessment && s.assessment.criteria) || []).forEach(function (cr) {
      (cr.probeExercises || []).forEach(function (e) {
        if (kindOf[e] !== "exercise")
          err("V3", id + ": missing probe exercise " + e);
        else if (exercises[e].skills.indexOf(id) === -1) {
          err("V3", id + ": probe exercise " + e + " does not list this skill");
        }
      });
    });

    // V19 a probe exercise must give evidence of the dimension it probes.
    var evidenceDimension = {};
    (s.evidence || []).forEach(function (ev) {
      evidenceDimension[ev.id] = ev.dimension;
    });
    ((s.assessment && s.assessment.criteria) || []).forEach(function (cr) {
      (cr.probeExercises || []).forEach(function (e) {
        if (kindOf[e] !== "exercise") return;
        var gives = (exercises[e].evidenceMap || []).some(function (m) {
          return (
            m.skill === id && evidenceDimension[m.evidence] === cr.dimension
          );
        });
        if (gives) return;
        var msg =
          id + ": probe " + e + " gives no " + cr.dimension + " evidence";
        if (s.status === "approved") err("V19", msg);
        else warn("V19", msg);
      });
    });

    // V14 at least one exercise gives evidence.
    var covered = Object.keys(exercises).some(function (e) {
      return (exercises[e].evidenceMap || []).some(function (m) {
        return m.skill === id;
      });
    });
    if (!covered && s.status !== "deprecated") {
      var msg = id + ": no exercise gives it evidence";
      if (s.status === "approved") err("V14", msg);
      else warn("V14", msg);
    }

    // V16 roots, V17 ages, V18 anyOf.
    if (
      s.prerequisites.length === 0 &&
      ROOT_SUBDOMAINS.indexOf(s.subdomain) === -1
    ) {
      warn(
        "V16",
        id +
          ": no prerequisites and not in a root subdomain (" +
          ROOT_SUBDOMAINS.join(", ") +
          ")",
      );
    }
    s.prerequisites.forEach(function (p) {
      if (p.strength !== "hard") return;
      prereqIds(p).forEach(function (q) {
        var t = skills[q];
        if (t && t.age && s.age && t.age.typical[0] > s.age.typical[1]) {
          warn(
            "V17",
            id + ": hard prerequisite " + q + " starts at an older age",
          );
        }
      });
    });
    var sets = {};
    s.prerequisites.forEach(function (p) {
      if (!p.anyOf) return;
      var key = p.anyOf.slice().sort().join("|");
      if (sets[key]) warn("V18", id + ": repeats the anyOf set " + key);
      sets[key] = true;
      p.anyOf.forEach(function (a) {
        p.anyOf.forEach(function (b) {
          if (a !== b && skills[b] && hardClosure(skills, b)[a]) {
            warn("V18", id + ": anyOf member " + a + " is an ancestor of " + b);
          }
        });
      });
    });

    // V15 redundant hard prerequisites.
    s.prerequisites.forEach(function (p) {
      if (
        p.strength === "hard" &&
        p.skill &&
        hardClosure(skills, id, p.skill)[p.skill]
      ) {
        warn(
          "V15",
          id +
            ": hard prerequisite " +
            p.skill +
            " is already implied by another path",
        );
      }
    });
  });

  // V3, V12, V13 exercises.
  Object.keys(exercises).forEach(function (id) {
    var e = exercises[id];
    (e.skills || []).forEach(function (q) {
      if (kindOf[q] !== "skill") err("V3", id + ": missing skill " + q);
    });
    (e.evidenceMap || []).forEach(function (m) {
      var s = skills[m.skill];
      if (!s) err("V3", id + ": evidenceMap names missing skill " + m.skill);
      else {
        if ((e.skills || []).indexOf(m.skill) === -1)
          err(
            "V12",
            id + ": evidenceMap skill " + m.skill + " is not in skills",
          );
        if (
          !(s.evidence || []).some(function (x) {
            return x.id === m.evidence;
          })
        ) {
          err(
            "V12",
            id + ": evidence " + m.evidence + " does not exist in " + m.skill,
          );
        }
      }
    });
    (e.distractorErrors || []).forEach(function (dErr) {
      var known = (e.skills || []).some(function (q) {
        return (
          skills[q] &&
          (skills[q].misconceptions || []).some(function (m) {
            return m.id === dErr.misconception;
          })
        );
      });
      if (!known)
        err("V13", id + ": unknown misconception " + dErr.misconception);
    });
  });

  // V3 group members.
  (c.groups || []).forEach(function (f) {
    (f.data.members || []).forEach(function (m) {
      if (kindOf[m] !== "skill") err("V3", f.data.id + ": missing member " + m);
    });
  });

  // V5 prerequisite cycles (soft, hard and anyOf members all count as edges).
  var cycle = findCycle(skillIds, function (id) {
    return Array.isArray(skills[id].prerequisites)
      ? allPrereqIds(skills[id])
      : [];
  });
  if (cycle) err("V5", "prerequisite cycle: " + cycle.join(" -> "));

  // V6 `extends` cycles.
  var extCycle = findCycle(skillIds, function (id) {
    return (skills[id].related || [])
      .filter(function (r) {
        return r.relation === "extends";
      })
      .map(function (r) {
        return r.skill;
      });
  });
  if (extCycle) err("V6", "extends cycle: " + extCycle.join(" -> "));

  // V19 both languages present and not blank.
  ["domains", "skills", "exercises", "groups"].forEach(function (kind) {
    (c[kind] || []).forEach(function (f) {
      eachBilingual(f.data, kind + "/" + f.file, function (node, p) {
        ["es", "en"].forEach(function (lang) {
          if (typeof node[lang] !== "string" || !node[lang].trim()) {
            err("V19", p + "." + lang + ": empty text");
          }
        });
      });
    });
  });

  // V20 fact sets of multiplication.
  validateFactSets(
    Object.keys(skills).map(function (id) {
      return skills[id];
    }),
    err,
  );

  return { errors: errors, warnings: warnings };
}

module.exports = {
  loadCurriculum: loadCurriculum,
  validateCurriculum: validateCurriculum,
  ROOT_SUBDOMAINS: ROOT_SUBDOMAINS,
};
