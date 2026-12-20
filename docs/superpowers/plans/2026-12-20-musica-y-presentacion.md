# Música y presentación de tablas (H-16) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Una ronda de tablas presenta como máximo una tabla nueva, la melodía de victoria depende solo de `sound`, el título de la presentación sigue el idioma y los personajes de las tablas 1 y 2 se ven más grandes en la presentación.

**Architecture:** Regla de una sola tabla nueva sin presentar en `buildTablesRound` (`tables.js`). Separar la reproducción de notas de la comprobación de `music` en `app.js`. Una variante con `viewBox` recortado de `characterSvg` (`characters.js`) para la presentación.

**Tech Stack:** JavaScript puro, sin build. Pruebas con `node` (`npm test`) y Playwright (`npm run test:browser`).

**Spec:** `docs/superpowers/specs/2026-12-20-musica-y-presentacion-design.md` (aprobado)

## Global Constraints

- Este cambio no necesita textos nuevos. Si alguno se añade, va en `I18N` en `es` y `en`.
- Subir `CACHE_VERSION` en `service-worker.js` (hoy `tablas-del-tesoro-v7`) a `tablas-del-tesoro-v8`.
- No cambian `TABLE_ORDER`, `NEW_PER_ROUND`, `NEW_REPEATS`, el dominio ni el repaso. `tablesToPresent` y `presentTables` no cambian.
- `characterSvg` sin el parámetro nuevo devuelve exactamente lo de hoy (inicio, álbum y tienda no cambian).
- Antes de cada commit: `npm test` y `npm run validate`. Commits terminan con `Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>`.

## Review Focus

- Un hecho nuevo de una tabla sin presentar nunca aparece en una ronda cuya presentación fue de otra tabla (task 1).
- La tabla que esperó entra en la ronda siguiente, y una tabla ya presentada sigue aportando sus hechos nuevos sin restricción (task 1).
- Con `music: false` y `sound: true`, el modo clásico suena la melodía de victoria, y con `sound: false` no suena nada (task 2).
- El `viewBox` recortado de la presentación no corta el accesorio de ningún personaje ni cambia la tabla del 10 (task 2).
- Con la presentación abierta, cambiar de idioma cambia el título y no rompe el botón «¡Vamos!» (task 2).

---

### Task 1: Una presentación por ronda

**Files:**

- Modify: `tables.js` (`buildTablesRound`, paso 2 «New facts», ~líneas 457-470)
- Test: `tests/tables.test.js` (usa `stateWith({ mastered, introduce })` y `T.buildTablesRound(state, "2026-11-01", 15)`), `tests/browser.test.js` (bloque «Table introduction song», ~1801-1960)

**Interfaces:**

- Consumes: `tables.presented`, `tables.probes[t].introduce`, `homeTable(key)`, `isUnseen(fact)`.
- Produces: sin interfaces nuevas. `buildTablesRound` mete como `kind: "new"` solo hechos de tablas presentadas o de una única tabla sin presentar.

- [ ] **Step 1: Escribir las pruebas que fallan.**
  - En `tests/tables.test.js`, junto al bloque `// introductions`: con `stateWith({ mastered: "table1", introduce: [2, 3] })` (si `stateWith` no admite varias tablas en `introduce`, ampliarlo) la ronda de 15 estaciones tiene hechos `new` de una sola tabla sin presentar y `T.tablesToPresent(round, state)` tiene longitud 1 y es `[2]`. Tras `markPresented(state, 2)`, una ronda nueva incluye hechos `new` de la tabla 3 (y puede seguir incluyendo los de 2), y `tablesToPresent` devuelve `[3]`. Con 2 ya presentada y 3 sin presentar, los `new` de 2 no cuentan para `tablesToPresent`.
  - En `tests/browser.test.js`, en el bloque de la presentación, un perfil con `probes: { 2: { introduce: true }, 3: { introduce: true } }` y `presented: [1]`: tras empezar la ronda sale una presentación (tabla 2); al pulsar «¡Vamos!» arranca el juego sin una segunda presentación, y ninguna estación de esa ronda tiene hechos con factor 3 como tabla de origen exclusiva (por ejemplo, no hay preguntas `3 × 3`, `3 × 4`, `3 × 6` de hechos `new`; basta comprobar en el almacén que `presented` es `[1, 2]`).

- [ ] **Step 2: Ejecutar** `node tests/tables.test.js`. Expected: FALLA porque hoy `tablesToPresent` devuelve `[2, 3]`.

- [ ] **Step 3: Implementar.** En el paso 2 de `buildTablesRound`, recordar la primera tabla sin presentar que aporta una clave nueva (`introTable`); saltar (`continue`) una clave nueva cuya tabla de origen no esté presentada y sea distinta de `introTable`. Las claves de tablas presentadas pasan como hoy.

- [ ] **Step 4: Ejecutar** `node tests/tables.test.js` y `npm run test:browser`. Expected: PASS.

- [ ] **Step 5: Commit**

```bash
npm test && npm run validate
git add tables.js tests/tables.test.js tests/browser.test.js
git commit -m "feat(tables): una presentación de tabla nueva por ronda (H-16)"
```

(Los mensajes terminan con la línea `Co-Authored-By` de las restricciones.)

---

### Task 2: Melodía de victoria, título al cambiar de idioma y personajes 1 y 2

**Files:**

- Modify: `app.js` (`playMelody`/`playVictoryMelody` ~3140-3157; `refreshDynamicText` ~1964; `showTableIntro` ~3194), `characters.js` (`characterSvg` ~272), `styles.css` (`.intro-character .char-svg` ~1040), `service-worker.js`
- Test: `tests/browser.test.js`, `tests/characters.test.js`

**Interfaces:**

- Consumes: `Characters.characterSvg(table, fill, accessory)`, el doble de `AudioContext` `window.__osc` del bloque de la presentación.
- Produces: `Characters.characterSvg(table, fill, accessory, fit)`, donde `fit` (booleano opcional) recorta el `viewBox` a la altura real del personaje; sin él, igual que hoy.

- [ ] **Step 1: Escribir las pruebas que fallan.**
  - `tests/characters.test.js`: `characterSvg(t, 0, "none")` y `characterSvg(t, 0, "none", false)` son idénticas para todas las tablas (sin cambios). Con `fit: true`, el `viewBox` de la tabla 1 es más corto que `0 0 40 110`, su altura es menor que la de la tabla 10 y todas las demás conservan la anchura 40. Con cada accesorio, `fit: true` no deja el accesorio fuera del `viewBox` (comprobar que la `y` mínima del dibujo, incluido el accesorio, es ≥ la `y` inicial del `viewBox`).
  - `tests/browser.test.js` (bloque de la presentación): con `music: false` y `sound: true`, tras terminar una ronda clásica sin errores `window.__osc` aumenta; con `sound: false` no aumenta. La presentación de la tabla 1 (tocando su personaje) muestra su primer bloque con una altura de al menos 35 px en 390 px de ancho. Con la presentación abierta, cambiar el idioma (`setLanguage` por la interfaz o por el selector que usen las pruebas de idioma) hace que `#intro-title` cambie de texto y `[data-action="intro-done"]` siga funcionando.

- [ ] **Step 2: Ejecutar** `node tests/characters.test.js` y `npm run test:browser`. Expected: FALLAN las nuevas.

- [ ] **Step 3: Implementar.**
  - `app.js`: extraer de `playMelody` la reproducción de notas a una función interna (por ejemplo `playNotes`), sin la comprobación de `music`. `playMelody` mantiene `if (!state.settings.music) return;` y llama a `playNotes`. `playVictoryMelody` llama a `playNotes`. Un comentario en `playNotes` explica que una melodía nueva corta la anterior a propósito.
  - `refreshDynamicText`: si `els.introOverlay` existe y no está oculto, reescribir `els.introTitle.textContent = t("intro_title", { n: intro.table })`.
  - `characters.js`: `characterSvg(table, fill, accessory, fit)`; con `fit` verdadero, el `viewBox` empieza más abajo (la `y` inicial es la `y` superior del dibujo menos un margen que cubra el accesorio más alto) y su altura baja en la misma medida; sin `fit`, el resultado no cambia.
  - `app.js`, `showTableIntro`: llamar a `Characters.characterSvg(table, fill, equipped().accessory, true)`.
  - `styles.css`: `.intro-character .char-svg` mantiene su altura; ajustar solo si el recorte deja la tabla del 10 más pequeña que hoy (no debe).
  - `service-worker.js`: `CACHE_VERSION` a `tablas-del-tesoro-v8`.

- [ ] **Step 4: Ejecutar** `npm test` y `npm run test:browser`. Expected: PASS.

- [ ] **Step 5: Commit**

```bash
npm test && npm run validate && npm run test:browser
git add app.js characters.js styles.css service-worker.js tests/browser.test.js tests/characters.test.js
git commit -m "fix: melodía de victoria con música apagada, título de la presentación y personajes 1 y 2 (H-16)"
```

---

### Task 3: Documentos

**Files:**

- Modify: `docs/BACKLOG.md` (H-16), `docs/PLANNING_LOG.md` (fila D14.18, tras D14.17)

**Interfaces:** ninguno.

- [ ] **Step 1:** H-16 pasa a `hecho` con una línea de qué se hizo y el diseño y el plan enlazados. Buscar en `docs/` (por ejemplo con `grep -rn "presentaci" docs/*.md`) cualquier texto que describa varias presentaciones seguidas por ronda y corregirlo.
- [ ] **Step 2:** Añadir `D14.18 | 2026-12-20 | Una ronda del modo tablas presenta como máximo una tabla nueva; las demás esperan a la siguiente. La melodía de victoria depende solo del sonido. | Usted`.
- [ ] **Step 3:** Ejecutar `npm test && npm run validate`. Expected: PASS.
- [ ] **Step 4: Commit**

```bash
git add docs
git commit -m "docs: música y presentación de tablas registradas (H-16, D14.18)"
```
