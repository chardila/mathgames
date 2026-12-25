# Backlog y hallazgos

Este archivo separa dos cosas a propósito:

- **Hallazgos**: cosas que se vieron al revisar el código. Todavía **no son trabajo comprometido**. Hay que analizarlas primero: confirmarlas, decidir si importan y cómo resolverlas.
- **Backlog**: hallazgos ya analizados y aceptados, con una decisión tomada.

Un hallazgo pasa al backlog solo cuando alguien lo analiza y lo acepta. Si se descarta, se queda aquí con el motivo para no volver a discutirlo.

## Estados

| Estado         | Significado                                      |
| -------------- | ------------------------------------------------ |
| `por-analizar` | Detectado, sin revisar. No planificar todavía.   |
| `aceptado`     | Analizado y aprobado. Pasa a la sección Backlog. |
| `descartado`   | Analizado y rechazado. Se anota el motivo.       |
| `hecho`        | Implementado. Se anota el commit.                |

## Origen y contexto

- Fecha: 2026-10-25.
- Base: revisión de `app.js` del clon (v1.3.0 del original, ya reducido a español/inglés).
- Objetivo del proyecto: que una niña aprenda de memoria las tablas de multiplicar.
- Las referencias de línea son de `app.js` en el commit `5bd7f7b` y pueden cambiar.

## Hoja de ruta

Trabajos con dirección decidida en la conversación del 2026-10-25 (diseño con niños con TDAH en mente). Cada uno necesita su documento de diseño aprobado y un plan antes de tocar código.

| #   | Trabajo                                                                                                                                                         | Estado                                     | Documento                                                                                                                                 |
| --- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Perfiles por niño y zona de padres (álbum de 100 casillas para padres)                                                                                          | hecho (rama `feature/perfiles-y-tablas`)   | `docs/superpowers/specs/2026-10-25-perfiles-y-modo-tablas-design.md`; plan: `docs/superpowers/plans/2026-10-25-perfiles-y-modo-tablas.md` |
| 2   | Modo para dominar las tablas: escribir el resultado, pista visual si tarda, repetición por operación, velocidad medida en silencio, un personaje por tabla      | hecho (rama `feature/perfiles-y-tablas`)   | mismo diseño y mismo plan                                                                                                                 |
| 3   | Multiplicación de varias cifras **paso a paso en columnas** (como en el cuaderno, con las cifras que se llevan); para el hermano de 6 años y luego para la hija | hecho (rama `feat/columnas`) | `docs/superpowers/specs/2026-12-24-multiplicacion-en-columnas-design.md` |
| —   | Backend / sincronización                                                                                                                                        | futuro, descartado por ahora (todo local)  | —                                                                                                                                         |

Lo ya decidido para el trabajo 3: el niño escribe cifra por cifra, de derecha a izquierda, con las llevadas; si falla, se ve en qué paso (opción B del boceto del 2026-10-25). Decidido el 2026-12-24: práctica de 2 y 3 cifras × 1, corrección al terminar; sin suma ni resta en columnas ni 2 cifras × 2.

Hallazgos que absorbe el diseño 1+2: H-01, H-02, H-03, H-04, H-05, H-11, H-12. Los que salieron al implementarlo están en H-14 a H-20.

---

## Hallazgos

### Relevantes para memorizar las tablas

#### H-01 · La multiplicación es uniforme y sin memoria

- **Estado:** `hecho` (`905737c`: registro por operación con dominio y repaso espaciado; `a8e8b6d`: la operación fallada vuelve dentro de la ronda). Solo en el modo tablas.
- **Dónde:** `generateMultiplication` (`app.js:345`), `generateTask`, `nextTask`
- **Qué pasa:** `a` y `b` se eligen al azar entre 1 y 10, sin usar el nivel. No hay repetición espaciada. Un error solo baja el nivel general de multiplicación, no hace que esa operación vuelva a salir.
- **Por qué importa:** memorizar exige repetir más lo que se falla. Hoy una operación fallada puede no volver a aparecer en muchas partidas.
- **Ideas (sin decidir):** cola de errores guardada en `localStorage` con prioridad al elegir la siguiente tarea; peso por operación según aciertos y velocidad.
- **A analizar:** cómo ponderar sin que el juego se vuelva frustrante; si las conmutativas (`3×7` y `7×3`) cuentan como el mismo hecho.

#### H-02 · Siempre es opción múltiple

- **Estado:** `hecho` (`2c1a3e9`: el modo tablas siempre se responde escribiendo; `a41e254`: en los otros juegos el ajuste "botones en lugar de escribir" de cada perfil vuelve a funcionar).
- **Dónde:** `nextTask` fija `activeTask.choice = true` (`app.js:1652`); `setupAnswerMode`, `renderChoices`
- **Qué pasa:** el teclado numérico, el botón de comprobar, la entrada por teclado físico y el ajuste "botones en lugar de escribir" (`settings.choices`) son **código muerto**: el ajuste se guarda pero no cambia nada.
- **Por qué importa:** reconocer la respuesta entre varias es más fácil que recordarla, lo que va en contra de memorizar.
- **Ideas (sin decidir):** reactivar la respuesta escrita como modo de recuerdo, quizá combinada con dificultad (opciones al principio, escribir después); o eliminar el código y el ajuste si no se usan.
- **A analizar:** ¿la niña ya escribe números con comodidad? ¿teclado en pantalla en tablet? Hay que revisar que `validateAnswer` y las pruebas sigan cubriendo ese camino.

#### H-03 · No se puede elegir una tabla concreta

- **Estado:** `descartado` (2026-12-20): el modo tablas elige las operaciones de cada ronda según el orden de presentación y el dominio de cada tabla (H-01, H-16). Un selector manual de tabla compite con esa ponderación y con la idea de que la app guíe el orden. Si hace falta practicar una tabla, la presentación a petición desde el inicio ya la repite. Se puede reabrir si el profesor lo pide.
- **Dónde:** `wireModeSelection` (`app.js:2564`), `createRoundModes`, pantalla de modos en `index.html`
- **Qué pasa:** solo hay suma, resta, multiplicación, división y mixto. No existe "solo la del 7".
- **Por qué importa:** es la forma natural de estudiar tablas: una a la vez, luego varias.
- **Ideas (sin decidir):** selector de tablas (1–10, una o varias) que acote `a` o `b` en el generador.
- **A analizar:** relación con H-01 (el selector y la ponderación se pisan) y con la división inversa.
- **Nota (2026-10-26):** el modo tablas (rama `feature/perfiles-y-tablas`) elige solo las operaciones de cada ronda según el orden de presentación de las tablas y el dominio de cada una; no hay selector manual de tabla.

#### H-04 · Los fallos no se conservan entre partidas

- **Estado:** `hecho` (`905737c`: cada operación guarda aciertos, tiempo medio, estado y fecha dentro del perfil).
- **Dónde:** `recordMiss` (`app.js:1845`), `renderReview`
- **Qué pasa:** el repaso final muestra hasta 6 operaciones falladas, pero solo de esa partida. `state.run.missed` se pierde al terminar.
- **Por qué importa:** es la base natural para H-01.
- **A analizar:** qué se guarda (operación, fecha, nº de fallos, tiempo) y cuánto crece en `localStorage`.
- **M1 (2026-11-29):** el modo tablas guarda además los últimos 5 intentos de cada hecho (`recent`: errores antes de acertar y lo escrito). Solo se registra; su visualización queda para M6.

#### H-05 · No hay progreso visible por tabla ni vista para padres

- **Estado:** `hecho` (`e947c65`: un personaje por tabla que se llena al dominarla; `950c596`: álbum de 100 casillas en la zona de padres).
- **Dónde:** `state.progress.learning` guarda solo un nivel por operación (suma/resta/mul/div)
- **Qué pasa:** no se sabe qué operaciones concretas domina o le cuestan. El progreso no se ve ni para la niña ni para los padres.
- **Ideas (sin decidir):** cuadrícula 10×10 con color por dominio; pantalla simple para padres.
- **A analizar:** depende de H-04 (hay que registrar datos por operación). Cuidar que el original prometía "sin rastreo"; los datos deben quedarse en el dispositivo.

### Defectos y deuda técnica

#### H-06 · El bono diario usa hora UTC

- **Estado:** `hecho` (2026-12-20: `grantDailyBonus` usa la fecha local con `Tables.localDateKey`; prueba con zona `America/Bogota`). Quien ya tenía `lastPlayed` en UTC puede recibir o perder un bono el día del cambio; es aceptable.
- **Dónde:** `grantDailyBonus` (`app.js:1541`) usa `new Date().toISOString().slice(0, 10)`
- **Qué pasa:** `toISOString()` devuelve fecha UTC. En Colombia (UTC−5) el "día" cambia a las 19:00 locales, así que el bono puede darse dos veces en la tarde-noche o no darse a la mañana siguiente.
- **A analizar:** usar la fecha local. `dailyTreasureIndex` ya usa fecha local (`getFullYear/getMonth/getDate`), así que ambas quedan inconsistentes. Hay que decidir si cambiarlo afecta a quien ya tiene `lastPlayed` guardado.

#### H-07 · Export duplicado en `module.exports`

- **Estado:** `hecho` (el duplicado ya no existe: `I18N` aparece una sola vez en `module.exports`).
- **Dónde:** final de `app.js`, `I18N: I18N,` aparece dos veces
- **Qué pasa:** inofensivo, pero es ruido. Prettier/ESLint no lo marcan.
- **A analizar:** probablemente basta con borrar una línea.

#### H-08 · Textos accesibles estáticos solo en español

- **Estado:** `hecho` (2026-12-20: atributos `data-i18n-aria` y `data-i18n-title` que `applyI18n` rellena en el idioma activo).
- **Dónde:** atributos `aria-label` y `title` fijos en `index.html` (dificultad, racha, monedas, tiempo, respuestas, potenciadores, cofre, pausa)
- **Qué pasa:** no pasan por `data-i18n`, así que en inglés siguen en español. El original tenía el mismo problema pero en alemán.
- **A analizar:** si importa para este proyecto; la solución sería un atributo `data-i18n-aria` o asignarlos desde `applyI18n`.

#### H-09 · Las pruebas de navegador dependen de textos de la interfaz

- **Estado:** `hecho` (2026-12-20: las pruebas de navegador usan `data-lang`, `data-buddy`, `data-powerup`, `data-station` y `data-total` en lugar de textos de la interfaz; quedan los nombres de perfil, que son datos del usuario).
- **Dónde:** `tests/browser.test.js` (busca por texto como "Español", "Comodín", "Escudo", "Estación 2", " de 25")
- **Qué pasa:** cada cambio de redacción en `I18N` puede romper pruebas. Ya pasó al pasar del alemán al español.
- **A analizar:** usar atributos estables (`data-*`, ids) en lugar de texto.

#### H-13 · `app.js` mezcla toda la interfaz en un solo archivo

- **Estado:** `hecho` en parte (2026-12-20): lo puro salió de `app.js` a `i18n.js` (textos) y `logic.js` (lógica y catálogos); `app.js` pasó de 4664 a unas 2900 líneas y es solo interfaz. Queda la clausura de `startApp()` (145 funciones con `state`/`els` compartidos); partirla por áreas se aplaza hasta que moleste de verdad.
- **Dónde:** `startApp()` en `app.js`: unas 1600 de sus 2800 líneas, con la tienda, el mapa, la ronda, los ajustes y, cuando se implemente el plan, los perfiles.
- **Qué pasa:** cualquier cambio en la interfaz obliga a moverse dentro de un archivo enorme que comparte `state` y `els` en una sola clausura. Leerlo cuesta mucho contexto y es fácil pisar algo sin querer.
- **Ideas (sin decidir):** separar la interfaz en archivos por área (`shop.js`, `map.js`, `profiles.js`…) con el mismo patrón que `tables.js` (variable global más `module.exports`, sin build). Habría que añadir cada archivo a `index.html` y a la caché de `service-worker.js`.
- **A analizar:** cuándo hacerlo (¿después del plan de perfiles, para no mezclar los dos cambios?), cómo compartir `state`, `els` y `t` entre archivos y cómo probarlo sin romper `tests/browser.test.js`.

### Salidos al implementar perfiles y modo tablas (2026-10-26)

Referencias por nombre de función, no por línea. Ninguno está aprobado: hay que analizarlos.

#### H-14 · Ritmo del modo tablas: pista, retroceso y cronómetro

- **Estado:** `hecho` (2026-12-20: lo tecleado se conserva al salir la pista; tras dos bloques extra el retroceso deja de mandar atrás y la ronda termina; con el cronómetro visible, agotar el tiempo ofrece primero la pista y luego la respuesta. El presupuesto del cronómetro sigue saliendo de las estadísticas del modo clásico: es opcional, viene apagado y ya no castiga, así que no se rehace).
- **Dónde:** `enterHintStage`, `enterAnswerStage`, `nextTablesStation`, `restartTimer`, `computeTimeBudget`
- **Qué pasa:**
  - ~~Al aparecer la pista se borraba lo que la niña ya estaba tecleando.~~ Resuelto el 2026-12-20: la pista conserva lo tecleado.
  - Con el retroceso activado, la ronda puede rebotar entre las estaciones 1 y 2 y crecer sin fin (`Tables.appendRound` añade 5 operaciones cada vez que se agota). Habría que poner un tope.
  - Con el cronómetro visible, 1×1 recibe unos 6 s y la pista se ve ~1 s antes de agotarse. El presupuesto sale de `computeTimeBudget` con las estadísticas del modo clásico, que el modo tablas no actualiza.
  - Desde H-29 la pista sale a los 30 s, y el cronómetro visible da de 6 a 20 s en multiplicación. Con el cronómetro activo, si no pide ayuda, el tiempo agotado muestra la respuesta (y retrocede con `setbacks`) sin pasar por la pista. Solo afecta a quien active el cronómetro.
- **A analizar:** tope de estaciones extra con retroceso; presupuesto propio para el modo tablas o no mostrar cronómetro durante la pista; cómo encaja la pista a petición con el cronómetro visible.

#### H-15 · Premios, contadores y potenciadores en la pantalla de juego

- **Estado:** `hecho` (el modo tablas premia solo el progreso: sin racha, combo, bono por tiempo ni insignias de velocidad; contadores a 0 al empezar; 50:50 oculto al escribir; diseño en `docs/superpowers/specs/2026-12-20-premios-modo-tablas-design.md`, plan en `docs/superpowers/plans/2026-12-20-premios-modo-tablas.md`; decisión D14.17).
- **Dónde:** `rewardCorrect`, `evaluateBadges`, `finishRun`, `startRun`/`startTablesRun`, `removeTwoWrong`
- **Qué pasa:**
  - Con el cronómetro activado, el bono de una moneda por tiempo y `blitzWins` (insignia "speedy") también se suman desde el modo tablas.
  - Las insignias del modo clásico (rachas, "Maestro del combo", "Primer tesoro") también se ganan en el modo tablas: en la emulación de la primera ronda salieron cuatro.
  - Los contadores de racha y monedas de la pantalla de juego no se reinician al empezar una ronda (ya pasaba antes de la rama).
  - En los otros juegos, con un perfil que responde escribiendo, el botón del potenciador 50:50 sigue a la vista pero no hace nada (no hay botones que quitar; tampoco se gasta).
- **A analizar:** qué premios del modo clásico tienen sentido en el modo tablas; ocultar o desactivar el 50:50 al escribir.

#### H-16 · Música y presentación de tablas

- **Estado:** `hecho` (una presentación de tabla por ronda; melodía de victoria solo con `sound`; título de la presentación al cambiar de idioma; personajes 1 y 2 más grandes con `fit`; las melodías siguen cortándose a propósito; diseño en `docs/superpowers/specs/2026-12-20-musica-y-presentacion-design.md`, plan en `docs/superpowers/plans/2026-12-20-musica-y-presentacion.md`; decisión D14.18).
- **Dónde:** `playMelody`, `playVictoryMelody`, `showTableIntro`, `presentTables`
- **Qué pasa:**
  - `playVictoryMelody` pasa por `playMelody`, que ahora exige `music` además de `sound`: en el modo clásico, con la música apagada, ya no suena la melodía de victoria.
  - Una melodía nueva corta la que está sonando.
  - El título de la presentación no se retraduce si cambia el idioma con ella abierta.
  - Los personajes de las tablas 1 y 2 se ven pequeños en la presentación.
  - Si en una ronda entran varias tablas nuevas, salen varias presentaciones seguidas, cada una con su "¡Vamos!".
- **A analizar:** si la melodía de victoria debe depender solo de `sound`; si conviene una sola presentación para varias tablas.

#### H-17 · Tesoros y tienda de tablas

- **Estado:** `hecho` (`countTreasures` ignora ids huérfanos; el total sale de `TREASURES.length`; `.buddy-card` con `font: inherit`; la tienda de tablas no vende compañeros y conserva los ya equipados; diseño en `docs/superpowers/specs/2026-12-20-tesoros-y-tienda-design.md`, plan en `docs/superpowers/plans/2026-12-20-tesoros-y-tienda.md`; decisión D14.19).
- **Dónde:** `revealTreasure`, `renderTreasures`, clave `treasure_count`, `renderShop`/`renderCosmetics`, `.buddy-card` en `styles.css`
- **Qué pasa:**
  - `revealTreasure` cuenta con `collection.length` y puede no coincidir con "Mis tesoros" si hay ids huérfanos en la colección.
  - `treasure_count` lleva el total "50" escrito en el texto.
  - `.buddy-card` no tiene `font: inherit`.
  - En la tienda de tablas los compañeros compiten con los cosméticos por las mismas monedas, y la tienda es larga en móvil.
- **A analizar:** contar solo tesoros válidos; tomar el total de `TREASURES.length`; si los compañeros deben salir en la tienda de tablas.

#### H-18 · Accesibilidad de las piezas nuevas

- **Estado:** `hecho` (2026-12-20: `data-key` en el teclado; casillas del álbum con `role="img"`; texto del álbum de 8 a 11 px y `.char-count` a 0.8rem; las casillas dominadas usan texto oscuro (contraste 6.3:1); se quitó `attemptsOnCurrent` sin uso en tablas).
- **Dónde:** `buildNumpad`, `renderAlbum`/`albumCell`, `.char-count` en `styles.css`, `nextTablesStation`
- **Qué pasa:**
  - Las teclas del numpad no tienen un atributo estable (`data-key`); las pruebas las buscan por texto (relacionado con H-09).
  - Las casillas del álbum no tienen `role="img"` (o equivalente) para leer su estado.
  - Contraste y tamaño del texto del álbum (6–7 px) y de `.char-count` (0.7rem) son bajos.
  - En el modo tablas `run.attemptsOnCurrent` se pone a 0 pero no se usa.
- **A analizar:** cuáles merecen la pena; se puede hacer junto con H-08 y H-09.

#### H-19 · Robustez de datos y de la zona de padres

- **Estado:** `hecho` (2026-12-20: `Object.create(null)` en `seen` y `known`; `DATE_RE` valida días reales; `recordTablesAnswer` ignora claves desconocidas; Escape cierra el control de padres y devuelve el foco; `#edit-name` guarda al escribir).
- **Dónde:** `normalizeProfileStore` (`seen = {}`), `normalizeCosmetics` (`known = {}`), `DATE_RE` en `tables.js`, `recordTablesAnswer`, `openGate`/`closeGate`, campo `#edit-name`
- **Qué pasa:**
  - Los objetos `seen` y `known` heredan de `Object.prototype`: un id como "constructor" se trataría como ya visto.
  - `DATE_RE` acepta fechas imposibles (p. ej. `2026-13-45`).
  - `recordTablesAnswer` lanza un error si recibe una clave de operación desconocida.
  - El control de padres no se cierra con Escape ni devuelve el foco al botón que lo abrió.
  - `#edit-name` solo guarda el nombre al salir del campo.
- **A analizar:** usar `Object.create(null)`; validar la fecha de verdad; ignorar claves desconocidas; Escape y foco en el control; guardar al escribir.

#### H-20 · "Cómo jugar" solo se abre desde el menú clásico

- **Estado:** `hecho` (2026-12-20: botón «Cómo jugar» en el inicio de tablas; el texto menciona el botón «Ayuda» y la lista de otros juegos se oculta en perfiles de tablas).
- **Dónde:** botón `go-howto` (solo en `#screen-menu`), `howto_body`
- **Qué pasa:** el texto de "Cómo jugar" describe el modo tablas (escribir, bloques, personajes), pero el botón solo está en el menú de los otros juegos. Un perfil de tablas no llega a esa pantalla, y quien la ve juega con botones por defecto, sin bloques ni personajes.
- **A analizar:** poner "Cómo jugar" en el inicio de tablas, o tener un texto por modo.

### Salidos de la revisión final de perfiles y modo tablas (2026-10-26)

Menores M-1 a M-7 de la revisión final de la rama `feature/perfiles-y-tablas`. Ninguno está aprobado: hay que analizarlos.

#### H-21 · Almacén de perfiles dañado o compartido entre contextos

- **Estado:** `hecho` (2026-12-20: un almacén dañado se guarda en `ms_profiles_corrupt` y no se reemplaza por datos antiguos; la marca `ms_migrated` impide releer `ms_progress`/`ms_settings`; el evento `storage` recarga la pestaña, o tras la ronda si hay una en marcha. M-3 queda documentado: una instancia v1 que siga abierta guarda en `ms_progress`, que ya no se lee. M-2 se resolvió después, en la revisión del PR 7: durante una ronda, cada guardado toma la versión de la otra pestaña y le superpone solo el progreso y las tablas del perfil activo).
- **Dónde:** `migrateLegacyStorage`, carga de `ms_profiles` en `startApp`, `saveProfiles`
- **Qué pasa:**
  - (M-1) Si `ms_profiles` no se puede leer o no trae `profiles` como lista, se reconstruye un único perfil desde `ms_progress` (copia de antes de la migración, que nunca se borra) y `saveProfiles()` sobrescribe el almacén sin avisar. Se pierden los perfiles y el registro de tablas.
  - (M-2) Dos contextos abiertos (la PWA y una pestaña) escriben el almacén entero desde su memoria: el ajuste del adulto en uno deshace lo que la niña avanzó en el otro, o al revés.
  - (M-3) Una instancia antigua (v1) que siga abierta tras migrar guarda en `ms_progress`, que ya no se vuelve a leer.
- **A analizar:** guardar el valor dañado en `ms_profiles_corrupt` y no resucitar los datos antiguos (quizá con una marca `ms_migrated`); escuchar el evento `storage` y recargar el almacén o volver a "¿Quién juega?"; documentar M-3.

#### H-22 · Pausa y sonido al esconder o salir de la ronda

- **Estado:** `hecho` (2026-12-20: ocultar la página pausa la ronda con la pausa existente; `leaveRun` y `resetRunTimers` paran la melodía; pruebas con `visibilitychange` y con la melodía de victoria).
- **Dónde:** `nextTablesStation`, `startStageTimer`, `leaveRun`, `goHome`, `stopMelody`
- **Qué pasa:**
  - (M-5) No hay `visibilitychange`: si deja la tablet a mitad de una operación, la pista y la respuesta avanzan solas y la operación cuenta como "necesitó respuesta" (pierde sus rápidas y, si estaba dominada, vuelve a "practicando" en el álbum).
  - (M-6) `leaveRun`/`goHome` no paran la melodía: la de victoria o la de un personaje sigue sonando en el inicio o en "¿Quién juega?".
- **A analizar:** pausar al quedar `document.hidden` (ya existe la pausa con `pausedStage`); llamar a `stopMelody()` al salir.

#### H-23 · Potenciadores de "Otros juegos" y anuncio de la pista

- **Estado:** `hecho` (2026-12-20: `#hint` con `aria-live="polite"`. Decisión: la tienda de tablas no vende potenciadores de «Otros juegos», coherente con D14.19; se compran cambiando el perfil a modo clásico).
- **Dónde:** `renderShop`, `#hint` en `index.html`
- **Qué pasa:**
  - (M-4) La tienda decide los potenciadores por `mainMode`, no por el tipo de ronda: un perfil de tablas no puede comprarlos para "Otros juegos", aunque allí se ven y se pueden usar. El spec dice que siguen disponibles en "Otros juegos". Relacionado con H-17.
  - (M-7) `#hint` no tiene `aria-live`: el truco y "7 × 9 = 63. ¡Escríbelo!" no se anuncian a un lector de pantalla (el loro está en `aria-hidden`). Relacionado con H-18.
- **A analizar:** si la tienda de tablas debe ofrecer potenciadores para "Otros juegos"; `aria-live="polite"` en la pista.

### Salidos de la revisión asistida por IA del currículo (2026-12-19)

Origen: [TEACHER_REVIEW_AI_REVIEW.md](TEACHER_REVIEW_AI_REVIEW.md), borrador de contraste que no sustituye al profesor (D13). Las correcciones objetivas ya se aplicaron en `3b7aaaf`. Lo de abajo no está aprobado: hay que analizarlo, y lo pedagógico lo decide el profesor.

#### H-24 · Pendientes pedagógicos para el profesor (D13)

- **Estado:** `hecho` (2026-12-20): todos los puntos quedaron decididos en D14.1–D14.15; los dos que faltaban se cierran en D14.21 (retención de ideas grandes sigue en 7 días) y D14.22 (sin `transfer` en los `fact_set`). D14.23 aprueba todo sin revisión docente; si el profesor revisa más adelante, puede reabrir cualquiera.
- **Dónde:** `curriculum/skills/` (ver las secciones A–G de la revisión)
- **Qué pasa:** la IA propone, sin acuerdo todavía:
  - Un puente de centenas: `multiples_of_ten` usa 400 × 12 = 4800 y `column_algorithm` da 282, pero el valor posicional llega a 99.
  - Separar 2×1 de 2×2 cifras (`area_model` pide 12 × 14; `column_algorithm`, 47 × 6).
  - Sacar `counting_on` del `anyOf` de `facts_to_20` y añadir `inverse_relation` como `soft`; hoy no hay estrategias de resta hasta 20.
  - Incluir compensar («un grupo menos», ×9 = ×10 − ×1) y los cuadrados como anclas en `derive_by_partitioning` o `facts_derived`.
  - Exigir `facts_derived` en `derivable` para `column_algorithm`, o acotar su primera etapa.
  - Decidir si el resto va en `ar.div.grouping`; y que `inverse_of_mult` asegure ver ambos significados de la división.
  - Umbrales más ligeros para `subitize`, `sequence`, `area_model` y `column_algorithm`; más estrictos para los `fact_set` (cobertura por hecho, `transfer`) y la retención de las ideas grandes (7 → 14 días).
  - Terminología («arreglo» → «filas y columnas», «hechos», «acarreo»), edades de `facts_derived` y de los productos de 2 cifras, y representaciones nuevas (`multiplication_chart`, `place_value_chart`, `number_bond`, `area_model`).
  - Qué tema excluido incluir primero (la IA sugiere centenas, estimación y problemas de comparar).
- **A analizar:** llevar la lista corta al profesor y decidir con él qué entra. Sin profesor, el grupo 1 de [DECISIONS_DRAFT_D14.md](DECISIONS_DRAFT_D14.md) ya se aplicó (D14.1–D14.6); el grupo 2 (D14.7–D14.14) se decide con las señales observadas en Belén y Simón.

#### H-25 · Ejercicios de ejemplo con poca evidencia y errores de distractor

- **Estado:** `hecho` (2026-12-20): nueva regla V19 (la sonda de un criterio debe dar evidencia de su dimensión) y campo `followUp` en el ejercicio. 7 ejercicios centrales ganan una segunda pregunta de comprensión y evidencia `e_conc` (`repeated_addition`, `area_model`, `make_ten`, `facts_derived`, `derive_by_doubling`, `derive_by_partitioning`, `column_algorithm`); a otras 10 habilidades se les quita la sonda conceptual hasta que haya un ejercicio adecuado, y a 5 la procedimental; se quitó el distractor `n + 1 → recount` y se separaron las preguntas dobles. Las preguntas nuevas las aprobó la familia (D14.23). Ampliación (2026-12-20): las 10 habilidades que habían perdido la sonda conceptual la recuperan con su propio `followUp` y evidencia `e_conc`; todos los ejercicios tienen ya al menos dos representaciones. Las 5 sondas procedimentales quitadas también vuelven: `parts_of_ten` (la respuesta escrita ya es la pareja de 10; el `followUp` pide verlo en el marco), `sequence` (empieza desde un número dado, parámetro `start`), `skip_count` (un salto más), `numerals` (escribir la cifra) y `subitize` (armar el patrón con fichas).
- **Dónde:** `curriculum/exercises/*.json`, `assessment.criteria[].probeExercises`
- **Qué pasa:**
  - Solo `ex.count.cardinality` y `ex.mul.equal_groups` tienen `distractorErrors`; en el resto el paso 1 de remediación del motor (`ADAPTIVE_LEARNING_ENGINE.md` §10) no tiene a qué responder.
  - La revisión afirma que unos 17 ejercicios solo dan evidencia procedimental aunque la habilidad los cita como sonda conceptual (regla V14 al salir de `draft`). Falta verificarlo.
  - En `ex.count.cardinality`, `n + 1` se mapea a `recount`, que es una conducta y no una respuesta.
  - Varios enunciados hacen dos preguntas a la vez (`count.group_as_unit`, `pv.equivalent_groupings`, `mul.column_algorithm`) o suenan poco naturales («¿Dónde llegas?»).
- **A analizar:** comprobar el recuento de `evidenceMap`, y decidir si se completan antes de implementar los ejercicios o al salir de `draft`.

#### H-26 · Respuestas de concepciones erróneas escritas para un adulto

- **Estado:** `hecho` (2026-12-20: el esquema separa `screenAction` (lo que ofrece la app) de `parentTip` (lo que hace un adulto con material); las cinco concepciones existentes los tienen y `response` queda como resumen).
- **Dónde:** `misconceptions[].response` de `ns.rep.numerals`, `ns.count.one_to_one`, `ar.mul.facts_derived`
- **Qué pasa:** algunas respuestas son consejos para un adulto con material físico («dibujar en arena»), no acciones que la app pueda ofrecer, o son demasiado genéricas («volver a las estrategias»).
- **A analizar:** separar la acción en pantalla de la sugerencia al padre en el esquema del currículo.

#### H-27 · Nodo de centenas antes de `multiples_of_ten`

- **Estado:** `hecho` (nodo `ns.pv.hundreds` y ejercicio `ex.pv.hundreds`, hoy `approved` por D14.24; los errores, la edad y el umbral son propuesta nuestra y se ajustan con observación familiar)
- **Dónde:** `curriculum/skills/` (nodo nuevo), `ar.mul.multiples_of_ten`, `docs/INITIAL_LEARNING_JOURNEY.md`
- **Qué pasa:** decidido en D14.7. El valor posicional llega a 99, pero `multiples_of_ten` usa 400 × 12 y «doce centenas». Belén ya trabaja centenas en el colegio.
- **A analizar:** prerrequisitos (probablemente `equivalent_groupings`), umbral ligero, ejercicio, capa del mapa, grupo al que pertenece y edad orientativa.

#### H-28 · Evaluar `facts_derived` por tabla

- **Estado:** `hecho` (esquema `factSet` y `coverage`, regla V20 y los dos JSON; diseño en `docs/superpowers/specs/2026-12-19-cobertura-por-tabla-design.md`, plan en `docs/superpowers/plans/2026-12-19-cobertura-por-tabla.md`). El cálculo en el motor queda para su hito; H-29 ya permite observar «derivable».
- **Dónde:** `mastery.fluency` de `ar.mul.facts_derived`, esquema `common.schema.json`, motor (`ADAPTIVE_LEARNING_ENGINE.md` §6)
- **Qué pasa:** decidido en D14.11. Hoy 3 aciertos sin ayuda en 2 días cierran todo el conjunto. A Belén le salen ×2, ×3, ×4, ×5 y ×9 y le cuestan ×6, ×7 y ×8, y en bloque esa diferencia no se vería. Lo mismo vale para los otros `fact_set`.
- **A analizar:** cómo declarar la cobertura por tabla en el esquema, cómo la lee el motor y cómo la muestra el panel de padres. Encaja con `tables.js`, que ya registra por operación.

#### H-29 · La pista automática del modo tablas impide observar «derivable»

- **Estado:** `hecho` (botón «Ayuda» y respaldo a los 30 s; `unaided` y `unaidedDays` por hecho; diseño en `docs/superpowers/specs/2026-12-20-pista-a-peticion-design.md`, plan en `docs/superpowers/plans/2026-12-20-pista-a-peticion.md`; decisión D14.16). Quedan pendientes los cambios 2 y 3 de ENGINE §6.
- **Dónde:** `HINT_DELAY_MS` y `enterHintStage` en `app.js`; `classifyOutcome` en `tables.js`; `ADAPTIVE_LEARNING_ENGINE.md` §6
- **Qué pasa:** la pista sale sola a los 5 s y la respuesta pasa a contar como `hint`. Un acierto lento sin ayuda no se registra aparte, así que «sin ayuda» equivale a «en menos de 5 s». Una niña que deriva despacio no puede llegar a «derivable», y la cobertura por tabla (H-28) no sería observable.
- **A analizar:** que la pista salga solo a petición en las actividades que alimentan la regla, y registrar por separado los aciertos lentos sin ayuda (cambios 1 a 3 de ENGINE §6). Hay que cuidar el equilibrio con el modo tablas actual, que usa la pista como ayuda visual.

### Salidos de la revisión del PR 7 (2026-12-20)

#### H-30 · Sin forma de recuperar el almacén de perfiles dañado desde la interfaz

- **Estado:** `descartado` (2026-12-24): la copia dañada casi nunca se podría restaurar (no es un JSON válido o no tiene perfiles) y el caso no se ha dado, tampoco el de no poder escribir. La pérdida probable es que el navegador borre los datos; eso lo trata H-61.
- **Dónde:** `ms_profiles_corrupt` (y las claves `ms_profiles_corrupt_<marca>`) en `app.js`, arranque; zona de padres
- **Qué pasa:** cuando `ms_profiles` no se puede leer, la app guarda el texto original aparte y arranca con un almacén nuevo (H-21). Pero nada en la interfaz permite ver, descargar ni restaurar esa copia: hoy solo se recupera abriendo el almacén del navegador a mano. Si la copia aparte no se puede escribir, el original se deja intacto y la app no guarda nada en esa sesión, sin avisar.
- **A analizar:** una sección en la zona de padres que avise de que hay una copia dañada y permita descargarla (como la copia de seguridad de H-10), e intentar repararla antes de descartarla. Decidir también qué decir cuando el almacén no se puede escribir. No se ha dado en la práctica; se registra para decidir si vale la pena.

#### H-61 · La tablet puede borrar el progreso sin que nadie lo note

- **Estado:** `hecho` (2026-12-24: la zona de padres pide almacenamiento persistente y muestra la fecha de la última copia; diseño en `docs/superpowers/specs/2026-12-24-conservar-los-datos-design.md`). Falta ver en la Fire qué dice la línea de protección.
- **Dónde:** arranque y zona de padres en `app.js`
- **Qué pasa:** la app no pide almacenamiento persistente y no dice cuándo se guardó la última copia de seguridad.

### Salidos de la conversación del 2026-12-20

#### H-31 · Mascotas que reaccionan y que cada niño elige

- **Estado:** `hecho` (21 animales de page-mascot (8 al principio, ampliados a todos los animales de la lista del autor) con cara neutra y reacciones, elegibles por perfil desde el inicio de tablas y desde el menú clásico, y tocables; `settings.mascot`, `mascots.js`, `mascots/*.webp`, `tools/build-mascots.sh`; diseño en `docs/superpowers/specs/2026-12-20-mascotas-que-reaccionan-design.md`, plan en `docs/superpowers/plans/2026-12-20-mascotas-que-reaccionan.md`).
- **Dónde:** `mascotSay`, `showReaction`, `applyMascot`, `pokeMascot` y `renderMascotPicker` en `app.js`; `#mascot` y `#home-mascot` en `index.html`; `mascots.js`
- **Qué pasaba:** la única mascota que hablaba era el loro 🦜 (emoji) y no cambiaba de cara. A Belén y a Simón les gustan los personajes y miran con atención lo que hacen.
- **Por observar con Belén y Simón** (`docs/OBSERVATION_SHEET.md`): que `sleepy` al agotarse el tiempo no se lea como «te dormiste» y que las caras de fallo (`surprised`, `bashful`) sean suaves; si piden más personajes.
- **Límites conocidos:** el arte procede de page-mascot (MIT) y no se ha verificado su procedencia más allá de esa licencia (aviso en `mascots/LICENSE`); la casilla `special` es guiño o estrellas según el personaje.

#### H-32 · Las mascotas no miran al cursor en un PC

- **Estado:** `hecho` (la cabeza sigue al cursor en 8 direcciones solo con ratón; hojas `mascots/<id>-look.webp` fuera del precaché; `directionFor`, `lookPosition`, `lookUrl` en `mascots.js` y `paintMascot`/`aimMascots` en `app.js`; diseño en `docs/superpowers/specs/2026-12-20-mascotas-miran-al-cursor-design.md`).
- **Dónde:** `mascots.js`, `paintMascot`, `aimMascots`, `ensureLook` en `app.js`, `tools/build-mascots.sh`
- **Qué pasaba:** en escritorio la mascota estaba quieta; page-mascot trae una hoja de 9 direcciones que se había descartado para tablets.
- **Límites conocidos:** sin conexión, la hoja de direcciones solo está disponible si ya se usó con conexión (el service worker la guarda al primer uso); mientras no llega, la mascota mira al frente.

### Limitaciones de diseño heredadas

#### H-10 · El progreso vive solo en un dispositivo y navegador

- **Estado:** `hecho` (2026-12-20: la zona de padres guarda y carga una copia JSON de todos los perfiles; `buildBackup`/`parseBackup` puros y probados; sin servidor ni sincronización, coherente con «sin rastreo»).
- **Dónde:** `localStorage` (`ms_lang`, `ms_settings`, `ms_progress`)
- **Qué pasa:** no hay copia ni sincronización. Borrar datos del navegador, cambiar de tablet o usar modo privado pierde monedas, tesoros e historial.
- **Ideas (sin decidir):** exportar/importar el progreso como archivo JSON. Una sincronización en la nube chocaría con "sin servidor ni rastreo".
- **A analizar:** importancia según cuánto se acumule (H-04 y H-05 harían que perder datos duela más).

#### H-11 · Un error castiga mucho (retroceso de 3 estaciones, sin reintento)

- **Estado:** `hecho` (`2c1a3e9`: en el modo tablas un fallo no retrocede, da más ayuda y pide escribir la respuesta; `08cd768`: retroceso opcional por perfil; `a41e254`: los otros juegos respetan ese ajuste).
- **Dónde:** `onWrong`, `goBackOnMiss(3)`, `showSolution` (`app.js:1823–1900`)
- **Qué pasa:** un error muestra la solución, retrocede 3 estaciones y luego avanza 1, así que el neto es −2 y esa estación se repite. Con el cronómetro, un tiempo agotado hace lo mismo.
- **A analizar:** si frustra a la niña. Es una decisión de diseño del original; podría ser configurable. Tampoco se pide que repita la respuesta correcta, y escribirla o repetirla ayuda a fijarla.

#### H-12 · Los ajustes y el nivel adaptativo no distinguen entre niñas/niños

- **Estado:** `hecho` (`2e6f1e8`: modelo de perfiles y migración; `856274e`: pantalla "¿Quién juega?" y un perfil por niño).
- **Dónde:** `state.progress` es único por navegador
- **Qué pasa:** si más de una persona usa el mismo dispositivo, comparten nivel, monedas y logros.
- **A analizar:** solo importa si hay más de un usuario.

### Restos de la Tarea 4 (tema nocturno provisional) para la Fase 2

- **Estado:** `hecho` en parte (`9efcfde`, `b875596`; 2026-12-21: fuera el decorado diurno, botones y tarjetas con tokens, sin `--c-*` ni colores fijos en `styles.css`. Queda el camino punteado de día, claro sobre mar claro, que es de la pantalla de juego. Aceptado al aprobar el diseño de la Fase 2; anotado al aplicar los tokens, 2026-12-20).
- **Qué queda feo en `night`:** el sol, las nubes y las colinas verdes del fondo siguen siendo de día; el camino del mapa (puntos blancos tenues) se pierde sobre la tarjeta crema en día y sobre azul oscuro en noche; los botones naranja y violeta degradados conservan los colores antiguos (`--c-primary`, `--c-secondary`) en vez de `--primary`/`--accent`; el texto naranja del resumen y los enlaces secundarios usan `--ink` provisionalmente; varias tarjetas conservan colores fijos (`#fff`, `rgba(...)`) que no salen de los tokens.
- **Para la Fase 2:** retirar el decorado diurno por tema, recolorear botones y tarjetas con tokens y unificar `--c-*` con `--*`.

### Salidos de la Tarea 5 (mapa a pantalla completa, 2026-12-20)

#### H-33 · Los temas del mapa de la tienda ya no encajan con el mapa nuevo

- **Estado:** `hecho` (`22e47c7`; 2026-12-21: los cuatro temas son variantes de los tokens del mapa (`--sea`, `--land`, `--island-*`, `--path`, `--path-done`, `--station*`) de día y de noche en `theme.css`, con mar liso (galaxia añade estrellas); el pin lleva un borde `--marker-edge`, oscuro de día, porque el amarillo sobre el mar claro no llegaba a 3:1; prueba de contraste por tema y tema de la app: números 4,5:1, número actual 4,5:1, marca de hecho, estela y marcador 3:1 sobre el mar. El camino punteado de día sigue claro sobre mar claro, como en el tema base: ver "Restos de la Tarea 4"). La parte de los compañeros **se resolvió el 2026-12-21**: el usuario decidió quitarlos de la tienda (sección, tarjetas, `SHOP_BUDDIES` y su CSS). `progress.buddies` y `progress.buddy` se siguen guardando sin usarse, para que las copias de seguridad antiguas carguen igual. Las monedas ya gastadas en compañeros no se devuelven.
- **Dónde:** `applyMapTheme` en `app.js`, `.map--ocean`/`--forest`/`--sunset`/`--galaxy` en `theme.css`
- **Qué pasa:** los temas del mapa comprados solo cambian el color del mar detrás del mapa nuevo y pueden chocar con las islas del tema día o noche (por ejemplo, galaxia de día).
- **A analizar:** rehacer los temas del mapa como variantes de los tokens (`--sea`, `--land`…) de cada tema.

### Salidos de la Tarea 10 (errores concretos, 2026-12-20)

#### H-34 · "Todavía no hay jugadores" visible con perfiles: no reproducido

- **Estado:** `descartado` (no reproducido: `#who-empty` se oculta con `hidden` en `renderProfileGrid` y la prueba de navegador lo confirma con perfiles y sin ellos; se queda como prueba de fijación).
- **Dónde:** `renderProfileGrid` en `app.js`, `tests/browser.test.js` (bloque de accesibilidad).

### Salidos del cierre de la Fase 1 (2026-12-20)

Todos `por-analizar`: anotados al revisar la fase, no son trabajo aprobado. H-33 (compañeros de la tienda) ya está arriba.

#### H-35 · El aviso "Bono diario" tapa el cofre en vertical

- **Estado:** `hecho` (`1a9d3a8`; 2026-12-21: el aviso cuelga bajo la barra y la etiqueta de tiempo de la pantalla de juego, sobre el mapa; prueba de geometría a 800x1280 y 1280x800 contra la estación del cofre).
- **Dónde:** `grantDailyBonus`, `showToast`; visible en `docs/screenshots/fase-1/despues-*-port.png`
- **Qué pasa:** en vertical el aviso cae justo sobre el cofre del final del camino.
- **A analizar:** moverlo a otra altura o dejarlo bajo la barra superior.

#### H-36 · El mapa queda bajo en vertical y en teléfono

- **Estado:** `hecho` (`ca125b1`, `0c54ebe`, `75e442a`; 2026-12-21: en vertical el mapa empieza bajo el borde medido de la barra (`--bar-h` lo escribe un `ResizeObserver`) y el panel mide `62dvh − 110px` con un mínimo por modo de respuesta; con botones el mapa ocupa el 41 % (38 % con cronómetro) a 600×960 y 768×1024, y al teclear el 31 % (28 % con cronómetro), porque el teclado de teclas de 48 px y "Comprobar" no caben en menos; antes era el 24 %. La etiqueta "¡Relámpago!" pasa a la fila del tiempo, que se reserva en toda ronda con cronómetro para que el mapa no se mueva entre tareas; en teléfono la barra ya no tapa estaciones, marcador ni cofre. Pruebas de proporción, de barra contra estaciones y marcador, y de teclas contra "Comprobar" a 600×960, 768×1024 y 390×844).
- **Dónde:** `game.css`, `buildMap`
- **Qué pasa:** en vertical a 600×960 y 768×1024 el mapa mide solo unos 220-240 px de alto; en teléfono (390×844) la fila del tiempo se superpone al mapa.
- **A analizar:** reparto de altura entre mapa y panel, y un diseño propio para teléfono (hoy el objetivo son tablets de 10").

#### H-37 · El "+1" de moneda flota sobre el mapa en horizontal

- **Estado:** `hecho` (`1a9d3a8`, `75e442a` para movimiento reducido; 2026-12-21: el `+n` nace en el centro del contador de monedas de la barra y se aleja hacia abajo; prueba de geometría en ambas orientaciones).
- **Dónde:** `floatCoins`
- **Qué pasa:** el efecto de moneda sale sobre el mapa, lejos del contador de monedas.
- **A analizar:** anclarlo al contador de la barra superior.

#### H-38 · El aviso de tiempo (`#time-warning`) solo es para lectores de pantalla

- **Estado:** `hecho` (`ac388e4`, `75e442a`: se oculta con la barra y se borra al comprar tiempo; 2026-12-21: el aviso se dibuja (icono y texto bajo la barra) cuando se anuncia, la barra se pone roja en el mismo umbral `timeWarningAt` = min(5, ceil(presupuesto/2)), una vez por tarea y sin repetirse tras pausar; pruebas de reinicio por tarea, texto visible y `scaleX`).
- **Dónde:** `#time-warning`, `#time-bar` en `index.html`, `game.css`
- **Qué pasa:** a los 5 s se anuncia el aviso pero no hay señal visible en ese momento (la barra se pone roja en otro instante). Con un presupuesto de 5 s o menos nunca avisa.
- **A analizar:** una señal visible (icono, pulso o texto) al mismo tiempo, y qué hacer con presupuestos cortos.

#### H-39 · El potenciador de tiempo no avisa en una ronda sin cronómetro

- **Estado:** `hecho` (`1a9d3a8`; 2026-12-21: `addBlitzTime` muestra `time_only_timed` en una ronda sin cronómetro y no gasta existencias).
- **Dónde:** `usePowerup`, `addBlitzTime`
- **Qué pasa:** si hay existencias y se toca el potenciador de tiempo en una ronda sin cronómetro, no pasa nada y no sale ningún aviso (ya ocurría antes de la Fase 1).
- **A analizar:** mostrar el aviso `time_only_timed` también en ese caso.

#### H-40 · Al cerrar la presentación de una tabla no se devuelve el foco si se abrió desde "Empezar"

- **Estado:** `hecho` (`9bea7c8`; 2026-12-21: al cerrar la presentación abierta desde `start-tables` el foco va a la pregunta (`#game-question`, `tabindex=-1`); prueba en el flujo de presentación).
- **Dónde:** `showTableIntro`, `hideTableIntro`
- **Qué pasa:** el foco no vuelve al botón de origen cuando la presentación se abre desde `start-tables`.

#### H-41 · Los diálogos `aria-modal` no atrapan el foco

- **Estado:** `hecho` (`9bea7c8`, `75e442a` para las teclas; 2026-12-21: `syncModalInert` pone `inert` en `#app` mientras hay puerta parental, presentación, pausa o tienda abiertas y un Tab que da la vuelta dentro del diálogo; pruebas de Tab y de que no queda inerte al cerrar).
- **Dónde:** puerta parental, presentación de tabla y demás diálogos de `index.html`
- **Qué pasa:** con teclado o lector de pantalla se puede llegar al contenido de fondo; no hay trampa de foco ni `inert` en el resto.
- **A analizar:** `inert` sobre lo que queda detrás o `<dialog>` con `showModal()`.

#### H-42 · El temporizador de las chispas no se cancela

- **Estado:** `hecho` (`9bea7c8`; 2026-12-21: las chispas y sus temporizadores se guardan y `clearSparks` los retira al salir de la ronda o cambiar de pantalla; prueba de salida a media ráfaga).
- **Dónde:** `spark` en `app.js`
- **Qué pasa:** el `setTimeout` que retira las chispas no se guarda, así que no se cancela al salir de la ronda (inocuo, pero ensucia el DOM si se sale rápido).

#### H-43 · Prueba inestable: "a bad file is refused"

- **Estado:** `hecho` (`9bea7c8`; 2026-12-21: la carrera era de la prueba: tras exportar quedaba el texto de copia guardada y la espera `!== ""` pasaba antes de leer el archivo malo; ahora la prueba espera el mensaje propio y `importBackup` borra el estado anterior al empezar).
- **Dónde:** `tests/browser.test.js` (alrededor de la línea 1784)
- **Qué pasa:** falló una vez durante la Fase 1 y no se reprodujo; se sospecha una carrera de la prueba. Algo parecido se vio con la prueba del mapa vertical tras `setViewportSize` (la media query cambia después de resolverse la llamada).

#### H-44 · Restos menores de la Fase 1

- **Estado:** `hecho` (`1e2a811`, `0c54ebe`; 2026-12-21: la estela llega al mismo hito que el pin (`journeyStopFor`); al girar, el mapa se redibuja en el progreso actual sin transición; pruebas de una sola estación con las funciones puras (ninguna ronda sembrada tiene una estación: el mínimo es 10); la punta del primer potenciador ya no tapa respuestas: si no cabe sobre la bandeja, flota sobre el mapa justo encima del panel, lejos de la mascota (en vertical puede tapar un momento una estación del mapa); con el editor de padres abierto, un cambio del sistema mantiene el tema del perfil editado; la auditoría de títulos también los lee en el momento en que se muestra cada pantalla o diálogo. El reinicio del aviso de tiempo y el `scaleX` se cubrieron en H-38).
- **Qué hay:** `applyTheme()` sin vista previa vuelve a `auto` si salta el evento de `matchMedia` con el editor de padres abierto en un perfil de tema fijo; el camino se redibuja desde cero al girar; la estela usa `index/(total-1)` y el pin la estación redondeada (decidir cuál manda); falta una prueba con una sola estación; faltan pruebas del reinicio del aviso de tiempo por tarea y la del `scaleX` es débil; la punta del primer potenciador (`#powerup-tip`) tapa la parte baja de las respuestas aunque no capta toques; la auditoría de títulos es solo una instantánea.

#### H-45 · Rendimiento: animaciones simultáneas por encima de lo previsto

- **Estado:** `aceptado` (avance en `9bea7c8`, 2026-12-21: ráfaga de 5 chispas en vez de 8, animaciones infinitas solo en lo visible (anillo y marcador de la estación actual en la pantalla de juego); el pico medido con `tools/perf-check.js` a CPU ×4 baja de 15 a 12 animaciones simultáneas, sin tareas largas >100 ms. El objetivo de la Fase 1 era 3 y no se cumple; tampoco se ha comprobado en una Fire real).
- **Analizado (2026-12-24):** con CPU ×4 a 1280×800 no hubo tareas de más de 50 ms ni cuadros de más de 25 ms tras un acierto, con y sin efectos. Contar animaciones no predice trabas, así que no se quitan efectos. Se hizo: el anillo y el vaivén se pausan con un diálogo abierto, y `tools/perf-check.js` falla por cuadros lentos y tareas largas, no por número de animaciones.
- **Falta:** probar en una Fire real una ronda clásica con tiempo y una de tablas. Si va fluida, pasa a `hecho`; si se traba, medir en la tablet antes de quitar nada (primeras candidatas: la estela y las dos animaciones infinitas del SVG).
- **Dónde:** `tools/perf-check.js`; `.spark`, `map-marker-bob`, `map-station-ring`
- **Qué pasa:** con CPU ×4 a 1280×800 y 10 s de ronda no hay tareas largas por encima de 100 ms (la peor ronda los 53 ms), pero llegaban a correr hasta 18 animaciones CSS a la vez (15 tras ocultar el cielo en la pantalla de juego): 8 chispas, el pulso del marcador, el anillo de estación, la estela del camino, el pop de la respuesta y de la mascota y la moneda flotante. Supera el objetivo de 3 de la Fase 1.
- **A analizar:** limitar las chispas, y ver si en una Fire real se nota.

### Salidos del bloque B de pendientes (2026-12-21)

#### H-46 · Al teclear, el mapa vertical sigue por debajo del 38 %

- **Estado:** `hecho` (2026-12-24, rama `fix/detalles-backlog`: en vertical «Comprobar» va junto al teclado y el panel baja unos 64 px; con cuatro operaciones tecleando, el mapa queda en al menos 34 % a 600×960 y 38 % a 768×1024).
- **Dónde:** `game.css` (`--sheet-min` por `data-entry` y `data-kind`), `.sheet`, `.mascot-bubble`
- **Qué pasa:** tras H-36, con botones el mapa ocupa el 41 % en vertical (38 % con cronómetro), pero al teclear (ronda clásica con teclado y todas las de tablas, el modo principal) solo el 31 % a 600×960 y 768×1024 (28 % con cronómetro; en teléfono, 25 %): cuatro filas de teclas de 48 px, "Comprobar", la fila de aviso y el hueco de la pista no caben en menos. La parte de la barra de tiempo (unos 40 px con la etiqueta "¡Relámpago!" a 390 y 600 px) se resolvió en `75e442a`: en vertical estrecho la etiqueta es solo el rayo y la fila del tiempo ocupa todo el ancho (la barra mide unos 240 px a 390 y 420 a 600, en una fila propia de la barra superior).
- **A analizar:** poner la mascota junto a la pregunta (como a 1024×600) ganaría 40-60 px, pero la burbuja nunca se vacía y en vertical quedaría sobre la pregunta; habría que vaciarla o moverla. Otras opciones: teclado de 4 columnas o "Comprobar" junto al teclado.

#### H-47 · Pausar en la pista tras agotar el tiempo salta a la respuesta

- **Estado:** `hecho` (`75e442a`, 2026-12-21: `restartTimer(true)` no arranca nada si `pausedRemaining` es 0; prueba de reanudar en la pista tras agotar el tiempo).
- **Dónde:** `restartTimer`, `wireVisibilityPause`, acción `pause`/`resume`
- **Qué pasaba:** en el modo tablas con cronómetro, al agotarse el tiempo se muestra la pista con `activeTask.timed` aún verdadero; al pausar (con facilidad, porque `wireVisibilityPause` pausa al ocultar la página) y reanudar, `pausedRemaining` era 0 y se arrancaba un temporizador de 0 s que llamaba a `onTimeout` y pasaba a la respuesta. Probablemente ya ocurría en `main`.

#### H-48 · El camino avanza por hitos, no con cada respuesta

- **Estado:** `hecho` (`1292d35`, 2026-12-21; decisión del usuario: opción B, avance continuo con como máximo 10 paradas dibujadas).
- **Dónde:** `journeyFraction`, `moveWalker` y `buildMap` (`app.js`), `.map-marker` en `game.css`
- **Qué pasaba:** desde H-44 la estela llegaba al mismo hito que el pin, así que el camino avanzaba por hitos: con 25 estaciones solo había 10 paradas y la mayoría de las respuestas correctas no lo hacían crecer.
- **Qué se hizo:** el pin y la punta de la estela avanzan con cada respuesta correcta a la fracción `índice/(total-1)` del largo del camino (`journeyFraction`, `getPointAtLength`), siempre en el mismo punto. Las paradas (10 como máximo) son referencias: se encienden al pasar la fracción y la última es el cofre, que se alcanza en la última estación. Con 10 estaciones o menos cada estación es una parada y el aspecto es el de antes. Al girar la pantalla se redibuja en la fracción actual sin repetir la animación; el pin ahora cuelga de la punta de la estela en vez de posarse sobre la parada. Sin animaciones nuevas (la misma transición de 0,6 s para pin y estela).

#### H-49 · Una pausa en el instante del tiempo agotado puede saltarse el aviso de tiempo

- **Estado:** `hecho` (2026-12-24: la pausa con el cronómetro vivo guarda al menos un tic, así el agotamiento se dispara al reanudar; con prueba de navegador).
- **Dónde:** guarda de `restartTimer` y el manejador de pausa en `app.js`
- **Qué pasa:** el reloj marca cada 100 ms. Si la pausa llega después del límite pero antes del siguiente marcado, `pausedRemaining` queda en 0 con `timerId` vivo; al reanudar, la guarda de H-47 sale sin lanzar `onTimeout` y la tarea sigue sin barra. Ventana de 100 ms; la niña aún puede responder.
- **A analizar:** al pausar, si el tiempo restante es 0 o menos, anotar que el agotamiento está pendiente y dispararlo al reanudar.

#### H-50 · El aviso de tiempo cuelga bajo toda la barra en teléfono y el toast lo esquiva

- **Estado:** `descartado` (2026-12-24): es cosmético. El aviso de tiempo y el del bono casi nunca coinciden (el bono sale al empezar la ronda y el aviso al final de una tarea), y subir la píldora en vertical estrecho la sacaba de la pantalla o tapaba los contadores.
- **Dónde:** `showToast` y `#time-warning` en `app.js` y `game.css` (vertical de 700 px o menos)
- **Qué pasa:** en vertical estrecho la píldora cuelga bajo toda la barra (hasta unos 40 px) y el toast se coloca debajo de ella, tapando más mapa a 390 px.
- **A analizar:** si merece otra posición para el toast en teléfono.

#### H-51 · El marcador tapa en parte la parada donde cae

- **Estado:** `hecho` (2026-12-24, rama `fix/detalles-backlog`: el pin queda un radio de parada sobre la punta de la estela y el número se lee).
- **Dónde:** `moveWalker` y el pin en `buildMap` (`app.js`), estilos del pin en `game.css`
- **Qué pasa:** desde que el marcador cuelga exactamente de la punta de la estela, al caer sobre una parada tapa en parte su número. Se ve en las capturas de la rama `feat/camino-continuo`.
- **A analizar:** subir el marcador un poco sobre el trazo, o dibujar los números de las paradas por encima.

#### H-52 · Marcador y estela pueden diferir un instante tras un retroceso en un tramo curvo

- **Estado:** `hecho` (2026-12-24, rama `fix/detalles-backlog`: el marcador se anima por puntos del trazo, con la duración de la estela).
- **Dónde:** `moveWalker` en `app.js`
- **Qué pasa:** el marcador se mueve en línea recta durante 0,6 s mientras la estela sigue la curva. Tras un retroceso de 3 pasos en un tramo curvo pueden diferir a mitad de la animación; asentados coinciden a menos de 1 px (lo comprueban las pruebas).
- **A analizar:** si merece mover el marcador siguiendo el trazo (por ejemplo, interpolando la fracción en pasos) o basta con la animación corta.

---

## Backlog

_(vacío: ningún hallazgo ha sido analizado y aceptado todavía)_

Formato sugerido al aceptar un hallazgo:

```
### B-01 · Título
- Origen: H-0X
- Decisión: qué se va a hacer y qué no
- Criterio de terminado: cómo se sabe que está hecho
- Prioridad:
- Estado: aceptado
```

#### H-53 · En pantallas estrechas la bandeja de potenciadores tapa «Siguiente»

- **Estado:** `hecho` (2026-12-22, corregido con H-59 en el PR #21; visto al probar la piel de la Fase 2, 2026-12-21).
- **Dónde:** `.powerups-dock` y `.choice--continue` en la ronda clásica (`game.css`).
- **Qué pasa:** a 390×844 y 600×960, tras un fallo el botón «Siguiente» queda debajo de la bandeja y no se puede tocar. La ronda sigue tocando la explicación, que también avanza.

#### H-54 · Restos menores de los inicios con mapa y panel

- **Estado:** `hecho` (2026-12-24, rama `fix/detalles-backlog`: los inicios caben sin desplazarse en los tamaños citados, islas de 64 px en teléfono horizontal, grupo de islas con nombre, comentario en su sitio y `home.css` en la prueba sin conexión).
- **Dónde:** `home.css`, `index.html`, `logic.js`, `tests/offline.test.js`.
- **Qué pasa:**
  - Inicio clásico en vertical estrecho (601×880, 481×850) con un nombre largo: la pantalla se desplaza entre 4 y 181 px, porque las filas de islas no dependen del alto.
  - Inicio de tablas justo por encima de 720 px de alto (1280×721): sobran hasta 8 px.
  - Teléfono pequeño en horizontal (667×375, 740×360): las islas de las tablas quedan por debajo de 64 px de ancho.
  - El grupo de islas de modos no tiene `role="group"` ni nombre.
  - El comentario de `resolveTheme` quedó encima de `nextTheme`.
  - La prueba sin conexión no nombra `home.css`.

#### H-55 · En modo tablas las monedas pueden quedarse sin uso

- **Estado:** `por-analizar` (2026-12-22; revisar después de unos días de uso; no es trabajo aprobado).
- **Dónde:** tienda de tablas (`SHOP_COSMETICS`).
- **Qué pasa:** al quitar los accesorios quedan 4 temas de mapa y 2 melodías (490 monedas, unas 30 a 40 rondas). Después las monedas solo se acumulan.
- **A analizar:** si los niños las echan de menos; si conviene algo nuevo que comprar y que se vea en el inicio, o quitar monedas y tienda del modo tablas.

#### H-56 · Premio visible por dominar una tabla

- **Estado:** `por-analizar` (idea del consejo sobre accesorios, 2026-12-22; no es trabajo aprobado).
- **Dónde:** `renderHomeCharacters`, `characters.js`.
- **Qué pasa:** se podría dar, sin venderlo, un adorno (por ejemplo una corona) al personaje de cada tabla dominada.
- **A analizar:** si aporta algo sobre el llenado del personaje; la primera corona tardaría días.

#### H-57 · Restos menores de la mascota como única identidad

- **Estado:** `hecho` (2026-12-24, rama `fix/detalles-backlog`: el título del selector dice de quién es la mascota; `CHANGELOG.md` al día; una devolución negativa se ignora; el aviso de devolución no pasa a la ronda; comentarios y campos `face.*` limpiados).
- **Dónde:** `tellRefund`, `showToast`, «Elige tu mascota», `CHANGELOG.md`, comentarios.
- **Qué pasa:**
  - «Elige tu mascota» no dice de quién es: si un niño toca el nombre de su hermano, puede elegirle la mascota.
  - `CHANGELOG.md` (sin publicar) sigue listando accesorios y no menciona la devolución ni el fin del avatar.
  - Un `refundCoins` negativo (datos dañados) se anunciaría tal cual.
  - El aviso de la devolución dura 7 s; si se empieza una ronda enseguida, queda donde estaba en el inicio, sobre el juego.
  - Comentarios desplazados o viejos en `app.js`, `styles.css` y `characters.js`, y campos `face.*` sin uso.

#### H-58 · Restos menores de las pantallas a toda la ventana

- **Estado:** `hecho` (2026-12-24, rama `fix/detalles-backlog`: en tabletas verticales tesoros y mascotas llenan el mar; el cerrar de la tienda no se va; nombres enteros y descripción para lector de pantalla en el selector; tres cifras sin hueco; sombra en las medallas con desplazamiento; cofre más pequeño en pantallas bajas).
- **Qué pasa:** en vertical, tesoros y mascotas dejan mucho mar libre arriba y abajo de la colección, con el panel pegado al borde inferior. En la tienda clásica, que se desplaza, el botón de cerrar se va con el desplazamiento (tocar fuera sigue cerrando).
- **Ideas (sin decidir):** casillas más altas en vertical; cerrar fijo en la cabecera de la tienda.
- **De la revisión final:** en un teléfono (390 px) las islas de cálculo parten «Subtraction» y «Multiplication»; en el fin de ronda de tablas, las tres cifras dejan un hueco en la rejilla 2×2; con todas las medallas, las últimas quedan en una caja que se desplaza sin aviso; los botones de cálculo perdieron su descripción para lectores de pantalla (`.mode-desc` oculto); a 1024×600, abierto el cofre, el repaso queda casi todo bajo el borde del mapa.

#### H-59 · Los potenciadores tapaban «Siguiente» en pantallas pequeñas

- **Estado:** `hecho` (2026-12-22: tras un fallo, en vertical y con poca altura, la barra de potenciadores se oculta hasta la siguiente pregunta; pasaba a 600×960, 768×1024 y 390×844, solo en rondas de opciones).
- **Qué pasa:** en una ronda clásica de opciones a 600×960, tras fallar, la barra de potenciadores queda sobre el botón «Siguiente» y el toque le llega a la barra. La niña podría quedarse atascada en esa pantalla.

#### H-60 · La prueba de la barra de tiempo falló una vez

- **Estado:** `hecho` (2026-12-24: la prueba exigía más de 6 s y 1 × 1 tiene justo 6; ahora compara con el presupuesto. No se guardó la salida del fallo original, así que se asume que fue esto).
- **Qué pasa:** «time bar is a labelled progressbar» falló en una corrida de `npm run test:browser` y pasó en las siguientes sin cambiar esa parte. No se investigó la causa; parece depender del reloj.

#### H-62 · Detalles menores de la multiplicación en columnas

- **Estado:** `hecho` (2026-12-24, rama `fix/detalles-backlog`: los cinco puntos).
- **Qué pasa:**
  - Tocar la mascota de la pantalla de columnas no hace nada (falta `col-mascot` en la lista de `pokeMascot`).
  - Tras corregir las decenas, un primer fallo en la última casilla puede contar como segundo en esa columna.
  - Al cambiar de idioma después de una ronda, el `aria-label` de borrar del juego queda en el idioma anterior (`renderNumpadLabels` toma el primer `[data-key="del"]`).
  - «Cómo jugar» no menciona Columnas.
  - «Más lo que llevas» también sale cuando no se lleva nada.


## Descartados

_(ninguno)_
