# Mascotas que reaccionan (H-31) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** La mascota de la ronda cambia de cara al acertar, fallar, pedir ayuda o agotarse el tiempo; cada perfil elige entre 8 animales y puede tocarlos.

**Architecture:** Un script prepara una hoja webp pequeña por personaje (cara neutra + 9 reacciones). Un módulo puro `mascots.js` (global `MascotKit`) decide qué cara toca y valida el id. `settings.mascot` guarda la elección del perfil. `app.js` cambia `#mascot` de emoji a botón con la hoja de fondo y `mascotSay` pasa a recibir un nombre de reacción.

**Tech Stack:** JavaScript puro sin build, ImageMagick (solo para preparar el arte), pruebas con `node` (`npm test`) y Playwright (`npm run test:browser`).

**Spec:** `docs/superpowers/specs/2026-12-20-mascotas-que-reaccionan-design.md` (aprobado)

## Global Constraints

- Los 8 ids, en este orden: `fox`, `cat`, `bunny`, `panda`, `penguin`, `otter`, `dino`, `frog`. Por defecto `fox`.
- Hoja `mascots/<id>.webp`: 5 columnas × 2 filas, 200 px por casilla (1000×400), con transparencia. Orden de casillas: `neutral`, `blink`, `heart`, `sparkle`, `surprised`, `special`, `bashful`, `sleepy`, `dizzy`, `delighted`.
- La elección va en `settings.mascot` (no en `progress`), así `resetProgress` no la cambia. Sin migración: `normalizeSettings` pone `fox` a quien no la tenga.
- No se tocan `SHOP_BUDDIES`, `applyBuddy`, la tienda ni los personajes por tabla (`characters.js`). No se reabre D14.19.
- El loro 🦜 desaparece del todo; no queda como opción.
- Toda clave nueva de `I18N` va en `es` y en `en`. Los nombres de los personajes van en `MASCOTS` (campos `es` y `en`), como `SHOP_BUDDIES`.
- Un archivo nuevo de lógica va en `PRECACHE_URLS`, en `index.html` antes de `app.js`, en `npm run validate` y en `.github/workflows/quality.yml`. `mascots.js` se carga **antes** de `logic.js`, porque `logic.js` lo usa.
- Subir `CACHE_VERSION` en `service-worker.js` (hoy `tablas-del-tesoro-v21`) a `tablas-del-tesoro-v22`, una sola vez.
- Selectores estables para las pruebas de navegador: `data-mascot`, `data-reaction`, `data-action`. Nunca textos de la interfaz.
- `reducedMotion`: sin animación de rebote (el CSS ya respeta `prefers-reduced-motion`; añadir las clases nuevas a ese bloque).
- Antes de cada commit: `npm test` y `npm run validate`. Los commits terminan con `Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>`.
- Rama: `docs/mascotas-que-reaccionan` (ya existe; el trabajo sigue en ella).

## Review Focus

- Un perfil con `settings.mascot` ausente, desconocido, vacío o que no es texto recibe `fox` y nunca rompe el arranque (tarea 3).
- Dos reacciones seguidas: la segunda cancela el regreso a neutral de la primera, para que no se borre antes de tiempo (tarea 4).
- Tocar la mascota durante una pregunta con cronómetro no envía respuesta, no avanza ni pausa nada (tarea 4).
- 4 toques en 1,6 s marcan `dizzy`; con más de 1,6 s entre toques vuelve a contar desde 1 (tareas 2 y 4).
- Cambiar de perfil carga la mascota de ese perfil, y recargar la página conserva la elegida (tarea 5).
- Un cambio de idioma con la pantalla abierta retraduce los `aria-label` del botón y de las tarjetas (tarea 5).

---

### Task 1: Arte de los 8 personajes

**Files:**

- Create: `tools/build-mascots.sh`, `mascots/<id>.webp` (8), `mascots/LICENSE`

**Interfaces:**

- Produces: `mascots/<id>.webp` por cada id de Global Constraints, con las casillas en el orden de Global Constraints. Tareas 2, 3 y 4 los usan.

- [ ] **Step 1: Escribir `tools/build-mascots.sh`**

Para cada id, descarga de `https://raw.githubusercontent.com/nilbuild/page-mascot/main/public/mascots/<id>-directions.webp` y `<id>-reactions.webp` en una carpeta temporal. Las hojas son 1080×1080 con casillas de 360 px, numeradas de 0 a 8 por filas. Con ImageMagick: la casilla `neutral` es la 4 (centro) de `directions`; las 9 casillas siguientes son las 0 a 8 de `reactions`, en ese orden (coincide con el orden de Global Constraints desde `blink`). Redimensiona cada casilla a 200×200, une las 10 en 5×2 con fondo transparente (`-background none`) y escribe `mascots/<id>.webp` con calidad 80. Falla si falta ImageMagick o la descarga. Cabecera con la fuente, la licencia y el comando para regenerar.

- [ ] **Step 2: Ejecutarlo y mirar el resultado**

Run: `bash tools/build-mascots.sh && ls -l mascots/ && identify mascots/fox.webp`
Expected: 8 archivos `.webp`, cada uno de 1000×400 y por debajo de 120 KB.

- [ ] **Step 3: Revisar cada personaje a ojo**

Para cada id, `montage` de la hoja sobre fondo blanco en la carpeta de borradores de la sesión y mirar la imagen con `Read`. Las 10 casillas deben estar completas (sin recortes ni desplazamientos) y en el orden esperado: la primera, de ojos abiertos mirando al frente; `heart` y `sparkle` con su símbolo; `sleepy` con las «z»; `dizzy` con espirales. La casilla `special` puede ser guiño o estrellas. Anotar en la cabecera del script cualquier personaje que no cuadre y sustituirlo por otro del mismo estilo de la lista de page-mascot solo si el usuario lo aprueba.

- [ ] **Step 4: Escribir `mascots/LICENSE`**

Texto MIT íntegro de page-mascot (© 2026 Kamran Ahmed), más una línea con la dirección `https://github.com/nilbuild/page-mascot` y la frase «Hojas recortadas y reducidas con `tools/build-mascots.sh`».

- [ ] **Step 5: Commit**

```bash
git add tools/build-mascots.sh mascots
git commit -m "feat: arte de las 8 mascotas (hojas pequeñas de page-mascot, MIT)"
```

---

### Task 2: Módulo puro `mascots.js`

**Files:**

- Create: `mascots.js`, `tests/mascots.test.js`
- Modify: `package.json` (`test` y `validate`), `.github/workflows/quality.yml`

**Interfaces:**

- Produces (global `MascotKit`, `module.exports` igual):
  - `MASCOTS: Array<{id: string, es: string, en: string}>`, los 8 ids en orden. Nombres: Zorro/Fox, Gato/Cat, Conejo/Bunny, Panda/Panda, Pingüino/Penguin, Nutria/Otter, Dino/Dino, Rana/Frog.
  - `DEFAULT_MASCOT: "fox"`
  - `normalizeMascot(id: unknown): string`: `id` si es uno de `MASCOTS`, si no `DEFAULT_MASCOT`.
  - `REACTIONS: string[]`: los 10 nombres en el orden de las casillas.
  - `EVENTS: string[]`: `correct`, `milestone`, `wrong`, `timeout`, `help`, `start`, `poke`.
  - `reactionFor(event: string, n: number): string`: ver tabla. `n` es un contador entero que lleva `app.js`; un `n` que no es entero o es negativo cuenta como 0. Evento desconocido: `neutral`.
  - `nextPoke(prev: {count: number, at: number} | null, now: number): {count: number, at: number}`: `count` es `prev.count + 1` si `now - prev.at < DIZZY_WINDOW_MS`, si no 1.
  - `cellPosition(reaction: string): string`: valor de `background-position` en una hoja 5×2, por ejemplo `"25% 0%"`; reacción desconocida: la de `neutral`.
  - `sheetUrl(id: string): string`: `"mascots/" + normalizeMascot(id) + ".webp"`.
  - `REACTION_MS = 1200`, `DIZZY_AFTER = 4`, `DIZZY_WINDOW_MS = 1600`.

Tabla de `reactionFor`:

| evento      | resultado                                                                                       |
| ----------- | ----------------------------------------------------------------------------------------------- |
| `correct`   | `["heart", "sparkle", "delighted"][n % 3]`                                                      |
| `milestone` | `delighted`                                                                                     |
| `wrong`     | `["surprised", "bashful"][n % 2]`                                                               |
| `timeout`   | `sleepy`                                                                                        |
| `help`      | `special`                                                                                       |
| `start`     | `neutral`                                                                                       |
| `poke`      | `dizzy` si `n >= DIZZY_AFTER`; si no `["blink", "heart", "sparkle"][n % 3]` (`n` es el `count`) |

- [ ] **Step 1: Escribir `tests/mascots.test.js` (falla)**

Mismo estilo que `tests/characters.test.js` (`check`, `"use strict"`, `require("../mascots.js")`). Pruebas, con estos nombres de mensaje y estas aserciones:

- `"8 mascots, unique ids, default is the first"`: `MASCOTS.map(m => m.id)` deep-equals los 8 ids de Global Constraints; `DEFAULT_MASCOT === "fox"`; cada uno tiene `es` y `en` no vacíos.
- `"each mascot has its sheet"`: para cada id existe `mascots/<id>.webp`, empieza por `RIFF` y tiene `WEBP` en los bytes 8 a 12, y pesa menos de 120 KB.
- `"normalizeMascot"`: `"cat"` → `"cat"`; `"dragon"`, `""`, `null`, `undefined`, `5`, `{}` → `"fox"`.
- `"REACTIONS order"`: es exactamente `neutral, blink, heart, sparkle, surprised, special, bashful, sleepy, dizzy, delighted`.
- `"every event gives a known reaction"`: para cada evento de `EVENTS` y `n` de 0 a 9 (más `-1`, `1.5`, `NaN`) el resultado está en `REACTIONS`.
- `"correct and wrong cycle"`: `correct` con n=0,1,2,3 da `heart, sparkle, delighted, heart`; `wrong` con n=0,1,2 da `surprised, bashful, surprised`; `help` es `special`; `timeout` es `sleepy`.
- `"poke dizzy after 4 quick pokes"`: encadenando `nextPoke` con `now` = 0, 400, 800, 1200 el `count` llega a 1, 2, 3, 4 y `reactionFor("poke", 4) === "dizzy"`, `reactionFor("poke", 3) !== "dizzy"`; un toque en 1200 + 1600 vuelve a `count` 1; `nextPoke(null, 5).count === 1`.
- `"cellPosition"`: `neutral` es `"0% 0%"`, `blink` `"25% 0%"`, `special` `"0% 100%"`, `delighted` `"100% 100%"`, desconocida igual que `neutral`.
- `"sheetUrl"`: `sheetUrl("panda") === "mascots/panda.webp"`, `sheetUrl("x") === "mascots/fox.webp"`.

- [ ] **Step 2: Ejecutarla y ver que falla**

Run: `node tests/mascots.test.js`
Expected: FAIL con `Cannot find module '../mascots.js'`.

- [ ] **Step 3: Implementar `mascots.js`**

Cabecera, `"use strict"`, IIFE con `var MascotKit` y `module.exports` al final, igual que `characters.js`. Sin DOM ni almacenamiento. El resto sale de la sección Interfaces.

- [ ] **Step 4: Añadir la prueba y la comprobación de sintaxis**

`package.json`: añadir `node tests/mascots.test.js` al final de `test` y `node --check mascots.js` a `validate`. `.github/workflows/quality.yml`: añadir `node --check mascots.js` junto a las otras.

- [ ] **Step 5: Ejecutar**

Run: `npm test && npm run validate`
Expected: todo pasa, incluido `mascots.test.js`.

- [ ] **Step 6: Commit**

```bash
git add mascots.js tests/mascots.test.js package.json .github/workflows/quality.yml
git commit -m "feat: módulo mascots.js con reacciones, ids y casillas"
```

---

### Task 3: Ajuste del perfil, carga del módulo y precaché

**Files:**

- Modify: `logic.js` (cabecera, `DEFAULT_SETTINGS`, `normalizeSettings`), `app.js` (alias y re-exportación), `index.html` (`<script>`), `service-worker.js`, `tests/profiles.test.js`

**Interfaces:**

- Consumes: `MascotKit.normalizeMascot`, `MascotKit.DEFAULT_MASCOT` (tarea 2).
- Produces: `DEFAULT_SETTINGS.mascot === "fox"`; `normalizeSettings(saved).mascot` siempre es un id válido; `app.js` exporta `MascotKit` con el nombre `Mascots` para las pruebas y lo usa como alias `Mascots` dentro de `startApp`.

- [ ] **Step 1: Escribir las pruebas (fallan)**

En `tests/profiles.test.js`, junto a las de `normalizeSettings`: `normalizeSettings({}).mascot === "fox"`; `normalizeSettings({ mascot: "panda" }).mascot === "panda"`; con `mascot` igual a `"dragon"`, `""`, `7`, `null` da `"fox"`. Además, un perfil creado con `createProfile` y normalizado con `normalizeProfile({ ...p, settings: { mascot: 3 } })` tiene `settings.mascot === "fox"`. El `deepEqual(normalizeSettings({}), DEFAULT_SETTINGS)` que ya existe debe seguir pasando.

- [ ] **Step 2: Ver que fallan**

Run: `node tests/profiles.test.js`
Expected: FAIL (`mascot` no existe).

- [ ] **Step 3: Implementar**

- `logic.js`: cargar `MascotKit` igual que `Tables` (global si existe, si no `require("./mascots.js")`). Añadir `mascot: "fox"` a `DEFAULT_SETTINGS` (usar `Mascots.DEFAULT_MASCOT`). En `normalizeSettings`, después del bucle: `out.mascot = Mascots.normalizeMascot(src.mascot)`. Actualizar el comentario de cabecera si menciona qué se carga.
- `app.js`: alias `Mascots` arriba, igual que `Tables` y `Characters` (global o `require("./mascots.js")`), y añadirlo a `module.exports`.
- `index.html`: `<script src="mascots.js" defer></script>` justo antes de `logic.js`.
- `service-worker.js`: añadir `./mascots.js` y los 8 `./mascots/<id>.webp` a `PRECACHE_URLS`, y `CACHE_VERSION = "tablas-del-tesoro-v22"`.

- [ ] **Step 4: Ejecutar**

Run: `npm test && npm run validate`
Expected: todo pasa. `tests/offline.test.js` comprueba que cada URL del precaché existe en disco.

- [ ] **Step 5: Commit**

```bash
git add logic.js app.js index.html service-worker.js tests/profiles.test.js
git commit -m "feat: settings.mascot con validación y mascots.js en el precaché"
```

---

### Task 4: La mascota de la ronda reacciona y se toca

**Files:**

- Modify: `index.html` (bloque `.mascot-wrap`, línea ~399), `app.js` (`els.mascot`, `mascotSay` y sus 9 llamadas, nuevo `applyMascot`, `pokeMascot`, `wireActions`/`init`), `styles.css` (`.mascot`, ~1324), `i18n.js`, `tests/browser.test.js`

**Interfaces:**

- Consumes: `Mascots.reactionFor`, `Mascots.nextPoke`, `Mascots.cellPosition`, `Mascots.sheetUrl`, `Mascots.REACTION_MS` (tarea 2); `state.settings.mascot` (tarea 3).
- Produces: `mascotSay(message: string, event: string): void` (el segundo parámetro es ahora un evento de `Mascots.EVENTS`; `message` vacío no toca la burbuja); `applyMascot(): void` (pone la hoja del personaje del perfil activo en todos los `[data-mascot-view]`); `showReaction(reaction: string): void` (cambia `data-reaction` y la casilla, y programa el regreso a `neutral`). Tarea 5 usa `applyMascot` y `showReaction`.

- [ ] **Step 1: Escribir la prueba de navegador (falla)**

En `tests/browser.test.js`, en el bloque del modo tablas (cerca de la línea 885, donde ya se entra al inicio de tablas y se juega una estación), con los ayudantes y el perfil que ese bloque ya usa:

- Al empezar la ronda, `#mascot` tiene `data-mascot="fox"` y `data-reaction="neutral"`.
- Tras una respuesta correcta, `#mascot` tiene `data-reaction` en `heart`, `sparkle` o `delighted`.
- Tras una respuesta incorrecta, `data-reaction` es `surprised` o `bashful`.
- Pasados 1500 ms sin más eventos, vuelve a `neutral`.
- Tocar `#mascot` cuatro veces seguidas deja `data-reaction="dizzy"`, y no cambia la pregunta actual ni el número de estación.
- Con el cronómetro de un perfil con `timer`, tocar la mascota no dispara el tiempo agotado ni envía respuesta (comprobar que `#feedback` no cambia a la clase de fallo por el toque).

- [ ] **Step 2: Ver que falla**

Run: `npm run test:browser`
Expected: FAIL en el primer `data-mascot`.

- [ ] **Step 3: Implementar el HTML, el CSS y las claves**

- `index.html`: `<span class="mascot" id="mascot">🦜</span>` pasa a `<button type="button" class="mascot" id="mascot" data-mascot-view data-mascot="fox" data-reaction="neutral" data-i18n-aria="mascot_poke_label"></button>`. Quitar el `aria-hidden="true"` de `.mascot-wrap` y ponérselo solo a `#mascot-bubble` (la frase se sigue mostrando, no se lee dos veces). Si `applyI18n` no admite `data-i18n-aria`, usar el mecanismo de atributos que ya tenga y, si no hay ninguno, poner el `aria-label` desde `applyI18n`.
- `styles.css`: `.mascot` pasa a un cuadro de lado `clamp(56px, 14vw, 72px)` sin borde ni fondo de botón, con `background-size: 500% 200%`, `background-repeat: no-repeat`, `cursor: pointer`, `-webkit-tap-highlight-color: transparent`, foco visible. Mantener `is-pop`. Quitar `font-size`. En el diseño de la ronda de tablas (`.screen--game[data-kind="tables"] .mascot-wrap`, altura 64 px) cuidar que el cuadro quepa. Añadir `.mascot.is-pop` al bloque de `prefers-reduced-motion` si no está.
- `i18n.js`: `mascot_poke_label` en `es` («Acariciar a la mascota») y `en` («Pet the mascot»).

- [ ] **Step 4: Implementar la lógica en `app.js`**

- `applyMascot()`: `normalizeMascot(state.settings.mascot)`; para cada `[data-mascot-view]`, `style.backgroundImage = "url(" + sheetUrl(id) + ")"`, `setAttribute("data-mascot", id)`, y `showReaction("neutral")` sin temporizador. Llamarla cuando se activa un perfil (`useProfile`) y al arrancar.
- `showReaction(reaction)`: pone `data-reaction` y `style.backgroundPosition = cellPosition(reaction)`; si no es `neutral`, cancela el temporizador anterior (`state.mascotTimer`) y programa el regreso a `neutral` en `Mascots.REACTION_MS`.
- `mascotSay(message, event)`: reemplaza la versión actual. Lleva un contador por evento en `state.mascotCounts` (objeto, a cero al entrar en una ronda) que pasa a `reactionFor(event, n)` y luego incrementa. Si `message`, pone `els.mascotBubble.textContent`. Reinicia la animación `is-pop`.
- Cambiar las 9 llamadas: acierto (~1128) `"correct"`; hito (~1137) `"milestone"`; fallo (~808 y ~1160) `"wrong"`; tiempo agotado (~1372) `"timeout"`; comodín (~1838) `"help"`; pista (~732) `"help"`; anuncio de relleno de personaje (~829) `"milestone"`.
- `pokeMascot()`: `state.lastPoke = Mascots.nextPoke(state.lastPoke || null, Date.now())`; `showReaction(reactionFor("poke", state.lastPoke.count))`; no toca la burbuja ni nada de la ronda. Se registra con un `click` en `#mascot` dentro de `wireActions` (no es un `data-action`, para no pasar por `handleAction`).
- Si el elemento `#mascot` no existe (pantallas sin él), `mascotSay` y `applyMascot` salen sin error, como hoy.

- [ ] **Step 5: Ejecutar**

Run: `npm test && npm run validate && npm run test:browser`
Expected: todo pasa. Si una prueba de navegador antigua buscaba el emoji 🦜 o `textContent` de `#mascot`, cambiarla a `data-mascot`/`data-reaction`.

- [ ] **Step 6: Commit**

```bash
git add index.html app.js styles.css i18n.js tests/browser.test.js
git commit -m "feat: la mascota de la ronda reacciona y se puede tocar"
```

---

### Task 5: Inicio con mascota tocable, selector y persistencia

**Files:**

- Modify: `index.html` (inicio de tablas ~143, menú clásico ~126, pantalla nueva `screen-mascots`), `app.js` (`els`, `renderMascotPicker`, `openMascots`, `chooseMascot`, `handleAction`, `renderHomeGreeting`/`setLanguage`), `styles.css`, `i18n.js`, `tests/browser.test.js`

**Interfaces:**

- Consumes: `applyMascot`, `showReaction`, `pokeMascot` (tarea 4); `Mascots.MASCOTS`, `Mascots.sheetUrl`, `Mascots.cellPosition`; `saveProfiles`, `goHome`.
- Produces: acciones `go-mascots` y `choose-mascot` (esta lleva `data-mascot-id`); pantalla `screen-mascots` con una tarjeta `button.mascot-card[data-mascot-id]` por personaje; la elegida lleva `aria-pressed="true"`.

- [ ] **Step 1: Escribir la prueba de navegador (falla)**

En el mismo bloque de tablas de `tests/browser.test.js`:

- En `#screen-tables-home`, `.tables-home-mascot` tiene `data-mascot="fox"`; tocarlo lo pasa a una reacción distinta de `neutral`.
- Pulsar `[data-action="go-mascots"]` abre `#screen-mascots` con 8 `.mascot-card`; la de `fox` tiene `aria-pressed="true"`.
- Pulsar la tarjeta `[data-mascot-id="panda"]` vuelve a `#screen-tables-home`, el perfil guardado en `localStorage` (`ms_profiles`) tiene `settings.mascot === "panda"` y la mascota del inicio tiene `data-mascot="panda"` con una reacción alegre (`delighted`).
- Entrar en una ronda: `#mascot` tiene `data-mascot="panda"`. Recargar la página y volver a entrar con el mismo perfil: sigue `panda`.
- Otro perfil de la prueba (o uno recién creado) conserva `fox`.
- Con `ms_profiles` modificado a mano para poner `settings.mascot` en `"dragon"` y recargar, la mascota es `fox` y no hay errores en consola.
- Reiniciar el progreso desde la zona de padres (`resetProgress`) no cambia `settings.mascot`.
- Cambiar el idioma con `#screen-mascots` abierta cambia el `aria-label` de las tarjetas (el nombre del personaje en el idioma nuevo).
- Un perfil de modo clásico ve `[data-action="go-mascots"]` en su menú y puede elegir también.

- [ ] **Step 2: Ver que falla**

Run: `npm run test:browser`
Expected: FAIL por falta de `go-mascots`.

- [ ] **Step 3: Implementar HTML, CSS y textos**

- `index.html`: en el inicio de tablas, `<span class="tables-home-mascot" aria-hidden="true">🦜</span>` pasa a `<button type="button" class="tables-home-mascot" id="home-mascot" data-mascot-view data-mascot="fox" data-reaction="neutral" data-i18n-aria="mascot_poke_label"></button>`; debajo de los chips de monedas, junto al botón de tesoros, un `<button class="btn btn--secondary" data-action="go-mascots" data-i18n="mascot_change">`. Igual botón en el menú clásico, junto a `go-treasures`. Sección `screen-mascots`, con el mismo esqueleto que `screen-treasures` (botón de atrás con `data-action="go-menu"`, título con `data-i18n="mascots_title"`) y un `<div id="mascot-grid" class="mascot-grid" role="group">`.
- `styles.css`: `.tables-home-mascot` pasa a un cuadro de lado `clamp(5rem, 22vw, 7rem)` con la misma técnica de hoja que `.mascot` (compartir las reglas comunes en un selector de grupo), manteniendo `animation: bob` y su regla de `reduced-motion`. `.mascot-grid` en cuadrícula de 2 columnas en móvil y 4 en pantalla ancha; `.mascot-card` con la cara `delighted` grande, el nombre debajo, `font: inherit`, borde marcado cuando `aria-pressed="true"`.
- `i18n.js` (`es` y `en`): `mascot_change` («Cambiar mascota» / «Change mascot»), `mascots_title` («Elige tu mascota» / «Choose your mascot»).

- [ ] **Step 4: Implementar la lógica en `app.js`**

- `renderMascotPicker()`: vacía `#mascot-grid` y crea una `button.mascot-card` por entrada de `Mascots.MASCOTS`, con `data-action="choose-mascot"`, `data-mascot-id`, `aria-pressed`, `aria-label` con el nombre en el idioma actual (`m[state.lang]`, con respaldo a `en`, como hace `SHOP_BUDDIES`), y un hijo `aria-hidden` con la hoja de fondo y la casilla `delighted`.
- `openMascots()`: `renderMascotPicker()` y `showScreen("screen-mascots")`. `case "go-mascots"` en `handleAction`.
- `chooseMascot(id)`: `state.settings.mascot = Mascots.normalizeMascot(id)`; `saveProfiles()`; `applyMascot()`; `goHome()`; `showReaction("delighted")`. `case "choose-mascot"` lee `data-mascot-id` del elemento pulsado (mirar cómo `handleAction` recibe hoy el botón en otras acciones con datos).
- El botón `#home-mascot` también escucha `click` → `pokeMascot()` (mismo cableado que `#mascot`).
- `renderMascotPicker()` se vuelve a llamar desde `setLanguage`/`refreshDynamicText` si `#screen-mascots` está activa.
- `applyMascot()` se llama también desde `goHome()` (para que el inicio muestre la mascota del perfil activo).

- [ ] **Step 5: Ejecutar**

Run: `npm test && npm run validate && npm run format:check && npm run test:browser`
Expected: todo pasa.

- [ ] **Step 6: Commit**

```bash
git add index.html app.js styles.css i18n.js tests/browser.test.js
git commit -m "feat: inicio con mascota tocable y pantalla para elegirla"
```

---

### Task 6: Cierre

**Files:**

- Modify: `docs/BACKLOG.md` (H-31), `docs/superpowers/specs/2026-12-20-mascotas-que-reaccionan-design.md`

- [ ] **Step 1: Comprobaciones completas**

Run: `npm test && npm run validate && npm run format:check && npm run test:browser`
Expected: todo pasa. Revisar a mano en el navegador (`npm start`) en un ancho de móvil (390 px) y en uno ancho: ronda de tablas, ronda clásica y el inicio. Mirar que la mascota no tape la burbuja ni el teclado y que las 8 tarjetas del selector se ven completas. Confirmar con `grep -n "🦜" index.html app.js styles.css` que no queda ningún emoji de loro.

- [ ] **Step 2: Documentar**

`docs/BACKLOG.md`: H-31 pasa a `hecho` con el resumen y la ruta del diseño y de este plan. Añadir a H-31 lo que queda por observar con Belén y Simón (que `sleepy` no se lea como «te dormiste», que las caras de fallo sean suaves). Si algo salió al implementar, añadirlo como hallazgo nuevo `por-analizar`.

- [ ] **Step 3: Revisión de reglas del proyecto**

Pasar el agente `revisor-reglas` sobre el diff de la rama (I18N en `es` y `en`, `CACHE_VERSION`, selectores estables, diseños en BORRADOR).

- [ ] **Step 4: Commit y subir**

```bash
git add docs
git commit -m "docs: H-31 hecho"
git push
```
