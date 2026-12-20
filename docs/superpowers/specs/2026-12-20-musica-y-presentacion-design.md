# Música y presentación de tablas (H-16): diseño

**Estado:** APROBADO (2026-12-20).
**Fecha:** 2026-12-20. **Hallazgo:** H-16 en `docs/BACKLOG.md`.

## 1. Intención

H-16 reúne cinco detalles de la música y de la presentación de cada tabla. La única decisión de producto es qué hacer cuando una ronda trae varias tablas nuevas. El usuario eligió la opción C: **como máximo una presentación por ronda**, y las demás tablas nuevas esperan a la siguiente. Así el ritmo se mantiene corto y cada personaje conserva su momento.

Los otros cuatro puntos son defectos pequeños que se corrigen sin cambiar lo que la niña espera.

## 2. Objetivos, no objetivos y anti-objetivos

**Objetivos**

- Una ronda de tablas presenta como máximo una tabla nueva.
- Las demás tablas nuevas no aparecen en esa ronda ni sin presentación.
- Con la música apagada y el sonido encendido, la melodía de victoria suena en el modo clásico.
- El título de la presentación sigue el idioma si este cambia con ella abierta.
- Los personajes de las tablas 1 y 2 se ven de un tamaño razonable en la presentación.

**No objetivos**

- No se cambia el orden de presentación (`TABLE_ORDER`), ni `NEW_PER_ROUND`, ni el dominio, ni el repaso.
- No se cambia la presentación de una tabla ya mostrada (el botón de «¡Vamos!» sigue igual).
- No se toca la melodía de cada personaje ni el sonido de práctica.

**Anti-objetivos**

- Que un hecho de una tabla sin presentar aparezca en una ronda sin que la niña haya visto antes a su personaje.
- Que algo se mueva en la pantalla de juego.

## 3. Enfoques para varias tablas nuevas

|                 | Qué hace                                 | Coste                                       |
| --------------- | ---------------------------------------- | ------------------------------------------- |
| A               | Una presentación por tabla, como hoy.    | Varias seguidas, cada una con su «¡Vamos!». |
| B               | Una sola presentación con todas.         | Más densa para una niña de 8 años.          |
| **C (elegido)** | Máximo una por ronda; las otras esperan. | Una tabla nueva puede tardar una ronda más. |

## 4. Diseño

### 4.1 Una presentación por ronda (`tables.js`)

`buildTablesRound` admite como hechos nuevos (`kind: "new"`) los de tablas ya presentadas y los de **una sola** tabla sin presentar: la de la primera clave nueva que cumple las condiciones de hoy. Una clave nueva de otra tabla sin presentar se salta. Esa clave sigue sin verse y con `probes[tabla].introduce` activo, así que entra en una ronda posterior.

`tablesToPresent` no cambia: con la regla anterior devuelve como mucho una tabla. La interfaz (`presentTables`) tampoco cambia y funciona con una cola de un elemento.

Efecto en el ritmo: si la ronda ya tiene una tabla nueva, las demás esperan una ronda. Cada ronda de tablas dura unos minutos, así que el retraso es corto.

### 4.2 Melodía de victoria (`app.js`)

`playMelody(notes)` conserva la comprobación de `music`. Se separa la reproducción de notas en una función interna que no la tiene, y `playVictoryMelody` usa esa función, de modo que depende solo de `sound` (que ya comprueba `beep`). Así vuelve el comportamiento anterior en el modo clásico: la victoria es un efecto de juego, no música de fondo.

### 4.3 Melodías que se cortan

No cambia. Una melodía nueva corta la anterior a propósito, para que no se mezclen. Se deja un comentario en `playMelody` que lo dice.

### 4.4 Título al cambiar de idioma

`refreshDynamicText` vuelve a escribir `intro_title` con `intro.table` cuando la presentación está abierta.

### 4.5 Tamaño de los personajes 1 y 2

El `viewBox` es fijo (40 × 110) para todos los personajes, y la tabla del 1 dibuja un solo bloque de 16 unidades. En la presentación se recorta o se escala el `viewBox` según la altura real del personaje (`columnsFor`, `BLOCK`, `STEP`), sin tocar el resto de pantallas (inicio, álbum, tienda), que dependen de la línea de base común.

Criterio: en la presentación, los personajes de las tablas 1 y 2 se ven al menos 2,5 veces más altos que hoy y sin recortar el accesorio. El resto de tablas queda igual. La forma de hacerlo (parámetro de `characterSvg` o una variante para la presentación) la elige quien lo implemente.

## 5. Decisiones que tomé yo (a revisar)

1. La melodía de victoria depende solo de `sound`.
2. No se cambia que una melodía corte a la anterior.
3. Una clave nueva de la segunda tabla sin presentar se salta en vez de reordenar la ronda.
4. El tamaño en la presentación se resuelve con un criterio (×2,5) y no con una cifra fija de píxeles.

## 6. Pruebas

- `tests/tables.test.js`: con dos tablas sin presentar y claves nuevas de ambas, `buildTablesRound` solo mete hechos nuevos de una, y `tablesToPresent` devuelve esa sola tabla. Con una tabla ya presentada, sus hechos nuevos siguen entrando. La tabla que esperó entra en la ronda siguiente tras marcar la primera como presentada.
- `tests/browser.test.js`: una ronda con dos tablas por presentar muestra una sola presentación y no hay hechos de la otra en las estaciones. Con `music: false` y `sound: true`, el modo clásico reproduce la melodía de victoria (comprobable con un doble de `AudioContext` si el archivo ya usa uno). Cambiar de idioma con la presentación abierta cambia el título. La altura del personaje de la tabla 1 en la presentación es al menos 2,5 veces la de hoy.
- `npm test`, `npm run validate` y `npm run test:browser` en verde.

## 7. Documentos y detalles

- `service-worker.js`: subir `CACHE_VERSION` (v8).
- `BACKLOG.md`: H-16 a `hecho`. `PLANNING_LOG.md`: D14.18 (una presentación de tabla por ronda).
- `docs/BACKLOG.md` o la documentación del modo tablas que hable de varias presentaciones por ronda se actualiza.
