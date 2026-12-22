# Interfaz Fase 2, entrega 2 (el inicio con mapa y panel): plan de implementación

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Los dos inicios (`tables-home` y `menu`) ocupan la pantalla como la de juego: mapa con islas para tocar y panel con la mascota y los botones, más un selector de tema.

**Architecture:** Las dos secciones comparten un marcado (`.screen--home` = `.home-map` + `.card.home-panel`) y una hoja nueva, `home.css`. El mapa es una rejilla CSS de botones-isla, no un SVG, así que cambia de forma solo con media queries.

**Tech Stack:** JavaScript sin build, CSS grid, Playwright.

**Spec:** `docs/superpowers/specs/2026-12-21-interfaz-fase-2-design.md` (sección "Entrega 2"). Maqueta elegida: opción B de `docs/mockups/ui/e-inicio-opciones.html`.

## Global Constraints

- Rama `feat/interfaz-fase-2-inicio`.
- Horizontal: mapa a la izquierda y panel de 480 px a la derecha. Vertical: mapa arriba y panel abajo.
- Objetivos táctiles de 64 px como mínimo en los inicios.
- A 390×844 la pantalla puede desplazarse en vertical, pero el botón principal se ve sin desplazar. Ningún tamaño recorta una isla. Nunca alto fijo con `overflow: hidden`.
- Colores solo de `theme.css`; solo se animan `transform` y `opacity`; se respeta `prefers-reduced-motion`; contraste AA en ambos temas; sin dependencia de hover.
- Textos en `es` y `en`. Un archivo nuevo entra en `PRECACHE_URLS`.
- Se conservan los ids, `data-action`, `data-table`, las clases `.card`, `.menu-buttons`, `.char-card`, y `.char-count` sigue siendo exactamente `n/10`.
- No cambian `screen-game`, `screen-modes`, la lógica de juego ni el formato de `ms_profiles`.
- No entran H-53 ni los detalles menores aplazados de la entrega 1.
- `git add` por rutas, nunca `-A`: hay 72 capturas `t3-*` sin versionar. Las capturas temporales van con `SCREENS_DIR=<carpeta temporal>`.
- Cada tarea termina con `npm test`, `npm run validate` y `npm run test:browser` en verde.

## Decisiones

- En `menu`, el saludo ("¡Hola, {nombre}!") sustituye al título, al lema y al cofre grande.
- `menu` conserva las fichas de monedas, tesoros y logros.
- `menu` no lleva "Otros juegos": sus islas ya llevan a los modos.

## Review Focus

- Nombre de perfil de 20 caracteres sin espacios: el saludo parte en líneas y no ensancha el panel. Prueba en la tarea 2.
- Sombrero o corona equipados: se ven enteros en el personaje recortado. Prueba en la tarea 2.
- Girar la tablet con el inicio abierto: pasa de una distribución a otra sin recargar ni perder nada. Prueba en la tarea 2.
- Acariciar la mascota de `menu` cambia su cara, como en el inicio de tablas. Prueba en la tarea 3.
- Con el tema en Automático, cambiar el del sistema con el inicio abierto actualiza colores e icono. Prueba en la tarea 4.

---

### Task 1: Tamaños de tablet y teléfono en las capturas

**Files:**
- Modify: `tools/screens.js`
- Create: `docs/screenshots/fase-2/inicio-antes-*.png` (solo los inicios)

**Interfaces:**
- Produces: `node tools/screens.js <prefijo> --home` captura solo `tables-home` y `menu`, día y noche, en `land` 1280×800, `port` 800×1280, `short` 1024×600, `p600` 600×960 y `phone` 390×844. Sin `--home`, el comportamiento de ahora no cambia.

- [ ] **Step 1: Implementar `--home`** en `tools/screens.js`.
- [ ] **Step 2: Comprobar que es determinista** — dos ejecuciones con `SCREENS_DIR` y `compare -metric AE` sobre cada pareja. Expected: `0`.
- [ ] **Step 3: Guardar el estado previo** — `node tools/screens.js inicio-antes --home`. Expected: 20 archivos.
- [ ] **Step 4: Commit** — `chore: capturas de los inicios en cinco tamaños`

---

### Task 2: Inicio de tablas con mapa y panel

**Files:**
- Create: `home.css`
- Modify: `index.html` (`#screen-tables-home`, enlace a `home.css`), `app.js` (`showScreen`, `renderHomeCharacters`), `styles.css` (retirar las reglas del inicio viejo y de `.char-row`), `i18n.js`, `service-worker.js` (`PRECACHE_URLS`), `tests/skin.test.js`, `tests/browser.test.js`

**Interfaces:**
- Produces, el marcado que reutiliza la tarea 3:

```html
<section class="screen screen--home" id="screen-tables-home">
  <div class="home-map home-characters" id="home-characters"></div>
  <div class="card home-panel">
    <!-- mascota (#home-mascot), h1 (#home-greeting), .home-status con .stat-strip -->
    <div class="menu-buttons home-actions">
      <!-- .btn--primary.btn--xl | 3 .btn.home-tile | 3 .btn--ghost.home-link -->
    </div>
  </div>
</section>
```

- `showScreen(id)` pone `body.is-home` cuando la pantalla activa es `.screen--home`.
- Clave `table_label`: "Tabla del {n}" / "{n} times table".
- Cada `.char-card` contiene: el SVG de `characterSvg(table, fill, accessory, true)`, `.char-table`, `.char-name`, `.char-count`.

- [ ] **Step 1: Pruebas que fallan**

`skin.test.js`: las guardas de colores, `--c-*` y `blur` se aplican también a `home.css`.

`browser.test.js`, bloque nuevo "home layout", en `es` y `en`, con monedas, sombrero equipado y un perfil llamado `Maximilianoarredondo`:
- Para 1280×800, 800×1280, 1024×600, 600×960 y 768×1024: las diez `.char-card` y todos los botones del panel están enteros dentro de la ventana, miden ≥ 64 px de alto y ancho, y ninguna pareja se solapa.
- A 390×844: `noOverflow`, `[data-action="start-tables"]` tiene `bottom <= innerHeight` sin desplazar y ninguna `.char-card` sale por los lados.
- Horizontal: `.home-panel` mide 480 px de ancho (≥ 1280) y queda a la derecha del mapa; vertical: queda debajo.
- Alto del `.char-empty` de la tabla 1 ≥ 0,5 × el de la tabla 10, y crece o se mantiene con las filas.
- El `getBoundingClientRect` de cada `.acc` cae dentro del de su `.char-svg`.
- Con `setViewportSize` de 1280×800 a 800×1280 el panel pasa abajo y siguen las 10 islas.
- Cada `.char-card` muestra `table_label` de su tabla y `.char-count` cumple `^\d+/10$`.
- `scanContrast` de `#screen-tables-home` sin hallazgos en día y noche.

- [ ] **Step 2: Verlas fallar** — `npm test` y `npm run test:browser`.
- [ ] **Step 3: Implementar**

`home.css`:
- `body.is-home .app` sin relleno ni centrado; `.screen--home.is-active` sin `max-width` ni animación, `min-height: 100dvh` (con `100vh` antes), respetando `env(safe-area-inset-*)`.
- `body.is-home .bg-isle { display: none }`; el mar y las olas de `.bg-scene` se quedan.
- Cada isla es el propio botón: `background-color: var(--land)` (no un SVG detrás, para que `scanContrast` mida el color real) y `border-radius` irregular; texto en `--ink`, contraste comprobado sobre `--land`.
- `.char-svg`: misma altura CSS para las diez (con `fit`, el cuerpo de la tabla 1 queda en ~0,59 del de la 10); el SVG de la 1 mide 1,25 veces su alto de ancho, así que la altura se elige con `clamp` para que quepa en la columna.
- Rejilla: horizontal 2 columnas × 5 filas (personaje al lado del texto); vertical, y horizontal con `max-height: 720px`, 5 columnas × 2 filas (personaje encima).
- En pantallas bajas o estrechas encogen primero la mascota y los huecos.
- Los tres `.home-link` van en una fila de tres columnas.

- [ ] **Step 4: Verlas pasar** — las tres suites. Capturar con `SCREENS_DIR` y revisar a la vista los cinco tamaños en ambos temas.
- [ ] **Step 5: Commit** — `feat: el inicio de tablas con mapa y panel`

---

### Task 3: El inicio clásico (`menu`) con el mismo panel

**Files:**
- Modify: `index.html` (`#screen-menu`), `app.js` (`goHome`, `renderHomeGreeting`, `refreshDynamicText`, `wireActions`/`init` para mascota e islas), `home.css`, `styles.css` (retirar `.hero-logo`, `.hero-chest`, `.title-xl`, `.tagline` si no quedan usos), `i18n.js` (quitar `tagline` si no queda uso), `tests/browser.test.js`

**Interfaces:**
- Consumes: el marcado y `home.css` de la tarea 2.
- Produces: `#menu-mascot` (`data-mascot-view`, mismo `pokeMascot`), `h1#menu-title` con el saludo, y cinco `button.mode-isle[data-home-mode="add|sub|mul|div|mix"]` con su icono (`i-plus`, `i-minus`, `i-times`, `i-divide`, `i-rainbow`) y el nombre (`m_add`…`m_mix`). Un listener delegado en el mapa llama a `selectModeCard(mode)` y `showScreen("screen-modes")`.

Las islas **no** usan `data-mode`, `.mode-card` ni `data-action="go-modes"`: pruebas y `selectModeCard` esperan un solo elemento de cada uno.

- [ ] **Step 1: Pruebas que fallan** — en el bloque "home layout", para `menu` (perfil `mix`) con las mismas comprobaciones de tamaños y además:
- tocar cada isla abre `screen-modes` con esa `.mode-card` seleccionada;
- acariciar `#menu-mascot` cambia su `data-reaction`;
- `#menu-title` contiene el nombre del perfil y cambia de idioma con él;
- siguen `#menu-coins`, `#menu-treasures`, `#menu-badges`.
- [ ] **Step 2: Verlas fallar.**
- [ ] **Step 3: Implementar.** Rejilla de 5 islas: horizontal en zigzag de 2 columnas; vertical 3 + 2.
- [ ] **Step 4: Verlas pasar** y revisar capturas.
- [ ] **Step 5: Commit** — `feat: el inicio clásico con el mismo panel y los modos como islas`

---

### Task 4: Selector de tema en el inicio

**Files:**
- Modify: `logic.js`, `app.js` (`handleAction`, `goHome`, `refreshDynamicText`, `wireTheme`), `index.html` (botón en ambos paneles, símbolos `i-moon` e `i-auto`), `home.css`, `i18n.js`, `tests/profiles.test.js`, `tests/browser.test.js`

**Interfaces:**
- Produces: `GameLogic.nextTheme(setting: string): "auto"|"day"|"night"` — rota `THEME_OPTIONS`; un valor desconocido cuenta como `auto`.
- Botón `button.theme-toggle[data-action="cycle-theme"][data-theme-setting]`, dentro de `.home-status` pero **fuera** de `.stat-strip` (que es `aria-live`), con icono (`i-auto`, `i-sun`, `i-moon`) y nombre visible.
- Claves `theme_short_auto` ("Automático"/"Automatic"; Día y Noche usan `theme_day` y `theme_night`) y `theme_button` ("Tema: {name}"/"Theme: {name}", el `aria-label`).

- [ ] **Step 1: Pruebas que fallan**

```js
check(app.nextTheme("auto") === "day", "auto -> day");
check(app.nextTheme("day") === "night", "day -> night");
check(app.nextTheme("night") === "auto", "night -> auto");
check(app.nextTheme("bogus") === "day", "unknown counts as auto");
```

`browser.test.js`: en ambos inicios, tres toques recorren día, noche y automático cambiando `data-theme` sin cambiar de pantalla y con el foco en el botón; el valor sobrevive a `reload` y aparece en el desplegable del editor de padres; en automático, `emulateMedia({ colorScheme })` actualiza `data-theme`; el botón mide ≥ 64 px; el nombre se traduce a `en`; cada perfil muestra el suyo.

- [ ] **Step 2: Verlas fallar.**
- [ ] **Step 3: Implementar.** Al tocar: `state.settings.theme = nextTheme(...)`, `saveProfiles()`, `applyTheme()` y repintar el botón; no se vuelve a dibujar la pantalla.
- [ ] **Step 4: Verlas pasar.**
- [ ] **Step 5: Commit** — `feat: selector de tema en el inicio`

---

### Task 5: Cierre

**Files:**
- Modify: `service-worker.js` (`CACHE_VERSION` → `tablas-del-tesoro-v46`), `CLAUDE.md` (`home.css`, `tools/screens.js --home`), `docs/BACKLOG.md`, el diseño (estado)
- Create: `docs/screenshots/fase-2/inicio-despues-*.png`

- [ ] **Step 1: Subir `CACHE_VERSION`** y correr las tres suites.
- [ ] **Step 2: Capturar** — `node tools/screens.js inicio-despues --home`; revisarlas una a una.
- [ ] **Step 3: Comprobar que el juego no cambió** — `SCREENS_DIR=<temporal> node tools/screens.js x` y `compare -metric AE` de las ocho capturas `*game*` contra `docs/screenshots/fase-2/despues-*game*`. Expected: `0`.
- [ ] **Step 4: Rendimiento** — `node tools/perf-check.js`. Expected: sin tareas largas por encima de 100 ms.
- [ ] **Step 5: Documentar** y pasar el agente `revisor-reglas` sobre el diff de la rama.
- [ ] **Step 6: Commit** — `docs: cierre del inicio con mapa y panel`
