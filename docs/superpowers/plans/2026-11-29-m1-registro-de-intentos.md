# M1: registro de intentos en el modo tablas — plan de implementación

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Cada hecho del modo tablas guarda sus últimos 5 intentos (errores antes de acertar, lo escrito, resultado y tiempo) sin cambiar nada de lo que vive Belén.

**Architecture:** Campo aditivo `recent` en cada hecho de `tables.facts`, reparado por `normalizeFact`. `recordTablesAnswer` recibe un parámetro opcional `detail` al final. `app.js` cuenta los errores por estación y los pasa al acertar.

**Tech Stack:** JavaScript puro sin build; pruebas con `node tests/*.test.js` y Playwright (`npm run test:browser`).

**Spec:** `docs/superpowers/specs/2026-11-29-m1-registro-de-intentos-design.md` (aprobado 2026-11-29)

## Global Constraints

- Solo registrar: no cambiar `state`, `fast`, `fastDays`, `avgMs`, `reviewStep`, `nextReview`, `classifyOutcome`, pistas, cronómetro, orden de ronda, textos ni sonidos.
- `recent`: máximo 5 intentos, el más reciente al final. `wrong` máximo 9. `mode` solo `"type"`. `outcome` en `fast|slow|hint|answer`.
- Parámetro `detail` opcional y al final: las llamadas actuales y sus pruebas siguen valiendo.
- Sin textos nuevos (no hay claves de `I18N`).
- Subir `CACHE_VERSION` en `service-worker.js` (actual: `"tablas-del-tesoro-v3"`).
- Antes de cada commit: `npm test` y `npm run validate`. Solo `npm run test:browser` en la Tarea 3.
- No se registra una estación que no se termina.

## Review Focus

- Perfil guardado antes de M1 (hechos sin `recent`) carga y juega igual (Tarea 1).
- `recent` corrupto (no lista, entradas inválidas, `wrong` enorme, `typed` negativo o texto) se repara sin tocar el resto del hecho (Tarea 1).
- Registrar no altera el estado: mismo resultado en `state/fast/fastDays/avgMs/reviewStep/nextReview` con y sin `detail` (Tarea 2).
- Un reintento y una pregunta de sondeo también dejan intento (Tarea 2).
- Una respuesta incorrecta en la fase de respuesta (donde ya se muestra el resultado) sigue sin costar nada y se cuenta en `wrong` (Tarea 3).

---

### Task 1: Campo `recent` y su reparación

**Files:**

- Modify: `tables.js` (`defaultFact`, `normalizeFact`, constantes cerca de `FACT_STATES`, línea ~19)
- Test: `tests/tables.test.js`

**Interfaces:**

- Produces: `defaultFact().recent === []`. `normalizeFact(saved).recent` es siempre una lista de ≤ 5 intentos `{ day: string, mode: "type", outcome: "fast"|"slow"|"hint"|"answer", wrong: int 0..9, typed: int>=0|null, ms: int>=0 }`. Constantes `RECENT_MAX = 5`, `WRONG_MAX = 9`, `OUTCOMES = ["fast","slow","hint","answer"]`; exportar `RECENT_MAX` en `TablesEngine` junto a las demás constantes.

- [ ] **Step 1: Escribir las pruebas que fallan** en `tests/tables.test.js`, bloque nuevo al final:
  - `normalizeFact(undefined).recent` deepEqual `[]` y `normalizeFact({state:"practicing", seen:2}).recent` deepEqual `[]` (perfil de antes de M1).
  - Un intento válido `{day:"2026-11-02", mode:"type", outcome:"slow", wrong:1, typed:56, ms:4200}` se conserva igual.
  - Con 7 intentos válidos quedan los 5 últimos, en el mismo orden.
  - Se descartan: `recent: "x"` (queda `[]`), entrada `null`, `day:"mañana"`, `outcome:"perfect"`, `mode:"tap"`.
  - Se corrigen: `wrong:99` → 9; `wrong:-3` → 0; `typed:-5` → `null`; `typed:"abc"` → `null`; `ms:-1` → 0.
  - Un hecho con `recent` corrupto conserva `state`, `seen`, `fast` y `nextReview` válidos.
- [ ] **Step 2: Ejecutar** `node tests/tables.test.js`. Esperado: FALLA (`recent` es `undefined`).
- [ ] **Step 3: Implementar** en `tables.js`: constantes; `defaultFact` incluye `recent: []`; función `normalizeAttempt(saved)` que devuelve el intento reparado o `null` si no es utilizable (día válido con `dateOrEmpty`, `mode` y `outcome` conocidos); `normalizeFact` rellena `fact.recent` con los intentos válidos y `slice(-RECENT_MAX)`. Usar `nonNegInt` para los números.
- [ ] **Step 4: Ejecutar** `node tests/tables.test.js` y `npm test`. Esperado: PASA, incluidas las pruebas anteriores sin cambios.
- [ ] **Step 5: Commit** `feat(tables): recent attempts field with normalization`.

### Task 2: `recordTablesAnswer` registra el intento

**Files:**

- Modify: `tables.js:181` (`recordTablesAnswer`)
- Test: `tests/tables.test.js`

**Interfaces:**

- Consumes: Tarea 1 (`fact.recent`, `RECENT_MAX`, `WRONG_MAX`).
- Produces: `recordTablesAnswer(tables, item, outcome, elapsedMs, today, detail?)` con `detail = { wrong?: number, typed?: number|null }`; añade al final de `fact.recent` `{day: today, mode: "type", outcome, wrong, typed, ms: elapsedMs}` y recorta a `RECENT_MAX`. Sin `detail`: `wrong` 0, `typed` `null`. `wrong` se limita a `WRONG_MAX`. No muta la entrada (ya clona con JSON).

- [ ] **Step 1: Escribir las pruebas que fallan** (usar el ayudante `rec` existente y uno nuevo con `detail`):
  - Sin `detail`: tras `rec(t, "7-9", "fast", "2026-11-02")` el hecho tiene 1 intento con `wrong` 0, `typed` `null`, `outcome` `"fast"`, `ms` 1000.
  - Con `detail {wrong:2, typed:54}` y `outcome:"hint"`: intento con `wrong` 2, `typed` 54.
  - 6 respuestas seguidas dejan 5 intentos, los más recientes.
  - **Regresión:** para una secuencia mixta (fast, slow, hint, answer, fast ×3 en dos días, con y sin `detail`), `state, fast, fastDays, avgMs, reviewStep, nextReview, everMastered, seen, lastSeen` son idénticos con y sin `detail`.
  - `item.kind === "probe"` con `retry: true` también deja intento.
  - `detail.wrong = 50` se guarda como 9.
- [ ] **Step 2: Ejecutar** `node tests/tables.test.js`. Esperado: FALLA.
- [ ] **Step 3: Implementar** el parámetro `detail` y el `push` + recorte al final de la rama común (después de actualizar el estado, para no alterar su lógica).
- [ ] **Step 4: Ejecutar** `npm test && npm run validate`. Esperado: PASA, y las 3 llamadas ya existentes (líneas ~10, 176, 191 de la prueba) siguen sin cambios.
- [ ] **Step 5: Commit** `feat(tables): record each answer in the fact's recent attempts`.

### Task 3: Captura en la interfaz, caché y prueba de navegador

**Files:**

- Modify: `app.js` (`presentTables` junto a `run.taskStart = now()` ~línea 2180; `submitTablesAnswer` ~2259-2310), `service-worker.js:8`
- Test: `tests/browser.test.js` (bloque del modo tablas, ~líneas 786-880)
- Modify: `docs/BACKLOG.md` (H-04: anotar que M1 registra el intento), `docs/superpowers/specs/2026-11-29-m1-registro-de-intentos-design.md` (Estado → IMPLEMENTADO)

**Interfaces:**

- Consumes: Tarea 2 (`Tables.recordTablesAnswer(..., today, { wrong, typed })`).
- Produces: `run.wrong` (entero) y `run.typed` (entero o `null`), puestos a `0` y `null` al empezar cada estación de tablas (no en el modo clásico, línea ~2460).

- [ ] **Step 1: Escribir la aserción que falla** en `tests/browser.test.js`, en el tramo existente «wrong in answer stage» (tras el `pressAnswer(q.answer)` final y `runFor(800)`): el último elemento de `(await fact(factOf(q))).recent` tiene `outcome === "answer"`, `wrong === 1` y `typed === (q.answer === 1 ? 2 : 1)`. Añadir otra: tras la respuesta rápida inicial (paso 1), el primer intento del hecho tiene `wrong === 0`, `typed === null`, `outcome === "fast"`.
- [ ] **Step 2: Ejecutar** `npm run test:browser`. Esperado: FALLA solo en las aserciones nuevas.
- [ ] **Step 3: Implementar** en `app.js`: inicializar `run.wrong = 0; run.typed = null;` justo después de `run.taskStart = now()` de `presentTables`; en la rama incorrecta de `submitTablesAnswer`, antes de `run.streak = 0`, hacer `run.wrong++; run.typed = value;`; en la rama correcta pasar `{ wrong: run.wrong, typed: run.typed }` como sexto argumento de `Tables.recordTablesAnswer`. **No tocar** nada más de esa función (mensajes, sonido, hint, reintento). Subir `CACHE_VERSION` a `"tablas-del-tesoro-v4"`.
- [ ] **Step 4: Ejecutar** `npm test && npm run validate && npm run test:browser`. Esperado: todo PASA, incluidas todas las pruebas de navegador previas sin modificar.
- [ ] **Step 5: Actualizar docs**: nota en H-04 de `docs/BACKLOG.md` («M1 guarda el intento y los errores; la visualización queda para M6») y cambiar el estado del diseño. Verificar con `git diff --stat` que `app.js` solo cambió en las tres líneas previstas.
- [ ] **Step 6: Commit** `feat(tables): count wrong answers per station and pass them to the attempt record`.

---

## Self-review

- **Cobertura del diseño:** campo y forma (T1), parámetro y límites (T2), captura y `CACHE_VERSION` (T3), compatibilidad con perfiles viejos (T1), regresión de «no cambiar nada» (T2), prueba de navegador (T3). Sin textos nuevos → sin `I18N`.
- **Consistencia:** `recent`, `RECENT_MAX`, `WRONG_MAX`, `detail {wrong, typed}`, `run.wrong`, `run.typed` se usan con el mismo nombre en las tres tareas.
- **Riesgo conocido:** el ayudante `rec` de las pruebas tiene firma fija; se añade uno nuevo en vez de cambiarlo.
