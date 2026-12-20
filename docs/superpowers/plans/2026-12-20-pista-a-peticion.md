# Pista a petición en el modo tablas (H-29) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** La pista del modo tablas sale a petición (botón «Ayuda») y, como respaldo, a los 30 s; el motor cuenta por hecho los aciertos sin ayuda, rápidos o lentos.

**Architecture:** `tables.js` gana `unaided`/`unaidedDays` por hecho y la constante `HINT_FALLBACK_MS`. `app.js` reemplaza el temporizador de 5 s por el de 30 s y añade un botón que llama a `enterHintStage()`. Los campos son aditivos y los datos antiguos se siembran desde `fast`.

**Tech Stack:** JavaScript puro, sin build. Pruebas con `node` (`npm test`) y Playwright (`npm run test:browser`).

**Spec:** `docs/superpowers/specs/2026-12-20-pista-a-peticion-design.md` (aprobado)

## Global Constraints

- Texto nuevo en `I18N` de `app.js`, en `es` y en `en`. Clave nueva: `tables_help_button` («Ayuda» / «Help»).
- Subir `CACHE_VERSION` en `service-worker.js` (hoy `tablas-del-tesoro-v4`) porque cambian `app.js`, `tables.js`, `index.html` y `styles.css`.
- `HINT_DELAY_MS = 5000` desaparece; `HINT_FALLBACK_MS = 30000`. `ANSWER_DELAY_MS = 10000` no cambia.
- `classifyOutcome`, `mastered` (3 `fast` en 2 días) y `recent` no cambian. El modo de respuesta sigue siendo `type`.
- Los campos nuevos de `defaultFact()` son aditivos: `unaided` (entero) y `unaidedDays` (fechas distintas, las últimas 3).
- No añadir ningún mensaje que mencione que la niña pidió ayuda.
- Commits terminan con `Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>`. Antes de cada commit: `npm test` y `npm run validate`.

## Review Focus

- Pausa y reanudación con el respaldo de 30 s: el reloj de espera queda congelado y el tiempo en pausa no cuenta (task 2).
- Salir de la ronda, o terminar una estación, no deja ni el botón visible ni un temporizador (task 2).
- El botón no mueve nada de la pantalla al aparecer la pista en móvil y tablet (`loopRects` igual en `ask` y en `hint`) (task 2).
- Perfiles guardados antes del cambio, sin `unaided`, siguen cargando y siembran desde `fast` (task 1).
- Un acierto lento (≥ 3 s) sin ayuda suma `unaided` pero no `fast`, y no cambia `mastered` (task 1).

---

### Task 1: Contadores `unaided` y constante `HINT_FALLBACK_MS` en `tables.js`

**Files:**

- Modify: `tables.js` (`HINT_DELAY_MS` ~línea 12 y su export ~720; `defaultFact` ~94; `normalizeFact` ~131; `recordTablesAnswer` ~214)
- Test: `tests/tables.test.js`

**Interfaces:**

- Consumes: `recordTablesAnswer(tables, item, outcome, elapsedMs, today, detail)`, `normalizeTables(saved)`, el ayudante `rec(t, key, outcome, day, kind, elapsedMs)` del archivo de pruebas.
- Produces: `fact.unaided` (entero) y `fact.unaidedDays` (array de fechas `YYYY-MM-DD`, máx. 3); export `HINT_FALLBACK_MS` (30000); `HINT_DELAY_MS` deja de exportarse. Task 2 usa `Tables.HINT_FALLBACK_MS`.

- [ ] **Step 1: Escribir las pruebas que fallan** en `tests/tables.test.js` (bloque nuevo `// ---- unaided successes (H-29) ----`, con el ayudante `rec` y `T.defaultTables()` o el constructor de tablas vacías que ya usa el archivo):
  - Un `fast` y un `slow` (`elapsedMs` 5000) en días distintos dan `unaided === 2` y `unaidedDays` con los dos días; `fast` vale 1 y el hecho no pasa a `mastered`.
  - Tres `slow` en dos días no lo hacen `mastered`, pero dan `unaided === 3` y 2 días.
  - Un `hint` y un `answer` ponen `unaided` a 0 y `unaidedDays` a `[]`.
  - El mismo día dos veces no repite el día en `unaidedDays`. Con 4 días distintos, quedan los últimos 3.
  - `normalizeTables` de un hecho guardado con `fast: 2, fastDays: ["2026-10-01","2026-10-02"]` y sin `unaided` da `unaided === 2` y esos días; con `unaided: 5, unaidedDays: ["2026-10-03"]` conserva 5 y ese día; con `unaided: "x", unaidedDays: 7` da 0 y `[]`.
  - `T.HINT_FALLBACK_MS === 30000`, `T.ANSWER_DELAY_MS === 10000` y `T.HINT_DELAY_MS === undefined`.

- [ ] **Step 2: Ejecutar** `node tests/tables.test.js`. Expected: FALLA porque `unaided` es `undefined` y `HINT_FALLBACK_MS` no existe.

- [ ] **Step 3: Implementar en `tables.js`.** Renombrar la constante a `HINT_FALLBACK_MS = 30000` y su export. En `defaultFact` añadir `unaided: 0, unaidedDays: []`. En `normalizeFact`: leer `unaided` con `nonNegInt` y `unaidedDays` con la misma limpieza de fechas que `fastDays` (últimas 3); solo si `saved.unaided` y `saved.unaidedDays` faltan (`undefined`), sembrar desde los `fast` y `fastDays` ya normalizados. En `recordTablesAnswer`: en las ramas `fast` y `slow`, `unaided++` y añadir `today` a `unaidedDays` sin duplicar (últimas 3); en la rama `hint`/`answer`, `unaided = 0` y `unaidedDays = []`.

- [ ] **Step 4: Ejecutar** `node tests/tables.test.js`. Expected: PASS. Si alguna prueba antigua compara un hecho completo y falla por los campos nuevos, actualizarla para incluirlos.

- [ ] **Step 5: Commit**

```bash
npm test && npm run validate
git add tables.js tests/tables.test.js
git commit -m "feat(tables): contar aciertos sin ayuda por hecho (H-29)"
```

(El mensaje termina con la línea `Co-Authored-By` indicada en las restricciones.)

---

### Task 2: Botón «Ayuda» y respaldo a los 30 s en la interfaz

**Files:**

- Modify: `app.js` (`I18N` `es` y `en`; `nextTablesStation` ~2160-2185; `enterHintStage` ~2206; `enterAnswerStage`; `handleAction` ~4146; la salida de la ronda `leaveRun`/`startRun` si hace falta ocultar el botón), `index.html` (la tarjeta del juego, junto a `#hint`), `styles.css`, `service-worker.js`
- Test: `tests/browser.test.js`

**Interfaces:**

- Consumes: `Tables.HINT_FALLBACK_MS` (task 1), `enterHintStage()`, `state.run.stage` (`"ask"`, `"hint"`, `"answer"`).
- Produces: elemento `#tables-help` con `data-action="tables-help"`; la clave `tables_help_button`.

- [ ] **Step 1: Adaptar y ampliar `tests/browser.test.js`** (sección del modo tablas, ~800-1270; los números de línea son aproximados). Primero escribir lo nuevo y adaptar lo que dependía de la pista a los 5 s:
  - Sección 2 («silence»): a los 5,1 s y a los 29,9 s no hay pista; a los 30,1 s hay pista con `q.answer` bloques y `data-stage="hint"`. El texto de los mensajes de `check` se actualiza (por ejemplo `"hint blocks at 30 s"`).
  - «pausing during the 10 s wait»: se mantiene tal cual (ya ocurre tras la pista).
  - Sección 5 («pause freezes the 5 s wait»): correr 25 s antes de pausar, pausar 20 s, reanudar y comprobar que no hay pista; después correr 4 s y comprobar que sigue sin haberla, y 1,5 s más y que ya sale.
  - Sección 7 (`if (i % 4 === 1) await page.clock.runFor(5100)`): cambiar por un clic en `[data-action="tables-help"]`, con la misma intención de provocar una pista.
  - Sección 8 y los dos `runFor(5100)` de los pasos de 390 px y 10 × 10: cambiar por un clic en `[data-action="tables-help"]`.
  - `runFor(15100)` de los retrocesos (setbacks): cambiar por `runFor(40100)` (30 s + 10 s + margen).
  - Pruebas nuevas: (a) en la etapa `ask` el botón `#tables-help` es visible y, tras pulsarlo, `data-stage === "hint"`, hay `q.answer` bloques, el botón ya no es visible y el hecho queda con `recent` último `outcome === "hint"` y `unaided === 0` tras escribir la respuesta; (b) un acierto escrito a los 8 s sin pedir ayuda deja `recent` último `outcome === "slow"`, `unaided` suma 1 y `fast` no cambia; (c) en la ronda clásica (perfil sin modo tablas) el botón no es visible; (d) pulsar el botón con dígitos ya escritos vacía la entrada, como hace hoy la pista automática.
  - Las pruebas de tablet y móvil que comparan `loopRects` en `ask` y `hint` no cambian y deben seguir pasando con el botón presente en ambas etapas.

- [ ] **Step 2: Ejecutar** `npm run test:browser`. Expected: FALLAN las pruebas nuevas y las adaptadas, porque el botón no existe y la pista sigue saliendo a los 5 s. Leer el resultado para confirmar que el fallo es ese y no un error de sintaxis.

- [ ] **Step 3: Implementar.**
  - `I18N`: `tables_help_button` en `es` y `en`.
  - `index.html`: botón `data-action="tables-help"` con `id="tables-help"` y `data-i18n="tables_help_button"`, en el flujo de la tarjeta del juego. Debe ocupar siempre el mismo sitio, sin desplazar la cuadrícula, la pregunta, el teclado ni la pista.
  - `styles.css`: estilo secundario y legible para niños, con un objetivo táctil de al menos 44 px. Mientras no está en la etapa `ask`, se oculta con `visibility: hidden`, no con `display: none`, para que no mueva nada. Fuera del modo tablas se oculta con el atributo `hidden`.
  - `app.js`: en `nextTablesStation` mostrar el botón (etapa `ask`) y arrancar `startStageTimer(Tables.HINT_FALLBACK_MS, enterHintStage)`; en `enterHintStage` ocultarlo con `visibility`; `enterAnswerStage` no cambia salvo que deba dejarlo oculto; el caso `tables-help` de `handleAction` llama a `enterHintStage()` si `state.run.kind === "tables"` y la etapa es `ask`, y no hace nada si hay una pausa o una presentación abierta. Al salir de la ronda o abrir una ronda clásica, el botón queda oculto.
  - `service-worker.js`: subir `CACHE_VERSION` a `tablas-del-tesoro-v5`.

- [ ] **Step 4: Ejecutar** `npm run test:browser`. Expected: PASS. Si falla alguna prueba más antigua de otra sección que esperaba la pista a los 5 s (por ejemplo la de los perfiles de personajes), cambiarla con el mismo criterio (clic en el botón o 30 s) y anotar el cambio en el mensaje del commit.

- [ ] **Step 5: Commit**

```bash
npm test && npm run validate && npm run test:browser
git add app.js index.html styles.css service-worker.js tests/browser.test.js
git commit -m "feat(tables): pista a petición con botón Ayuda y respaldo a 30 s (H-29)"
```

---

### Task 3: Documentos

**Files:**

- Modify: `docs/ADAPTIVE_LEARNING_ENGINE.md` (§6, cambios mínimos a `tables.js`), `docs/BACKLOG.md` (H-29, y la línea «depende de H-29» de H-28), `docs/PLANNING_LOG.md` (nueva fila D14.16)

**Interfaces:** ninguno (solo documentación).

- [ ] **Step 1:** En ENGINE §6, marcar el cambio 1 como hecho (`unaided` y `unaidedDays`, 2026-12-20) y dejar los cambios 2 y 3 como pendientes. Añadir una línea: la pista sale a petición o a los 30 s (`HINT_FALLBACK_MS`).
- [ ] **Step 2:** En `BACKLOG.md`, H-29 pasa a `hecho` con una línea de qué se hizo y el diseño y el plan enlazados. En H-28, quitar «depende de H-29» y dejar que el cálculo en el motor queda para su hito.
- [ ] **Step 3:** En `PLANNING_LOG.md`, añadir la fila `D14.16 | 2026-12-20 | La pista del modo tablas sale a petición (botón «Ayuda») y, como respaldo, a los 30 s; el motor cuenta aparte los aciertos sin ayuda. | Usted`.
- [ ] **Step 4:** Ejecutar `npm test && npm run validate`. Expected: PASS.
- [ ] **Step 5: Commit**

```bash
git add docs/ADAPTIVE_LEARNING_ENGINE.md docs/BACKLOG.md docs/PLANNING_LOG.md
git commit -m "docs: pista a petición registrada (H-29, D14.16)"
```
