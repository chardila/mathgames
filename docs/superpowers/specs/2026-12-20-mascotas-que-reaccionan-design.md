# Mascotas que reaccionan (H-31): diseño

**Estado:** IMPLEMENTADO (2026-12-20).
**Fecha:** 2026-12-20. **Hallazgo:** H-31 en `docs/BACKLOG.md`.

## 1. Intención

Belén y Simón miran con atención a los personajes y las mascotas del juego. Hoy la única mascota que habla es el loro 🦜 (emoji), que dice frases pero no cambia de cara. Se quiere que **reaccione con caras distintas cuando acierta o falla**, que cada niño **elija su personaje** y que se pueda **tocar**.

El arte sale de `nilbuild/page-mascot` (MIT, https://github.com/nilbuild/page-mascot): personajes dibujados con 9 expresiones y una cara neutra. Se usa solo el arte y una versión pequeña de su lógica de reacciones; no se instala el paquete (es un componente de React y este proyecto es JavaScript puro, sin build).

El propósito es la diversión y el apego, no la enseñanza. Los personajes por tabla (Pipo, Duna…) siguen siendo lo que enseña y muestra el progreso.

## 2. Objetivos, no objetivos y anti-objetivos

**Objetivos**

- La mascota de la ronda cambia de cara según lo que pasa: acierto, racha, fallo, pista, comodín, tiempo agotado.
- Cada perfil elige entre 8 personajes, gratis, y la elección se guarda en el perfil.
- La mascota se puede tocar: cambia de cara y se anima. Si se toca varias veces seguidas se marea.
- Funciona sin conexión, igual que el resto.
- Sale en el inicio del modo tablas y en la pantalla de juego, en tablas y en clásico (es el mismo elemento `#mascot`).

**No objetivos**

- No se tocan los personajes por tabla (Pipo, Duna…), su llenado ni el álbum.
- No se tocan los compañeros del mapa del modo clásico (`SHOP_BUDDIES`) ni su tienda. Siguen siendo emojis. Decisión D14.19: la tienda de tablas no vende compañeros, y esto no la reabre.
- No hay personajes que se compren con monedas.
- No se sigue el cursor ni el dedo (la hoja `directions` de page-mascot no se usa, salvo su cara neutra).
- No hay personas dibujadas entre los 8 personajes.
- No se añaden más de 8 personajes ahora.

**Anti-objetivos**

- Que un fallo se sienta como castigo: las caras al fallar son suaves.
- Que tocar la mascota estorbe durante una pregunta (en la ronda es solo decoración que reacciona; no abre nada).
- Que la app pese notablemente más o deje de funcionar sin conexión.
- Que una niña se quede sin mascota por un dato corrupto o un id desconocido.

## 3. Lo que se encontró en el arte

Hoja `reactions` de page-mascot (1080×1080, 3×3, fondo transparente):

| Casilla | 1     | 2     | 3       | 4         | 5    | 6       | 7      | 8     | 9         |
| ------- | ----- | ----- | ------- | --------- | ---- | ------- | ------ | ----- | --------- |
| Nombre  | blink | heart | sparkle | surprised | wink | bashful | sleepy | dizzy | delighted |

- `blink` es una sonrisa con los ojos cerrados, **no** una cara neutra. La cara neutra (ojos abiertos, mirando al frente) está en la casilla central de la hoja `directions`. Sin ella el personaje parecería feliz o dormido todo el tiempo.
- La casilla 5 (`wink`) **no es coherente entre personajes**: en el zorro, el gato y el conejo son ojos de estrella; en el panda es un guiño. Los nombres del código original no se pueden dar por buenos para todos los personajes.

## 4. Enfoques

**Qué personaje sale**

|                 | Qué hace                                        | Coste                                     |
| --------------- | ----------------------------------------------- | ----------------------------------------- |
| A               | Uno fijo para todos, en lugar del loro.         | Pierde el apego de elegir.                |
| **B (elegido)** | Cada perfil elige entre 8, gratis, y se guarda. | Más archivos y una pantalla de selección. |
| C               | Se desbloquean con monedas.                     | Reabre D14.19. Descartado.                |

**Cómo llega el arte a la app** (decisión mía, no preguntada)

|                 | Qué hace                                                                                                                             | Coste                                                                |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------- |
| **1 (elegido)** | Un script prepara una hoja pequeña por personaje: cara neutra + 9 reacciones, 200 px por casilla. Se guarda el resultado en el repo. | Hay que mantener el script.                                          |
| 2               | Copiar las dos hojas originales por personaje.                                                                                       | Unos 350 KB por personaje; 2,8 MB en total, la mayor parte sin usar. |
| 3               | Cargar desde el servidor del autor.                                                                                                  | Deja de funcionar sin conexión y depende de un tercero.              |

Con la opción 1, 8 personajes pesan unos 0,5 MB en total y se precachean todos.

**Cómo se toca y se elige** (decisión mía, no preguntada)

Tocar la mascota y cambiar de personaje son dos acciones distintas, y juntarlas en el mismo gesto haría que un niño que solo quiere hacerle cosquillas abra el selector. Por eso:

- En el inicio, la mascota es un botón que reacciona al tocarla, y junto a ella hay un botón pequeño «Cambiar» que abre la pantalla de selección (como «Mis tesoros»). El menú del modo clásico tiene el mismo botón «Cambiar mascota», para que un perfil clásico también pueda elegir (añadido al escribir el plan).
- En la ronda, la mascota reacciona a lo que pasa y también se puede tocar, pero no abre nada.

## 5. Diseño

### 5.1 Los personajes y las hojas

Los 8 personajes: **zorro, gato, conejo, panda, pingüino, nutria, dino y rana** (ids `fox`, `cat`, `bunny`, `panda`, `penguin`, `otter`, `dino`, `frog`). Aprobados por el usuario.

Cada uno tiene `mascots/<id>.webp`: una hoja de **5 columnas × 2 filas**, 200 px por casilla (1000×400), con transparencia. Orden de casillas: `neutral`, `blink`, `heart`, `sparkle`, `surprised`, `special`, `bashful`, `sleepy`, `dizzy`, `delighted`. `special` es la casilla 5 de page-mascot (guiño o estrellas, según el personaje) y se usa solo en momentos de «magia», donde cualquiera de las dos caras sirve.

`tools/build-mascots.sh` (o `.js`): descarga las hojas del repositorio del autor, recorta la casilla central de `directions` y las 9 de `reactions`, las reduce y las une. Solo se sube al repositorio el resultado y se documenta la fuente y el comando. Requiere ImageMagick con soporte webp; no forma parte de `npm test` ni de la CI.

Atribución: page-mascot es MIT y exige conservar el aviso. Se añade `mascots/LICENSE` con el aviso original y la dirección del repositorio.

### 5.2 Lógica pura: `mascots.js` (global `MascotKit`)

Archivo nuevo, sin DOM ni almacenamiento, con `module.exports`, como `characters.js`:

- `MASCOTS`: lista de `{ id, es, en }` (nombres traducidos, como `SHOP_BUDDIES`).
- `DEFAULT_MASCOT = "fox"`.
- `normalizeMascot(id)`: devuelve `id` si está en la lista y `DEFAULT_MASCOT` si no.
- `REACTIONS`: nombre de reacción → índice de casilla.
- `reactionFor(event)`: evento → nombre de reacción. Los eventos y su cara (propuesta mía, a ajustar mirando jugar a los niños):

  | Evento          | Reacción                                                                                                     |
  | --------------- | ------------------------------------------------------------------------------------------------------------ |
  | acierto         | rota entre `heart`, `sparkle` y `delighted`                                                                  |
  | hito o racha    | `delighted`                                                                                                  |
  | fallo           | rota entre `surprised` y `bashful`                                                                           |
  | tiempo agotado  | `sleepy`                                                                                                     |
  | pista o comodín | `special`                                                                                                    |
  | toque           | `blink`, `heart` y `sparkle` en un mismo grupo de toques (el primero es `blink`); 4 toques en 1,6 s: `dizzy` |

- `cellStyle(index)`: posición de fondo para una casilla de la hoja de 5×2.

### 5.3 Ajuste del perfil

`settings.mascot` (texto), con `DEFAULT_SETTINGS.mascot = "fox"` y validación en `normalizeSettings` con `normalizeMascot`. Va en `settings` y no en `progress` porque es una preferencia: `resetProgress` reinicia `progress` y no debe quitarle la mascota a la niña. Los perfiles existentes reciben `fox` al normalizarse; no hace falta migración.

El loro 🦜 desaparece. No se mantiene como opción (sería un camino de código aparte para un emoji).

### 5.4 Interfaz

- **`#mascot`** pasa de `<span>` con un emoji a un `<button class="mascot" id="mascot">` con `data-mascot` y `data-reaction`. Tiene `aria-label` traducido («Acariciar a la mascota» / «Pet the mascot»). El `aria-hidden` del contenedor `.mascot-wrap` se retira para que el botón sea alcanzable, y la burbuja con la frase se mantiene como está.
- **`mascotSay(message, reaction)`**: el segundo parámetro pasa de ser un emoji a ser un nombre de reacción (las 9 llamadas actuales se cambian). Pone la hoja del personaje elegido, la casilla de la reacción, reinicia la animación `is-pop` y, tras unos 1,2 s, vuelve a `neutral`.
- **Inicio de tablas**: `.tables-home-mascot` pasa a ser un botón con la misma mascota (toque = reacción) y un botón «Cambiar» al lado.
- **Pantalla `screen-mascots`**: una tarjeta por personaje, con la cara `delighted` grande y el nombre; la elegida va marcada. Al elegir se guarda, se vuelve al inicio y la mascota reacciona con alegría. Se abre con `data-action="go-mascots"` y se añade a `handleAction`.
- **Estilos**: el personaje es un `div` con `background-image` de la hoja, `background-size: 500% 200%` y `background-position` por casilla. Respeta `prefers-reduced-motion` como el resto (sin animación de rebote).
- **Textos**: toda clave nueva va en `es` y `en`.

### 5.5 Archivos tocados

- Nuevos: `mascots.js`, `mascots/*.webp` (8), `mascots/LICENSE`, `tools/build-mascots.*`, `tests/mascots.test.js`.
- `logic.js` (ajuste y validación), `app.js` (alias, `mascotSay`, selección, toque), `index.html` (botón, pantalla, `<script>` antes de `app.js`), `styles.css`, `i18n.js`.
- `service-worker.js`: `mascots.js` y los 8 `.webp` en `PRECACHE_URLS`, y subir `CACHE_VERSION`.
- `package.json` (`npm test` y `validate` con `node --check mascots.js`) y `.github/workflows/quality.yml`.
- `docs/BACKLOG.md` (H-31).

### 5.6 Pruebas

- `tests/mascots.test.js` (en `npm test`): ids únicos; cada id tiene su `.webp` en `mascots/`; `normalizeMascot` con ids válidos, desconocidos y no texto; `reactionFor` devuelve una reacción conocida para cada evento; el ciclo de acierto y el de fallo recorren sus caras.
- Pruebas de perfil: `settings.mascot` por defecto, recuperación de un id inválido y que `resetProgress` no lo cambie.
- `tests/offline.test.js` ya comprueba el precaché; debe cubrir los archivos nuevos.
- `npm run test:browser`, con selectores estables (`data-mascot`, `data-reaction`, `data-action`): elegir otro personaje, acertar y ver `data-reaction` de acierto, fallar y ver el de fallo, y que la elección sobreviva a recargar.

## 6. Riesgos

- **Procedencia del arte.** El repositorio es MIT, pero las imágenes parecen generadas con una API de imágenes. No se ha verificado nada más allá de la licencia del repositorio. Se mantiene el aviso de atribución.
- **Caras por personaje.** Hay que mirar las 10 casillas de cada uno de los 8 personajes después de armar la hoja, porque `special` no es igual en todos. Una casilla recortada o desalineada se vería al instante en la pantalla.
- **Caras al fallar y al agotarse el tiempo.** `sleepy` puede leerse como «te dormiste». Es una propuesta que se confirma mirando jugar a Belén y a Simón (hoja de observación en `docs/OBSERVATION_SHEET.md`).
- **Peso.** Si las hojas salen más pesadas de lo esperado, bajar la calidad del webp o el tamaño de casilla antes de pensar en cargar solo los usados.

## 7. Lo que queda al constructor

- El comando exacto de ImageMagick, la calidad del webp y el tamaño final de la casilla (200 px es el punto de partida).
- Dónde exactamente va el botón «Cambiar» y el aspecto de la pantalla de selección, siguiendo las tarjetas de «Mis tesoros».
- Los textos en `es` y `en` (nombres de los 8 personajes, «Cambiar», título de la pantalla, `aria-label`).
- Cuánto dura una reacción antes de volver a neutral (1,2 s de partida).

## 8. Pendiente de decidir

Nada abierto del lado del usuario. Los puntos marcados como «decisión mía» en §4 y §5 están listos para que los corrija.

## 9. Ampliación a 21 animales (2026-12-20)

Después de publicar los 8 primeros, el usuario pidió **todos los animales** de page-mascot. Se añaden 13 (oso, ciervo, hámster, erizo, koala, ratón, búho, pug, mapache, panda rojo, oveja, perezoso y tigre), con el mismo script y el mismo formato de hoja. Esto sustituye al no objetivo «no se añaden más de 8 personajes ahora» y al peso de §4 (21 hojas de 39 a 72 KB, algo más de 1 MB en total, todas en el precaché). El selector pasa a 3 columnas en móvil y 7 en pantallas de 900 px o más. `CACHE_VERSION` sube a v23. Las personas, los robots y los objetos de page-mascot siguen fuera.
