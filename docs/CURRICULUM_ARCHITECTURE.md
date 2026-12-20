# Arquitectura del currículo (Etapa 3)

> **Estado:** BORRADOR. Es el documento A del encargo. Las referencias `P1…P28` apuntan a los principios de [`REFERENCES.md`](REFERENCES.md). Lo que es **propuesta nuestra** se dice expresamente; lo que sale de los libros lleva su cita. Los ejemplos de `curriculum/` están marcados `draft` y no se han revisado pedagógicamente.

## 1. Filosofía

1. **Habilidades y dependencias, no grados.** El currículo es un conjunto de nodos con prerrequisitos. La edad es una pista (`age.typical`) y **nunca** bloquea ni obliga (P25).
2. **Saber algo tiene cinco caras** y se evalúan por separado: comprensión, procedimiento, fluidez, transferencia y retención. La rapidez solo es evidencia de **una** de ellas (P15, P19).
3. **Se evalúa cómo, no solo si.** Cada habilidad define qué es evidencia observable, incluida la **estrategia** que usó el niño (P24).
4. **Las estrategias y las ideas grandes son contenido**, igual que los hechos. «Duplicar y sumar un grupo» o «unitizar» son nodos con evidencia propia (P10, P16, P23).
5. **Varias representaciones**, y pasar de una a otra es parte del aprendizaje (VdW cap. 5, p. 111; F&D cap. 5, pp. 78–80).
6. **Mismo objetivo, otros apoyos.** Adaptar es cambiar representaciones, tamaño de la tarea o ritmo, no bajar el objetivo (P26).
7. **Independiente de la interfaz y de cualquier sistema escolar.** El currículo describe matemáticas y evidencia; no menciona pantallas, grados ni estándares de un país.

## 2. Dominios

| Dominio                         | Fase de este trabajo                                                                              |
| ------------------------------- | ------------------------------------------------------------------------------------------------- |
| `number-sense` Sentido numérico | **Activo:** conteo, representación, comparar y ordenar, composición, valor posicional.            |
| `arithmetic` Aritmética         | **Activo:** significado de suma y resta, estrategias y hechos, fundamentos de × y ÷, propiedades. |
| `fractions-proportions`         | Reservado, sin habilidades.                                                                       |
| `geometry-measurement`          | Reservado, sin habilidades.                                                                       |
| `patterns-algebra`              | Reservado, sin habilidades.                                                                       |
| `data-probability`              | Reservado, sin habilidades.                                                                       |

Los seis dominios existen como archivos en `curriculum/domains/` para que el formato no cambie al crecer. Los reservados llevan `phase: "planned"`. Los subdominios activos son los listados en esos archivos. Nota: `patterns-algebra` y `arithmetic` se solapan en las propiedades de las operaciones; se ubican en `arithmetic` y se enlazan desde `patterns-algebra` cuando este se desarrolle (decisión mía, a revisar).

## 3. El modelo de habilidad

Un archivo JSON por habilidad en `curriculum/skills/<id>.json`, validado por `curriculum/schema/skill.schema.json`. Campos:

| Campo                 | Qué contiene                                                                                | Notas                                                                          |
| --------------------- | ------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| `id`                  | Identificador estable, p. ej. `ns.count.cardinality`.                                       | Minúsculas con puntos. **Nunca se renombra ni reutiliza.**                     |
| `status`              | `draft` · `reviewed` · `approved` · `deprecated`.                                           | Todo está `approved` desde D14.24 (aprobación familiar, sin revisión docente). |
| `type`                | `big_idea` · `concept` · `skill` · `strategy` · `fact_set`.                                 | El grafo los trata distinto (ver Etapa 4).                                     |
| `domain`, `subdomain` | Ubicación.                                                                                  |                                                                                |
| `name`, `description` | Texto breve en `es` y `en`.                                                                 | Ambos obligatorios (decisión D5).                                              |
| `age.typical`         | Rango orientativo `[desde, hasta]`.                                                         | No se usa para bloquear.                                                       |
| `objectives`          | Qué debe poder hacer el niño.                                                               |                                                                                |
| `prerequisites`       | Lista de `{skill, strength: hard\|soft, rationale}`.                                        | Semántica en `KNOWLEDGE_GRAPH_DESIGN.md`.                                      |
| `related`             | `supports`, `extends`, `contrasts`, `alternative_to`.                                       | No bloquea nada.                                                               |
| `concept`             | Explicación conceptual para un adulto.                                                      |                                                                                |
| `misconceptions`      | Concepción errónea, **cómo se nota** y **qué hacer**.                                       | El `id` se usa para etiquetar errores (`errorTag`).                            |
| `evidence`            | Cosas observables, cada una ligada a **una** dimensión y a quién las observa (app o padre). |                                                                                |
| `representations`     | Vocabulario cerrado (objetos, marco de diez, recta, arreglo…).                              | Ver `common.schema.json`.                                                      |
| `strategies`          | Cómo enseñar y aprender.                                                                    | Para adultos y para diseñar actividades.                                       |
| `activityTypes`       | Tipos de actividad que sirven (vocabulario cerrado).                                        |                                                                                |
| `assessment`          | Criterios por dimensión, con ejercicios que sirven de sonda.                                |                                                                                |
| `factSet`             | Solo `fact_set` de multiplicar: qué tablas de origen (`TABLE_ORDER`) forman el nodo.        | Ver `coverage` en §5.                                                          |
| `mastery`             | Regla declarativa por dimensión.                                                            | Ver §5.                                                                        |
| `review`              | Intervalos de repaso y consejo.                                                             |                                                                                |
| `references`          | Fuente, ubicación y **tipo** (`source-supported` o `design-proposal`).                      | No se mezclan.                                                                 |

**Qué falta a propósito.** Un campo de texto largo para cada actividad (eso va en `exercises/`) y cualquier dato del niño (eso va en su perfil).

**Idioma (D5).** Todo texto visible lleva `es` y `en`. Para texto dirigido a adultos (conceptos, errores, estrategias) `es` es obligatorio y `en` opcional: si falta `en`, se muestra el `es`. Es decisión mía para no duplicar páginas de texto pedagógico; el texto que ve el niño sí exige los dos.

## 4. Las cinco dimensiones

| Dimensión    | Pregunta                                           | Evidencia típica                                                                          | **No** es                     |
| ------------ | -------------------------------------------------- | ----------------------------------------------------------------------------------------- | ----------------------------- |
| `conceptual` | ¿Entiende por qué funciona?                        | Responde sin recontar; elige la representación adecuada; explica con otra forma.          | Acertar la respuesta una vez. |
| `procedural` | ¿Sabe hacerlo, con apoyos si hacen falta?          | Completa el procedimiento o la estrategia con cantidades distintas.                       | Haberlo visto en pantalla.    |
| `fluency`    | ¿Lo hace con flexibilidad, exactitud y eficiencia? | Respuesta correcta sin pista, en varios días; estrategia razonada o recuperación directa. | Solo ser rápido (P14, P15).   |
| `transfer`   | ¿Lo aplica a un problema o contexto nuevo?         | Acierta un problema que no vio, en otra representación o historia.                        | Repetir el mismo ejercicio.   |
| `retention`  | ¿Sigue ahí unos días o semanas después?            | Éxito sin ayuda tras un intervalo desde el primer logro.                                  | Haberlo logrado «hoy».        |

Las cinco son independientes: Belén puede tener `conceptual` alto y `fluency` bajo (P19) y Simón puede mostrar `conceptual` alto con `procedural` aún sin construir. La app guardará cada una por separado y solo el **padre** ve el resumen conjunto.

## 5. Reglas de dominio (`mastery`)

Cada dimensión declara una regla de datos, no código. Vocabulario (ver `assessment.schema.json`): `minCorrectUnaided`, `minDistinctDays`, `minDistinctRepresentations`, `minDistinctProblems`, `maxHintRatio`, `requiresExplanation`, `minDaysSinceFirstSuccess`, `timeMayRaiseButNeverLower`.

**Todos los números son valores de partida y propuesta nuestra**, no respaldados por los libros (REFERENCES §3). Se ajustarán con la observación familiar.

**Fluencia de hechos con la regla D (decisión del 2026-11-29).** Para hechos básicos, la dimensión `fluency` tiene dos niveles:

| Nivel       | Qué significa                                                           | Evidencia                                                                         | Relación con las tres fases (P12) |
| ----------- | ----------------------------------------------------------------------- | --------------------------------------------------------------------------------- | --------------------------------- |
| `derivable` | Llega a la respuesta correcta con una estrategia, sin límite de tiempo. | Correcto a la primera, sin ayuda, en varios días.                                 | Fase 2: razonar                   |
| `recalled`  | La recupera directamente, sin pasos visibles.                           | Correcto sin ayuda en varios días **y** dentro de una ventana de tiempo personal. | Fase 3: dominar                   |

Regla: el tiempo (`ms`) solo puede **subir** un hecho de `derivable` a `recalled`. Nunca cuenta como error ni baja un nivel. Lo que baja un nivel es fallar sin ayuda (volver a contar o a derivar). La ventana personal (por ejemplo, una proporción de la mediana de ese niño) se define en la Etapa 5. Un hecho que no ha llegado a `derivable` queda en la fase de contar.

Ejemplo ilustrativo, **no** archivo del currículo (los hechos se tratarán en la Etapa 6):

```json
"mastery": {
  "conceptual":  { "minCorrectUnaided": 4, "minDistinctDays": 2, "minDistinctRepresentations": 2 },
  "fluency":     { "minCorrectUnaided": 3, "minDistinctDays": 2, "timeMayRaiseButNeverLower": true },
  "retention":   { "minCorrectUnaided": 1, "minDistinctDays": 1, "minDaysSinceFirstSuccess": 14 }
}
```

## 6. Edades

`age.typical` es un par de números que sirve para: (1) ordenar sugerencias cuando no hay otra evidencia, (2) avisar al padre «esto suele verse a esta edad», y (3) elegir el punto de partida de un diagnóstico inicial. **No sirve para**: bloquear una habilidad, exigirla, ni comparar a los dos niños. Simón (6 años) puede empezar en habilidades de multiplicación; Belén (8) puede necesitar volver a una estrategia de conteo sin que eso sea «retraso».

## 7. Estructura del repositorio

```
curriculum/
  schema/     common, domain, skill, assessment, exercise, evidence (.schema.json)
  domains/    un archivo por dominio (6)
  skills/     un archivo por habilidad: <id>.json
  exercises/  un archivo por plantilla de ejercicio: <id>.json
  references/ (se llena en etapas posteriores)
  README.md
```

Los archivos son **JSON**: se leen en el navegador con `fetch` sin ninguna librería y se validan en Node con un módulo propio sin dependencias. YAML añadiría un analizador (dependencia) y no aporta nada a datos que no escribe a mano nadie sin editor. El resto de carpetas del encargo (`engines/`, `learner/`, `activities/`) se justifican en la Etapa 7 y en la hoja de ruta; esta etapa no las crea.

**Carga sin conexión.** El currículo se pide con `fetch` y debe estar en la caché del service worker. Como no hay compilación, propongo un `curriculum/index.json` con la lista de archivos y que el service worker lo lea al instalarse para precachear todos. Es una decisión de implementación para `IMPLEMENTATION_ROADMAP.md`. Lo dejo anotado porque `service-worker.js` hoy tiene una lista manual (CURRENT_STATE §7).

## 8. Relación con lo que ya existe

- **`tables.js` no se sustituye.** Cada uno de los 55 hechos de `facts` pasará a ser evidencia de `fluency` de un nodo `fact_set` de multiplicación. El motor actual sigue decidiendo qué hecho preguntar en el modo tablas.
- **Los perfiles se amplían, no se cambian.** Se añadirá un campo `learner` por perfil con la evidencia y el estado; los campos actuales (`settings`, `progress`, `tables`) quedan intactos. Ver `ADAPTIVE_LEARNING_ENGINE.md`.
- **Hoy no se registran errores** (CURRENT_STATE §6.3). El currículo declara `misconceptions` con `signals`, pero el motor solo podrá usarlos cuando se capture la respuesta errónea. Es un cambio de la aplicación que corresponde a una etapa de implementación futura, no a este trabajo.

## 9. Ejemplos de esta etapa

| Archivo                                                      | Para qué sirve                                                         |
| ------------------------------------------------------------ | ---------------------------------------------------------------------- |
| `curriculum/skills/ns.count.one_to_one.json`                 | Habilidad sin prerrequisitos; muestra errores de coordinación.         |
| `curriculum/skills/ns.count.cardinality.json`                | Idea grande con prerrequisito duro y errores etiquetados.              |
| `curriculum/exercises/ex.count.how_many_after_counting.json` | Plantilla de ejercicio con mapa de evidencia y distractores con error. |

Se comprobaron con un validador desechable (esquema, ids únicos, nombre de archivo = id, referencias existentes) y también se probó que detecta errores. **El validador definitivo es un hito de la hoja de ruta**; no está en el repositorio.

Las 25–40 microhabilidades del recorrido inicial se escriben en la Etapa 6, después del grafo y del motor.

## 10. Criterios de revisión pedagógica (no automatizables)

Una habilidad pasa de `draft` a `reviewed` cuando alguien revisa que:

1. Describe una idea o procedimiento **que se puede observar**, no un título vago.
2. Los prerrequisitos `hard` son **necesarios** y no solo habituales (P25).
3. Cada concepción errónea tiene señal y respuesta, y no culpa al niño.
4. La evidencia de cada dimensión es distinta; ninguna usa solo velocidad.
5. Hay al menos dos representaciones y se pasa de una a otra.
6. Las citas distinguen lo respaldado de lo propuesto y la página está verificada o se dice que no.
7. El texto del niño es claro en `es` y en `en`, y no depende de un sistema escolar.

## 11. Supuestos y preguntas abiertas

| #   | Tipo     | Texto                                                                                                                                                                                                                                                                                                                                                                                  |
| --- | -------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| S3  | Supuesto | Los ids siguen `dominio.subdominio.nombre` y no se renombran jamás.                                                                                                                                                                                                                                                                                                                    |
| S4  | Supuesto | `adultText` con `en` opcional (ver §3). Si prefiere ambos idiomas obligatorios en todo, es un cambio de esquema.                                                                                                                                                                                                                                                                       |
| Q5  | Pregunta | **Multiplicación en columnas (su tarea 3 pendiente).** Ambos libros recomiendan construir antes valor posicional y estrategias propias, y presentar el algoritmo después, apoyado en modelos (VdW pp. 280–281; F&D cap. 7, pp. 117–120). ¿Lo ubicamos como habilidad final del recorrido, después de las estrategias de partir y duplicar, o prefiere que Simón y Belén lo vean antes? |
| Q6  | Pregunta | ¿Hay temas del colegio de Simón (1.º) o de Belén (3.º) que deban reflejarse como etiqueta «apoya el colegio»? Propongo **no** atar el currículo al colegio y dejar esa etiqueta como metadato opcional más adelante.                                                                                                                                                                   |
