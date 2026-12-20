# Mascotas que miran al cursor (H-32): diseño

**Estado:** IMPLEMENTADO (2026-12-20).
**Fecha:** 2026-12-20. **Hallazgo:** H-32 en `docs/BACKLOG.md`. Amplía `2026-12-20-mascotas-que-reaccionan-design.md`.

## 1. Intención

En un PC las mascotas se ven quietas. El usuario pidió que la cabeza siga al cursor, como en page-mascot. En la primera versión se dejó fuera la hoja `directions` porque en una tablet no sirve; aquí se añade solo para dispositivos con ratón.

## 2. Objetivos, no objetivos y anti-objetivos

**Objetivos**

- Con ratón, la cabeza de la mascota mira hacia el cursor en 8 direcciones y vuelve al frente cuando el cursor está cerca (zona muerta de 70 px). Vale para la mascota del inicio y para la de la ronda.
- Una reacción (acierto, fallo, toque…) manda sobre la mirada. Al terminar, la mascota vuelve a mirar al cursor.
- Si la hoja de direcciones aún no ha cargado, la mascota se ve de frente, como hasta ahora.

**No objetivos**

- Nada cambia en dispositivos sin ratón (`hover: hover` y `pointer: fine`): ni seguimiento ni descarga.
- Las hojas de direcciones **no van en el precaché**. El service worker las guarda al usarlas por primera vez (decisión del usuario).
- No se mira al dedo en pantallas táctiles.

**Anti-objetivos**

- Que una tablet descargue o gaste algo por esto.
- Que se vea un parpadeo en blanco al cambiar de hoja.

## 3. Diseño

- **Arte:** `mascots/<id>-look.webp`, 3×3 casillas de 200 px (600×600), con las 9 direcciones en el orden de page-mascot: `up-left`, `up`, `up-right`, `left`, `center`, `right`, `down-left`, `down`, `down-right`. `tools/build-mascots.sh` las genera junto a las otras hojas. Pesan unos 52 KB cada una.
- **Lógica pura** (`mascots.js`): `directionFor(dx, dy, prev)` devuelve una de las 9 direcciones con zona muerta de 70 px e histéresis de 0,12 rad para que la cabeza no tiemble en el borde de un sector (misma lógica que page-mascot); `lookPosition(direction)` da el `background-position` de la hoja 3×3; `lookUrl(id)` da la ruta de la hoja.
- **Interfaz** (`app.js`): si el dispositivo tiene ratón, un `pointermove` en la ventana (y el `scroll`), limitado a un cuadro de animación, calcula la dirección de cada mascota visible. La mascota usa la hoja de direcciones solo cuando está en `neutral` y mira hacia un lado; mirando al frente usa la casilla `neutral` de la hoja normal, que es la misma cara. La hoja del personaje elegido se precarga con `Image` y no se usa hasta que haya cargado, para evitar el parpadeo.
- **Atributos para pruebas:** `data-look` en cada mascota (`center`, `left`…), ausente donde no hay seguimiento.
- `CACHE_VERSION` sube a v24.

## 4. Pruebas

- Unitarias: `directionFor` en los 8 sectores, zona muerta, histéresis y `lookPosition` en las esquinas y el centro; existencia y peso de las 21 hojas `-look`.
- Navegador, con un contexto de escritorio: el cursor a la derecha de la mascota da `data-look="right"`, a la izquierda `left`, encima `center`; un toque da una reacción que usa la hoja normal y luego vuelve a mirar; con un contexto táctil no hay `data-look` ni se pide ninguna hoja `-look`.

## 5. Riesgos

- Las hojas de direcciones no cargan sin conexión la primera vez; la mascota se ve de frente.
- En pantallas con ratón y táctil a la vez, el seguimiento sigue activo mientras haya `hover: hover`.
