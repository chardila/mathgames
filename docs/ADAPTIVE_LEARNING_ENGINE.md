# Motor de aprendizaje adaptativo (Etapa 5)

> **Estado:** BORRADOR. Es el documento C del encargo. Todo es **determinista y explicable**: sin aprendizaje automático ni IA generativa. Todos los **números son valores de partida, propuesta nuestra**, para ajustar con la observación familiar; los libros no fijan umbrales (REFERENCES §3). Los escenarios de §12 salen de ejecutar un prototipo desechable (no versionado). No se ha modificado ningún código de la aplicación.

## 1. Qué hace el motor y qué no

El motor lee la **evidencia** que dejan las actividades y mantiene, **por niño y por habilidad**, un estado explicable. Con el grafo (Etapa 4) propone qué hacer a continuación y dice por qué.

Principios:

1. **Estima, no etiqueta.** Un estado es una lectura de la evidencia reciente, y se puede recalcular desde ella.
2. **Cinco dimensiones separadas** (CURRICULUM_ARCHITECTURE §4). Nunca se resumen en un solo número.
3. **La velocidad no es dominio.** El tiempo solo puede **subir** un hecho de nivel y nunca cuenta como error (regla D, D7).
4. **Ante la dificultad, cambia el camino, no el volumen.** Más repetición de lo mismo no es una intervención (P13).
5. **El ritmo cambia cuánto y cuándo, no qué cuenta como dominar.** Los dos niños se evalúan con el mismo criterio.
6. **Nada se baja por un solo tropiezo.** Los estados bajan con evidencia repetida y vuelven a subir con ella.
7. **Todo lo recomendado lleva sus razones.** El padre puede verlas.

## 2. Qué se guarda por niño

Un campo nuevo `learner` en cada perfil, junto a `settings`, `progress` y `tables`, que **no cambian**:

```
learner: {
  version: 1,
  pace: "gentle" | "standard" | "fast",
  skills:  { "<skillId>": { state, since, step, nextReview, flags[], inferred, dims: { conceptual: {...}, ... } } },
  events:  [ ...ventana reciente... ],   // formato: curriculum/schema/evidence.schema.json
  calibration: { recallWindowMs, sampleSize }
}
```

**Almacenamiento acotado.** `localStorage` tiene unos 5 MB para todos los perfiles. Propongo conservar **los últimos 25 eventos por habilidad** y **600 en total**; los más antiguos se resumen en contadores por dimensión (días distintos, últimos éxitos). Un evento ocupa unos 150 bytes, así que 600 eventos son unos 90 KB.

**Qué es raíz y qué es derivado.** Los eventos y los contadores son la fuente; el `state` y `flags` se pueden recalcular con `deriveState`. Si cambia una regla, se recalcula sin perder historia.

**Normalización.** Como los otros campos del perfil, `learner` se repara al cargar (`normalizeLearner`): valores por defecto, ids desconocidos descartados, listas recortadas. Un perfil guardado antes de este trabajo carga con `learner` vacío y funciona igual.

## 3. La evidencia

Cada respuesta genera un evento con el formato de `evidence.schema.json`. Cómo se usa cada señal:

| Señal                              | Qué hace en el motor                                                                                                                                                                             | Dimensión que alimenta       |
| ---------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------- |
| `outcome`, `attempts`, `hintLevel` | **Sin ayuda** = correcto, a la primera y sin pista. Solo eso cuenta para dominar. Correcto con pista o en el segundo intento cuenta como progreso (sale de «introducida»), pero no como dominio. | Todas                        |
| `evidence` (id)                    | Fija qué dimensión de la habilidad se está observando.                                                                                                                                           | La de ese `evidence`         |
| `errorTag`                         | Un error que coincide con un patrón conocido se registra como concepción errónea (§10).                                                                                                          | Conceptual / procedimental   |
| `ms` (tiempo)                      | Se guarda **en silencio**. Solo se mira para fluidez de hechos, y solo puede subir de nivel.                                                                                                     | Fluidez                      |
| `responseMode`                     | `choose` (elegir) es reconocimiento; `type` (escribir) es recuerdo. **Elegir entre opciones no puede llevar un hecho a `recalled`.** Recordar es más difícil que reconocer (BACKLOG H-02).       | Fluidez                      |
| `representation`                   | Cuenta las representaciones distintas en las que tuvo éxito (`minDistinctRepresentations`).                                                                                                      | Conceptual y transferencia   |
| `problemKey` y `newProblem`        | Cuenta problemas distintos; un problema nuevo es evidencia de transferencia.                                                                                                                     | Conceptual y transferencia   |
| `strategy`                         | Quedará visible para el padre («duplicó», «contó de a uno»). No cambia estados.                                                                                                                  | Procedimental                |
| `day`                              | Cuenta días distintos. La retención se mide **entre días**, no dentro de una sesión.                                                                                                             | Retención y todas las reglas |
| Abandono (`outcome: "abandoned"`)  | No cuenta como fallo. Hace que la siguiente propuesta sea más fácil o corta (§9).                                                                                                                | Ninguna                      |

## 4. Evaluar una dimensión

La regla `mastery.<dimensión>` del currículo se interpreta así sobre los eventos de esa dimensión (la lista de campos está en `assessment.schema.json`):

- Se cumple si hay al menos `minCorrectUnaided` éxitos sin ayuda, en `minDistinctDays` días distintos, y, si la regla lo pide, en `minDistinctRepresentations` representaciones y `minDistinctProblems` problemas.
- `maxHintRatio`: de los últimos 8 eventos, la proporción con pista no puede superar el valor.
- `requiresExplanation`: debe haber un éxito sin ayuda con `responseMode: explain`.
- **Cobertura (`fluency` de un `fact_set` con `coverage`):** `minCorrectUnaided` y `minDistinctDays` se leen **por hecho**. La dimensión se cumple cuando hay `minTables` tablas por factor cubiertas; una tabla está cubierta cuando todos los hechos del nodo que tienen ese factor están en el nivel `factLevel`. `missing` lista las tablas que faltan.
- **Retención:** cuenta cuando hay `minCorrectUnaided` éxitos sin ayuda fechados al menos `minDaysSinceFirstSuccess` días después del primer éxito sin ayuda de la habilidad.

El resultado es siempre `{met, missing[]}`, donde `missing` lista lo que falta con números («sin ayuda 2/4, días 1/2»). Eso es lo que lee el padre.

## 5. Estados de una habilidad

Se evalúan las dimensiones **requeridas** de la habilidad (las que declara en `mastery`, sin contar la retención, que se mira después).

| Estado         | Cuándo                                                                                                                                          | Qué sigue                                                      |
| -------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------- |
| `not_started`  | No hay eventos.                                                                                                                                 | Puede estar en la frontera del grafo.                          |
| `introduced`   | Hay eventos, pero ningún éxito sin ayuda.                                                                                                       | Más apoyo y representaciones concretas.                        |
| `developing`   | Hay éxitos sin ayuda, pero la dimensión conceptual aún no se cumple.                                                                            | Variar problemas y representaciones.                           |
| `practicing`   | La dimensión conceptual se cumple; falta alguna otra requerida (procedimiento, fluidez o transferencia).                                        | Práctica con estrategias; actividades de transferencia.        |
| `mastered`     | Todas las dimensiones requeridas se cumplen. **Entra en repaso** (§8).                                                                          | Repaso espaciado.                                              |
| `needs_review` | Antes estaba `mastered` y ahora hay **2 fallos sin ayuda en los últimos 5 eventos** de la habilidad, o falla un repaso vencido por segunda vez. | Repaso con apoyo más fuerte y, si persiste, remediación (§10). |

Reglas de transición:

- **Estar vencido no baja el estado.** Un repaso atrasado se marca `due: true`; no pasa a `needs_review` por no haberse hecho.
- **Un fallo aislado no baja nada.** Hacen falta dos fallos sin ayuda en los últimos 5 eventos.
- **Un `fact_set` con `coverage`:** la fluidez cumplida **no se retira**; si un hecho baja de nivel, se repasa pero no cierra la puerta de los dependientes. Los «2 fallos sin ayuda en los últimos 5 eventos» para `needs_review` cuentan solo eventos de hechos de tablas cubiertas.
- **Se vuelve a `mastered`** cuando las reglas se cumplen otra vez con evidencia posterior al fallo.
- **`inferred`** es una marca aparte (Etapa 4, §8), no un estado: la habilidad sigue `not_started` pero se considera conocida **para abrir puertas**. El padre la ve como «inferida, sin comprobar» (D10).

## 6. Hechos básicos y la regla D

Los 55 hechos de multiplicación ya tienen su propio motor, `tables.js`, que **se conserva** y sigue eligiendo las rondas del modo tablas. Lo que cambia es **cómo se lee** su evidencia: cada hecho tiene un nivel de fluidez.

| Nivel       | Regla (valores de partida)                                                                                                                                        |
| ----------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `counting`  | Aún no llega a `derivable`.                                                                                                                                       |
| `derivable` | **3 éxitos sin ayuda en al menos 2 días distintos**, sin límite de tiempo.                                                                                        |
| `recalled`  | `derivable` y, de los últimos 5 eventos tras el último fallo, **3 sin ayuda, escribiendo (`type`), dentro de la ventana de tiempo personal, en al menos 2 días**. |

**Qué hace `derivable` a un hecho:** 3 aciertos **a la primera, sin pista vista y sin límite de tiempo**, en al menos 2 días distintos. La pista solo aparece si la niña la pide, y ese intento no cuenta como «sin ayuda». Si el hecho se pide en las dos orientaciones (3×8 y 8×3), un éxito en una sola no basta (marca `tied_to_form`, §7). Hoy el modo tablas muestra la pista sola a los 5 s: ver H-29 en `BACKLOG.md`.

**Bajar de nivel.** Un fallo (cualquier evento que no sea correcto, a la primera, sin ayuda) baja un nivel: `recalled → derivable`. **Dos fallos seguidos** bajan a `counting`. Para volver a `recalled` hay que reunir otra vez los 3 éxitos rápidos **después** del último fallo. Hoy `tables.js` reinicia el hecho a `practicing` con cualquier pista o respuesta mostrada; el cambio es más suave y pertenece a la implementación.

**La ventana de tiempo personal.** No es 3 s para todos. Se calibra con el **propio niño**, usando hechos que son casi triviales (por ejemplo, los que tienen ×1 o ×10) que ya están en `derivable`:

```
recallWindowMs = clamp( 2 × mediana(avgMs de esos hechos), 3000, 8000 )   // 5000 si hay menos de 3 hechos
```

**Por qué así:** el tiempo de respuesta incluye leer la pregunta, encontrar las teclas y escribir. Medir contra los hechos fáciles **del mismo niño** separa el tiempo de recuperar del tiempo de teclear o de mirar la pantalla, que es distinto en Belén que en Simón. Es una propuesta mía y debe verificarse con datos reales (Q9).

**Cambios mínimos que esto pide a `tables.js`** (aditivos; el resto de su interfaz no cambia, y las pruebas actuales deben seguir pasando):

1. **Hecho (H-29, 2026-12-20).** Guardar por hecho cuántos éxitos sin ayuda hay y en qué días (`unaided`, `unaidedDays`; cuentan `fast` y `slow`, y una pista o respuesta mostrada los reinicia). Los datos antiguos se siembran desde `fast`. La pista del modo tablas sale a petición (botón «Ayuda») o, como respaldo, a los 30 s (`HINT_FALLBACK_MS`).
2. Guardar el modo de respuesta (`choose` o `type`). Hoy el modo tablas siempre escribe.
3. Guardar los últimos tiempos para calcular la mediana de la calibración.

## 7. Distinguir comprender, memorizar y hacer pasos

La misma respuesta correcta puede venir de cosas distintas, así que **no se usa el mismo tipo de tarea para todas las dimensiones**. Lo que separa las tres es cambiar la forma del problema.

| Patrón de evidencia                                                                                                            | Lectura                                          | Marca (`flag`)              | Respuesta del motor                                                                                                    |
| ------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------ | --------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| Conceptual cumplido, fluidez no.                                                                                               | Entiende y aún no automatiza (el caso de Belén). | `understands_not_automatic` | **Estrategias y relaciones**, no más repetición (P13, P19). Sube estrategia o representación.                          |
| **Fluidez cumplida, pero los problemas de comprensión fallan** (más de la mitad de al menos 3 sondeos conceptuales sin ayuda). | Posiblemente memorizado sin comprender.          | `fluency_without_concept`   | No se abren dependientes que exigen comprensión. Se ofrecen historias, arreglos y «¿cuál es el error?» (P1, P10, P17). |
| Éxito solo con una representación, o con un orden o forma (`a×b` sí, `b×a` o factor faltante no).                              | Atado a la forma.                                | `tied_to_form`              | Se piden más representaciones y variaciones antes de dar la transferencia por cumplida.                                |
| Procedimiento cumplido; no hay evidencia conceptual con otra representación.                                                   | Hace los pasos sin ver por qué.                  | `procedure_without_concept` | Sondeos conceptuales; el padre ve la marca.                                                                            |
| Éxito solo eligiendo opciones (`choose`).                                                                                      | Reconocimiento, no recuerdo.                     | —                           | No sube la fluidez. Se pasa a respuestas escritas.                                                                     |

Las marcas aparecen en el panel de padres con las razones y desaparecen cuando la evidencia posterior las contradice. **Ninguna marca es un diagnóstico del niño**: es una descripción de lo que hizo con una actividad.

## 8. Repaso

Se generaliza el repaso de `tables.js` (1, 3, 7 y 14 días) a cualquier habilidad usando `review.intervalsDays`.

- Al llegar a `mastered`: `step = 0`, próximo repaso a `intervalsDays[0]` días.
- **Éxito sin ayuda en un repaso vencido:** `step + 1` (hasta el último intervalo).
- **Éxito con ayuda:** el paso no cambia; vuelve a salir en el mismo intervalo.
- **Fallo en un repaso vencido:** `step − 1` (mínimo 0) y se suma al contador de §5. No se reinicia a cero.
- El repaso **no es una prueba aparte**: se hace dentro de actividades normales que dan evidencia de esa habilidad (por ejemplo, una de comparar contiene conteo).
- Cuando una habilidad baja a `needs_review`, se marcan para verificación sus **dependientes** que estaban en `yes` o `inferred`, sin cambiarles el estado (§12, S4).

## 9. Qué recomendar

**Paso 1: candidatos.** El grafo da cuatro listas: repasos vencidos, `needs_review`, habilidades en curso (`developing`, `practicing`) y la frontera (Etapa 4, §8).

**Paso 2: una sesión.** Se compone por huecos, como ya hace `buildTablesRound`. El tamaño de la sesión y cuántas habilidades se llevan a la vez dependen del ritmo del perfil:

| Ritmo (`pace`) | Actividades por sesión | Habilidades en curso a la vez | Repasos máximos |
| -------------- | ---------------------- | ----------------------------- | --------------- |
| `gentle`       | 8                      | 2                             | ⌊N/5⌋           |
| `standard`     | 12                     | 3                             | ⌊N/4⌋           |
| `fast`         | 16                     | 4                             | ⌊N/4⌋           |

(Números de partida. **No cambian los criterios de dominio**; solo la cantidad.)

Huecos, en este orden:

1. **Una actividad de éxito al empezar:** una habilidad que el niño ya domina, para empezar bien (P21: «construir éxito»).
2. **Repasos** vencidos, hasta el máximo.
3. **Foco:** una o dos habilidades en curso.
4. **Una nueva** de la frontera, solo si hay menos habilidades en curso que el límite del ritmo.
5. **Profundidad** (si la hay): cuando una habilidad tiene conceptual y transferencia cumplidas, una actividad abierta (`open_investigation`) antes de acelerar (D6).

**Paso 3: elegir dentro de cada hueco.** Una puntuación con términos nombrados, cada uno con su razón. Empates por id.

| Término                                                    | Puntos (inicio)                      | Razón que se muestra   |
| ---------------------------------------------------------- | ------------------------------------ | ---------------------- |
| Repaso vencido                                             | 40 + días de atraso (máx. 10)        | `review_due`           |
| `needs_review`                                             | 35                                   | `needs_review`         |
| Concepción errónea activa                                  | 30                                   | `misconception_active` |
| En curso (`developing`/`practicing`)                       | 25                                   | `in_progress`          |
| En la frontera y en la ruta del objetivo                   | 20 − 3 × distancia al objetivo (≥ 0) | `on_path_to_goal`      |
| Cada prerrequisito `soft` ya cumplido                      | +4 (máx. 12)                         | `soft_prereqs_met`     |
| Es la misma habilidad del foco anterior dos veces seguidas | −15                                  | `variety`              |
| Orden de la ruta `path` por defecto                        | +2                                   | `default_order`        |

**Habilidades que son un `fact_set` de multiplicación:** la composición exacta de la ronda la sigue haciendo `tables.js` (repasos espaciados, nuevos repetidos tres veces, reintentos); el motor decide solo **cuándo** ofrecer el modo tablas y qué tablas están en la frontera.

**Cuando algo cuesta** (muchas pistas, abandono en la sesión anterior): la siguiente propuesta usa una representación más concreta, una sesión más corta y una habilidad que el niño ya domina al empezar. Nunca se «castiga» con más del mismo ejercicio.

**Acelerar a Simón (D6).** Primero profundidad: una actividad abierta en al menos dos representaciones. Después, si hay transferencia, el motor propone un **sondeo** de la siguiente habilidad de la frontera. Si lo supera sin ayuda, se aplica la inferencia hacia atrás y la frontera avanza. Si no, se queda como estaba.

**Las explicaciones.** Cada recomendación devuelve una lista de razones con código y datos, que la interfaz traduce a `es` y a `en`:

```
{ skill: "ar.mul.facts_5", slot: "focus",
  reasons: [ { code: "in_progress", params: { state: "practicing" } },
             { code: "understands_not_automatic" } ] }
```

Texto para el padre: «Practica los hechos del 5: ya entiende cómo funcionan y le falta recordarlos con rapidez. Proponemos estrategias (saltos de 5, arreglos) en vez de repetirlos.»

## 10. Cuando no avanza: remediación

Se activa con 2 fallos sin ayuda o 2 eventos con pista de nivel 2 o más en los últimos 4 eventos de una habilidad. Se prueban, en este orden, y se para en el primero que aplique (P13: «más repetición no es la solución»):

1. **¿El error coincide con una concepción errónea conocida?** (`errorTag`). Se ofrece la respuesta que el currículo define para ella.
2. **Bajar por la escalera de representaciones:** simbólica → recta o arreglo → objetos. El mismo concepto, otro apoyo (P26).
3. **Sondear los prerrequisitos `hard`** más cercanos (una actividad corta cada uno). Si uno falla, vuelve a `no` y se recomienda.
4. **Cambiar de estrategia** con `alternative_to` si existe, en lugar de repetir.
5. **Avisar al padre:** si lo anterior se agotó, la habilidad se marca `needs_adult` y el panel pide que el padre la mire con el niño. El motor no inventa un diagnóstico.

Una **concepción errónea activa** se activa con 2 `errorTag` iguales en los últimos 8 eventos de la habilidad. Se desactiva cuando hay 3 aciertos sin ayuda en ejercicios donde aparecía el distractor de ese error.

## 11. Colocación inicial

No hay prueba larga de entrada. Para cada perfil: el padre elige un punto de partida aproximado (o parte desde el principio) y el motor lanza **sondeos cortos** de un máximo de 10 actividades sobre nodos de la frontera, tomando el nodo del medio de la ruta `path` por defecto y subiendo o bajando según el resultado (búsqueda por mitades). Lo que se demuestra pasa a `yes` y, por inferencia, sus prerrequisitos a `inferred`.

Los niveles que ya guarda la aplicación (`progress.learning.add|sub|mul|div`) **no son evidencia**. Pueden usarse solo para sugerir dónde empezar los sondeos.

## 12. Escenarios (ejecutados en el prototipo)

**S1. Contar y entender «cuántos hay» (`ns.count.cardinality`).** Reglas: conceptual 4 sin ayuda, 2 días, 3 problemas; transferencia 2 sin ayuda en 2 representaciones.

| Evento                                         | Estado       | Por qué                                   |
| ---------------------------------------------- | ------------ | ----------------------------------------- |
| Día 1: vuelve a contar tras contar (`recount`) | `introduced` | Hay eventos, ningún éxito sin ayuda.      |
| Día 1: acierta con pista, segundo intento      | `introduced` | Con ayuda, no cuenta.                     |
| Día 2: acierta sin ayuda ×2                    | `developing` | Sin ayuda 2/4, días 1/2, problemas 2/3.   |
| Día 3: acierta sin ayuda ×2 más                | `practicing` | Conceptual cumplido; falta transferencia. |
| Día 4: transferencia, una representación       | `practicing` | Transferencia 1/2.                        |
| Día 5: transferencia, otra representación      | `mastered`   | Todo lo requerido cumplido.               |

**S2. Un hecho (7×6) con la regla D, para un niño que teclea despacio.** Calibración con hechos fáciles propios: 2,6 s, 3,1 s, 2,9 s → ventana = 5800 ms.

| Evento                                              | Nivel           |
| --------------------------------------------------- | --------------- |
| Día 1: correcto tras la pista                       | `counting`      |
| Día 2: correcto sin ayuda, 9,5 s y 8,8 s            | `counting`      |
| Día 4: correcto sin ayuda, 8 s (3.º éxito, 2.º día) | **`derivable`** |
| Día 6: 5,2 s y 4,8 s                                | `derivable`     |
| Día 9: 5,3 s (3 rápidos en 2 días)                  | **`recalled`**  |
| Día 12: fallo sin ayuda                             | `derivable`     |
| Día 12: correcto de nuevo, lento                    | `derivable`     |
| Tres respuestas rápidas **eligiendo opciones**      | `derivable`     |

Otra comprobación: 5 rápidos en 3 días → `recalled`; +1 fallo → `derivable`; +2 fallos seguidos → `counting`; +3 éxitos lentos en 2 días → `derivable`. Con el criterio actual de `tables.js` el día 2 con 9,5 s sería un hecho «lento» y no avanzaría; aquí cuenta como evidencia de que sabe derivarlo.

**S3. Memorizado sin comprender.** Tres respuestas escritas de hechos, rápidas, en 3 días; después, cuatro problemas de comprensión (arreglo, grupos iguales, historia) con fallos. Resultado: estado `developing`, fluidez cumplida, tasa de éxito conceptual sin ayuda 0 de 4 → marca `fluency_without_concept`. Los hechos no abren los dependientes que exigen comprensión, y las próximas actividades son de historias y arreglos.

**S4. Simón demuestra y se verifica la inferencia.** Demuestra los hechos de ×2 con transferencia. Se marcan `inferred`: `doubles`, `meaning_join`, `cardinality`, `one_to_one`, `equal_groups`, `unitizing`. La frontera pasa a `skip_count`, `parts_of_numbers`, `array`, `derive_by_doubling`, `div.sharing`. Cuando una actividad natural verifica `unitizing` y **falla**, vuelve a `no`: `equal_groups` deja de estar abierto, y `equal_groups` y `facts_2` quedan marcados para verificación (su estado no se toca). El padre ve cada cambio con sus razones.

**S5. Repaso fallido.** Una habilidad `mastered` con 3 éxitos en 2 días. El día 20 (repaso vencido), 1 fallo sin ayuda: sigue `mastered`. Con un segundo fallo: `needs_review` («2 fallos sin ayuda en los últimos 5 eventos») y el paso de repaso retrocede uno.

## 13. Qué cambia en la aplicación (para la hoja de ruta, no ahora)

| #   | Cambio                                                                                                      | Riesgo                        |
| --- | ----------------------------------------------------------------------------------------------------------- | ----------------------------- |
| C1  | Guardar la respuesta escrita errónea y el modo de respuesta en el modo tablas (hoy solo muestra más ayuda). | Bajo.                         |
| C2  | Campos aditivos en `tables.facts[...]` (§6) con su `normalizeFact`.                                         | Bajo, con pruebas existentes. |
| C3  | `learner` en el perfil y `normalizeLearner`.                                                                | Bajo: el patrón ya existe.    |
| C4  | `engines/learner.js` (puro) y `engines/graph.js` (puro), con pruebas en Node.                               | Medio.                        |
| C5  | Adaptadores: eventos de `tables.js` → eventos del currículo.                                                | Medio.                        |
| C6  | Panel de padres: mapa de habilidades con las razones y lo inferido por separado.                            | Medio (interfaz).             |

## 14. Supuestos y preguntas abiertas

| #   | Tipo     | Texto                                                                                                                                                                                                  |
| --- | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| S8  | Supuesto | Un solo criterio de dominio para todos; el ritmo solo cambia cantidades (§1, §9).                                                                                                                      |
| S9  | Supuesto | La calibración del tiempo con hechos ×1 y ×10 propios es válida. Hay que comprobarlo con datos reales (Q9).                                                                                            |
| Q8  | Pregunta | **Ritmo inicial.** Propongo `gentle` para Belén (8 actividades por sesión, 2 habilidades a la vez) y `standard` para Simón. ¿Está de acuerdo, o prefiere sesiones más cortas o más largas para alguno? |
| Q9  | Pregunta | La ventana de tiempo personal se calibra sola, pero la primera semana no habrá datos. ¿Acepta empezar con 5 s fijos y ajustarla cuando haya al menos 3 hechos de calibración?                          |
