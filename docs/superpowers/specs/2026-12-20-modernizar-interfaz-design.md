# Modernizar la interfaz: "El mapa es la pantalla", día y noche

Estado: Fase 1 fusionada (PR #13); Fase 2 en diseño (`2026-12-21-interfaz-fase-2-design.md`); Fase 3 pendiente. Dirección visual y decisiones de producto cerradas con el usuario el 2026-12-20.

## Intención

La pantalla de juego parece anticuada: tarjetas blancas sueltas sobre un fondo decorativo (cielo, sol, nubes, colina) y emojis mezclados con ilustración. Se quiere una escena coherente y táctil para dos niños de 6 y 8 años, en tablets Fire de 10" (hardware modesto), en horizontal y vertical.

## Dirección elegida

La **A "El mapa es la pantalla"** con dos temas: **noche** (paleta de la C) y **día** (crema y turquesa). Maquetas de referencia en `docs/mockups/ui/`: `d-mapa-noche.html` y `a-mapa.html` (día), con capturas en `shots/`. Las maquetas B y C quedan como historial.

- El fondo es el mapa a pantalla completa: mar, islas planas en SVG, camino punteado con hitos y cofre al final. Sin cielo, sol, nubes ni colina.
- Horizontal: mapa a la izquierda y panel de pregunta a la derecha (480 px). Vertical: mapa arriba (≈560 px) y hoja inferior con la pregunta.
- **Una sola mascota**: la reactiva, que asoma por el borde del panel con un bocadillo corto. En el mapa solo hay un marcador (chincheta amarilla) sobre la estación actual y el avance se pinta sobre el camino. Desaparecen el avatar 🧒 y el 🚩.
- Barra superior: pausa | "Estación X de N" y barra de tiempo (solo en relámpago) | racha y monedas.
- Respuestas ≥ 96 px de alto, separación 16 px, sombra sólida inferior que se hunde al pulsar. Acierto: verde + ✓. Error: coral + ✕ y se marca la correcta. Nunca solo color.
- Potenciadores de 64 px con icono y contador; los agotados, discontinuos y grises; explicación la primera vez que se desbloquean.
- Tipografía Nunito 800/900 servida localmente. Contraste AA comprobado en los pares principales de cada tema.

## Temas día y noche

- Todos los colores salen de tokens CSS; cada tema redefine los mismos tokens bajo `[data-theme="day"]` y `[data-theme="night"]` en `<html>`. Las ilustraciones SVG usan los tokens (clases o `style`, no colores fijos) para cambiar de tema sin duplicarse.
- Ajuste por perfil `settings.theme` con valores `auto` (sigue `prefers-color-scheme`, por defecto), `day` y `night`. Se añade en `DEFAULT_SETTINGS` y `normalizeSettings` de `logic.js`, así que los perfiles y copias de seguridad antiguos siguen siendo válidos (valor ausente = `auto`). Selector en la zona de padres y, si cabe, en el inicio. Texto en ambos idiomas.
- Cambiar de tema no debe recargar ni reiniciar la ronda.
- Los hojas de mascotas son PNG/WebP con transparencia: comprobar que se ven bien sobre ambos fondos.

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

## Decisiones cerradas

- Una sola mascota (la del panel); el mapa solo lleva un marcador de posición.
- Camino fijo de 10 a 12 hitos que agrupa las estaciones (el modo clásico tiene 25). Cada hito representa un tramo de estaciones; el progreso interior al tramo avanza el trazo.
- Puerta parental: operación de varios pasos con resta, por ejemplo "(15 − 6) × 3 + 4", generada al azar dentro de un rango que un niño de 8 años no resuelva de memoria.
- Los modos clásico y tablas comparten la nueva pantalla de juego. Hoy tienen disposiciones distintas (`.screen--game[data-kind="tables"]`): el implementador debe unificarlas sobre un mismo marcado, con el teclado numérico del modo tablas en el panel.

## Pendiente de decidir

- Dónde va el selector de tema en el inicio (propuesta mía: solo en la zona de padres en la Fase 1; en el inicio en la Fase 2).

## Para el implementador

- Leer `#screen-game` en `index.html` (≈ líneas 332 a 536); el modo tablas usa el mismo `#screen-game` y el CSS de `.screen--game`, `.map`, `.task-card`, `.mascot-wrap`. Buscar con grep, no leer `app.js` entero.
- Textos nuevos en `I18N` (`es` y `en`). Subir `CACHE_VERSION` en `service-worker.js` al cambiar archivos cacheados; añadir las fuentes a `PRECACHE_URLS`.
- Capturas antes y después a 1280×800 y 800×1280 tras cada fase; `npm test`, `npm run validate` y `npm run test:browser`.
- Errores concretos: teclado "Clear/Delete" sin traducir; "Cómo jugar" según el modo; headings vacíos y `aria-live`; puerta parental; "Todavía no hay jugadores".
