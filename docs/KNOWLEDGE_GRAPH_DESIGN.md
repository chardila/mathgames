# Diseño del grafo de conocimiento (Etapa 4)

> **Estado:** BORRADOR. Es el documento B del encargo. Los esquemas están en `curriculum/schema/`. Los algoritmos se comprobaron con un prototipo desechable (no versionado) sobre un grafo ilustrativo; los resultados de §9 salen de ejecutarlo. El grafo real del recorrido se escribe en la Etapa 6.

## 1. Qué es el grafo y qué no

El grafo es **el currículo visto como red**: nodos (habilidades) y relaciones entre ellos. Responde preguntas sobre la estructura de las matemáticas: qué hace falta antes, qué se apoya en qué, qué rutas existen. **No guarda nada de ningún niño.** Para saber qué demostró cada uno, el motor del aprendiz (Etapa 5) le pasa una función de consulta. Así el mismo grafo sirve a todos los perfiles y se puede probar sin datos de nadie.

## 2. Tipos de nodo

| Tipo       | Qué representa                                     | Ejemplo                                              | Fuente de la idea                           |
| ---------- | -------------------------------------------------- | ---------------------------------------------------- | ------------------------------------------- |
| `big_idea` | Idea estructurante que reorganiza el pensamiento.  | `ns.count.cardinality`, unitizar                     | F&D cap. 1, p. 11; cap. 3, pp. 33–36        |
| `concept`  | Comprensión que se puede mostrar.                  | `ns.count.one_to_one`, significado de grupos iguales | VdW cap. 9, pp. 193–206                     |
| `skill`    | Algo que el niño hace.                             | Contar de a saltos                                   |                                             |
| `strategy` | Método de razonamiento para llegar a un resultado. | Duplicar, hacer 10, partir un factor                 | VdW cap. 10, pp. 224–237; F&D cap. 6, p. 98 |
| `fact_set` | Conjunto de hechos numéricos.                      | Hechos de ×2, hechos de ×5                           | VdW cap. 10, pp. 232–237                    |

Aparte de los nodos de habilidad hay **grupos** (`curriculum/groups/`, esquema `group.schema.json`):

- `cluster`: habilidades que se trabajan juntas, sin orden. Ejemplo: los hechos fundamentales ×2, ×5, ×0, ×1 (VdW pp. 232–234).
- `path`: secuencia **sugerida**, una ruta por defecto que el niño puede abandonar.

Un grupo **nunca añade prerrequisitos**: solo agrupa o sugiere. Los subdominios (`domains/`) son una tercera forma de agrupar, solo para organizar y mostrar al padre.

## 3. Relaciones

| Relación         | Dirección             | Dónde se guarda              | ¿Condiciona la recomendación?                     |
| ---------------- | --------------------- | ---------------------------- | ------------------------------------------------- |
| `prerequisite`   | B depende de A        | En B, campo `prerequisites`  | **Sí**, si es `hard`. `soft` solo orienta.        |
| `supports`       | A ayuda a B           | En A, campo `related`        | No. Sugiere cuándo mezclar.                       |
| `extends`        | A amplía B            | En A, campo `related`        | No. Debe formar un orden sin ciclos.              |
| `contrasts`      | A se confunde con B   | En A, campo `related`        | No. Avisa de confusiones (p. ej. ×0 frente a +0). |
| `alternative_to` | A o B logran lo mismo | En ambos, campo `related`    | No directamente; ver §5.                          |
| `member_of`      | A pertenece al grupo  | En el grupo, campo `members` | No.                                               |

**Las relaciones derivadas** (quiénes dependen de A, cierre transitivo, profundidad) no se guardan: se calculan al cargar. Así el dato original solo dice lo que un autor puede afirmar y verificar.

## 4. Semántica de los prerrequisitos

**Cada entrada de `prerequisites` tiene:**

- `skill` (un nodo) **o** `anyOf` (dos o más nodos, basta uno): véase §5.
- `strength`: `hard` o `soft`.
- `rationale`: por qué, escrito para el revisor.
- `requires` (opcional): qué dimensiones del prerrequisito deben estar demostradas.

**La lista es un «y».** Para recomendar B hay que cumplir todas sus entradas `hard`. Las `soft` solo cambian el orden en que se sugiere (pesan al elegir entre candidatos, ver Etapa 5).

**¿Qué significa «demostrado»?** La consulta del aprendiz devuelve tres valores por habilidad:

| Valor      | Significado                                                                                                                |
| ---------- | -------------------------------------------------------------------------------------------------------------------------- |
| `yes`      | Hay evidencia suficiente en las dimensiones exigidas.                                                                      |
| `inferred` | No hay evidencia directa, pero el niño demostró algo que **lo presupone** (§8). Cuenta para avanzar y se verifica después. |
| `no`       | Sin evidencia suficiente.                                                                                                  |

**Dimensiones exigidas por defecto** (si no hay `requires`), propuesta mía:

| Tipo del prerrequisito          | Se exige…                   | Por qué                                                               |
| ------------------------------- | --------------------------- | --------------------------------------------------------------------- |
| `big_idea`, `concept`           | `conceptual`                | Lo necesario para seguir es entender.                                 |
| `skill`, `strategy`, `fact_set` | `conceptual` y `procedural` | Hay que poder hacerlo, pero **no** hace falta velocidad ni retención. |

**La fluidez y la retención no abren puertas por defecto.** Si no, un niño con comprensión alta y memoria difícil quedaría bloqueado en el tema que entiende: es el caso de Belén (REFERENCES P19). Cuando de verdad hace falta fluidez, la entrada lo declara. Ejemplo: derivar un hecho a partir de otro **exige** conocer los hechos fundamentales; VdW lo señala expresamente (cap. 10, p. 235: antes de las estrategias derivadas hay que saber los hechos fundamentales). Se escribe así:

```json
{
  "skill": "ar.mul.facts_2",
  "strength": "hard",
  "requires": ["fluency"],
  "rationale": { "es": "Duplicar parte de ..." }
}
```

y «fluency» se interpreta en el nivel `derivable` de la regla D (CURRICULUM_ARCHITECTURE §5): basta con poder llegar al hecho, no con recordarlo al instante.

**Edad.** `age.typical` no interviene en ninguna regla de este grafo.

**Nunca se bloquea al niño; solo se recomienda.** Que una habilidad no esté en la frontera significa que **no se propone sola**. El padre puede pedirla («probar») y una actividad de sondeo puede dar evidencia; si la supera, aplican la inferencia hacia atrás (§8) y la frontera se actualiza.

## 5. Rutas alternativas

Hay tres mecanismos, de más a menos fuertes:

1. **`anyOf` en un prerrequisito.** «Para esta habilidad basta uno de estos nodos». Ejemplo ilustrativo: los hechos de ×5 pueden apoyarse en contar de a saltos **o** en arreglos (VdW pp. 233, 236). Se resuelve en el grafo.
2. **`alternative_to`** entre dos habilidades que logran lo mismo por caminos distintos (por ejemplo, dos estrategias para el mismo hecho). No condiciona nada, pero permite al motor ofrecer otra cuando una no funciona (REFERENCES P13: cambiar de estrategia ante el fallo repetido).
3. **Grupos `path`**: rutas sugeridas con nombre. Un niño puede seguir la ruta «con objetos y arreglos» y otro la «con recta y saltos», si ambas llegan a los mismos nodos de destino.

Este diseño se apoya en que los trayectos de aprendizaje son **hipotéticos y no lineales**: los niños siguen caminos distintos y hay hitos que aparecen en otro orden (F&D cap. 2, pp. 16–18; cap. 9, p. 163). Que sea no lineal es lo que respalda el libro; los tres mecanismos para modelarlo son diseño nuestro.

## 6. Agrupaciones y presentación

- **Subdominio:** organiza lo que ve el padre.
- **Cluster:** unidad de trabajo para el motor (por ejemplo, «hechos fundamentales de ×»). Sirve para mezclar actividades sin exigir orden.
- **Path:** una ruta por defecto. El motor la usa **solo para desempatar** cuando hay varios candidatos igual de apropiados.

## 7. Validación (reglas que el validador comprobará)

Gravedad: **E** = error (falla la prueba); **A** = aviso (se imprime); **E\*** = error solo si la habilidad no está en `draft`.

| #   | Regla                                                                                                                                                                                                                                               | Gravedad |
| --- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- |
| V1  | Cada archivo cumple su esquema.                                                                                                                                                                                                                     | E        |
| V2  | `id` único en todo el currículo; el nombre del archivo es `<id>.json`.                                                                                                                                                                              | E        |
| V3  | Toda referencia (`prerequisites`, `anyOf`, `related`, grupos, ejercicios, `probeExercises`) apunta a un id que existe.                                                                                                                              | E        |
| V4  | Ningún nodo es su propio prerrequisito, ni aparece repetido en la misma lista.                                                                                                                                                                      | E        |
| V5  | **El grafo de prerrequisitos (`hard` y `soft`, incluyendo los `anyOf`) no tiene ciclos.** El error imprime el camino.                                                                                                                               | E        |
| V6  | `extends` no tiene ciclos.                                                                                                                                                                                                                          | E        |
| V7  | `alternative_to` es simétrica: si A lo declara, B también.                                                                                                                                                                                          | E        |
| V8  | `domain` y `subdomain` existen y el dominio está en fase `active`.                                                                                                                                                                                  | E        |
| V9  | Un nodo `approved` no depende de uno `draft` o `deprecated` con fuerza `hard`.                                                                                                                                                                      | E\*      |
| V10 | `requires` solo menciona dimensiones que el prerrequisito define en `mastery`.                                                                                                                                                                      | E        |
| V11 | Cada dimensión de `mastery` tiene al menos una evidencia de esa dimensión en `evidence`.                                                                                                                                                            | E        |
| V12 | Cada `evidenceMap` de un ejercicio nombra un `evidence.id` que existe en la habilidad indicada.                                                                                                                                                     | E        |
| V13 | Cada `errorTag`/`distractorErrors.misconception` existe en `misconceptions` de alguna habilidad del ejercicio.                                                                                                                                      | E        |
| V14 | Cada habilidad no `deprecated` tiene al menos un ejercicio que le da evidencia de comprensión.                                                                                                                                                      | A (E\*)  |
| V15 | Prerrequisitos redundantes (ya implicados por otro camino `hard`).                                                                                                                                                                                  | A        |
| V16 | Habilidad sin prerrequisitos que no es una raíz declarada (conteo básico).                                                                                                                                                                          | A        |
| V17 | `age.typical` de un prerrequisito `hard` es claramente posterior a la del dependiente.                                                                                                                                                              | A        |
| V18 | Dos entradas `anyOf` con el mismo conjunto, o `anyOf` con un miembro que es ancestro de otro.                                                                                                                                                       | A        |
| V19 | Un ejercicio sonda de un criterio da evidencia de la dimensión que sondea (aviso en `draft`, error en `approved`). El campo opcional `followUp` del ejercicio es una segunda pregunta corta, de cómo o por qué, que aporta la evidencia conceptual. | W/E      |
| V20 | Un `fact_set` de multiplicar declara `factSet` y `coverage` coherentes: `coverage` solo en `fluency` y con `factSet`; sin repeticiones; `minTables` ≤ número de tablas; las `homeTables` de todos suman `TABLE_ORDER` de `tables.js` sin solaparse. | E        |
| V19 | Texto: `es` y `en` presentes donde el esquema los exige; nombres y descripciones distintos de vacío.                                                                                                                                                | E        |

**Detección de ciclos (V5, V6).** Búsqueda en profundidad con tres colores (sin visitar, en la pila, terminado). Si se alcanza un nodo «en la pila», se devuelve el tramo de la pila como camino. Coste lineal en nodos y aristas. Un ciclo inyectado a propósito en el prototipo dio:

```
cycle: ns.count.one_to_one -> ar.mul.array -> ar.mul.equal_groups
       -> ns.unit.unitizing -> ns.count.cardinality -> ns.count.one_to_one
```

Un `anyOf` cuenta en el ciclo como arista hacia **cada** uno de sus miembros, porque cualquiera podría crear la dependencia circular.

## 8. Recorrer el grafo

Todas estas operaciones son funciones puras sobre el grafo y una consulta del estado del aprendiz `known(id) → yes | inferred | no`.

| Pregunta                                  | Operación                                  | Cómo se calcula                                                                                                    |
| ----------------------------------------- | ------------------------------------------ | ------------------------------------------------------------------------------------------------------------------ |
| ¿Qué habilidades son prerrequisito de X?  | `prerequisites(X, {transitive, strength})` | Lectura directa; con `transitive`, búsqueda desde X por aristas `hard`. Los `anyOf` salen como «elegir una».       |
| ¿Qué necesita saber antes de multiplicar? | `before(anchor)`                           | Cierre de prerrequisitos `hard` del nodo ancla (p. ej. `ar.mul.equal_groups`).                                     |
| ¿De qué depende lo que tiene X?           | `dependents(X)`                            | Índice inverso.                                                                                                    |
| ¿Qué todavía no ha demostrado?            | `notDemonstrated(within)`                  | Nodos del conjunto con `known ≠ yes` (los `inferred` se listan aparte).                                            |
| ¿Cuál es el siguiente paso apropiado?     | `frontier()`                               | Nodos con `known = no` cuyas entradas `hard` están todas cumplidas. Es un **conjunto de candidatos**, no un orden. |
| ¿Qué repasar?                             | `reviewCandidates(today)`                  | Nodos `yes` vencidos según `review.intervalsDays` y los dependientes de un nodo cuyo estado ha bajado.             |
| ¿Qué rutas alternativas hay hacia X?      | `routes(X)`                                | Cierre `hard` de X, más cada `anyOf` aún sin ningún miembro cumplido, que se devuelve como «elegir una de».        |
| ¿Qué puedo dar por sabido si demostró X?  | `infer(X)`                                 | Marca `inferred` los prerrequisitos `hard` del cierre de X que estaban en `no`.                                    |

**El orden de las recomendaciones no es del grafo.** La frontera da los candidatos válidos. Elegir uno, explicar por qué y mezclarlo con repasos es el algoritmo de recomendación (Etapa 5), que recibe las razones que aquí se pueden dar: «está en la frontera porque cumple A y B», «apoya el objetivo X», «toca repasar Y».

**Inferencia hacia atrás (propuesta mía, útil para Simón).** Si un niño resuelve con éxito un problema **nuevo** de la habilidad X, es razonable suponer que domina sus prerrequisitos `hard`. Se marcan `inferred`. Dos reglas lo mantienen honesto:

1. **No cuenta como evidencia.** El padre ve «inferido, sin comprobar» y no «demostrado».
2. **Se verifica después.** Cuando aparece una oportunidad natural (el nodo vuelve en una actividad, o un sondeo corto), se pide evidencia directa. Si falla, el nodo vuelve a `no` y sus dependientes se recalculan.

Esto permite «compactar» sin saltarse la comprensión (VdW cap. 6, p. 146 describe comprimir el currículo tras comprobar el dominio). La decisión D6 (profundizar antes de acelerar) añade una condición: la inferencia solo acelera tras haber visto transferencia en más de una representación.

## 9. Ejemplo ilustrativo

Mini-grafo de **13 nodos con ids ilustrativos** (la mayoría no son archivos todavía). Cada fila dice de qué depende el nodo: `H` = prerrequisito `hard`, `S` = `soft`, `[a o b]` = basta uno.

| Nodo                 | Tipo     | Depende de                                   |
| -------------------- | -------- | -------------------------------------------- |
| `one_to_one`         | concept  | —                                            |
| `cardinality`        | big_idea | H `one_to_one`                               |
| `skip_count`         | skill    | H `cardinality`                              |
| `parts_of_numbers`   | concept  | H `cardinality`                              |
| `unitizing`          | big_idea | H `cardinality`; S `skip_count`              |
| `meaning_join`       | concept  | H `cardinality`; S `parts_of_numbers`        |
| `doubles`            | strategy | H `meaning_join`                             |
| `equal_groups`       | concept  | H `unitizing`; H `meaning_join`              |
| `array`              | concept  | H `equal_groups`                             |
| `facts_2`            | fact_set | H `doubles`; H `equal_groups`                |
| `facts_5`            | fact_set | H [`skip_count` o `array`]; H `equal_groups` |
| `derive_by_doubling` | strategy | H `facts_2`; S `array`                       |
| `div.sharing`        | concept  | H `equal_groups`                             |

**¿Qué necesita saber antes de multiplicar?** `before(equal_groups)` = `unitizing`, `cardinality`, `one_to_one` y `meaning_join`. Nada más es imprescindible. El conteo de a saltos y las partes de un número son recomendables (`soft`), no obligatorios.

**Un niño en la etapa inicial** (demostrado: `one_to_one`, `cardinality`, `meaning_join`). Frontera: `skip_count`, `parts_of_numbers`, `unitizing`, `doubles`. No incluye `equal_groups` porque le falta `unitizing`.

**Un niño que demuestra** los hechos de ×2 con transferencia. `infer(facts_2)` marca como `inferred`: `doubles`, `meaning_join`, `cardinality`, `one_to_one`, `equal_groups` y `unitizing`. Su frontera pasa a: `skip_count`, `parts_of_numbers`, `array`, `derive_by_doubling` y `div.sharing`. Obsérvese que `skip_count` y `parts_of_numbers` siguen en la frontera: son `soft`, nada se infiere sobre ellos, y el motor puede proponerlos más tarde como profundización.

**Rutas alternativas** hacia los hechos de ×5 desde el niño inicial: faltan `equal_groups` y `unitizing` (duros), y queda una elección abierta: `skip_count` **o** `array`. Cualquiera de las dos sirve.

## 10. Implementación recomendada

**Suficiente: archivos JSON + un módulo JavaScript puro**, con el mismo patrón que `tables.js` (variable global + `module.exports`, sin compilación). Propuesta de nombre: `engines/graph.js`, global `CurriculumGraph`.

| Pieza                     | Contenido                                                                                                                             |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| `buildGraph(files)`       | Recibe los objetos JSON ya leídos y devuelve el grafo con índices (`byId`, `dependents`, profundidad). Sin `fetch` ni `localStorage`. |
| `validateGraph(graph)`    | Aplica V1–V20 y devuelve `{errors, warnings}`.                                                                                        |
| Consultas de §8           | Funciones puras que reciben `known`.                                                                                                  |
| Cargador (en otro módulo) | Lee `curriculum/index.json` con `fetch` y llama a `buildGraph`. Es lo único que depende del navegador.                                |

**Por qué basta.** Con 25–40 habilidades las operaciones son instantáneas; con 500 seguirían siendo lineales (O(nodos + aristas)). El tamaño medido de dos habilidades es de unos 5 KB cada una; 200 habilidades serían alrededor de 1 MB, razonable para una carga única que el service worker guarda en caché. Si algún día pesara de más, se puede cargar por dominio.

**Alternativas evaluadas y descartadas:**

| Alternativa                     | Por qué no ahora                                                                                                 |
| ------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| Neo4j u otra base de grafos     | Exige servidor y red. Rompe «sin servidor, sin cuenta, sin rastreo» y el modo sin conexión. El grafo es pequeño. |
| IndexedDB / SQLite en WASM      | Añade dependencia y una capa de acceso para consultas que son recorridos de un grafo de cientos de nodos.        |
| Librería de grafos (npm)        | Rompe «sin dependencias». Los algoritmos necesarios (DFS, cierre, frontera) ocupan unas decenas de líneas.       |
| JSON-LD / RDF                   | Pensado para publicar datos enlazados; no aporta aquí y complica la lectura.                                     |
| Un solo archivo grande generado | Requiere un paso de compilación. Es una optimización posible más adelante, si hiciera falta.                     |

**Cuándo se justificaría algo más** (criterio para reabrir): currículo multiusuario con edición colaborativa, o consultas que crucen datos de muchos niños. Ninguna de las dos aplica a uso familiar.

**Sin conexión.** Los archivos se leen con `fetch` y deben estar en la caché: ver CURRICULUM_ARCHITECTURE §7 (propuesta de `index.json` leído por el service worker).

## 11. Consecuencias de las decisiones ya tomadas

- **D7 (regla D):** `requires: ["fluency"]` significa nivel `derivable`; nunca `recalled`. Sobre un `fact_set` con `coverage` se cumple cuando la cobertura se cumple, y una vez cumplida se mantiene (H-28).
- **Q5 (columnas al final, decidido hoy):** la multiplicación en columnas se modela como habilidad `ar.mul.column_algorithm` con prerrequisitos `hard` en las estrategias de partir y duplicar y en el valor posicional, y se pone como destino de una ruta `path` («hacia el algoritmo»). No se recomienda antes de que esos nodos estén demostrados. Esta decisión se conserva aunque el padre quiera practicar las columnas antes: el padre puede pedirla («probar») sin que el grafo la proponga sola.
- **D6 (profundizar antes de acelerar):** la inferencia hacia atrás solo acelera tras transferencia en más de una representación (§8).

## 12. Supuestos y preguntas abiertas

| #   | Tipo     | Texto                                                                                                                                                                                                                |
| --- | -------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| S5  | Supuesto | Un `anyOf` cuenta como arista a cada miembro para detectar ciclos (V5).                                                                                                                                              |
| S6  | Supuesto | La fluidez y la retención no abren puertas salvo que `requires` lo diga. Es mi propuesta (§4).                                                                                                                       |
| S7  | Supuesto | Los grupos `path` solo desempatan; nunca bloquean.                                                                                                                                                                   |
| Q7  | Pregunta | **La inferencia hacia atrás: ¿se muestra al padre como «inferido, sin comprobar»?** Recomiendo que sí, siempre separado de lo demostrado. Si prefiere que el padre solo vea lo demostrado, es un cambio de interfaz. |
