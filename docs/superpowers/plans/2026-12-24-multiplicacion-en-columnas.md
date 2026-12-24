# Multiplicación en columnas Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Un modo de práctica para resolver 2 y 3 cifras × 1 como en el cuaderno, que al fallar señala el paso.

**Architecture:** `columns.js` (puro, global `ColumnsEngine`, sin build) calcula pasos, corrige y decide el nivel. `app.js` añade una pantalla propia y una ronda `kind: "columns"` que termina en el resumen y el cofre de siempre.

**Tech Stack:** JavaScript puro; pruebas en Node y Playwright.

**Spec:** `docs/superpowers/specs/2026-12-24-multiplicacion-en-columnas-design.md`

## Global Constraints

- Rama `feat/columnas`. `CACHE_VERSION`: `tablas-del-tesoro-v56`.
- Textos en `es` y `en` de `I18N`. A los niños se les dice «lo que llevamos», nunca «acarreo».
- Colores solo de `theme.css`; sin emojis; iconos del sprite.
- Sin cronómetro ni potenciadores; sin tocar currículo ni motor de aprendizaje.
- Ronda de 5. Nivel 2 × 1: `a` 12-99; nivel 3 × 1: `a` 102-999; `b` 2-9.

## Review Focus

- «Listo» sin nada escrito: no cuenta como intento ni marca error.
- «Listo» o Enter repetidos tras acertar: una sola moneda y un solo avance.
- Salir a mitad (también en la pausa de 1,2 s entre problemas): no salta el siguiente ni queda la ronda viva.
- `progress.columns` dañado (`"x"`, `{level: 9}`, `null`): nivel 2, sin errores.
- Cifras tecleadas en otra pantalla (puerta de padres, inicio): no escriben en la cuadrícula.

---

### Task 1: Motor `ColumnsEngine`

**Files:**

- Create: `columns.js`, `tests/columns.test.js`
- Modify: `index.html` (script antes de `app.js`), `service-worker.js` (`PRECACHE_URLS`, versión), `package.json` (`test`, `validate`), `.github/workflows/quality.yml` (`node --check columns.js`)

**Interfaces (Produces):** global y `module.exports` `ColumnsEngine`, con el patrón de `mascots.js`:

- `ROUND_SIZE = 5`
- `normalizeLevel(value) -> 2 | 3` (cualquier otra cosa: 2)
- `nextLevel(level, firstTryCount) -> 2 | 3`: 2 con ≥4 pasa a 3; 3 con ≤1 vuelve a 2; si no, igual.
- `generateProblem(level, random = Math.random) -> {a, b}`
- `steps(a, b) -> [{digit, carryIn, product, write, carryOut}]`, uno por cifra de `a`, índice 0 = unidades; `product = digit*b + carryIn`.
- `check(a, b, result, carry) -> {ok: true} | {ok: false, column, kind: "digit" | "carry"}`. `result`: cadenas de largo `d+1` (d = cifras de `a`), índice 0 = unidades. `carry`: cadenas de largo `d+1`; `carry[i]` es lo que llega a la columna `i` (índice 0 sin uso). `""` = vacía.

Reglas de `check` (el acierto depende solo de `result`):

1. Cada posición debe tener la cifra de `a*b`; vacía vale 0 solo por encima de la cifra más alta del producto.
2. `i` = primera posición mal desde las unidades.
3. Si `i > 0`, `carry[i] !== ""` y no es el `carryIn` correcto: `{column: i-1, kind: "carry"}`.
4. Si no, y `i === d`: `{column: d-1, kind: "carry"}`. Si no: `{column: i, kind: "digit"}`.

- [ ] **Step 1: Pruebas** (`assert`, estilo `tests/mascots.test.js`)

```js
assert.deepEqual(
  C.steps(47, 6).map((s) => [s.product, s.write, s.carryOut]),
  [
    [42, 2, 4],
    [28, 8, 2],
  ],
);
assert.deepEqual(C.check(47, 6, ["2", "8", "2"], ["", "4", "2"]), { ok: true });
assert.deepEqual(C.check(47, 6, ["2", "8", "2"], ["", "9", ""]), { ok: true }); // llevada mala, resultado bien
assert.deepEqual(C.check(47, 6, ["2", "7", "2"], ["", "4", ""]), {
  ok: false,
  column: 1,
  kind: "digit",
});
assert.deepEqual(C.check(47, 6, ["2", "7", "2"], ["", "3", ""]), {
  ok: false,
  column: 0,
  kind: "carry",
});
assert.deepEqual(C.check(47, 6, ["2", "8", ""], ["", "4", ""]), {
  ok: false,
  column: 1,
  kind: "carry",
});
assert.deepEqual(C.check(45, 2, ["", "9", ""], ["", "", ""]), {
  ok: false,
  column: 0,
  kind: "digit",
}); // el 0 se escribe
assert.deepEqual(C.check(12, 2, ["4", "2", ""], ["", "", ""]), { ok: true });
assert.deepEqual(C.check(12, 2, ["4", "2", "0"], ["", "", ""]), { ok: true });
assert.deepEqual(C.check(205, 4, ["0", "2", "8", ""], ["", "2", "", ""]), {
  ok: true,
});
assert.deepEqual(C.check(99, 9, ["1", "9", "8"], ["", "8", "8"]), { ok: true });
```

Además: `nextLevel` (2,4→3), (2,3→2), (3,1→2), (3,2→3); `normalizeLevel` de `"x"`, `9`, `undefined` → 2; `generateProblem` con `random` en 0 y 0.9999 da los extremos de los rangos.

- [ ] **Step 2:** `node tests/columns.test.js` → FAIL (no existe `../columns.js`).
- [ ] **Step 3:** Implementar `columns.js` y el cableado.
- [ ] **Step 4:** `npm test && npm run validate` → código 0.
- [ ] **Step 5:** Commit `feat: motor de la multiplicación en columnas`.

---

### Task 2: Pantalla y resolución de un problema

**Files:**

- Modify: `index.html` (isla en `.mode-grid`; `section#screen-columns`), `app.js`, `i18n.js`, `screens.css`, `CLAUDE.md` (mapa del código)
- Test: `tests/browser.test.js` (bloque nuevo)

**Interfaces:**

- Consumes: `ColumnsEngine`, `newRun`, `resetRunTimers`, `grantDailyBonus`, `showScreen`, `saveProfiles`, clases `.numpad`/`.key`.
- Produces: `startColumnsRun()`, `nextColumnsProblem()`, `handleColumnsKey(key)` (`"0"`-`"9"`, `"skip"`, `"del"`), `submitColumns()`; `state.run` con `kind: "columns"`, `digits`, `problem`, `attempts`, `failedColumn`, `locked`.

**Marcado:** `button.mode-card[data-mode="columns"]`; en la pantalla `screen screen--full screen--columns`: botón `data-action="go-menu"`, mascota `data-mascot-view`, `#col-progress`, `#col-grid` con casillas `button.col-box[data-box="r0"…"r3" | "c1"…"c3"]` (con `aria-label` por lugar), `#col-pad`, botón `#col-check` `data-action="columns-check"`, `#col-feedback` (`role="status"`).

**Comportamiento:**

- `start-run` con `selectedMode === "columns"` llama a `startColumnsRun`. Con esa isla elegida se ocultan dificultad y cronómetro del panel. La regla `.mode-card:last-child` a todo el ancho pasa a `:last-child:nth-child(odd)`.
- Orden del cursor: `r0, c1, r1, c2, r2, …, rd`. Cada cifra reemplaza la casilla y avanza; «Nada» (tecla `skip`, solo activa en casilla de llevar) la deja vacía y avanza; `del` borra la casilla actual o, si ya está vacía, retrocede y borra. Tocar una casilla mueve el cursor.
- Teclado físico: cifras, Backspace, Enter, solo con `#screen-columns` activa.
- `submitColumns`: sin ninguna cifra en `result` o con `locked`, no hace nada. Fallo: marca `r{column}` (y `c{column+1}` si `kind` es `carry`) con clase `is-wrong` y un icono (no solo color), pone el cursor en la casilla marcada y suma `attempts`; escribir en ella quita la marca. Lo demás escrito se conserva.

**Textos** (`{place}` = unidades, decenas, centenas):

| Clave                          | es                                               |
| ------------------------------ | ------------------------------------------------ |
| `m_columns` / `m_columns_desc` | Columnas / Multiplica como en el cuaderno.       |
| `col_hint_units`               | Mira las unidades: {b} × {d}.                    |
| `col_hint_digit`               | Mira las {place}: {b} × {d}, más lo que llevas.  |
| `col_hint_carry`               | Revisa lo que llevas de las {place}: {b} × {d}.  |
| `col_solve`                    | {b} × {d} + {c} = {p}: escribe {w} y llevas {k}. |
| `col_solve_nocarry`            | {b} × {d} + {c} = {p}: escribe {w}.              |
| `col_skip` / `col_check`       | Nada / Listo                                     |

`col_solve*` sale al segundo fallo seguido en la misma `column`; con `c === 0` se omite « + {c}». En `col_hint_carry` para las centenas finales, `column` ya es la anterior.

- [ ] **Step 1: Prueba de navegador** (`clock.install`, perfil `mainMode: "mul"`): elegir la isla y empezar; escribir mal las decenas → `r1.is-wrong` y el texto `col_hint_digit`; repetir → texto `col_solve`; corregir → avanza a «2 de 5». Comprobar también: «Listo» vacío no cambia nada; «Nada» y `del`; Enter del teclado físico; cifras en el inicio no hacen nada. El número de arriba y `b` se leen de `#col-grid[data-a][data-b]`.
- [ ] **Step 2:** `npm run test:browser` → FAIL (no existe la isla).
- [ ] **Step 3:** Implementar.
- [ ] **Step 4:** `npm test && npm run validate && npm run test:browser` → 0.
- [ ] **Step 5:** Commit `feat: pantalla de multiplicación en columnas`.

---

### Task 3: Fin de ronda, nivel y tamaños

**Files:**

- Modify: `app.js` (`finishRun`, `case "play-again"`), `screens.css`, `tools/screens.js`, `docs/BACKLOG.md`
- Test: `tests/browser.test.js`

**Interfaces:** Consumes `nextLevel`, `run.firstTry`, `run.digits`. Produces `progress.columns = {level}`.

**Comportamiento:**

- Acierto: `locked = true`, `correct++`; al primer intento además `firstTry++`, `stars++`, `coins++`, `progress.stars++`. Siguiente problema (o `finishRun`) a los 1200 ms en `state.nextTaskId`.
- `finishRun`: los récords de racha y velocidad y la casilla de racha del resumen pasan a ser solo de `kind === "classic"`; en columnas la precisión es `firstTry/total`, sin repaso; guarda `progress.columns.level = nextLevel(digits, firstTry)`.
- `lastRunKind = "columns"`: «Otra vez» repite el modo.

- [ ] **Step 1: Pruebas de navegador:** ronda perfecta → resumen con 5 monedas, 100 %, sin casilla de racha y `progress.columns.level === 3`; «Otra vez» muestra un `a` de 3 cifras; doble Enter tras acertar da una moneda; salir durante la pausa y esperar 3 s deja el inicio; `progress.columns: {level: 9}` empieza en 2 cifras; sin desbordar (`scrollWidth <= innerWidth`, «Listo» dentro de la ventana) a 1280×800, 800×1280, 1024×600 y 390×844 con 3 cifras.
- [ ] **Step 2:** `npm run test:browser` → FAIL.
- [ ] **Step 3:** Implementar; añadir la pantalla a `tools/screens.js` y marcar la hoja de ruta en `docs/BACKLOG.md`.
- [ ] **Step 4:** `npm test && npm run validate && npm run test:browser` → 0. Capturas con `SCREENS_DIR=<temporal> node tools/screens.js col` y mirar las de columnas, día y noche.
- [ ] **Step 5:** Commit `feat: cerrar la ronda de columnas y subir de nivel`.
