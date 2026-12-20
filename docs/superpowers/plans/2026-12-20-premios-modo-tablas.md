# Premios del modo tablas (H-15) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** El modo tablas premia solo el progreso (sin racha, combo, bono por tiempo ni insignias de velocidad), los contadores se reinician en cada ronda y el 50:50 no aparece al responder escribiendo.

**Architecture:** Una función pura `earnedBadges(kind, progress, run)` decide las insignias por tipo de ronda. `rewardCorrect`, `finishRun`, `startRun` y `startTablesRun` en `app.js` se ramifican por `state.run.kind`. La cabecera y el resumen ocultan la racha en tablas por CSS y atributo.

**Tech Stack:** JavaScript puro, sin build. Pruebas con `node` (`npm test`) y Playwright (`npm run test:browser`).

**Spec:** `docs/superpowers/specs/2026-12-20-premios-modo-tablas-design.md` (aprobado)

## Global Constraints

- Texto nuevo en `I18N`, en `es` y en `en`. Este cambio no necesita textos nuevos; si algún paso los añade, van en ambos.
- Subir `CACHE_VERSION` en `service-worker.js` (hoy `tablas-del-tesoro-v6`) a `tablas-del-tesoro-v7`.
- Insignias en clásico: las ocho de hoy, sin cambio. En tablas solo `first_treasure`, `coins100` y `explorer`.
- No cambia la economía (monedas y estrellas solo por acierto sin ayuda), ni la tienda, ni se quitan insignias ya ganadas.
- No añadir elementos que muevan la pantalla de juego: la racha se oculta, no se sustituye.
- Antes de cada commit: `npm test` y `npm run validate`. Commits terminan con `Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>`.

## Review Focus

- Una ronda de tablas con 6 o más aciertos seguidos no deja `streak5`, `streak10`, `combo_master` ni `speedy`, y `progress.bestStreak`, `bestCombo` y `blitzWins` no cambian (task 2).
- La ronda clásica sigue ganando todas sus insignias y el bono de racha (task 1 y 2).
- Un perfil con insignias ya ganadas en tablas las conserva al jugar otra ronda (task 1).
- Con el cronómetro activo en tablas no hay bono por tiempo ni `blitzWins` (task 2).
- Cambiar de una ronda de tablas a una clásica, y al revés, muestra otra vez el chip de racha y el mosaico de racha del resumen (task 2).

---

### Task 1: `earnedBadges` puro y exportado

**Files:**

- Modify: `app.js` (`evaluateBadges` ~2884; `module.exports` al final)
- Test: `tests/math.test.js` (usa `var app = require("../app.js")` y su ayudante `assert(cond, message)`)

**Interfaces:**

- Consumes: la forma de `progress` (`treasures`, `coins`, `blitzWins`) y `run` (`bestStreak`, `firstTry`, `total`, `combo`).
- Produces: `earnedBadges(kind: "classic" | "tables", progress, run): string[]`, que devuelve los ids de insignia cuyas condiciones se cumplen (sin mirar las ya ganadas). Exportada en `module.exports`. Task 2 la usa desde `evaluateBadges`.

- [ ] **Step 1: Escribir las pruebas que fallan** en `tests/math.test.js`, antes del `console.log` final:
  - Con `progress = { treasures: 5, coins: 100, blitzWins: 10 }` y `run = { bestStreak: 10, firstTry: 25, total: 25, combo: 4 }`, `earnedBadges("classic", progress, run)` contiene exactamente (en cualquier orden): `first_treasure`, `streak5`, `streak10`, `coins100`, `perfect`, `explorer`, `speedy`, `combo_master`.
  - Con los mismos datos, `earnedBadges("tables", progress, run)` contiene exactamente `first_treasure`, `coins100`, `explorer`.
  - Con `progress = { treasures: 0, coins: 0, blitzWins: 0 }` y `run` sin racha (`bestStreak: 0, firstTry: 3, total: 10, combo: 1`) ambos tipos devuelven `[]`.
  - `earnedBadges("tables", ...)` no devuelve `perfect` aunque `firstTry === total`.

- [ ] **Step 2: Ejecutar** `node tests/math.test.js`. Expected: FALLA porque `app.earnedBadges` no existe.

- [ ] **Step 3: Implementar** `earnedBadges` como función de nivel superior de `app.js` (junto a las demás funciones puras, fuera de `startApp`), con las mismas condiciones que hoy tiene `evaluateBadges`, y filtrada por tipo: en `"tables"` solo `first_treasure`, `coins100`, `explorer`. Exportarla. `evaluateBadges` pasa a llamar `earnedBadges(state.run.kind, state.progress, state.run).forEach(awardBadge)`.

- [ ] **Step 4: Ejecutar** `node tests/math.test.js` y `npm run test:browser`. Expected: PASS (el clásico no cambia).

- [ ] **Step 5: Commit**

```bash
npm test && npm run validate
git add app.js tests/math.test.js
git commit -m "feat: insignias por tipo de ronda con earnedBadges (H-15)"
```

(El mensaje termina con la línea `Co-Authored-By` de las restricciones.)

---

### Task 2: Premios, contadores y 50:50 en la interfaz

**Files:**

- Modify: `app.js` (`rewardCorrect` ~2568; `finishRun` ~2902; `startRun` ~2061; `startTablesRun` ~2083; `renderPowerups` ~3232), `index.html` (chip de racha y mosaico de racha del resumen), `styles.css`, `service-worker.js`
- Test: `tests/browser.test.js`

**Interfaces:**

- Consumes: `earnedBadges` ya integrada (task 1); `state.run.kind` (`"classic"` | `"tables"`).
- Produces: sin interfaces nuevas.

- [ ] **Step 1: Escribir las pruebas de navegador que fallan** (en la sección del modo tablas, ronda de `Ana`, y en las de otros juegos):
  - Ronda de tablas con 6 aciertos sin ayuda seguidos: `#combo-tag` no está visible, el chip `#game-streak-chip` no está visible, y al terminar la ronda el almacén no tiene `streak5` ni `combo_master` en `badges`, y `bestStreak`, `bestCombo` y `blitzWins` del perfil siguen como antes de la ronda.
  - El resumen de la ronda de tablas oculta el mosaico de racha (el que contiene `#sum-streak`).
  - Perfil que ya tiene `badges: ["streak5"]` y juega una ronda de tablas: sigue teniéndolo.
  - Tras una ronda clásica, el chip de racha y el mosaico de racha del resumen son visibles y el perfil gana las insignias de siempre (la prueba existente de insignias del clásico sigue pasando).
  - Segunda ronda (tablas o clásica) tras acertar en la anterior: `#game-streak` y `#game-coins` muestran `0` al empezar.
  - «Otros juegos» con un perfil que responde escribiendo y `inventory.fifty > 0`: no hay `#powerups [data-powerup="fifty"]`. Con un perfil que responde con botones sigue habiéndolo, y la prueba actual del 50:50 (`aria-label^="50:50"`) sigue pasando.
  - Con el cronómetro activo en tablas (el perfil `Leo` con `timer: true` de la sección 11 sirve): tras un acierto antes de agotarse el tiempo, `blitzWins` del perfil sigue en 0 al terminar.

- [ ] **Step 2: Ejecutar** `npm run test:browser`. Expected: FALLAN las pruebas nuevas; leer el mensaje para confirmar que es por la ausencia del cambio.

- [ ] **Step 3: Implementar.**
  - `rewardCorrect`: si `state.run.kind === "tables"`, no sumar el bono de 2 monedas de racha, dejar `combo` en 1, no llamar a `showComboTag`, y no sumar `timeBonus` ni `blitzWins`. Todo lo demás (monedas por acierto sin ayuda, estrellas, hitos de 5 aciertos, mensajes) queda igual.
  - `finishRun`: en tablas no actualizar `progress.bestStreak`, `progress.bestCombo` ni `progress.blitzWins`. `evaluateBadges` ya filtra por tipo (task 1).
  - `startRun` y `startTablesRun`: poner `els.gameStreak.textContent = 0` y `els.gameCoins.textContent = 0`.
  - `renderPowerups`: no pintar el botón `fifty` cuando `activeTask && !activeTask.choice`.
  - `index.html`: dar `id="game-streak-chip"` al chip de racha y `id="sum-streak-tile"` al `summary-tile` que contiene `sum-streak`.
  - `styles.css`: `.screen--game[data-kind="tables"] #game-streak-chip { display: none; }`.
  - `finishRun`: `document.getElementById("sum-streak-tile").hidden = state.run.kind === "tables"` (o con la referencia en `els`, siguiendo el patrón del archivo), de modo que una ronda clásica posterior lo vuelva a mostrar.
  - `service-worker.js`: `CACHE_VERSION` a `tablas-del-tesoro-v7`.

- [ ] **Step 4: Ejecutar** `npm run test:browser`. Expected: PASS. Si falla alguna prueba existente que contaba con las insignias o el combo en tablas, ajustarla al nuevo criterio y anotarlo en el mensaje del commit.

- [ ] **Step 5: Commit**

```bash
npm test && npm run validate && npm run test:browser
git add app.js index.html styles.css service-worker.js tests/browser.test.js
git commit -m "feat(tables): premios de progreso, contadores y 50:50 al escribir (H-15)"
```

---

### Task 3: Documentos

**Files:**

- Modify: `docs/BACKLOG.md` (H-15), `docs/PLANNING_LOG.md` (fila D14.17, antes de D14.16 si la tabla va en orden descendente; comprobar el orden y mantenerlo)

**Interfaces:** ninguno.

- [ ] **Step 1:** H-15 pasa a `hecho` con una línea de qué se hizo y el diseño y el plan enlazados.
- [ ] **Step 2:** Añadir `D14.17 | 2026-12-20 | El modo tablas premia solo el progreso: sin racha, combo, bono por tiempo ni insignias de velocidad ni «perfect»; las insignias de esos tipos quedan para el modo clásico. | Usted`.
- [ ] **Step 3:** Ejecutar `npm test && npm run validate`. Expected: PASS.
- [ ] **Step 4: Commit**

```bash
git add docs/BACKLOG.md docs/PLANNING_LOG.md
git commit -m "docs: premios del modo tablas registrados (H-15, D14.17)"
```
