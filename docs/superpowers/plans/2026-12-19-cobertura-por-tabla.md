# Cobertura por tabla en los `fact_set` de multiplicar: plan de implementación

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** declarar y validar en el currículo la cobertura por tabla de `ar.mul.facts_derived` y `ar.mul.facts_foundational` (H-28), y dejar documentado cómo la lee el motor.

**Architecture:** dos campos nuevos en los esquemas JSON (`factSet` en la habilidad, `coverage` dentro de `mastery.fluency`), una regla de validación V20 en `tools/curriculum-validator.js` que usa `TABLE_ORDER` de `tables.js` como única fuente, los dos JSON de multiplicar actualizados y los documentos de diseño al día. No se toca el comportamiento de `tables.js` ni de `app.js`.

**Tech Stack:** JavaScript puro sin build, Node (`node:assert`), JSON Schema subconjunto propio de `checkSchema`.

**Spec:** `docs/superpowers/specs/2026-12-19-cobertura-por-tabla-design.md` (aprobado el 2026-12-19). Léelo antes de empezar.

## Global Constraints

- Textos de documentos en español; identificadores en inglés (D3). Los textos del currículo van con `es` y `en` donde el esquema lo exige (V19).
- `npm run validate` y `npm test` deben pasar antes de cada commit. Prettier: `npx prettier --write` sobre lo que se toque.
- La regla nueva se llama **V20** (error). V15 a V19 ya existen; no los reutilices.
- `tables.js` se importa solo para leer `TABLE_ORDER` (`require("../tables.js").TABLE_ORDER`). No se modifica.
- Valores del spec, tal cual: `facts_derived` tiene `homeTables: [3, 4, 9, 6, 7, 8]` y `coverage` con `unit: "factor_table"`, `tables: [3, 4, 6, 7, 8, 9]`, `minTables: 4`, `factLevel: "derivable"`. `facts_foundational` tiene `homeTables: [1, 2, 5, 10]` y `coverage.tables: [1, 2, 5, 10]`, `minTables: 4`. En los dos, `minCorrectUnaided: 3`, `minDistinctDays: 2`.
- No se añaden claves a los JSON de habilidad que el esquema no declare (`additionalProperties: false`).
- Commits con `Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>` al final.

## Review Focus

- `coverage.minTables` mayor que el número de `tables` → error V20 (Task 1).
- `coverage` puesto en otra dimensión que `fluency`, o en una habilidad sin `factSet` → error V20 (Task 1).
- `factSet` en una habilidad que no es `fact_set` → error V20 (Task 1).
- Solo un nodo de multiplicar declara `factSet`, de modo que las `homeTables` no suman `TABLE_ORDER` → error V20 (Task 1).
- Tablas repetidas o fuera de 1 a 10 en `homeTables` o `tables` → error V1 o V20 (Task 1).
- Las advertencias del currículo real no cambian: solo V16 (Task 2).

---

### Task 1: Esquemas y regla V20

**Files:**

- Modify: `curriculum/schema/assessment.schema.json` (`$defs.masteryRule.properties`)
- Modify: `curriculum/schema/skill.schema.json` (`properties`)
- Modify: `tools/curriculum-validator.js`
- Test: `tests/curriculum.test.js`

**Interfaces:**

- Produces: `masteryRule.coverage` = `{ unit: "factor_table", tables: integer[1..10] (minItems 1), minTables: integer ≥ 1, factLevel: "derivable" }`, todos obligatorios. `skill.factSet` = `{ operation: "multiplication", homeTables: integer[1..10] (minItems 1) }`, ambos obligatorios.
- Produces: `validateFactSets(skills: object[], err: (rule: string, msg: string) => void): void` en `tools/curriculum-validator.js`, llamada desde `validateCurriculum` con los datos de todas las habilidades.

- [ ] **Step 1: Escribir las pruebas que fallan** en `tests/curriculum.test.js`, un bloque `// V20 fact sets.` antes de `// Nothing the validator does mutates its input.`. Un ayudante local `withFactSets(c)` clona el currículo y pone en `ar.mul.facts_foundational` y `ar.mul.facts_derived` los valores del spec (`factSet` más `mastery.fluency.coverage`), de modo que sea válido. Afirmaciones:
  - `withFactSets(real())` no produce errores V20 ni V1 (`!has(r, "V20") && !has(r, "V1")`).
  - `factSet` puesto en `ns.count.one_to_one` → `has(r, "V20")`.
  - `coverage` en `ar.mul.facts_derived.mastery.retention` (añadido) → `has(r, "V20")`.
  - `coverage` en `ar.mul.facts_derived` sin `factSet` → `has(r, "V20")`.
  - `minTables: 7` con 6 `tables` → `has(r, "V20")`.
  - `tables: [3, 3, 4, 6]` → `has(r, "V20")`; `homeTables: [3, 3, 4, 9, 6, 7, 8]` → `has(r, "V20")`.
  - `tables: [0, 3]` → `has(r, "V1")` (el esquema pone `minimum: 1`).
  - `homeTables` de `facts_derived` igual a `[3, 4, 9, 6, 7]` (falta el 8) → `has(r, "V20")` (la unión no es `TABLE_ORDER`).
  - Solo `facts_derived` declara `factSet` (se quita de `facts_foundational`) → `has(r, "V20")`.
  - Las `homeTables` de los dos nodos se solapan (`facts_foundational` con `[1, 2, 5, 10, 3]`) → `has(r, "V20")`.

- [ ] **Step 2: Ejecutar `node tests/curriculum.test.js` y comprobar que falla.** Salida esperada: error de aserción en el primer bloque V20 (el esquema aún rechaza `factSet` y `coverage` con V1).

- [ ] **Step 3: Añadir `coverage` a `masteryRule`** en `assessment.schema.json`: objeto con `required` de sus cuatro claves, `additionalProperties: false`, `unit` con `enum: ["factor_table"]`, `tables` como arreglo de enteros con `minimum: 1`, `maximum: 10`, `minItems: 1`, `minTables` entero con `minimum: 1`, `factLevel` con `enum: ["derivable"]`. Descripción breve en inglés, como el resto del archivo.

- [ ] **Step 4: Añadir `factSet` a `properties`** en `skill.schema.json`, opcional (no entra en `required`): objeto con `required` de sus dos claves, `additionalProperties: false`, `operation` con `enum: ["multiplication"]`, `homeTables` como arreglo de enteros `minimum: 1`, `maximum: 10`, `minItems: 1`.

- [ ] **Step 5: Implementar `validateFactSets(skills, err)`** en `tools/curriculum-validator.js`, con `var TABLE_ORDER = require("../tables.js").TABLE_ORDER;` junto a los otros `require`. Reglas, todas con `err("V20", id + ": …")`:
  - `factSet` solo si `type === "fact_set"`.
  - `coverage` solo en `mastery.fluency` (en cualquier otra dimensión es error) y solo si la habilidad tiene `factSet`.
  - `tables` y `homeTables` sin repetir; `coverage.minTables <= coverage.tables.length`.
  - Entre todas las habilidades con `factSet.operation === "multiplication"`: `homeTables` disjuntas, y su unión igual al conjunto de `TABLE_ORDER` (mismo contenido, sin importar el orden). Si ninguna declara `factSet`, no se comprueba nada.
  - Llamar desde `validateCurriculum` justo después del bloque V11, con la lista de `data` de las habilidades válidas. Actualizar el comentario de la primera línea del archivo a «V1-V20».

- [ ] **Step 6: Ejecutar `node tests/curriculum.test.js` y comprobar que pasa.** Salida esperada: «NN curriculum validator checks passed.» con NN mayor que antes.

- [ ] **Step 7: Ejecutar `npm run validate && npm test`.** Esperado: 41 habilidades, 0 errores; «All tests passed».

- [ ] **Step 8: Commit.**

```bash
npx prettier --write curriculum/schema tools tests >/dev/null
git add curriculum/schema tools/curriculum-validator.js tests/curriculum.test.js
git commit -m "feat(curriculum): esquema factSet/coverage y regla V20 (H-28)"
```

### Task 2: Declarar la cobertura en los dos `fact_set` de multiplicar

**Files:**

- Modify: `curriculum/skills/ar.mul.facts_derived.json`
- Modify: `curriculum/skills/ar.mul.facts_foundational.json`
- Test: `tests/curriculum.test.js`

**Interfaces:**

- Consumes: esquemas y V20 de Task 1.
- Produces: los dos JSON con `factSet` y `mastery.fluency.coverage` con los valores de Global Constraints.

- [ ] **Step 1: Escribir la prueba que falla** en `tests/curriculum.test.js`, bloque `// Coverage declared on the real multiplication fact sets.`. Sobre `real()`, afirmar con `check(...)`:
  - `skill(c, "ar.mul.facts_derived").factSet.homeTables` es `[3, 4, 9, 6, 7, 8]` y `mastery.fluency.coverage.minTables === 4` y `coverage.tables` es `[3, 4, 6, 7, 8, 9]`.
  - `skill(c, "ar.mul.facts_foundational").factSet.homeTables` es `[1, 2, 5, 10]` y `coverage.minTables === 4`.
  - `V.validateCurriculum(c)` no tiene errores, y las advertencias son solo V16 (misma afirmación que el primer bloque del archivo).
  - Cada hecho de `TablesEngine.factKeys()` tiene su tabla de origen (`homeTable`) en exactamente uno de los dos `homeTables`; `TablesEngine` se carga con `require("../tables.js")`. Esto fija el reparto 34 + 21 = 55.

- [ ] **Step 2: Ejecutar `node tests/curriculum.test.js` y comprobar que falla** (los JSON aún no declaran nada).

- [ ] **Step 3: Editar los dos JSON.** Añadir `factSet` después de `age` (cualquier posición válida del objeto) y `coverage` dentro de `mastery.fluency`, con los valores de Global Constraints. En `ar.mul.facts_derived.json`, corregir la frase «unos 15 hechos» de `concept.es`: son 21 hechos, 15 con 3, 4, 6, 7 y 8 (VdW p. 235) más 6 con el 9, que se deriva del diez (VdW p. 234). Mantener la referencia a VdW.

- [ ] **Step 4: Ejecutar `node tests/curriculum.test.js` y comprobar que pasa.**

- [ ] **Step 5: Ejecutar `npm run validate && npm test`.** Esperado: 0 errores y 0 avisos nuevos.

- [ ] **Step 6: Commit.**

```bash
npx prettier --write curriculum tests >/dev/null
git add curriculum/skills tests/curriculum.test.js
git commit -m "feat(curriculum): cobertura por tabla en facts_derived y facts_foundational (H-28)"
```

### Task 3: Documentos al día y registro de la decisión

**Files:**

- Modify: `docs/ADAPTIVE_LEARNING_ENGINE.md` (§4, §5, §6)
- Modify: `docs/KNOWLEDGE_GRAPH_DESIGN.md` (tabla de §7, párrafo de `requires`)
- Modify: `docs/CURRICULUM_ARCHITECTURE.md` (§4 campos de la habilidad, §5 tabla de `derivable`)
- Modify: `docs/BACKLOG.md` (H-28), `docs/PLANNING_LOG.md` (fila D14.15)

**Interfaces:**

- Consumes: nombres de campo y reglas de Tasks 1 y 2.
- Produces: documentación coherente con el spec; ningún otro task depende de ella.

- [ ] **Step 1: `ADAPTIVE_LEARNING_ENGINE.md` §4.** Añadir una viñeta: cuando una regla `fluency` trae `coverage`, `minCorrectUnaided` y `minDistinctDays` se leen **por hecho** y la dimensión se cumple cuando hay `minTables` tablas por factor cubiertas (una tabla está cubierta cuando todos sus hechos del nodo están en el nivel `factLevel`). `missing` lista qué tablas faltan.

- [ ] **Step 2: `ADAPTIVE_LEARNING_ENGINE.md` §5.** Añadir: en un `fact_set` con `coverage`, la fluidez cumplida **no se retira** (la puerta no se cierra por un hecho que baja) y los «2 fallos sin ayuda en los últimos 5 eventos» para `needs_review` cuentan solo eventos de hechos de tablas cubiertas.

- [ ] **Step 3: `ADAPTIVE_LEARNING_ENGINE.md` §6.** Fijar la evidencia de `derivable`: acierto a la primera, sin pista vista y sin límite de tiempo, 3 veces en 2 días distintos; la pista solo a petición de la niña y ese intento no cuenta como «sin ayuda». Un hecho pedido en las dos orientaciones no se da por derivado con una sola. Enlazar la dependencia con el modo tablas (H-29).

- [ ] **Step 4: `KNOWLEDGE_GRAPH_DESIGN.md`.** Añadir en la tabla de §7 la fila `| V20 | Un `fact_set`de multiplicar declara`factSet`y`coverage`coherentes: sin repeticiones,`minTables`≤ número de tablas, y las`homeTables`de todos suman`TABLE_ORDER` sin solaparse. | E |`; actualizar el rango «V1-V19» donde aparezca. En el párrafo de `requires`, indicar que `requires: ["fluency"]` sobre un `fact_set` con `coverage` se cumple cuando la cobertura se cumple y que, una vez cumplida, se mantiene.

- [ ] **Step 5: `CURRICULUM_ARCHITECTURE.md`.** En §5, cambiar la evidencia de `derivable` de «Correcto sin ayuda o con la pista de estrategia, en varios días.» a «Correcto a la primera, sin ayuda, en varios días.», y retirar el ejemplo que decía 3 días de fluencia si contradice el valor 2. Documentar `factSet` en la tabla de campos de la habilidad (§4), con una línea.

- [ ] **Step 6: `BACKLOG.md` y `PLANNING_LOG.md`.** H-28 pasa a `hecho` con una línea que apunte a este plan y al spec. En `PLANNING_LOG.md`, nueva fila D14.15 (2026-12-19): «`facts_derived` y `facts_foundational` se evalúan por tabla por factor (4 de 6 y 4 de 4), con puerta que no se cierra y pista solo a petición. Diseño en `docs/superpowers/specs/2026-12-19-cobertura-por-tabla-design.md`. Revisado contra VdW y F&D.»

- [ ] **Step 7: Verificar.**

```bash
grep -n "con la pista de estrategia" docs/CURRICULUM_ARCHITECTURE.md   # sin salida
grep -n "V1-V19" docs tools -r                                          # sin salida
npx prettier --write docs >/dev/null && npm run validate && npm test
```

Esperado: los dos `grep` no imprimen nada; validación y pruebas pasan.

- [ ] **Step 8: Commit.**

```bash
git add docs
git commit -m "docs: cobertura por tabla en motor, grafo y arquitectura (H-28, D14.15)"
```
