# Modernizar la interfaz: "Mapa nocturno" (BORRADOR)

Estado: BORRADOR. La dirección visual está elegida; falta aprobar este documento y las decisiones de "Pendiente de decidir".

## Intención

La pantalla de juego parece anticuada: tarjetas blancas sueltas sobre un fondo decorativo (cielo, sol, nubes, colina) y emojis mezclados con ilustración. Se quiere una escena coherente y táctil para dos niños de 6 y 8 años, en tablets Fire de 10" (hardware modesto), en horizontal y vertical.

## Dirección elegida

La **A "El mapa es la pantalla"** con la **paleta nocturna de la C**. Maqueta de referencia: `docs/mockups/ui/d-mapa-noche.html` (capturas en `docs/mockups/ui/shots/d-mapa-noche-*`). Las maquetas A, B y C quedan como historial.

- El fondo es el mapa a pantalla completa: mar índigo, islas planas en SVG, camino punteado con N estaciones y cofre al final. Sin cielo, sol, nubes ni colina.
- Horizontal: mapa a la izquierda y panel de pregunta a la derecha (480 px). Vertical: mapa arriba (≈560 px) y hoja inferior con la pregunta.
- La mascota reactiva asoma por el borde del panel con un bocadillo corto. El viajero del mapa es una insignia con la cara de la misma mascota (decisión mía: hay dos usos; si molesta, se deja solo el viajero).
- Barra superior: pausa | "Estación X de N" y barra de tiempo (solo en relámpago) | racha y monedas.
- Respuestas ≥ 96 px de alto, separación 16 px, sombra sólida inferior que se hunde al pulsar. Acierto: verde + ✓. Error: coral + ✕ y se marca la correcta. Nunca solo color.
- Potenciadores de 64 px con icono y contador; los agotados, discontinuos y grises; explicación la primera vez que se desbloquean.
- Tipografía Nunito 800/900 servida localmente. Paleta: ver variables de la maqueta; contraste AA comprobado en los pares principales.

## Metas

- Fase 1: pantalla de juego (y los errores concretos 1 a 5 del encargo).
- Fase 2: resto de pantallas con el mismo sistema, con tokens CSS (colores, radios, sombras, espaciado, tipografía) y SVG propios en lugar de emojis.
- Fase 3: pulido y rendimiento (solo `transform`/`opacity`, `prefers-reduced-motion`, textos cortos con icono).

## No metas

- No cambiar la lógica de juego, modos, dificultad adaptable, tienda, tesoros ni ajustes de padres.
- No romper el progreso guardado ni las copias de seguridad (no se toca `ms_profiles`).
- Sin `backdrop-filter`/blur, sin sombras animadas, sin dependencia de hover.

## Antimetas

- Una pantalla bonita que va a trompicones en una Fire. Los pocos elementos animados son: pulso de la estación actual, salto del viajero y rebote del acierto.
- Un mapa que recorte estaciones o el viajero en algún tamaño.

## Enfoques considerados

1. **Reescribir la pantalla de juego en su sitio** (marcado y CSS de `#screen-game`), conservando los ids que usa `app.js` (`map-svg`, `map-stations`, `map-walker`, `choices`, `powerups`, `mascot`, `feedback`, etc.) y añadiendo una capa de tokens en `:root`. **Elegido:** menos riesgo para las pruebas y para `app.js` (2900 líneas), y los tokens se reutilizan en la Fase 2.
2. Hoja de estilos nueva que sustituya `styles.css`: más limpia, pero rompe las demás pantallas hasta terminar la Fase 2.
3. Capa de tema con interruptor entre el aspecto viejo y el nuevo: doble mantenimiento sin beneficio para dos usuarios.

## Pendiente de decidir

- Mascota doble (viajero en el mapa y mascota en el panel) o una sola.
- Longitud del camino: el mapa debe adaptarse a N estaciones (10 en la maqueta; el juego actual tiene 25 en clásico). Propuesta: camino fijo de 10 a 12 hitos que agrupa las estaciones.
- Puerta parental: qué pregunta sustituye a "12 × 12" (propuesta: una operación de 3 pasos con resta, p. ej. "(15 − 6) × 3 + 4").
- Qué hacer con las 21 mascotas y el modo clásico frente al modo tablas, que hoy usan disposiciones distintas.

## Para el implementador

- Leer `#screen-game` en `index.html` (≈ líneas 332 a 536) y el CSS de `.screen--game`, `.map`, `.task-card`, `.mascot-wrap`. Buscar con grep, no leer `app.js` entero.
- Textos nuevos en `I18N` (`es` y `en`). Subir `CACHE_VERSION` en `service-worker.js` al cambiar archivos cacheados; añadir las fuentes a `PRECACHE_URLS`.
- Capturas antes y después a 1280×800 y 800×1280 tras cada fase; `npm test`, `npm run validate` y `npm run test:browser`.
- Errores concretos: teclado "Clear/Delete" sin traducir; "Cómo jugar" según el modo; headings vacíos y `aria-live`; puerta parental; "Todavía no hay jugadores".
