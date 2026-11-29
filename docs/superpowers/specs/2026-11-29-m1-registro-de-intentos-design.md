# M1: registro de intentos en el modo tablas — diseño

**Estado:** BORRADOR, pendiente de aprobación.
**Origen:** hito M1 de `docs/IMPLEMENTATION_ROADMAP.md`; cambio C1 y C2 de `docs/ADAPTIVE_LEARNING_ENGINE.md` §13.
**Tamaño:** cambio pequeño (un campo nuevo, un parámetro opcional, pruebas).

## Intención

Hoy el modo tablas no guarda un error: una respuesta incorrecta solo salta a la pista y borra lo escrito. Además, `hint` y `answer` mezclan «se equivocó» con «pasó el tiempo». La regla D del motor (D7) necesita separar ambas cosas y ver el orden de los últimos intentos. **M1 solo registra**: no cambia nada de lo que vive Belén (decisión del usuario, 2026-11-29).

## Metas

- Cada hecho guarda sus últimos 5 intentos, con cuántos errores hubo antes de acertar y qué escribió.
- Los perfiles guardados antes de M1 cargan igual, sin errores y sin perder nada.
- Los datos quedan listos para que M4 calcule `derivable` y `recalled` sin migrar nada.

## No metas / anti-metas

- No cambiar `state`, `fast`, `fastDays`, `avgMs`, repasos, `classifyOutcome`, pistas, cronómetro, orden de ronda, textos ni sonidos.
- No mostrar nada nuevo en pantalla, ni en la zona de padres.
- No calcular niveles ni recomendar nada (eso es M4).
- Anti-meta: que registrar más datos haga la app más lenta o rompa un perfil existente.

## Enfoque elegido (A)

Se consideraron tres: **A** los últimos 5 intentos dentro de cada hecho; **B** un registro global de eventos acotado; **C** solo contadores. Se elige A porque permite la regla «3 de los últimos 5 después del último fallo» sin adelantar decisiones de M4. C pierde el orden; B queda para si hace falta historia larga.

## Diseño

**Forma de cada intento** (en `tables.facts[key].recent`, máximo 5, el más reciente al final):

| Campo     | Tipo                    | Significado                                                                                      |
| --------- | ----------------------- | ------------------------------------------------------------------------------------------------ |
| `day`     | `YYYY-MM-DD`            | Fecha local del intento.                                                                         |
| `mode`    | `"type"`                | Cómo respondió. Hoy siempre se escribe; el campo deja sitio a otros modos.                       |
| `outcome` | `fast│slow│hint│answer` | El resultado actual, sin cambios.                                                                |
| `wrong`   | entero ≥ 0 (máx. 9)     | Respuestas incorrectas antes de acertar. Distingue error real de «pasó el tiempo» (`wrong` = 0). |
| `typed`   | entero ≥ 0 o `null`     | La última respuesta incorrecta; `null` si no hubo.                                               |
| `ms`      | entero ≥ 0              | Tiempo hasta acertar, como se mide hoy.                                                          |

**Dónde se captura.**

- `app.js`, `submitTablesAnswer`: al empezar cada estación se pone a cero `run.wrong = 0` y `run.typed = null` (junto a `run.taskStart`). En la rama de respuesta incorrecta se incrementa `run.wrong` y se guarda el valor escrito. **Nada más cambia en esa rama.** Al acertar, se pasa `{ wrong, typed }` a `recordTablesAnswer`.
- `tables.js`, `recordTablesAnswer(tables, item, outcome, elapsedMs, today, detail)`: parámetro nuevo **opcional** al final. Se añade el intento a `fact.recent` y se recorta a 5. Sin `detail`, `wrong` = 0 y `typed` = `null`; las llamadas actuales y sus pruebas siguen valiendo.
- `defaultFact` incluye `recent: []`. `normalizeFact` repara: debe ser lista, descarta entradas inválidas (día no válido, resultado desconocido, números negativos), limita `wrong` a 9, conserva solo las 5 últimas.

**Qué cuenta como intento.** Cada estación terminada, incluidos los reintentos y las preguntas de sondeo, igual que ya se llama a `recordTablesAnswer`. Una estación que no se termina (el niño sale de la partida) no se registra, como hoy.

**Tamaño.** 55 hechos × 5 × ~70 bytes ≈ 20 KB en el peor caso, dentro del presupuesto de `localStorage` compartido por los perfiles.

## Compatibilidad

- `ms_profiles` no cambia de clave ni de versión: el campo es aditivo y se repara al cargar.
- Un perfil sin `recent` carga con `[]`. Un perfil con datos corruptos se repara sin tocar el resto del hecho.
- `Tables.characterFill`, `buildTablesRound` y el álbum de padres no leen `recent`.
- Al cambiar `tables.js` y `app.js` (archivos cacheados) se sube `CACHE_VERSION` en `service-worker.js`.

## Pruebas

En `tests/tables.test.js`, con las existentes sin cambios:

1. `recordTablesAnswer` sin `detail` deja el estado como antes **y** añade un intento con `wrong` 0.
2. Con `detail`, el intento guarda `wrong` y `typed`; la lista no pasa de 5 y conserva los más recientes.
3. Los campos que ya existían (`state`, `fast`, `fastDays`, `avgMs`, `reviewStep`, `nextReview`) quedan **idénticos** con y sin `detail` (regresión de «no cambiar nada»).
4. `normalizeFact` repara: sin `recent`, con valores inválidos, con más de 5, con `wrong` enorme, con `typed` negativo o de texto.
5. Un perfil de la versión anterior (sin `recent`) pasa por `normalizeTables` y por `normalizeProfile`.
6. Navegador (`test:browser`): una respuesta incorrecta seguida de una correcta deja un intento con `wrong` 1 y el valor escrito, y la pantalla es la misma de siempre.

Antes de commitear: `npm test` y `npm run validate`. Textos: no hay textos nuevos, así que no hay claves de `I18N`.

## Decisiones mías (para que las revise)

- Límite de `wrong` en 9 y de `recent` en 5: valores de partida, no medidos.
- `typed` guarda solo el último error, no todos; basta para ver una confusión recurrente.
- El campo `mode` existe aunque hoy solo valga `"type"`, para no migrar en M5.

## Lo que queda al implementador

Nombres internos y el detalle de la reparación de entradas, siempre que cumpla las pruebas de arriba y no cambie ninguna otra salida de `tables.js`.
