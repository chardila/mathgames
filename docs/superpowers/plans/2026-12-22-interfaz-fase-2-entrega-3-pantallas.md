# Fase 2, entrega 3: el resto de pantallas de los niños — plan de implementación

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** que las pantallas de los niños que no son el juego ni los inicios ocupen toda la ventana con piezas grandes, según las maquetas aprobadas.

**Architecture:** un archivo nuevo, `screens.css`, con dos formas: pantalla centrada sobre el mar (`screen--full`) y mapa más panel (`screen--full screen--split`). `index.html` reparte los nodos existentes entre `.split-map` y `.split-panel` sin cambiar ids ni `data-*`; `app.js` cambia lo mínimo.

**Tech Stack:** JavaScript sin build, CSS con tokens de `theme.css`, Playwright.

**Spec:** `docs/superpowers/specs/2026-12-21-interfaz-fase-2-design.md` (Entrega 3). Maquetas: `docs/mockups/ui/f-entrega3.html`.

## Global Constraints

- Se conservan los ids, `data-action` y `data-*` que usan `app.js` y las pruebas.
- No cambia lógica de juego, modos, dificultad, tienda (precios y artículos), tesoros, ajustes ni el formato de `ms_profiles`.
- Objetivos táctiles de 64 px como mínimo en las pantallas de los niños.
- Solo se animan `transform` y `opacity`; se respeta `prefers-reduced-motion`; sin `backdrop-filter`, `blur` ni dependencia de hover.
- Sin colores propios: todo sale de `theme.css`. Contraste AA en ambos temas; ningún estado se distingue solo por color.
- Textos nuevos en `es` y `en`.
- `CACHE_VERSION` pasa a `tablas-del-tesoro-v48`; `screens.css` entra en `PRECACHE_URLS` (tarea 1).
- La pantalla de juego, los inicios y la zona de padres no cambian.
- `npm test` y `npm run validate` antes de cada commit; `npm run test:browser` al cerrar cada tarea.
- No tocar las capturas sin seguimiento `docs/screenshots/fase-2/t3-*`.

## Review Focus

- Cuatro o más jugadores con nombres de 20 letras en «¿Quién juega?», a 1024×600 y 390×844: nada recortado, «Zona de padres» alcanzable (tarea 1).
- Textos en inglés, más largos, dentro de islas estrechas («Multiplication», «Choose your mascot») (tareas 2 y 3).
- Fin de ronda con todas las insignias y una lista de repaso larga a 1024×600: «Nuevo viaje» se ve sin desplazar (tarea 3).
- Los 50 tesoros conseguidos, con nombres largos: ninguna casilla se sale (tarea 2).
- Girar la tablet con la tienda o la presentación abiertas: el diálogo sigue entero y se puede cerrar (tarea 4).

## Medida común de las pruebas

En `tests/browser.test.js`, un bloque «child screens layout» con contexto propio, perfiles sembrados y este ayudante (tarea 1; las tareas 2 y 3 lo usan):

```js
const fullSizes = [[1280, 800], [800, 1280], [1024, 600], [600, 960]];
// The screen takes the window, nothing sticks out sideways, every button is
// at least 64 px, and the main action shows without scrolling.
const fullChecks = async (p, screen, main, label) => {
  for (const [width, height] of [...fullSizes, [390, 844]]) {
    await p.setViewportSize({ width, height });
    const found = await p.evaluate(
      ({ screen, main }) => {
        const root = document.querySelector(screen);
        const box = (e) => e.getBoundingClientRect();
        const small = [...root.querySelectorAll("button, [role=button]")]
          .filter((e) => box(e).width > 0)
          .filter((e) => box(e).width < 63.5 || box(e).height < 63.5)
          .map((e) => e.className + " " + Math.round(box(e).width) + "x" + Math.round(box(e).height));
        return {
          width: box(root).width,
          wide: document.documentElement.scrollWidth > window.innerWidth,
          small,
          main: box(root.querySelector(main)).bottom,
        };
      },
      { screen, main },
    );
    const at = label + " " + width + "x" + height + " ";
    check(found.width >= width - 1 && !found.wide, at + "takes the window");
    check(found.small.length === 0, at + "64 px targets: " + found.small.join());
    if (width > 480) check(found.main <= height + 0.5, at + "main action in view");
  }
};
```

Cada pantalla se comprueba en `es` y en `en`. Las pantallas partidas añaden: en horizontal `.split-panel` queda a la derecha de `.split-map`; en vertical, debajo.

---

### Task 1: La forma común y las pantallas centradas

**Files:**
- Create: `screens.css`
- Modify: `index.html` (enlace a `screens.css`; `#screen-profiles`, `#screen-language`, `#screen-howto`), `app.js` (`showScreen`), `i18n.js` (`lang_title_both`), `styles.css` (reglas que queden sin uso), `service-worker.js`, `tests/skin.test.js` (vigila también `screens.css`), `CLAUDE.md`
- Test: `tests/browser.test.js`

**Interfaces:**
- Produces: clases `screen--full` (toda la ventana) y `screen--split` + `.split-map` + `.card.split-panel`; `body.is-full` mientras la pantalla activa es `screen--full` (quita el margen de `.app` y las islas de fondo, como `is-home`); ayudante `fullChecks`.

- [ ] **Step 1: Pruebas que fallan:** el bloque nuevo con `fullChecks` para `#screen-language` (main `#language-grid button`), `#screen-profiles` (main `.profile-btn`, con cuatro perfiles de nombres de 20 letras) y `#screen-howto` (main `[data-action="go-menu"]`), más:

```js
check(
  (await p.locator("#language-title").textContent()) === "Elige tu idioma · Choose your language",
  "the language title speaks both languages",
);
check(
  (await p.locator("#profile-grid .profile-mascot").first().boundingBox()).width >= 160,
  "big mascots on who plays at 1280x800",
);
```

Las islas de `.profile-btn` e idioma miden al menos 240×240 a 1280×800.

- [ ] **Step 2:** `npm run test:browser` — Expected: FAIL en «takes the window».
- [ ] **Step 3: Implementar.** `screens.css`: centrado sobre el mar, islas con `background: var(--land)`, borde y sombra como `.mode-isle`; «¿Quién juega?» reparte las islas en filas que envuelven; «Cómo jugar» es una tarjeta de `min(900px, 100%)` con letra de al menos 1.35rem en horizontal, y ahí sí puede desplazarse. `lang_title_both` tiene el mismo valor en `es` y `en`. Precaché y `v48`.
- [ ] **Step 4:** `npm test && npm run validate && npm run test:browser` — Expected: PASS.
- [ ] **Step 5: Commit** `feat: quién juega, idioma y cómo jugar a pantalla completa`

---

### Task 2: Mis tesoros y Elige tu mascota

**Files:**
- Modify: `index.html` (`#screen-treasures`, `#screen-mascots`), `screens.css`, `app.js` (mascota de los paneles), `styles.css` (`.treasure-grid`, `.mascot-grid`)
- Test: `tests/browser.test.js`

**Interfaces:**
- Consumes: `screen--split`, `fullChecks`.
- Produces: en cada panel una `.tables-home-mascot` con `data-mascot-view` (ids `#treasures-mascot` y `#mascots-mascot`), que se acaricia como `#home-mascot`.

- [ ] **Step 1: Pruebas que fallan:** `fullChecks` de `#screen-treasures` (main `[data-action="go-menu"]`) y `#screen-mascots` (main `[data-action="mascots-back"]`), y:

```js
// 21 mascots and 50 treasures fit beside the panel without scrolling.
for (const [width, height] of [[1280, 800], [800, 1280]]) {
  await p.setViewportSize({ width, height });
  check(
    await p.evaluate(() => document.documentElement.scrollHeight <= window.innerHeight),
    "the collection fits at " + width + "x" + height,
  );
}
check((await p.locator("#mascots-mascot").getAttribute("data-mascot")) === "panda", "the panel shows the chosen mascot");
await p.locator("#mascots-mascot").click();
check(await isActive("#screen-mascots", p), "petting it chooses nothing");
```

La de los tesoros siembra `collection` con los 50 ids (`require("../app.js").TREASURES`) y comprueba además que ninguna `.treasure-tile` tiene `scrollWidth > clientWidth`.

- [ ] **Step 2:** `npm run test:browser` — Expected: FAIL en «takes the window».
- [ ] **Step 3: Implementar.** Tesoros: 8 columnas en horizontal, 10 en vertical; en el panel, mascota, título, `#treasure-total` y «Atrás» (los nombres siguen en las casillas, no se repiten en el panel). Mascotas: 7 columnas en horizontal, 6 en vertical, 3 en teléfono; panel de 360 px con título, mascota grande y «Atrás» (en la primera elección igual, sigue marcando `mascotChosen`). Las casillas de la colección pueden desplazarse en pantallas de menos de 720 px de alto.
- [ ] **Step 4:** `npm test && npm run validate && npm run test:browser` — Expected: PASS.
- [ ] **Step 5: Commit** `feat: tesoros y mascotas con la colección a un lado`

---

### Task 3: Elige tu cálculo y Fin de ronda

**Files:**
- Modify: `index.html` (`#screen-modes`, `#screen-summary`), `screens.css`, `app.js` (`selectModeCard`, `refreshDynamicText`), `styles.css`
- Test: `tests/browser.test.js`

**Interfaces:**
- Consumes: `screen--split`, `fullChecks`.
- Produces: `#mode-summary` (párrafo del panel con la descripción del modo marcado, puesto por `selectModeCard`); mascotas de panel `#modes-mascot` y `#summary-mascot`.

- [ ] **Step 1: Pruebas que fallan:** `fullChecks` de `#screen-modes` (main `[data-action="start-run"]`) y `#screen-summary` (main `[data-action="play-again"]`), y:

```js
await p.locator('.mode-card[data-mode="div"]').click();
check(
  (await p.locator("#mode-summary").textContent()) ===
    (await p.locator('.mode-card[data-mode="div"] .mode-desc').textContent()),
  "the panel describes the chosen mode",
);
check(
  (await p.locator('.mode-card[data-mode="div"]').getAttribute("aria-checked")) === "true",
  "the island stays a radio",
);
```

El resumen se comprueba al final de una ronda clásica con fallos (para que haya repaso) y con las insignias pintadas; el cofre (`#chest`) sigue abriéndose al tocarlo y con teclado.

- [ ] **Step 2:** `npm run test:browser` — Expected: FAIL.
- [ ] **Step 3: Implementar.** Modos: en el mapa las cinco islas (dos columnas y «Mezcla» a lo ancho), con icono y nombre; `.mode-desc` queda oculto en la isla. Panel: mascota, título, `#mode-summary`, chips en dos filas, «¡Vamos!», «Atrás». Resumen: en el mapa cofre, `#treasure-reveal`, `#treasure-line`, `#sum-progress-line` y `#review-box`; en el panel mascota, título, las cifras en 2×2, `#badge-shelf` y los botones. El foco al llegar al resumen y la celebración no cambian.
- [ ] **Step 4:** `npm test && npm run validate && npm run test:browser` — Expected: PASS.
- [ ] **Step 5: Commit** `feat: cálculo y fin de ronda con mapa y panel`

---

### Task 4: Los dos diálogos y cierre

**Files:**
- Modify: `screens.css`, `styles.css` (`.shop-*`, `.cosmetic-*`, `.intro-*`), `docs/BACKLOG.md`, la spec (estado)
- Test: `tests/browser.test.js`

**Interfaces:**
- Consumes: nada de las tareas anteriores salvo `screens.css`.

- [ ] **Step 1: Pruebas que fallan** (1280×800): `.shop-card` mide al menos 800 px de ancho y cada `.cosmetic-card` al menos 160 px de alto; `.intro-character .char-svg` mide al menos 300 px de alto. Con cada diálogo abierto, en 800×1280 y 1024×600: la tarjeta cabe en el ancho, y su botón de cerrar (`.shop-close`) o «¡Vamos!» (`[data-action="intro-done"]`) se puede pulsar.
- [ ] **Step 2:** `npm run test:browser` — Expected: FAIL.
- [ ] **Step 3: Implementar** los tamaños. La tienda conserva sus dos secciones (ayudas y cosméticos) y se desplaza si no cabe; `cerrar` mide 64 px.
- [ ] **Step 4:** `npm test && npm run validate && npm run test:browser` — Expected: PASS. Además `node tools/perf-check.js` sin tareas largas nuevas.
- [ ] **Step 5: Capturas.** `node tools/screens.js e3`; mirar todas las pantallas de día y de noche a 1280×800 y 800×1280; comparar `game-tables` y `game-classic` con las `mascota-*` (la pantalla de juego no cambia). Commitear solo las `e3-*`.
- [ ] **Step 6: Cierre.** Spec: «entrega 3 implementada». BACKLOG: lo que quede visto y sin hacer.
- [ ] **Step 7: Commit** `feat: tienda y presentación más grandes` y push.
