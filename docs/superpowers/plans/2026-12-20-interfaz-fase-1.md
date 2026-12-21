# Interfaz "El mapa es la pantalla", Fase 1: Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Sustituir la pantalla de juego (clásico y tablas) por un mapa a pantalla completa con panel de pregunta, con temas día y noche, y corregir los cinco errores concretos del encargo.

**Architecture:** Capa de tokens CSS (`theme.css`) con dos temas bajo `html[data-theme]`; la pantalla `#screen-game` se reescribe en su sitio conservando los ids que usan `app.js` y las pruebas, con estilos nuevos en `game.css` (se borran los antiguos de `styles.css`). Lo puro (tema, camino de hitos, puerta parental) vive en `logic.js` con pruebas de Node; lo visual se verifica con Playwright y capturas.

**Tech Stack:** JavaScript puro sin build, CSS, SVG, Nunito (woff2, servida local), Playwright (`tests/browser.test.js`).

**Spec:** `docs/superpowers/specs/2026-12-20-modernizar-interfaz-design.md`. Maquetas de referencia: `docs/mockups/ui/a-mapa.html` (día) y `docs/mockups/ui/d-mapa-noche.html` (noche). Los valores de color, tamaños y estructura salen de ellas.

## Global Constraints

- Sin build, sin dependencias nuevas. `npm test`, `npm run validate` y `npm run test:browser` en verde antes de cada commit; `npx prettier --check` también (lo exige el CI).
- Toda clave nueva de `I18N` va en `es` y en `en`. Al cambiar archivos cacheados se sube `CACHE_VERSION` en `service-worker.js`, y los archivos nuevos van en `PRECACHE_URLS`.
- No tocar la forma guardada de `ms_profiles` salvo añadir campos con valor por defecto: un perfil o copia de seguridad antiguos sin ellos debe cargar sin errores.
- Se conservan estos ids y clases, de los que dependen `app.js` y `tests/browser.test.js`: `#screen-game`, `#game-streak-chip` (con `title`), `#game-timer-chip`, `#game-timer`, `#game-streak`, `#game-coins`, `#map-svg`, `#map-progress` (con `data-station` y `data-total`), `#game-question`, `#feedback`, `#hint`, `#tables-help`, `#choices .choice`, `.choice--continue`, `#numpad`, `#answer-display`, `#powerups`, `#mascot`, `#mascot-bubble`, `#blitz-tag`, `#timer-ring`.
- Una sola mascota (la del panel). En el mapa solo un marcador de posición; fuera 🧒, 🚩, 🏁 y 🏝️.
- Animaciones solo con `transform` y `opacity`; sin `backdrop-filter`, sin blur, sin sombras animadas; todo en `@media (prefers-reduced-motion: reduce)` se desactiva. Nada que dependa de hover.
- Áreas táctiles ≥ 48×48 px; botones de respuesta ≥ 64 px de alto y separación ≥ 12 px; potenciadores de 64 px.
- Contraste AA mínimo (4,5:1 texto normal, 3:1 texto grande) en los dos temas.
- Estados siempre con color + icono + forma, nunca solo color.
- Camino de **10 hitos como máximo** (`JOURNEY_MAX_STOPS = 10`); el texto sigue diciendo la estación real ("Estación 12 de 25").
- Temas: `settings.theme` ∈ `"auto" | "day" | "night"`, por defecto `"auto"` (sigue `prefers-color-scheme`).
- Puerta parental: operación de varios pasos con resta, por ejemplo `(15 − 6) × 3 + 4`.
- Capturas antes y después a 1280×800 y 800×1280 (día y noche).

## Review Focus

- Rondas de 15, 20 y 25 estaciones (y una de 1 estación): el marcador y los hitos nunca se salen del mapa ni dividen por cero; el cofre solo se alcanza al terminar.
- Perfil o copia de seguridad antiguos sin `theme` ni `seenPowerups`: cargan, y el tema es `auto`.
- Cambiar de idioma o de tema con una ronda en curso no la reinicia ni deja textos del idioma anterior (incluida "Cómo jugar").
- Textos más largos (español, "Estación 12 de 25" + "¡Relámpago!", nombres largos) a 800 px de ancho: nada se corta ni se solapa; y en pantallas menores (1024×600 y 600×960) nada queda fuera de la vista.
- Pantalla de resultado, pausa y presentación de la tabla: se ven bien en los dos temas (texto legible sobre su fondo) aunque se rediseñen en la Fase 2.
- Modo tablas: la ayuda a los 5 s y la respuesta a los 10 s no mueven nada bajo el dedo.

---

### Task 0: Rama y capturas "antes"

**Files:**

- Create: `tools/screenshots.js`
- Create: `docs/screenshots/fase-1/antes-*.png` (salida)

**Interfaces:**

- Produces: `node tools/screenshots.js <prefijo> [day|night]` guarda `docs/screenshots/fase-1/<prefijo>-<modo>-<clasico|tablas>-<land|port>.png` (1280×800 y 800×1280).

- [ ] **Step 1:** `git switch -c feat/interfaz-fase-1` desde el HEAD actual.
- [ ] **Step 2:** Escribir `tools/screenshots.js` con Playwright (como `tests/browser.test.js`: servidor estático local, perfil creado por `localStorage` con `ms_profiles`, entrar en una ronda clásica y en una de tablas y capturar). Debe aceptar el tema como segundo argumento y fijarlo con `page.emulateMedia({ colorScheme })` mientras no exista el ajuste.
- [ ] **Step 3:** Ejecutar `node tools/screenshots.js antes` y comprobar que salen 4 PNG (2 modos × 2 orientaciones).
- [ ] **Step 4: Commit** `chore: capturas de la pantalla de juego antes de la fase 1`.

---

### Task 1: Ajuste de tema en los perfiles

**Files:**

- Modify: `logic.js` (cerca de `DEFAULT_SETTINGS`, línea ≈442, y `normalizeSettings`, ≈562; exportar lo nuevo)
- Modify: `app.js` (alias y reexportación, como el resto de `GameLogic`)
- Test: `tests/profiles.test.js`

**Interfaces:**

- Produces: `THEME_OPTIONS = ["auto", "day", "night"]`; `DEFAULT_SETTINGS.theme = "auto"`; `resolveTheme(setting: string, prefersDark: boolean) -> "day" | "night"`.

- [ ] **Step 1: Pruebas que fallan** en `tests/profiles.test.js`: `normalizeSettings({})` → `theme === "auto"`; `normalizeSettings({ theme: "night" }).theme === "night"`; `normalizeSettings({ theme: "rojo" }).theme === "auto"`; `normalizeSettings({ theme: 3 }).theme === "auto"`; `resolveTheme("auto", true) === "night"`, `resolveTheme("auto", false) === "day"`, `resolveTheme("day", true) === "day"`, `resolveTheme("night", false) === "night"`, `resolveTheme("x", true) === "night"` (valor raro = `auto`). Un perfil guardado antes (sin `theme`) pasa por `normalizeProfile` y queda con `settings.theme === "auto"`.
- [ ] **Step 2:** `node tests/profiles.test.js` falla.
- [ ] **Step 3:** Añadir `theme: "auto"` a `DEFAULT_SETTINGS`, validar con `THEME_OPTIONS.indexOf` en `normalizeSettings` (como `mainMode`) e implementar `resolveTheme`. Exportar en `GameLogic` y reexportar en `app.js`.
- [ ] **Step 4:** `npm test` pasa.
- [ ] **Step 5: Commit** `feat: ajuste de tema por perfil (auto, día, noche)`.

---

### Task 2: Puerta parental de varios pasos

**Files:**

- Modify: `logic.js` (`parentChallenge`, ≈718), `app.js` (`openGate` y `checkGate`, ≈2494-2520), `index.html` (≈973: `12 × 12 = ?` pasa a un texto vacío)
- Test: `tests/profiles.test.js` (sustituir las aserciones de `parentChallenge`, ≈289)

**Interfaces:**

- Produces: `parentChallenge() -> { text: string, answer: number }`; `text` tiene la forma `"(A − B) × C + D = ?"`.

- [ ] **Step 1: Prueba que falla** (repetida 500 veces con la semilla de `randInt`): `A` ∈ 11..19, `B` ∈ 3..9, `C` ∈ 3..6, `D` ∈ 2..9; `answer === (A − B) × C + D`; `answer` entero entre 8 y 105; `text` empieza por `"("` y termina en `" = ?"`; no es de la forma `N × N = ?`.
- [ ] **Step 2:** Verla fallar.
- [ ] **Step 3:** Implementar `parentChallenge`. En `app.js`, `openGate` y `checkGate` usan `state.gate.text` en lugar de `a × b`. Prueba de navegador: abrir la puerta, leer `#gate-question`, calcular la respuesta con una regex y comprobar que entra en la zona de padres; una respuesta mala muestra `#gate-feedback` y cambia la pregunta.
- [ ] **Step 4:** `npm test` y la prueba de navegador pasan.
- [ ] **Step 5: Commit** `fix: la puerta parental ya no pide una multiplicación de tablas`.

---

### Task 3: Camino de hitos

**Files:**

- Modify: `logic.js` (junto a los niveles, al principio)
- Test: `tests/math.test.js`

**Interfaces:**

- Produces: `JOURNEY_MAX_STOPS = 10`; `journeyStops(total: number) -> number` (= `Math.min(total, 10)`, mínimo 1); `journeyStopFor(index: number, total: number) -> number`.
- `journeyStopFor`: `total <= 1` → 0; `index <= 0` → 0; `index >= total − 1` → `journeyStops(total) − 1`; en otro caso `Math.floor(index × (stops − 1) / (total − 1))`.

- [ ] **Step 1: Pruebas que fallan:** `journeyStops(25) === 10`, `journeyStops(10) === 10`, `journeyStops(5) === 5`, `journeyStops(1) === 1`; para `total = 25`: `journeyStopFor(0, 25) === 0`, `(23, 25) === 8`, `(24, 25) === 9`, y la serie de 0 a 24 no decrece y solo llega a 9 en 24; para `total = 5` es la identidad; `journeyStopFor(0, 1) === 0`; índices fuera de rango (`-3`, `99`) se acotan.
- [ ] **Step 2:** Fallan.
- [ ] **Step 3:** Implementar y exportar.
- [ ] **Step 4:** `npm test` pasa.
- [ ] **Step 5: Commit** `feat: camino de hitos que agrupa las estaciones`.

---

### Task 4: Tokens, tipografía y aplicación del tema

**Files:**

- Create: `theme.css`, `fonts/nunito-latin-800-normal.woff2`, `fonts/nunito-latin-900-normal.woff2`, `fonts/OFL.txt` (copiar los woff2 de `docs/mockups/ui/fonts/` y añadir la licencia OFL de Nunito)
- Modify: `index.html` (enlazar `theme.css` antes de `styles.css`), `service-worker.js` (`PRECACHE_URLS` + `CACHE_VERSION`), `app.js` (`applyTheme`, `init`, ajustes de padres), `i18n.js`, `scripts/build-site.js` si copia por lista (comprobarlo), `index.html` (selector `#edit-theme` en el editor de jugador, junto a `#edit-main-mode`)
- Test: `tests/browser.test.js`, `tests/offline.test.js`

**Interfaces:**

- Consumes: `resolveTheme`, `THEME_OPTIONS` (Task 1).
- Produces: `applyTheme()` en `startApp()`: pone `document.documentElement.dataset.theme` a `"day"` o `"night"` según `state.settings.theme` (o `auto` si no hay perfil) y `matchMedia("(prefers-color-scheme: dark)")`; se llama en `init`, al usar un perfil, al cambiar el selector y en el evento `change` de `matchMedia`. Claves i18n: `set_theme`, `theme_auto`, `theme_day`, `theme_night`.
- Tokens en `theme.css` (mismos nombres en ambos temas): `--bg`, `--surface`, `--surface-2`, `--ink`, `--ink-muted`, `--line`, `--primary`, `--primary-ink`, `--accent` (estación actual, premios), `--accent-ink`, `--ok`, `--ok-ink`, `--ok-line`, `--bad`, `--bad-ink`, `--bad-line`, `--sea`, `--land`, `--path`, `--path-done`; escalas `--r-sm: 12px`, `--r-md: 20px`, `--r-lg: 32px`, `--s-1..--s-6` (4, 8, 12, 16, 24, 32 px), `--lift: 6px` (sombra sólida inferior), `--font`: `Nunito, "Trebuchet MS", system-ui, sans-serif`. Los valores salen de las variables de `a-mapa.html` (día) y `d-mapa-noche.html` (noche).

- [ ] **Step 1: Pruebas que fallan** en el navegador: con `colorScheme: "dark"` emulado y perfil en `auto`, `html[data-theme] === "night"`; con `"light"`, `"day"`; fijar `night` en el editor de padres lo deja en `night` aunque el sistema sea claro y se conserva tras recargar; cambiar el tema con una ronda abierta no cambia `#map-progress[data-station]`. En `offline.test.js`: `theme.css` y los dos woff2 están en `PRECACHE_URLS`.
- [ ] **Step 2:** Fallan.
- [ ] **Step 3:** Crear `theme.css` (tokens + `@font-face` con `font-display: swap`, `html { background: var(--bg) }`), enlazarlo, implementar `applyTheme` y el selector (`wireToggles` escribe `settings.theme`, `syncToggles` lo lee), textos `es`/`en`, precaché y `CACHE_VERSION`. Para que las pantallas aún sin rediseñar sean legibles en `night`, hacer que `styles.css` use los tokens en sus colores de texto y fondo de tarjetas (sustitución mecánica de `--c-card`, `--c-text`, `--c-muted` por tokens); es provisional hasta la Fase 2.
- [ ] **Step 4:** `npm test`, `npm run validate`, `npm run test:browser` pasan; revisar a ojo en `night` las pantallas de idioma, jugador, inicio, resultado y padres (capturas rápidas) y anotar en `docs/BACKLOG.md` lo que quede feo para la Fase 2.
- [ ] **Step 5: Commit** `feat: tokens de diseño, Nunito local y temas día y noche`.

---

### Task 5: Mapa a pantalla completa y marcador

**Files:**

- Modify: `index.html` (`#screen-game`, ≈332-536), `app.js` (`buildMap`, `moveWalker`, `updateMapProgressLabel`, `els` del mapa), `service-worker.js` (`CACHE_VERSION`)
- Create: `game.css` (solo la parte del mapa en esta tarea; el panel en la Task 6), enlazado tras `styles.css`; `PRECACHE_URLS`
- Test: `tests/browser.test.js`

**Interfaces:**

- Consumes: `journeyStops`, `journeyStopFor` (Task 3); tokens (Task 4).
- Produces: `#map-svg` con `viewBox` de 820×800 (horizontal) o 800×560 (vertical): dos `<svg>` (`.map--land`, `.map--port`) y se muestra el de la orientación actual por CSS. Cada uno contiene decoración (islas), `#map-path` (camino punteado), `#map-trail` (tramo hecho, `stroke-dasharray` por longitud), `#map-stations` con un `<g class="map-station" data-index="i">` por hito (`is-done`, `is-current`, `is-future`, y `is-chest` el último con icono de cofre en SVG), y `#map-marker` (chincheta amarilla, un `<g>` que se mueve con `transform`). Se eliminan `#map-walker` y `#map-stations-fx` y sus usos en `app.js`.
- `buildMap(total)` crea `journeyStops(total)` hitos sobre el camino (posiciones calculadas con `getPointAtLength` como hoy, repartidas por ratio entre hitos). `moveWalker(index)` pone el marcador en `journeyStopFor(index, total)`, pinta `#map-trail` hasta la fracción `index / (total − 1)` y marca las clases de los hitos. Los caminos son los de `docs/mockups/ui/a-mapa.html` (los 10 puntos `LAND` y `PORT` del generador, trazados con curvas suaves).

- [ ] **Step 1: Pruebas que fallan** (navegador, rondas clásicas con 25 y tablas con 15 estaciones, ambas orientaciones, 1280×800, 800×1280, 1024×600 y 600×960): hay `journeyStops(total)` elementos `.map-station`; el que tiene `is-current` coincide con `journeyStopFor(index, total)` tras responder bien dos veces; `#map-marker` está dentro del rectángulo del mapa visible y centrado sobre el hito actual (±8 px); todos los `.map-station` quedan dentro del rectángulo del mapa; no existen `#map-walker` ni caracteres 🧒🚩🏁🏝️ dentro de `#screen-game`; `#map-progress[data-station]`/`[data-total]` siguen siendo estación real/total; una ronda de 1 estación no lanza errores.
- [ ] **Step 2:** Fallan.
- [ ] **Step 3:** Reescribir el marcado del mapa y las dos funciones; el mapa ocupa toda la pantalla de juego detrás de la barra y del panel (posición absoluta, `z-index` bajo). Colores solo con tokens (`--sea`, `--land`, `--path`, `--path-done`, `--accent`), usando clases CSS en el SVG, no atributos fijos.
- [ ] **Step 4:** Pruebas pasan; todas las pruebas de navegador anteriores siguen en verde.
- [ ] **Step 5: Commit** `feat: mapa del tesoro a pantalla completa con marcador de posición`.

---

### Task 6: Panel de pregunta común a clásico y tablas

**Files:**

- Modify: `index.html` (`#screen-game`: barra, panel, mascota, entrada), `game.css`, `styles.css` (borrar las reglas antiguas de `.screen--game`, `.map`, `.task-card`, `.mascot-wrap`, `.choices`, `.choice`, `.powerups`, `.numpad`, `.key`, `.game-bar`, `.stat-chip` y los bloques `[data-kind="tables"]`; ≈ líneas 204, 1136, 1325-1340, 1955-2140, buscarlas con grep), `app.js` (solo lo que dependa de la estructura: `showScreen` de juego, `presentTables`, `renderChoices`), `service-worker.js`
- Test: `tests/browser.test.js`

**Interfaces:**

- Produces (estructura, ids ya fijados arriba): `.game-bar` (pausa | `.game-center` con `#map-progress` y barra de tiempo `#time-bar` | `.game-stats` con racha y monedas) flotando sobre el mapa; `<main class="sheet">` con `#mascot` asomando por el borde y `#mascot-bubble`, `#game-question`, `#feedback`, y debajo, según el modo, `#choices` (2×2) o `.task-entry` (`#answer-display`, `#numpad`, botón `[data-action="check"]`), el hueco de ayuda (`#hint`, `#tables-help`) y `#powerups` (solo clásico). Horizontal (`@media (orientation: landscape)`): panel de 480 px a la derecha, margen 16 px, la parte superior deja sitio a la mascota. Vertical: hoja inferior de ≈700 px con esquinas superiores de `--r-lg`. Medidas y proporciones de `docs/mockups/ui/d-mapa-noche.html`.
- El modo tablas conserva sus reglas: sin racha ni potenciadores; el hueco de ayuda se reserva desde el inicio (no se quita ni se inserta, solo `hidden`/visibilidad) y su tamaño no cambia al aparecer la pista; en horizontal la pista puede mostrarse en el panel debajo de la pregunta, siempre en el hueco reservado.

- [ ] **Step 1: Pruebas que fallan** (navegador, clásico y tablas, 1280×800 y 800×1280 y los tamaños pequeños de la Task 5): sin desbordamiento horizontal ni vertical del documento; el panel y el mapa no se solapan salvo la mascota; `#choices .choice` miden ≥ 64 px de alto y la separación entre ellos ≥ 12 px; las teclas de `#numpad` ≥ 48×48 px; en tablas, la altura y posición de `#game-question` y de `#numpad` no cambian antes y después de que aparezca `#hint` (esperar 5 s o forzarlo con la función existente); la mascota está dentro de la ventana; en el modo tablas `#powerups` no es visible.
- [ ] **Step 2:** Fallan.
- [ ] **Step 3:** Reescribir marcado y `game.css`; borrar el CSS antiguo; unificar sobre el mismo marcado quitando los `data-kind` de maquetación (se puede mantener el atributo para la lógica). Mantener toda clase que use `app.js`.
- [ ] **Step 4:** Todas las pruebas de navegador y `npm test` pasan; capturas rápidas de los dos modos y los dos temas para comprobar que se parecen a las maquetas.
- [ ] **Step 5: Commit** `feat: panel de pregunta común a los modos clásico y tablas`.

---

### Task 7: Respuestas, acierto y error

**Files:**

- Modify: `app.js` (`renderChoices`, `checkAnswer`, `submitAnswer`, `onCorrect`, `onWrong`, `showSolution`, `showToast`/`floatCoins` si hace falta), `game.css`, `i18n.js`
- Test: `tests/browser.test.js`

**Interfaces:**

- Produces: botones `.choice` con clases `is-right` (verde, icono ✓ SVG) e `is-wrong` (coral, icono ✕ SVG), y `is-reveal` en la correcta cuando se falla (contorno discontinuo + ✓); el icono es un `<svg class="mark" aria-hidden="true">` dentro del botón. `#answer-display` usa las mismas clases en tablas. `#feedback` (con `role="status"`) dice en tono amable la respuesta: claves `fb_correct` ("¡Correcto! {q} = {a}") y `fb_missed` ("Casi. La respuesta es {a}"), en `es` y `en`. Acierto: un destello corto de 6 a 8 piezas con `transform`/`opacity` (`.spark`, ≤ 600 ms), sin librerías.

- [ ] **Step 1: Pruebas que fallan:** tras acertar, el botón pulsado tiene `is-right` y contiene `svg.mark`; tras fallar, el pulsado tiene `is-wrong` con `svg.mark`, la correcta tiene `is-reveal`, y `#feedback` contiene la respuesta correcta; `#feedback` tiene `role="status"`; con `prefers-reduced-motion: reduce` emulado no hay `.spark` ni animaciones (`getAnimations().length === 0` en los botones); en cada estado el color por sí solo no es el único indicador (existe el `svg.mark`).
- [ ] **Step 2:** Fallan.
- [ ] **Step 3:** Implementar. Los estados no pueden depender de `:hover`. El estado pulsado es `:active` (la sombra se hunde con `transform: translateY`, no con `box-shadow` animado).
- [ ] **Step 4:** Pruebas pasan.
- [ ] **Step 5: Commit** `feat: estados de acierto y error con icono y respuesta amable`.

---

### Task 8: Barra superior, tiempo y avisos

**Files:**

- Modify: `app.js` (`restartTimer`, `updateTimerRing`, `onTimeout`, `stopTimer`, `refreshMenuStats` no), `index.html`, `game.css`
- Test: `tests/browser.test.js`

**Interfaces:**

- Consumes: estructura de la Task 6.
- Produces: `#time-bar` (`role="progressbar"`, `aria-label` con `aria_time`, `aria-valuenow`) visible solo con tiempo (relámpago o `settings.timer`), que se vacía con `transform: scaleX` (no con `width`); `#blitz-tag` con icono de rayo SVG junto a `#map-progress`; `#game-timer` sigue mostrando los segundos (puede quedar visualmente oculto pero presente para las pruebas existentes: no cambiar su semántica). `#timer-ring` se elimina del panel si ya no se usa, retirando sus usos en `updateTimerRing` y actualizando las pruebas que lo lean. El temporizador **no** está en una región `aria-live`; se anuncia un aviso único con `#feedback` o un `aria-live="polite"` aparte (`#time-warning`, clave `time_warning`: "¡Quedan 5 segundos!") cuando faltan 5 s.

- [ ] **Step 1: Pruebas que fallan:** sin tiempo, `#time-bar` no es visible; con `blitz`, es visible, su `aria-valuenow` disminuye entre dos lecturas separadas 1 s y el ancho visual (`getBoundingClientRect` del relleno) también; `#blitz-tag` visible dentro de la barra superior; ningún ancestro de `#game-timer` tiene `aria-live`; con 5 s restantes aparece `#time-warning`.
- [ ] **Step 2:** Fallan.
- [ ] **Step 3:** Implementar y actualizar las pruebas existentes que leían `#timer-ring`/`#game-timer` (líneas ≈654-680 de `tests/browser.test.js`) manteniendo su intención.
- [ ] **Step 4:** `npm run test:browser` pasa completo.
- [ ] **Step 5: Commit** `feat: barra de tiempo visible y aviso accesible del temporizador`.

---

### Task 9: Potenciadores

**Files:**

- Modify: `logic.js` (`defaultProgress`: `seenPowerups: []`), `app.js` (`renderPowerups`, `usePowerup`), `game.css`, `i18n.js`
- Test: `tests/profiles.test.js`, `tests/browser.test.js`

**Interfaces:**

- Produces: `defaultProgress().seenPowerups === []` (lista de ids ya explicados); un progreso antiguo sin el campo se normaliza a `[]`. Cada potenciador es `<button class="powerup" data-powerup="id">` de 64×64 con `svg` propio (⭐→estrella, joker→varita, fifty→tijera, time→reloj de arena, shield→escudo), contador `.powerup-count` y, si no quedan, `disabled` + `aria-disabled="true"` + clase `is-empty` (borde discontinuo, gris, sin sombra). `aria-label` = nombre + cantidad. La primera vez que `count > 0` para un id que no está en `seenPowerups`, se muestra `#powerup-tip` (`role="note"`, texto `powerup_intro_<id>` en `es`/`en`, p. ej. fifty: "La tijera quita 2 respuestas malas.") junto al botón, se cierra al tocar cualquier sitio o al usarlo, y el id se añade a `seenPowerups` y se guarda.

- [ ] **Step 1: Pruebas que fallan:** (Node) `defaultProgress()` y `normalizeProgress({})` incluyen `seenPowerups: []`; (navegador) con inventario `fifty: 1` y sin `seenPowerups`, `#powerup-tip` visible con el texto; tras cerrar y recargar no vuelve; los potenciadores sin existencias tienen `disabled`; cada `.powerup` mide ≥ 48×48 (esperado 64); el tipo de dato guardado mantiene `ms_profiles` cargable por una versión sin el campo (perfil antiguo → carga sin error).
- [ ] **Step 2:** Fallan.
- [ ] **Step 3:** Implementar; sustituir los emojis de `SHOP_POWERUPS[].icon` en esta pantalla por los SVG (la tienda de la Fase 2 puede seguir con emojis hasta entonces).
- [ ] **Step 4:** Pruebas pasan.
- [ ] **Step 5: Commit** `feat: potenciadores táctiles con estado claro y explicación inicial`.

---

### Task 10: Errores concretos pendientes

**Files:**

- Modify: `app.js` (`buildNumpad` ≈494-497, `refreshDynamicText` ≈450, `go-howto` ≈2889), `i18n.js`, `index.html`
- Test: `tests/browser.test.js`

**Interfaces:**

- Produces: claves `key_clear` ("Borrar todo" / "Clear") y `key_delete` ("Borrar" / "Delete") usadas como `aria-label` del teclado y refrescadas al cambiar de idioma; función `renderHowto()` en `startApp()` que elige `howto_body` (modo tablas) o `howto_body_classic` y muestra/oculta `.howto-list`, llamada desde `go-howto` y `refreshDynamicText`.

- [ ] **Step 1: Pruebas que fallan:** (a) con el idioma en `es`, las teclas `[data-key="clear"]` y `[data-key="del"]` tienen `aria-label` en español y cambian al pasar a `en` sin recargar; (b) con `mainMode = "add"`, abrir "Cómo jugar", cambiar de idioma con la pantalla abierta: el texto sigue siendo el clásico (no contiene "multiplicaci"/"multiplication" como única operación) y `.howto-list` sigue visible; con `tables`, el texto de tablas; (c) recorrer cada `section.screen` y los diálogos (`#parent-gate`, pausa, presentación `#intro-title`, resumen) y comprobar que ningún `h1..h3` visible está vacío (`textContent.trim() !== ""`); los vacíos hoy son `#home-greeting` e `#intro-title` si se muestran antes de rellenarse; rellenarlos antes de mostrar o dejarlos `hidden` hasta entonces; (d) cada pantalla y diálogo de la lista tiene `aria-labelledby` o `aria-label` que apunta a un texto no vacío, y los diálogos tienen `role="dialog"` y `aria-modal`; al abrirlos el foco pasa a su primer control y vuelve al cerrarlo (ya ocurre en la puerta; igualarlo en pausa y presentación); (e) con perfiles creados, `#who-empty` está oculto (`hidden` y no visible) y con cero perfiles se ve.
- [ ] **Step 2:** Verlas fallar (la (e) puede pasar ya: en ese caso es una prueba de fijación, anotarlo en el commit y en `docs/BACKLOG.md` como "no reproducido").
- [ ] **Step 3:** Corregir lo que falle.
- [ ] **Step 4:** `npm run test:browser` pasa.
- [ ] **Step 5: Commit** `fix: teclado traducido, "Cómo jugar" según el modo, títulos y diálogos accesibles`.

---

### Task 11: Cierre de la fase

**Files:**

- Create: `docs/screenshots/fase-1/despues-*.png`
- Modify: `docs/BACKLOG.md`, `CHANGELOG.md`, `docs/superpowers/specs/2026-12-20-modernizar-interfaz-design.md` (estado), `service-worker.js` (`CACHE_VERSION`), `package.json` (`validate` incluye `node --check tools/screenshots.js`), `.github/workflows` si hace falta

- [ ] **Step 1:** Ejecutar `node tools/screenshots.js despues day` y `node tools/screenshots.js despues night`; revisar las 8 capturas contra las maquetas y contra las de "antes".
- [ ] **Step 2:** Barrido de rendimiento en Chromium con ralentización de CPU ×4 (`Emulation.setCPUThrottlingRate`): grabar 10 s de una ronda y comprobar que no hay tareas largas > 100 ms ni capas animadas de más de 3 elementos a la vez; anotar el resultado.
- [ ] **Step 3:** `npm test`, `npm run validate`, `npm run test:browser`, `npx prettier --check "**/*.{js,css,json,md,html}"`: todo en verde.
- [ ] **Step 4:** Actualizar el `CHANGELOG` y el `BACKLOG` (lo que quede para la Fase 2: pantallas con emojis, tienda, tesoros, textos), y marcar el diseño como "Fase 1 hecha".
- [ ] **Step 5: Commit** `docs: cierre de la fase 1 de la interfaz` y abrir PR con las capturas antes/después.

---

## Self-review (hecha)

- Cobertura del diseño: mapa y marcador (T5), panel y mascota única (T6), barra superior y tiempo (T8), respuestas (T7), potenciadores y primera explicación (T9), temas (T1, T4), camino de 10 hitos (T3, T5), clásico y tablas unificados (T6), puerta parental (T2), errores 1 a 5 (T10; el 5 es de fijación), tokens (T4), capturas (T0, T11), rendimiento y `prefers-reduced-motion` (T7, T11).
- Nombres coherentes entre tareas: `journeyStops`/`journeyStopFor`, `resolveTheme`/`THEME_OPTIONS`, `seenPowerups`, `#map-marker`, `#time-bar`, `#powerup-tip`, `#time-warning`.
- Fuera de la Fase 1 (a propósito): resto de pantallas, tienda, tesoros, ilustraciones SVG de mascotas y selector de tema en el inicio.
