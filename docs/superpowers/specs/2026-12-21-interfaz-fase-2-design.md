# Modernizar la interfaz, Fase 2: el resto de pantallas

Estado: APROBADO por el usuario el 2026-12-21; entrega 1 implementada en `feat/interfaz-fase-2-piel`; plan de la entrega 1 en `docs/superpowers/plans/2026-12-21-interfaz-fase-2-entrega-1-piel.md`; entrega 2 implementada en `feat/interfaz-fase-2-inicio` (plan `2026-12-21-interfaz-fase-2-entrega-2-inicio.md`); entrega 3 implementada en `feat/interfaz-fase-2-resto` (plan `2026-12-22-interfaz-fase-2-entrega-3-pantallas.md`). Continúa `2026-12-20-modernizar-interfaz-design.md`, cuya Fase 1 (pantalla de juego) se fusionó en el PR #13.

## Intención

La pantalla de juego ya usa el diseño nuevo; las demás siguen con el cielo, el sol y las colinas, botones naranja y violeta, emojis y una tarjeta estrecha al centro con letra y personajes pequeños. La app debe verse como una sola cosa, de día y de noche, en las tablets Fire de 10" de dos niños de 6 y 8 años.

## Metas

- Las 12 pantallas que no son `#screen-game` y sus diálogos usan los tokens de `theme.css`.
- Los emojis de la interfaz pasan a ser dibujos SVG propios.
- Las pantallas de los niños se rediseñan para ocupar la pantalla, con piezas grandes para tocar. La zona de padres solo cambia de piel.

## No metas

- No cambiar lógica de juego, modos, dificultad, tienda (precios y artículos), tesoros ni ajustes.
- No tocar el formato de `ms_profiles` ni de las copias de seguridad.
- H-45, H-46, H-51 y H-52 quedan fuera.

## Antimetas

- Una pantalla que va a trompicones en una Fire.
- Un estado intermedio mitad viejo y mitad nuevo.
- Que la pantalla de juego cambie sin querer.

## Restricciones

- Solo se animan `transform` y `opacity`; se respeta `prefers-reduced-motion`; sin `backdrop-filter`, `blur` ni dependencia de hover.
- Contraste AA en ambos temas (3:1 para iconos y bordes que informan). Ningún estado se distingue solo por color.
- Objetivos táctiles de 64 px como mínimo en las pantallas de los niños.
- Se conservan los ids, `data-action` y `data-*` que usan `app.js` y las pruebas.
- Textos en `es` y `en`; subir `CACHE_VERSION`; un archivo nuevo entra en `PRECACHE_URLS`.

## Enfoques

**Alcance.** (A) Solo piel: rápido y seguro, pero seguiría pareciendo un formulario. (B) Rediseñar las pantallas de los niños y dar solo piel a padres. (C) Rediseñar todo. **Elegido por el usuario: B.**

**Distribución del inicio** (maquetas en `docs/mockups/ui/e-inicio-opciones.html`). (A) "El mar de las tablas": las tablas como islas y los botones abajo; apretado en horizontal. (B) "Mapa y panel", como la pantalla de juego. (C) "Cada cosa es una isla": más juego, pero las tablas quedan en una franja y cada pantalla se diseña aparte. **Elegido: B**, porque la mascota y los botones no cambian de sitio y sirve de plantilla.

**Orden de construcción.** (1) Primero la piel y luego la distribución: nunca queda mitad y mitad, pero las pantallas de los niños se tocan dos veces. (2) Pantalla por pantalla ya terminada: conviven estilos durante un tiempo. (3) Todo de una vez: no se puede probar hasta el final. **Elegido: 1.**

## Entrega 1: la piel

Misma distribución, aspecto nuevo, en todas las pantallas y diálogos (incluida la zona de padres: `parents`, `profile-edit`, `album` y la puerta parental).

- Unificar las variables `--c-*` de `styles.css` con los tokens y sustituir sus colores fijos, incluidos los del confeti en `app.js`.
- Cambiar `.bg-scene` (sol, nubes, colinas) por el mar con unas pocas islas y olas planas, quietas, hechas con los tokens.
- Quitar el `backdrop-filter` de los diálogos y el `blur` del fondo.
- Botones, tarjetas y diálogos con el borde, radio y sombra sólida de la pantalla de juego.
- Iconos: ampliar los `<symbol>` que ya hay en `index.html` y usarlos en botones, chips, tarjetas de modo, avisos, monedas, logros del resumen y partículas de celebración. Los avisos (`showToast`) pasan a recibir un id de icono en lugar de un emoji; los textos de `i18n.js` pierden el emoji que lleven dentro.
- Tienda: los potenciadores usan los símbolos que ya tienen en el juego; los accesorios, el dibujo de `characters.js`; las melodías, una nota; los temas del mapa, una muestra con sus colores.

Siguen siendo emoji (decisión mía): los avatares de perfil y su accesorio encima (son datos guardados, y varios no tienen mascota equivalente) y las banderas de idioma.

La pantalla de juego no cambia, salvo los iconos de avisos y monedas que comparte.

## Entrega 2: el inicio con mapa y panel

**Horizontal:** mapa a la izquierda y panel de 480 px a la derecha. **Vertical:** mapa arriba y hoja abajo. El panel lleva, de arriba abajo: mascota (se sigue pudiendo acariciar y mira al cursor), saludo, monedas, botón principal grande, tres accesos (Tienda, Tesoros, Mascota) y los enlaces pequeños (Otros juegos, Cómo jugar, Cambiar jugador).

- `tables-home`: el mapa son las diez tablas en islas, con personaje, número de tabla, nombre y "n/10". Siguen siendo botones, como hoy.
- Personajes: se ven claramente más grandes que ahora. El de la tabla del 1 mide al menos la mitad de alto que el de la tabla del 10, sin perder que se note cuántos bloques tiene cada uno (decisión mía).
- `menu` (perfiles que no empiezan en tablas; decisión mía): el mismo panel; en el mapa, una isla por cada modo de cálculo, que abre `modes` con ese modo ya elegido.
- Selector de tema (decisión mía): un botón junto a las monedas, en los dos inicios, que rota Automático, Día y Noche con un icono distinto cada uno y su nombre escrito. Escribe el mismo `settings.theme` que la zona de padres.
- Tamaños: en pantallas bajas o estrechas (1024×600, 600×960) encogen primero la mascota y los huecos, y las tablas pasan a cinco columnas. A 390×844 la pantalla puede desplazarse en vertical, pero el botón principal se ve sin desplazar. Ningún tamaño recorta una isla.

## Entrega 3: el resto de pantallas de los niños

Se empieza enseñando maquetas de estas pantallas y se aprueban antes de programar. Punto de partida:

- `summary`: cofre y tesoro en el lado del mapa; cifras y botones en el panel.
- `treasures` y `mascots`: la colección ocupa el lado del mapa; el panel lleva título, mascota y volver.
- `modes`: los modos como islas; la dificultad y "¡Vamos!" en el panel.
- `profiles`, `language` y `howto`: sin panel, contenido grande y centrado sobre el mar.
- Tienda: sigue siendo un diálogo, más grande. Presentación de tabla: sigue siendo un diálogo, con el personaje grande.

Maquetas aprobadas por el usuario el 2026-12-22: `docs/mockups/ui/f-entrega3.html`. Deciden la distribución; los textos y dibujos de la maqueta son aproximados. Dos añadidos aprobados con ellas:

- El título de `language` se muestra en los dos idiomas a la vez.
- `mascots` lleva en el panel la mascota elegida en grande, sin el nombre del jugador (H-57 sigue sin aprobar).

## Cómo se comprueba cada entrega

- `npm test`, `npm run validate` y `npm run test:browser` en verde, y `tools/perf-check.js` sin tareas largas nuevas.
- Capturas de todas las pantallas a 1280×800 y 800×1280, de día y de noche (la entrega 1 añade a `tools/` un script para ello). La entrega 2 suma los otros tamaños.
- Capturas de la pantalla de juego antes y después, para ver que no cambió.

## Queda a criterio de quien construye

El dibujo de cada icono e isla, la organización del CSS (puede salir un archivo nuevo para las pantallas de menú) y las medidas que aquí no se fijan.

## Al aprobarse

Quedan aceptados los "Restos de la Tarea 4" de `docs/BACKLOG.md`. El plan de implementación se escribe entrega por entrega, empezando por la 1.
