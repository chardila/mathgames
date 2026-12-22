# Interfaz Fase 2, entrega 1 (la piel): plan de implementación

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Todas las pantallas y diálogos usan los colores de día y noche, el fondo de mar e islas e iconos SVG propios, sin cambiar la distribución.

**Architecture:** Los colores salen de tokens en `theme.css`; `styles.css` deja de tener colores propios. Los iconos son `<symbol>` en el sprite que `index.html` ya tiene, y `app.js` los pinta con un solo ayudante. La pantalla de juego (`game.css`) no cambia.

**Tech Stack:** JavaScript sin build, CSS, SVG, Playwright, ImageMagick (`compare`).

**Spec:** `docs/superpowers/specs/2026-12-21-interfaz-fase-2-design.md` (sección "Entrega 1: la piel")

## Global Constraints

- Rama nueva `feat/interfaz-fase-2-piel`, creada desde `docs/fase-2-diseno`.
- Solo se animan `transform` y `opacity`; se respeta `prefers-reduced-motion`; sin `backdrop-filter`, `blur` ni dependencia de hover.
- Contraste AA en ambos temas (3:1 para iconos y bordes que informan). Ningún estado se distingue solo por color.
- Se conservan los ids, `data-action` y `data-*` que usan `app.js` y las pruebas. Las pruebas no dependen de textos de la interfaz.
- Textos en `es` y `en`. Un archivo nuevo cacheado entra en `PRECACHE_URLS`.
- No se toca el formato de `ms_profiles` ni de las copias; no cambian lógica, precios ni artículos.
- Siguen siendo emoji: avatares de perfil, el accesorio sobre el avatar (`icon` en `SHOP_COSMETICS`) y las banderas de idioma.
- La pantalla de juego no cambia, salvo los iconos de avisos y monedas.
- Un icono va como hermano del nodo `data-i18n`, nunca dentro: `applyI18n` reescribe su `textContent`.
- Cada tarea termina con `npm test`, `npm run validate` y `npm run test:browser` en verde.

## Review Focus

- Tema forzado distinto del sistema (`settings.theme: "night"` con sistema claro, y al revés): todas las pantallas siguen `data-theme`, nada se queda con colores del sistema. Prueba en la tarea 2.
- Un logro guardado con un id desconocido: se muestra el id, sin icono roto ni error. Prueba en la tarea 5.
- Cambiar de idioma con una pantalla abierta: los textos cambian y los iconos siguen. Prueba en la tarea 4.
- Lectores de pantalla: monedas, precios y el botón de cerrar la tienda conservan su nombre al quitar el emoji. Pruebas en las tareas 4 y 6.
- Teléfono (390×844) con tienda, ajustes y álbum: sin desplazamiento horizontal. Prueba en la tarea 2.

## Archivos

| Archivo                                             | Cambio                                               |
| --------------------------------------------------- | ---------------------------------------------------- |
| `tools/screens.js` (nuevo)                          | Captura todas las pantallas y diálogos               |
| `theme.css`                                         | Tokens nuevos                                        |
| `styles.css`                                        | Colores por tokens, botones, tarjetas, fondo, iconos |
| `index.html`                                        | Sprite de iconos, emojis fuera, fondo nuevo          |
| `app.js`, `i18n.js`, `characters.js`                | Iconos en avisos, monedas, logros y tienda           |
| `tests/skin.test.js` (nuevo)                        | Guardas: sin colores fijos ni emojis                 |
| `tests/browser.test.js`, `tests/characters.test.js` | Pruebas nuevas                                       |

---

### Task 1: Capturas de referencia

**Files:**

- Create: `tools/screens.js`, `docs/screenshots/fase-2/antes-*.png`
- Modify: `package.json` (`validate`), `.github/workflows/quality.yml` (la misma lista de `node --check`)

**Interfaces:**

- Produces: `node tools/screens.js <prefijo>` guarda `docs/screenshots/fase-2/<prefijo>-<day|night>-<land|port>-<pantalla>.png`. Pantallas: `language`, `profiles`, `menu`, `tables-home`, `modes`, `howto`, `shop`, `treasures`, `mascots`, `summary`, `gate`, `parents`, `profile-edit`, `album`, `intro`, `pause`, `game-classic`, `game-tables`.

- [ ] **Step 1: Escribir `tools/screens.js`**

Sirve el repo como `tools/screenshots.js`. Llega a cada pantalla **pulsando** sus `data-action` (forzar `is-active` deja vacíos padres, editor y álbum). Viewports 1280×800 y 800×1280, `reducedMotion: "reduce"`, `serviceWorkers: "block"`. Para que dos ejecuciones sean iguales: `page.addInitScript` que sustituye `Math.random` por un generador con semilla fija, y `page.clock.install({ time: new Date("2026-12-21T10:00:00") })`. Antes de cada captura, `page.clock.pauseAt` para que avisos y temporizadores queden quietos; los perfiles llevan `lastPlayed: "2026-12-21"` para que no salga el bono diario. Los perfiles sembrados incluyen monedas, un tesoro recogido, un logro y un accesorio comprado; el resumen se alcanza jugando una ronda rápida con al menos un fallo (para que salga `review-box`).

- [ ] **Step 2: Comprobar que es determinista**

Run: `node tools/screens.js a && node tools/screens.js b && for f in docs/screenshots/fase-2/a-*game*.png; do compare -metric AE "$f" "${f/\/a-//b-}" null: ; echo " $f"; done`
Expected: `0` en las 8 capturas de juego. Borrar después `a-*` y `b-*`.

- [ ] **Step 3: Capturar el estado actual**

Run: `node tools/screens.js antes`
Expected: 72 archivos `antes-*`, ninguna pantalla en blanco (revisarlas).

- [ ] **Step 4: Añadir `node --check tools/screens.js`** a `validate` y al CI; `npm run validate` en verde.

- [ ] **Step 5: Commit** — `chore: capturas de todas las pantallas y estado previo a la piel`

---

### Task 2: Piel con tokens

**Files:**

- Modify: `theme.css`, `styles.css`, `package.json` (`test`), `tests/browser.test.js` (bloque de `scanContrast`, prueba de color del álbum)
- Create: `tests/skin.test.js`

**Interfaces:**

- Produces: tokens `--focus`, `--scrim`, `--locked`, `--locked-ink`, `--switch-off`, `--knob`, `--album-practicing`, `--album-almost`, `--album-mastered`, `--album-ink`, definidos en día y en noche. `--focus`, `--switch-off` y los bordes de selección dan 3:1 contra `--surface`.

- [ ] **Step 1: Escribir las pruebas que fallan**

`tests/skin.test.js` (mismo estilo `check` que `tests/site.test.js`), sobre `styles.css` sin comentarios:

```js
check(!/--c-[a-z]/.test(css), "no --c-* variables left");
check(
  !/#[0-9a-fA-F]{3,8}\b|rgba?\(|hsla?\(/.test(css),
  "colours come from theme.css",
);
check(
  !/backdrop-filter|blur\(|linear-gradient/.test(css),
  "no blur, no gradients",
);
```

Si algún color fijo es inevitable (el brillo del cofre), va en una lista corta dentro de la prueba, con el motivo. Añadir el archivo a `npm test`.

En `tests/browser.test.js`, ampliar el recorrido de `scanContrast` (día y noche) a: idioma, inicio de tablas, tesoros, cómo jugar, resumen con `review-box` visible, pausa, presentación de tabla, puerta parental, padres, editor de perfil y álbum. Añadir en ese bloque:

- con `settings.theme: "night"` y `colorScheme: "light"` (y al revés), el `backgroundColor` de `.card` de la pantalla activa es el `--surface` del tema elegido;
- a 390 px, `noOverflow` en tienda, editor de perfil y álbum;
- cada `.album-cell` practicando, casi y dominada se distingue además por forma: borde de estilo o `::after` distinto (`data-state` ya está).

La comprobación `rgb(14, 27, 58)` del álbum pasa a medir contraste ≥ 4.5 entre texto y fondo de la celda.

Marca de selección: el elemento elegido en idioma, modo, dificultad, mascota y avatar muestra un ✓ (`::after` en CSS, sin tocar el marcado). Prueba: el `::after` del elegido tiene `content` con `✓` y el de los demás no.

Repetir el contraste de la tienda con 0 monedas (todas las tarjetas bloqueadas). `.cosmetic-card.is-locked` deja `opacity: 0.6` y usa `--locked` / `--locked-ink`.

- [ ] **Step 2: Verlas fallar** — `npm test` y `npm run test:browser`. Expected: FAIL en `skin.test.js` y en contraste.

- [ ] **Step 3: Tokens en `theme.css`** (bloques `day` y `night`).

- [ ] **Step 4: Recolorear `styles.css`**

Borrar el bloque `--c-*` y asignar por función:

| Elemento                                      | Fondo / texto                                                      |
| --------------------------------------------- | ------------------------------------------------------------------ |
| `.btn--primary`                               | `--accent` / `--accent-ink`                                        |
| `.btn--secondary`, `.btn` base                | `--card` / `--ink`                                                 |
| `.btn--hint`                                  | `--accent` / `--accent-ink`                                        |
| `.btn--danger`                                | `--bad` / `--bad-ink`, borde `--bad-line`                          |
| foco                                          | `--focus`                                                          |
| selección (idioma, modo, dificultad, mascota) | `--accent` / `--accent-ink` y un ✓ como marca además del color |
| equipado, interruptor encendido               | `--ok`                                                             |

Botones, tarjetas de modo, idioma, perfil, cosmético y diálogos: borde `3px solid var(--line)`, radio `var(--r-md)` (tarjetas y diálogos `var(--r-lg)`), sombra sólida `0 var(--lift) 0 var(--line)`; al pulsar, `translateY(5px)` y sombra de 1 px. `.btn--ghost` sigue sin borde ni sombra. Fondo de `.overlay`: `--scrim`, sin desenfoque. `.toast` y `.float-coin` conservan su aspecto actual (usar tokens con el mismo valor de día o declararlos en `theme.css` sin variante de noche).

- [ ] **Step 5: Verlas pasar** — las tres suites.

- [ ] **Step 6: Commit** — `feat: las pantallas usan los colores de día y noche`

---

### Task 3: Fondo de mar e islas

**Files:**

- Modify: `index.html` (`.bg-scene`), `styles.css` (quitar `.bg-sun`, `.bg-cloud*`, `.bg-hill*`, `@keyframes drift`), `tests/browser.test.js`

**Interfaces:**

- Produces: `.bg-scene` contiene un `<svg preserveAspectRatio="xMidYMid slice">` con 3 o 4 islas (`--land`, `--island-grass`, `--island-tree`) y olas (`--wave`) sobre `--sea`. Se conservan la clase `.bg-scene`, `aria-hidden="true"` y la regla de `game.css` que la oculta en el juego.

- [ ] **Step 1: Prueba que falla** — en el menú, `.bg-scene` no tiene animaciones (`getAnimations({ subtree: true }).length === 0`) y contiene un `svg`.
- [ ] **Step 2: Verla fallar** — `npm run test:browser`.
- [ ] **Step 3: Dibujar el fondo.** Las islas van hacia los bordes para no quedar detrás del texto de la tarjeta.
- [ ] **Step 4: Verla pasar**, incluida la prueba existente "the sky is gone behind the game".
- [ ] **Step 5: Commit** — `feat: fondo de mar e islas quietas en lugar del cielo`

---

### Task 4: Iconos del marcado

**Files:**

- Modify: `index.html`, `styles.css`, `i18n.js` (claves nuevas), `app.js` (solo si hay que rellenar `aria-label`), `tests/skin.test.js`, `tests/browser.test.js`

**Interfaces:**

- Produces: símbolos `viewBox="0 0 24 24"` en `currentColor` (salvo `i-coin` e `i-chest`, con sus tokens `--coin*` y `--chest-*`): `i-play`, `i-book`, `i-cart`, `i-gem`, `i-paw`, `i-dice`, `i-help`, `i-people`, `i-lock`, `i-coin`, `i-medal`, `i-plus`, `i-minus`, `i-times`, `i-divide`, `i-rainbow`, `i-compass`, `i-chest`, `i-save`, `i-folder`, `i-album`, `i-sparkle`. Se suman a `i-hourglass`, `i-star`, `i-wand`, `i-cut`, `i-shield`.
- Produces: clase `ui-ic` (`width/height: 1.25em`, `flex: none`) para todo icono fuera del juego, y clase `sr-only`. No se reutiliza `.ic`.

- [ ] **Step 1: Pruebas que fallan**

`skin.test.js`: `check(!/\p{Extended_Pictographic}/u.test(html), "no emoji in index.html")`, leyendo también las entidades numéricas si las hubiera.

`browser.test.js`: en el inicio de tablas y el menú, cada `.btn` de `.menu-buttons` tiene un `svg use` cuyo `href` apunta a un `<symbol>` existente; tras cambiar de idioma desde padres y volver, los siguen teniendo; el chip de monedas incluye el texto de la clave `stat_coins` en un `.sr-only`.

- [ ] **Step 2: Verlas fallar.**
- [ ] **Step 3: Añadir los símbolos y sustituir** cada emoji de `index.html` (botones, chips, tarjetas de modo, lista de cómo jugar, cofre del inicio y del resumen, idioma, padres). Claves nuevas en `es`/`en`: `stat_coins` ("Monedas"/"Coins"), `stat_treasures` ("Tesoros"/"Treasures"), `stat_badges` ("Logros"/"Badges").
- [ ] **Step 4: Verlas pasar.** Revisar que el cofre del resumen sigue abriéndose y agitándose (`.chest-emoji` se sustituye por el SVG del mismo tamaño).
- [ ] **Step 5: Commit** — `feat: iconos propios en el marcado`

---

### Task 5: Iconos que pone `app.js`

**Files:**

- Modify: `app.js` (`powerupIcon`, `showToast` y sus llamadas, `floatCoins`, `badgeLabel`, `renderBadges`, `burstConfetti`, `pickTreasure`), `i18n.js` (`BADGE_LABELS`, `coin_treasure`), `index.html` (símbolos), `tests/skin.test.js`, `tests/browser.test.js`

**Interfaces:**

- Consumes: símbolos y `ui-ic` de la tarea 4.
- Produces:
  - `iconSvg(id: string, className = "ui-ic"): string` — `<svg class="<className>" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><use href="#id"/></svg>`. `powerupIcon` pasa `"ic"`: `game.css` da tamaño a esos iconos con `.powerup .ic` y la bandeja no debe cambiar.
  - `showToast(message: string, iconId?: string)` — devuelve el nodo como hoy; el mensaje entra con `textContent` y el icono como elemento aparte.
  - `BADGE_LABELS[id].icon` es un id de símbolo.
  - Símbolos nuevos: `i-party`, `i-sun`, `i-arrow-left`, `i-flame`, `i-bolt`, `i-target`, `i-rocket`.

Avisos: hito de tabla `i-party`; bono diario `i-sun`; `time_bonus`, `time_only_timed`, `time_added`, `time_added_10` `i-hourglass`; `shield_saved`, `shield_armed` `i-shield`; retroceso `i-arrow-left`; `not_enough_stars` `i-star`; `no_powerup` `i-cart`; `fifty_used` `i-cut`; `coin_treasure`, `not_enough_coins` `i-coin`.

Logros: `first_treasure` `i-gem`, `streak5` `i-flame`, `streak10` `i-bolt`, `coins100` `i-coin`, `perfect` `i-target`, `explorer` `i-compass`, `speedy` `i-rocket`, `combo_master` `i-star`.

- [ ] **Step 1: Pruebas que fallan**

`skin.test.js`: ningún `\p{Extended_Pictographic}` en `require("../i18n.js")` salvo `flag`. (La guarda de `app.js` llega en la tarea 6: hasta entonces la tienda aún tiene emojis.)

`browser.test.js`: un aviso de hito tiene `svg use` y conserva `data-milestone`; con `badges: ["first_treasure", "inventado"]` el resumen muestra la primera con `svg use` y la segunda como el texto `inventado` sin `svg`, sin errores de página.

- [ ] **Step 2: Verlas fallar.**
- [ ] **Step 3: Implementar.** `floatCoins` pinta `"+n"` más `iconSvg("i-coin")`. `coin_treasure` pierde el emoji en ambos idiomas. El confeti usa `var(--accent)`, `var(--primary)`, `var(--ok)`, `var(--coin)`, `var(--bad)`. `pickTreasure` solo aparece en su definición: confirmarlo con `grep -rn pickTreasure .` y borrarla.
- [ ] **Step 4: Verlas pasar.** La prueba "the toast sits alone" sigue en verde.
- [ ] **Step 5: Commit** — `feat: avisos, monedas y logros con iconos propios`

---

### Task 6: La tienda

**Files:**

- Modify: `app.js` (`ensureShop`, `renderShop`, `renderCosmetics`), `characters.js`, `styles.css`, `i18n.js`, `index.html` (símbolo `i-note`), `tests/characters.test.js`, `tests/browser.test.js`

**Interfaces:**

- Consumes: `iconSvg`, `POWERUP_ICONS`.
- Produces: `TableCharacters.accessoryPreviewSvg(id: string): string` — SVG con `class="acc-preview"`, el mismo dibujo que `accessorySvg` sobre una cara fija y el `viewBox` ajustado a la pieza; `""` para `none` o un id desconocido.

- [ ] **Step 1: Pruebas que fallan**

Añadir en `skin.test.js` la guarda de `app.js`: ningún `\p{Extended_Pictographic}` una vez decodificados sus escapes `\uXXXX`.

```js
["hat", "glasses", "scarf", "crown"].forEach((id) =>
  check(C.accessoryPreviewSvg(id).includes("acc-" + id), id + " preview"),
);
check(C.accessoryPreviewSvg("none") === "", "no preview for none");
check(C.accessoryPreviewSvg("bogus") === "", "no preview for an unknown id");
```

`browser.test.js`: cada `.shop-item` y `.cosmetic-card` tiene un dibujo (`svg` o `.theme-swatch`) y ningún texto con `\p{Extended_Pictographic}`; el botón `.shop-close` tiene `aria-label` igual a la clave `btn_close` en `es` y en `en`; el `aria-label` de cada botón de comprar es `shop_buy` + nombre del artículo + `, ` + `shop_price` ("Comprar Comodín, 10 monedas"); `.shop-coins` tiene un `.sr-only` con `stat_coins`.

- [ ] **Step 2: Verlas fallar.**
- [ ] **Step 3: Implementar.** Potenciadores: `POWERUP_ICONS[pu.id]`. Accesorios: `accessoryPreviewSvg` sobre una placa clara (`--bubble`) para que sombrero y gafas se vean de noche. Melodías: `i-note`. Temas: `<span class="theme-swatch map--<value>">` pintado con `var(--sea)` y `var(--land)` (las variables de `theme.css` ya cambian con el tema; comprobar que ninguna otra regla `.map--*` le afecta). Cerrar: `✕` pasa a símbolo `i-close`, clave `btn_close` ("Cerrar"/"Close") si no existe. Precios: número más `iconSvg("i-coin")`.

Borrar de `logic.js` los `icon` de `SHOP_POWERUPS`, melodías y temas, tras comprobar con `grep -rn '\.icon' .` (sin `node_modules`) que nada más los usa; se conservan los de los accesorios.
- [ ] **Step 4: Verlas pasar.** `avatarAccessory` y sus dos pruebas no cambian.
- [ ] **Step 5: Commit** — `feat: la tienda con dibujos propios`

---

### Task 7: Cierre

**Files:**

- Modify: `service-worker.js` (`CACHE_VERSION` → `tablas-del-tesoro-v45`), `CLAUDE.md` (mapa del código: `tools/screens.js`, iconos y tokens), `docs/BACKLOG.md`, el diseño (estado)
- Create: `docs/screenshots/fase-2/despues-*.png`

- [ ] **Step 1: Subir `CACHE_VERSION`** y correr las tres suites. Expected: PASS.
- [ ] **Step 2: Capturar** — `node tools/screens.js despues`. Revisar una a una en ambos temas: nada cortado, ilegible ni con colores viejos.
- [ ] **Step 3: Comparar el juego** — `compare -metric AE` entre `antes-*game*` y `despues-*game*`. Expected: `0`, o diferencias solo en iconos de aviso y moneda; mirar cualquier otra con la imagen de diferencias.
- [ ] **Step 4: Rendimiento** — `node tools/perf-check.js`. Expected: sin tareas largas por encima de 100 ms.
- [ ] **Step 5: Documentar.** "Restos de la Tarea 4" pasa a `hecho` con el hash (o `hecho` en parte, con lo que quede).
- [ ] **Step 6: Revisión de reglas** con el agente `revisor-reglas` sobre el diff de la rama.
- [ ] **Step 7: Commit** — `docs: cierre de la piel de la fase 2`
