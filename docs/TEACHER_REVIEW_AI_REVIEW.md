# Revisión pedagógica y técnica asistida por IA (borrador de contraste)

> **Estado:** BORRADOR de contraste. No sustituye la revisión humana del profesor de matemáticas de la familia (decisión D13).
> **Base documental consultada:** los **40 JSON de habilidades** en `curriculum/skills/`, los **40 JSON de ejercicios de ejemplo** en `curriculum/exercises/`, [common.schema.json](../curriculum/schema/common.schema.json), `curriculum/groups/`, [TEACHER_REVIEW_SHEET.md](TEACHER_REVIEW_SHEET.md), [INITIAL_LEARNING_JOURNEY.md](INITIAL_LEARNING_JOURNEY.md) (§2, §4, §5 y §9), [PLANNING_LOG.md](PLANNING_LOG.md) (decisiones D1–D13 y contexto de Belén y Simón), [ADAPTIVE_LEARNING_ENGINE.md](ADAPTIVE_LEARNING_ENGINE.md), [CURRICULUM_ARCHITECTURE.md](CURRICULUM_ARCHITECTURE.md), [KNOWLEDGE_GRAPH_DESIGN.md](KNOWLEDGE_GRAPH_DESIGN.md) y [REFERENCES.md](REFERENCES.md).
> **Propósito:** servir de referencia verificable con citas exactas de archivo y campo para contrastar con la revisión de la otra IA (sin acceso al mapa/JSON) y con la revisión del docente de la familia (D13).

**Contexto considerado:**

- **Belén:** 8 años, 3.º grado; entiende los conceptos pero no automatiza las tablas (atención/retención, TDAH); los temporizadores la ponen nerviosa; ritmo `gentle`.
- **Simón:** 6 años, 1.º grado; avanzado; profundizar antes de acelerar (D6); ritmo `standard`.
- **Nota sobre la estructura del repositorio:** los ejercicios de ejemplo **no** viven dentro de los JSON de `curriculum/skills/`; están en `curriculum/exercises/ex.*.json` y se enlazan desde el campo `assessment.criteria[].probeExercises` de cada habilidad.

---

## A. El orden y los prerrequisitos

### **A1.** ¿Los prerrequisitos **duros** son realmente imprescindibles? Señale los que serían solo recomendables.

- **Respuesta:** **Cambiaría** (hay 3 duros que deberían ser `soft`, 2 incoherencias de redundancia y 1 requisito duro faltante en una habilidad).
- **Evidencia en los archivos:**
  1. **[ar.mul.derive_by_doubling.json](../curriculum/skills/ar.mul.derive_by_doubling.json)** (`prerequisites`): exige `ar.prop.commutative` como `hard` y pone `ar.mul.arrays` como `soft`. Pero [ar.prop.commutative.json](../curriculum/skills/ar.prop.commutative.json) exige `ar.mul.arrays` como `hard`, así que `arrays` queda forzado como `hard` de forma indirecta (el `soft` es redundante). Además, eso **anula en silencio la ruta alternativa** `repeated_addition` de `facts_foundational` (ver A3). **Cambio:** pasar `ar.prop.commutative` a `soft`.
  2. **[ar.mul.area_model.json](../curriculum/skills/ar.mul.area_model.json)** (`prerequisites`): declara `ar.mul.arrays` como `soft`, pero ya depende en `hard` de `ar.mul.derive_by_partitioning`, que a su vez exige `ar.mul.arrays` en `hard`. No es un error pedagógico, pero el `soft` no hace nada en el grafo.
  3. **[ar.mul.equal_groups.json](../curriculum/skills/ar.mul.equal_groups.json)** (`prerequisites`): tiene `ar.addsub.join_separate` como `hard` (_«Juntar cantidades es lo que se repite»_). Es razonable, pero muchos niños (como Simón en su conversación en casa) comprenden 3 bolsas de 4 por conteo de grupos sin haber demostrado problemas formales de separar/restar (`join_separate` cubre juntar y quitar). Podría quedarse `hard` si solo evalúa juntar, o pasar a `soft` si se quiere respetar la separación estricta.
  4. **[ns.count.skip_count.json](../curriculum/skills/ns.count.skip_count.json)** (`prerequisites`): exige `ns.count.cardinality` como `hard`. Cantar saltos de 2, 5 y 10 en la tabla de cien o recta suele emerger en paralelo con la cardinalidad; solo para _saber cuántos saltos lleva_ hace falta cardinalidad. Aceptable como `hard` dado su `description` («sabiendo cuántos saltos lleva»), pero conviene vigilarlo.
  5. **Desajuste doc vs. JSON en `make_ten`:** [INITIAL_LEARNING_JOURNEY.md](INITIAL_LEARNING_JOURNEY.md) §4B dice _«`parts_of_ten` en nivel `derivable` antes de `make_ten`»_, pero [ar.addsub.make_ten.json](../curriculum/skills/ar.addsub.make_ten.json) (`prerequisites`) no incluye `"requires": ["fluency"]` en `ns.comp.parts_of_ten` (así que el motor solo exigirá `conceptual` y `procedural`, según [KNOWLEDGE_GRAPH_DESIGN.md](KNOWLEDGE_GRAPH_DESIGN.md) §4).

### **A2.** ¿Falta algún paso entre dos habilidades que usted vea que los niños necesitan?

- **Respuesta:** **Cambiaría** — faltan **4 puentes claros** visibles al leer los JSON:
  1. **Centenas / valor posicional hasta 1000** entre [ns.pv.equivalent_groupings.json](../curriculum/skills/ns.pv.equivalent_groupings.json) y [ar.mul.multiples_of_ten.json](../curriculum/skills/ar.mul.multiples_of_ten.json). Hoy [ns.pv.tens_and_ones.json](../curriculum/skills/ns.pv.tens_and_ones.json) (`objectives.o1`) llega solo **hasta 99** y `equivalent_groupings` solo agrupa decenas y unidades (`53 = 4 decenas y 13`). Sin embargo, `ar.mul.multiples_of_ten` salta de golpe a **centenas y millares** (`description`: `400 × 12 = 4800`; `objectives.o2`: `30 × 60`, `210 × 40`; `misconceptions.tack_zero.response`: «doce centenas») y [ex.mul.area_model.json](../curriculum/exercises/ex.mul.area_model.json) da `12 × 14 = 168`. O se añade un nodo de centenas (10 decenas = 1 centena), o se acota `multiples_of_ten` y `area_model` primero a 2×1 cifras.
  2. **Separar 2 cifras × 1 cifra de 2 cifras × 2 cifras** entre [ar.mul.derive_by_partitioning.json](../curriculum/skills/ar.mul.derive_by_partitioning.json), [ar.mul.area_model.json](../curriculum/skills/ar.mul.area_model.json) y [ar.mul.column_algorithm.json](../curriculum/skills/ar.mul.column_algorithm.json). Paradójicamente, `ex.mul.area_model` pide `12 × 14` (2×2 cifras, 4 productos parciales), mientras que `ex.mul.column_algorithm` pide `47 × 6` (2×1 cifras, `parameters: a: 12..99, b: 2..9`). Para un niño de 3.º (y especialmente Belén por carga de memoria de trabajo), el paso natural es **partir 2×1 cifras** (`47 × 6 = 40×6 + 7×6`) antes del rectángulo de 4 celdas (`12 × 14`).
  3. **Suma/resta de dos cifras (con reagrupación) antes de sumar productos parciales y llevar acarreos:** [ar.addsub.jumps_of_ten.json](../curriculum/skills/ar.addsub.jumps_of_ten.json) (`prerequisites`) **no exige ninguna habilidad de suma previa** (solo `ns.pv.ten_more_less` en `hard` y `ar.addsub.make_ten` en `soft`, cuya cadena dura no pasa por `join_separate` ni `facts_to_20`). Y al revés: [ar.mul.area_model.json](../curriculum/skills/ar.mul.area_model.json) pide sumar productos parciales (`o2`, p. ej. `100 + 40 + 20 + 8`), pero **ni siquiera incluye** `ar.addsub.jumps_of_ten` ni `ar.addsub.facts_to_20` como prerrequisito.
  4. **Estrategias de resta hasta 20** antes de [ar.addsub.facts_to_20.json](../curriculum/skills/ar.addsub.facts_to_20.json): el nodo dice «Hechos de suma **y resta** hasta 20», pero sus tres puertas en `prerequisites.anyOf` (`counting_on`, `make_ten`, `doubles_near_doubles`) son solo de suma, y [ar.addsub.inverse_relation.json](../curriculum/skills/ar.addsub.inverse_relation.json) («Restar es sumar al revés») ni siquiera es prerrequisito `soft` de `facts_to_20`.

### **A3.** `ar.mul.derive_by_doubling` exige `commutative` como duro. ¿Está de acuerdo?

- **Respuesta:** **Cambiaría** (pasarlo a `soft`).
- **Evidencia en los archivos:**
  - En [ar.mul.derive_by_doubling.json](../curriculum/skills/ar.mul.derive_by_doubling.json) (`prerequisites`), `ar.prop.commutative` es `hard` con la razón _«Duplicar usa que el orden no importa»_.
  - Sin embargo, sus propios objetivos (`o1`: ×4 duplicando dos veces; `o2`: ×3 como doble + un grupo) y su ejercicio [ex.mul.derive_by_doubling.json](../curriculum/exercises/ex.mul.derive_by_doubling.json) (_«Sabes 2 × 7 = 14. ¿Cuánto es 4 × 7?»_) funcionan directamente duplicando el factor par **sin** conmutatividad.
  - Además, como se señaló en A1, tener `commutative` como `hard` arrastra `ar.mul.arrays` como `hard`, contradiciendo el `soft` que el propio archivo declaró en `ar.mul.arrays` y cerrando el paso a un niño que llegó a `facts_foundational` por `repeated_addition`. Dejar `ar.prop.commutative` en `soft` permite derivar `4 × 7` desde `2 × 7` y luego usar conmutatividad para abarcar `7 × 4` (como ya hace [ar.mul.facts_derived.json](../curriculum/skills/ar.mul.facts_derived.json), donde `commutative` sí es `soft`).

### **A4.** `ar.addsub.facts_to_20` se abre con cualquiera de tres estrategias, incluida «contar desde el mayor». ¿Debería exigir una estrategia de razonamiento (doble o diez)?

- **Respuesta:** **Cambiaría** (exigir `make_ten` o `doubles_near_doubles` — es decir, sacar `counting_on` del `anyOf` duro — y añadir `ar.addsub.inverse_relation` al menos como `soft`).
- **Evidencia en los archivos:**
  - En [ar.addsub.facts_to_20.json](../curriculum/skills/ar.addsub.facts_to_20.json) (`prerequisites`), `anyOf` incluye `ar.addsub.counting_on`, pero el propio `rationale` dice _«Basta una estrategia de razonamiento»_ y `concept` cita las tres fases de Baroody (VdW p. 219: contar → razonar → recordar).
  - Contar desde el mayor (`counting_on`) sigue siendo **Fase 1 (conteo)**, útil para `+1, +2, +3`, pero ineficiente y propensa a errores para `8 + 7` o `9 + 6`. El propio `misconceptions.finger_forever` del archivo advierte: _«Sigue contando con los dedos todos los hechos — no pasa de la fase de contar aunque los practica»_.
  - Con el perfil de **Belén** (TDAH / retención), abrir la práctica de hechos solo con `counting_on` corre el riesgo de fijar el conteo con dedos en lugar de construir relaciones. Mejor exigir `anyOf: ["ar.addsub.make_ten", "ar.addsub.doubles_near_doubles"]` (estrategias reales de Fase 2) y dejar `counting_on` como prerrequisito `soft` (o puerta solo para hechos +1/+2).

### **A5.** `ar.mul.column_algorithm` exige solo el modelo de área como duro; los hechos derivados son recomendados. ¿Le parece bien?

- **Respuesta:** **De acuerdo con matices** (mantener `recalled` fuera de los requisitos duros por D7 y por Belén, pero valorar exigir `ar.mul.facts_derived` en nivel `derivable` o acotar el inicio del algoritmo a multiplicadores fundamentales).
- **Evidencia en los archivos:**
  - En [ar.mul.column_algorithm.json](../curriculum/skills/ar.mul.column_algorithm.json) (`prerequisites`), exige `ar.mul.area_model` (`hard`), y deja `ar.addsub.jumps_of_ten` (`soft`) y `ar.mul.facts_derived` (`soft`).
  - Por cierre transitivo (`area_model` → `derive_by_partitioning` → `facts_foundational`), el niño **ya** tiene `facts_foundational` en `fluency` (`derivable`, no `recalled`, por D7) y `derive_by_partitioning`.
  - **El matiz clave para Belén (TDAH / memoria de trabajo):** el ejemplo [ex.mul.column_algorithm.json](../curriculum/exercises/ex.mul.column_algorithm.json) es `47 × 6`. Ahí **ambos** hechos (`7 × 6` y `4 × 6`) son derivados. Si un niño con carga atencional alta tiene que derivar `7 × 6` en tres pasos, recordar el acarreo `4`, derivar `4 × 6` y luego sumar `24 + 4`, pierde el hilo del algoritmo y se frustra.
  - **Propuesta concreta:** respetar D7 (nunca exigir rapidez/`recalled`), y elegir una de dos salidas limpias:
    1. Poner `ar.mul.facts_derived` como `hard` con `"requires": ["conceptual", "procedural"]` (sabe derivarlos sin necesitar recordarlos rápido), **o**
    2. Dejar `facts_derived` en `soft`, pero restringir la primera etapa de ejercicios de `column_algorithm` a multiplicadores fundamentales (`b ∈ {2, 5}`) y pasar `ar.addsub.jumps_of_ten` a `hard` para que el acarreo no falle.

### **A6.** ¿Hay habilidades que **sobran** para llegar a multiplicar con comprensión?

- **Respuesta:** **De acuerdo** (ninguna sobra del grafo general; solo hay una que no es necesaria _para multiplicar_, pero sí para la ruta completa de 1.º–3.º).
- **Evidencia en los archivos:**
  - El camino duro hacia `ar.mul.equal_groups` y `ar.mul.facts_derived` en [INITIAL_LEARNING_JOURNEY.md](INITIAL_LEARNING_JOURNEY.md) §2 está muy limpio gracias a la corrección de la Etapa 6 (`ns.count.group_as_unit` separado de `ns.pv.unitizing_ten`, ver [PLANNING_LOG.md](PLANNING_LOG.md) Etapa 6).
  - Para llegar a multiplicar con comprensión (`ar.mul.facts_derived`) el grafo **no** obliga a pasar por `ns.cmp.order_numbers`, `ns.cmp.one_two_more_less`, `ar.addsub.part_part_whole`, `ar.addsub.inverse_relation`, `ar.addsub.facts_to_20` ni `ar.addsub.jumps_of_ten` — todas son ramas útiles para sentido numérico, suma/resta y valor posicional, y no estorban porque el grafo es no lineal.
  - Si acaso, [ns.rep.subitize.json](../curriculum/skills/ns.rep.subitize.json) y [ns.count.sequence.json](../curriculum/skills/ns.count.sequence.json) tienen **criterios de dominio sobredimensionados** (ver E1), no es que sobren como nodos.

---

## B. Los hechos de multiplicar

### **B1.** Pusimos ×10 entre los fundamentales (con ×0, ×1, ×2, ×5). ¿Está de acuerdo, o prefiere derivar el 10 y el 9 de otra manera?

- **Respuesta:** **De acuerdo.**
- **Evidencia en los archivos:**
  - [ar.mul.facts_foundational.json](../curriculum/skills/ar.mul.facts_foundational.json) agrupa `×1, ×2, ×5, ×10 y ×0`, coincidiendo con `TABLE_ORDER` (`1, 2, 5, 10, 3, 4, 9, 6, 7, 8`) ya implementado en `tables.js` ([PLANNING_LOG.md](PLANNING_LOG.md) Etapa 2; [INITIAL_LEARNING_JOURNEY.md](INITIAL_LEARNING_JOURNEY.md) §9) y con la calibración de ventana personal con `×1` y `×10` en [ADAPTIVE_LEARNING_ENGINE.md](ADAPTIVE_LEARNING_ENGINE.md) §6.
  - Pedagógicamente funciona muy bien: en `×10` el niño se apoya en contar de 10 en 10 y en decenas (`ns.pv.ten_more_less` como `soft`), y tener `×10` como fundamental hace trivial derivar `×9` (`10 × n − n`) y `×5` (mitad de `×10`).
  - **Única cautela (ya recogida en el JSON):** reforzar la concepción errónea `add_zero_ten` en `ar.mul.facts_foundational.json` para que entienda «7 decenas = 70» y no memorice «pon un cero», y recordar que `tables.js` hoy **no incluye ×0** ([INITIAL_LEARNING_JOURNEY.md](INITIAL_LEARNING_JOURNEY.md) §9), así que ×0 necesitará actividad propia para no quedarse sin evidencia de fluidez.

### **B2.** ¿Los hechos derivados se reparten bien entre «duplicar» y «partir»? ¿Falta otra estrategia que usted enseñe?

- **Respuesta:** **Cambiaría** (falta explicitar la **compensación / «un grupo menos»** para `×9`, y los **cuadrados** como anclas).
- **Evidencia en los archivos:**
  - [ar.mul.derive_by_doubling.json](../curriculum/skills/ar.mul.derive_by_doubling.json) cubre `×4` (doble del doble), `×8` (triple doble) y `×3` (doble + un grupo).
  - [ar.mul.derive_by_partitioning.json](../curriculum/skills/ar.mul.derive_by_partitioning.json) solo describe **partir y sumar** (`description`: _«partiendo un factor en partes que ya se conocen (7 × 6 es 5 × 6 y 2 × 6) y sumar»_; `objectives.o2`: _«Sumar los dos productos»_).
  - **Qué falta:**
    1. **Restar un grupo (compensar desde ×10 para ×9, o desde ×5 para ×4):** curiosamente, [ar.mul.facts_derived.json](../curriculum/skills/ar.mul.facts_derived.json) (`concept`) y [INITIAL_LEARNING_JOURNEY.md](INITIAL_LEARNING_JOURNEY.md) §5 paso 8 sí mencionan `×10 menos un grupo` y `5 × 6 menos 6`, ¡pero ni `derive_by_doubling` ni `derive_by_partitioning` incluyen restar un grupo en sus `description`/`objectives`! Para **Belén**, `9 × n = 10 × n − n` es la estrategia más agradecida de toda la tabla del 9 (y reduce a cero la necesidad de memorizarla). No hace falta crear un nodo nuevo: basta ampliar `ar.mul.derive_by_partitioning` a «Partir o ajustar un factor (sumando o restando un grupo)».
    2. **Hechos cuadrados (`3×3, 4×4, 6×6, 7×7, 8×8`) como anclas** (mencionado de pasada en `ar.mul.facts_derived.json` `misconceptions.memorize_isolated.signals`: _«ni se ayuda de 7 × 7»_): en el aula muchos niños recuerdan `6×6=36`, `7×7=49`, `8×8=64` mucho antes que `6×7` o `7×8`, y derivan vecinos desde ahí. Conviene mencionarlo en `strategies` de `derive_by_partitioning` o `facts_derived`.

### **B3.** La división se plantea como «repartir» y «formar grupos», y luego «factor que falta». ¿Es el orden que usted usaría?

- **Respuesta:** **De acuerdo.**
- **Evidencia en los archivos:**
  - [ar.div.sharing.json](../curriculum/skills/ar.div.sharing.json) (partitiva: repartir entre amigos) y [ar.div.grouping.json](../curriculum/skills/ar.div.grouping.json) (cuotitiva: cuántas bolsas caben) dependen en `hard` de `ar.mul.equal_groups`, están enlazadas con `contrasts` y agrupadas sin orden en `grp.cluster.div_meanings`. Luego [ar.div.inverse_of_mult.json](../curriculum/skills/ar.div.inverse_of_mult.json) abre con `anyOf: [sharing, grouping]`.
  - **Dos mejoras menores:**
    1. Si `inverse_of_mult` abre con **solo una** de las dos (`anyOf`), el motor debería asegurar que el niño acabe viendo **ambos** significados (hoy `sharing` y `grouping` solo tienen `contrasts`, así que si alguien hace `sharing → inverse_of_mult`, nada obliga a que vea `grouping`, que es el significado necesario para estimar cocientes en división larga y fracciones).
    2. `ar.div.grouping.json` menciona el resto en `description` (_«y cuánto sobra»_), pero ni su `objectives`, ni `misconceptions`, ni [ex.div.grouping.json](../curriculum/exercises/ex.div.grouping.json) (`24 ÷ 6`) trabajan restos. Conviene decidir si el resto va aquí (con un objetivo y una concepción errónea sobre qué hacer con lo que sobra) o se saca para no mezclar división exacta con resto.

---

## C. Valor posicional y cálculo

### **C1.** ¿El valor posicional (decenas y unidades, agrupaciones equivalentes, diez más / diez menos) está en el lugar correcto?

- **Respuesta:** **De acuerdo con matices** (el tramo hasta 99 está muy bien ubicado; el hueco está entre 99 y las centenas que pide la Capa 7–8).
- **Evidencia en los archivos:**
  - La progresión `ns.count.group_as_unit` (Capa 3) → `ns.pv.unitizing_ten` (Capa 4) → `ns.pv.tens_and_ones` (Capa 5) → `ns.pv.equivalent_groupings` y `ns.pv.ten_more_less` (Capa 6) es pedagógicamente impecable y respeta VdW cap. 11 y F&D cap. 1. Además, separar `group_as_unit` de `unitizing_ten` evita bloquear la multiplicación temprana por el valor posicional.
  - **Dos puntos a revisar:**
    1. En [ns.pv.tens_and_ones.json](../curriculum/skills/ns.pv.tens_and_ones.json), `ns.rep.numerals` (Capa 3) cubre solo **0 a 20** (`description`: _«cifras del 0 al 20»_), mientras que `tens_and_ones` cubre **hasta 99** (`o1`) e incluye leer/escribir esos números. Eso está bien si los ejercicios de `tens_and_ones` trabajan explícitamente los nombres de las decenas (30, 40… 90).
    2. Como ya se vio en A2, **falta el salto a centenas** antes de [ar.mul.multiples_of_ten.json](../curriculum/skills/ar.mul.multiples_of_ten.json) (Capa 7), que salta de `equivalent_groupings` (hasta 99) a `400 × 12 = 4800`.

### **C2.** ¿Los saltos de diez en la recta vacía tienen sentido antes de las columnas, tal como están?

- **Respuesta:** **De acuerdo en el orden; cambiaría sus prerrequisitos y su `misconception`.**
- **Evidencia en los archivos:**
  - Pedagógicamente, trabajar [ar.addsub.jumps_of_ten.json](../curriculum/skills/ar.addsub.jumps_of_ten.json) (Capa 7) antes del algoritmo en columnas (Capa 9) tiene total sentido y es coherente con D8 y F&D cap. 8: construye cálculo mental en decenas sin perder la magnitud del número (además, la recta vacía ayuda mucho visualmente en TDAH porque externa los pasos intermedios sin saturar la memoria de trabajo).
  - **Tres ajustes necesarios en el JSON:**
    1. Añadir al menos un prerrequisito `hard` de suma/resta básica (`ar.addsub.join_separate` o `ar.addsub.facts_to_20`), porque ahora mismo solo exige `ns.pv.ten_more_less` (`hard`) y `ar.addsub.make_ten` (`soft`).
    2. Corregir `misconceptions.splits_all` (ver D1): descomponer `28 + 44` en `20 + 40` y `8 + 4` **no es una concepción errónea**, es una estrategia inventada válida.
    3. Revisar que `jumps_of_ten` también sea `soft` (o `hard`) de [ar.mul.area_model.json](../curriculum/skills/ar.mul.area_model.json), ya que sumar productos parciales (`100 + 40 + 20 + 8` o `240 + 42`) depende de sumar números de dos/tres cifras.

### **C3.** La multiplicación en columnas queda **al final** (decisión de la familia). ¿Qué lagunas ve más probables antes de llegar ahí?

- **Respuesta:** Respetando **D8** (columnas al final, tras estrategias y valor posicional), al revisar el recorrido de [INITIAL_LEARNING_JOURNEY.md](INITIAL_LEARNING_JOURNEY.md) §5 (pasos 8 → 9 → 10) y los JSON de Capas 7–9, las **5 lagunas más probables** antes de [ar.mul.column_algorithm.json](../curriculum/skills/ar.mul.column_algorithm.json) son:
  1. **El salto del paso 8 al paso 10 (de hechos de 1 cifra a `40 × 12` y `12 × 14`):** en §5 paso 10 se pasa sin transición de derivar `4 × 6` a `40 bolsas de 12 tesoros` (`multiples_of_ten`) y rectángulo partido (`area_model`). Falta el escalón intermedio de **2 cifras × 1 cifra** (`24 × 3` o `47 × 6`) con bloques/rectángulo antes de 2×2 cifras.
  2. **Ausencia de centenas en valor posicional:** en `ex.mul.column_algorithm` (`47 × 6 = 282`), el resultado ya tiene **centenas** y hay un reagrupamiento de decenas a centenas (`24 decenas + 4 decenas = 28 decenas = 2 centenas y 8 decenas`), pero el valor posicional del currículo termina en 99 (`ns.pv.tens_and_ones`).
  3. **Sumar productos parciales y sumar el acarreo mentalmente:** en `47 × 6`, el niño debe hacer `4 × 6 = 24` y luego `24 + 4 = 28` mentalmente mientras mantiene el valor de las decenas. Hoy `ar.addsub.jumps_of_ten` es solo `soft` en `column_algorithm` y ni siquiera aparece en `area_model`, y no hay suma con paso de decena de 2 cifras + 1 cifra (`24 + 8`, `56 + 7`).
  4. **Sobrecarga de memoria de trabajo si `facts_derived` no es `derivable` (específico para Belén):** sin poder derivar ágilmente `7 × 6` o `8 × 7`, el algoritmo en columnas se rompe aunque haya entendido el modelo de área.
  5. **Inconsistencia entre `area_model` (2×2 cifras) y `column_algorithm` (2×1 cifras en el ejemplo, pero «varias cifras» en la descripción):** si en `column_algorithm` se llega a 2×2 cifras (`47 × 26`), aparece una barrera clásica nueva —el cero posicional de la segunda fila parcial— que no está cubierta ni en `objectives` ni en `misconceptions`.

---

## D. Concepciones erróneas

### **D1.** Las concepciones erróneas listadas (campo `misconceptions`), ¿son las que usted ve en el aula?

- **Respuesta:** **Cambiaría** (la mayoría son acertadas y fieles al aula —p. ej. `add_instead`, `zero_one_rule`, `digit_as_ones`, `reverse_digits`, `recount`, `keyword`—, pero **26 de las 40 habilidades solo listan 1 error**, solo 2 ejercicios tienen `distractorErrors`, y hay **4 imprecisiones concretas** en los JSON):
  1. **[ar.addsub.jumps_of_ten.json](../curriculum/skills/ar.addsub.jumps_of_ten.json)** (`misconceptions.splits_all`): etiqueta _«Para 28 + 44 suma 20 + 40 y 8 + 4»_ como concepción errónea. Eso es una **estrategia válida** (descomposición por valor posicional), no un error. En el motor ([ADAPTIVE_LEARNING_ENGINE.md](ADAPTIVE_LEARNING_ENGINE.md) §10), etiquetarlo como `errorTag` activaría remediación cuando el niño acertó razonando bien. (El error real al partir ambos números aparece en la **resta**: `42 − 18 → 40 − 10 = 30, 8 − 2 = 6 → 36`).
  2. **[ns.pv.ten_more_less.json](../curriculum/skills/ns.pv.ten_more_less.json)** (`misconceptions.digit_rule`): dice _«Aplica "añade un cero" o cambia la cifra equivocada»_ y la respuesta menciona decimales (_«expira con decimales (VdW p. 304)»_). «Añade un cero» es un error de **multiplicar por 10**, no de sumar/restar 10. En `+10 / −10` el error real es cambiar las unidades (`47 + 10 = 48`), añadir un cero al final (`47 + 10 = 470`) o atascarse en el cambio de decena/centena (`93 + 10`).
  3. **[ar.mul.multiples_of_ten.json](../curriculum/skills/ar.mul.multiples_of_ten.json)** (`misconceptions.tack_zero.signals`): dice _«se equivoca en 2,5 × 10»_, pero los decimales no existen en este currículo; la señal observable aquí debería ser `40 × 50 = 200` (olvidar que `4 × 5 = 20` ya trae un cero y contar mal los ceros) o no saber explicar cuántos grupos de 100 hay.
  4. **[ex.count.cardinality.json](../curriculum/exercises/ex.count.cardinality.json)** (`distractorErrors`): mapea `answer = quantity + 1` al error `recount`. Volver a contar (`recount`) es una conducta (empezar otra vez desde 1 al preguntar «¿cuántos hay?»), no contestar `n + 1`.

### **D2.** ¿Cuáles faltan? (Anote las 3 más frecuentes en 3.º grado.)

Pensando en 3.º grado (y especialmente en el perfil de **Belén**):

1. **En multiplicación en columnas (`ar.mul.column_algorithm`):** **sumar el acarreo antes de multiplicar** (en `47 × 6`: `6×7=42`, llevo 4, y hace `(4+4)×6 = 48` en vez de `4×6+4 = 28`), y en 2×2 cifras **no desplazar la segunda fila parcial** (olvidar el valor de decena / el 0 posicional).
2. **En hechos derivados y estrategias (`ar.mul.facts_derived`, `derive_by_doubling`, `derive_by_partitioning`):**
   - **Sumar el factor en lugar de los grupos al derivar:** p. ej. `3 × 7 = (2 × 7) + 1 = 15` o `7 × 6 = (5 × 6) + 2 = 32` (error frecuentísimo cuando un niño aprende la frase «doble y uno más» o «5 y 2» y suma 1 o 2 unidades en vez de 1 o 2 grupos de 6).
   - **Desliz a un hecho vecino / confusión de tabla:** p. ej. `6 × 7 = 48` o `7 × 8 = 54` (confusión entre `6×9` y `7×8`), típico cuando la atención fluctúa y se intenta tirar de memoria verbal sin ancla estratégica.
3. **En resta con dos cifras / valor posicional (`ar.addsub.jumps_of_ten`, `ns.pv.equivalent_groupings`) y división (`ar.div.sharing`, `ar.div.grouping`):**
   - **Restar siempre la cifra menor de la mayor** (`42 − 18 = 36` porque `8 − 2 = 6`).
   - En división: **invertir dividendo y divisor** (creer que `6 ÷ 24` es lo mismo que `24 ÷ 6`, sobre-generalizando `ar.prop.commutative` a la división) e **ignorar o sumar mal el residuo**.

### **D3.** Las respuestas sugeridas (qué hacer cuando aparece una), ¿las usaría?

- **Respuesta:** **De acuerdo con matices.**
- **Evidencia en los archivos:**
  - En general las respuestas (`misconceptions[].response`) son respetuosas, no culpan al niño y cumplen el principio P13/P26 de cambiar representación o estrategia en lugar de repetir (ejemplos muy buenos: `ar.mul.equal_groups.json` `count_ones` → _«Esconder los objetos dentro de las bolsas y contar de a ocho»_; `ar.mul.facts_foundational.json` `zero_one_rule` → _«Contar historias: seis platos vacíos»_; `ar.addsub.counting_on.json` `count_all` → _«Esconder el primer grupo y contar a partir de él»_).
  - **Tres detalles a afinar para la app y para Belén:**
    1. Varias respuestas son **consejos para un adulto en papel/manipulativo físico**, no acciones ejecutables por la app (p. ej. `ns.rep.numerals.json`: _«Dibujar en arena o con plastilina»_; `ns.count.one_to_one.json`: _«objetos que se puedan mover»_). Como [ADAPTIVE_LEARNING_ENGINE.md](ADAPTIVE_LEARNING_ENGINE.md) §10 paso 1 dice _«Se ofrece la respuesta que el currículo define para ella»_, conviene distinguir qué hace la app en pantalla y qué se sugiere al padre.
    2. Algunas respuestas son demasiado breves o genéricas para disparar una intervención concreta (p. ej. `ar.mul.facts_derived.json`: _«Volver a las estrategias y a los fundamentales; no más repetición»_ — ¿cuál estrategia concreta para `7 × 8`?).
    3. **Hueco de conexión con el motor:** en `curriculum/exercises/`, solo **2 de los 40** ejercicios (`ex.count.cardinality` y `ex.mul.equal_groups`) tienen `distractorErrors`. Mientras no se añadan `distractorErrors` al resto en la implementación, el paso 1 de remediación del motor (§10) prácticamente nunca se disparará.

---

## E. Criterios de dominio

### **E1.** Los umbrales (por ejemplo, 4 éxitos en 2 días distintos) son iguales para todas las habilidades. ¿Cuáles deberían ser más exigentes o más ligeros?

- **Respuesta:** **Cambiaría** — al inspeccionar los 40 JSON se confirma que usan exactamente **3 plantillas idénticas** por `type` (`big_idea`/`concept` = 18 nodos; `skill`/`strategy` = 18 nodos; `fact_set` = 4 nodos). Eso genera desajustes claros:
  - **Más ligeros (sobreexigidos hoy):**
    1. **[ns.rep.subitize.json](../curriculum/skills/ns.rep.subitize.json):** pide `conceptual` (4 sin ayuda, 2 días, 2 rep.) + `procedural` (5 sin ayuda) + `transfer` (2 rep.) = 11 éxitos sin ayuda. Pero [REFERENCES.md](REFERENCES.md) P3 dice expresamente que subitizar es **fluidez perceptiva, no comprensión**. Debería bastar `procedural`/perceptual sin `transfer` complejo.
    2. **[ns.count.sequence.json](../curriculum/skills/ns.count.sequence.json):** igualmente [REFERENCES.md](REFERENCES.md) P1 dice que es un procedimiento memorizado; pedir 4 `conceptual` + 2 `transfer` en 2 representaciones infla el requisito.
    3. **[ar.mul.area_model.json](../curriculum/skills/ar.mul.area_model.json) y [ar.mul.column_algorithm.json](../curriculum/skills/ar.mul.column_algorithm.json):** cada problema es largo (varios pasos). Pedir 4 conceptual + 5 procedimental + 2 transferencia = **11 ejercicios sin ayuda** es mucho para Belén en ritmo `gentle` (8 actividades/sesión, ver [ADAPTIVE_LEARNING_ENGINE.md](ADAPTIVE_LEARNING_ENGINE.md) §9). Con 3 conceptuales + 3–4 procedimentales en 2–3 días distintos (y menos problemas por sesión) se evita fatiga atencional.
  - **Más exigentes o mejor especificados (subexigidos o ambiguos hoy):**
    1. **Los 4 `fact_set` (`parts_of_ten`, `facts_to_20`, `facts_foundational`, `facts_derived`):**
       - **Inconsistencia directa entre JSON y motor:** los 4 JSON declaran `mastery.fluency: { minCorrectUnaided: 3, minDistinctDays: 3 }`, pero [ADAPTIVE_LEARNING_ENGINE.md](ADAPTIVE_LEARNING_ENGINE.md) §6 define tanto `derivable` como `recalled` con **2 días distintos** (no 3). Hay que alinear ambos documentos.
       - **Cobertura del conjunto:** `minDistinctProblems: 4` en `procedural` y `minCorrectUnaided: 3` en `fluency` es demasiado bajo si se aplica al nodo entero (`facts_derived` tiene 15 hechos conmutativos de ×3 a ×9; acertar 3 problemas de la tabla del 3 no demuestra dominio de ×7 ni ×8). Debe quedar explícito en el esquema que `fluency` se evalúa **por hecho** (o exigir cobertura mínima por familia de tabla).
       - **Falta `transfer` en los `fact_set`:** ninguno de los 4 `fact_set` declara `transfer` en `mastery`, pese a que [ADAPTIVE_LEARNING_ENGINE.md](ADAPTIVE_LEARNING_ENGINE.md) §7 usa variación de forma/historia/factor faltante para detectar `fluency_without_concept` y `tied_to_form`.
    2. **Ideas grandes (`cardinality`, `part_whole`, `group_as_unit`, `unitizing_ten`):** su `retention.minDaysSinceFirstSuccess` es solo **7 días**, más corto que los 14 días de los `fact_set`, cuando son pilares estructurales (14 días sería más prudente).

### **E2.** **Hechos básicos:** se distingue «derivable» (los resuelve con una estrategia, sin límite de tiempo) de «recordado» (además, rápido según el propio niño). ¿Es razonable?

- **Respuesta:** **De acuerdo (es uno de los mayores aciertos del diseño).**
- **Evidencia en los archivos:**
  - Alineado con **D7** ([PLANNING_LOG.md](PLANNING_LOG.md)), [CURRICULUM_ARCHITECTURE.md](CURRICULUM_ARCHITECTURE.md) §5 y [ADAPTIVE_LEARNING_ENGINE.md](ADAPTIVE_LEARNING_ENGINE.md) §6:
    - Separa comprensión/razonamiento (`derivable`: 3 éxitos sin ayuda en 2 días, sin límite de tiempo) de automatización (`recalled`: además `responseMode: type` dentro de `recallWindowMs` calibrado con `×1` y `×10` del propio niño, con tope `3000–8000 ms` y 5 s iniciales por D12).
    - El tiempo **nunca** penaliza ni bloquea puertas (`requires: ["fluency"]` equivale a `derivable`, nunca a `recalled`, [KNOWLEDGE_GRAPH_DESIGN.md](KNOWLEDGE_GRAPH_DESIGN.md) §11).
  - **Para Belén (TDAH + ansiedad con cronómetro):** encaja a la perfección. Un niño con TDAH tiene variabilidad atencional inter-ensayo (un día puede tardar 6 s en un hecho que sabe solo porque se distrajo 2 s); que eso **no** baje el nivel y que el cronómetro sea invisible evita el bloqueo emocional.
  - **Dos observaciones técnicas menores:**
    1. Resolver el desajuste **2 días vs. 3 días** entre `ADAPTIVE_LEARNING_ENGINE.md` §6 y `mastery.fluency.minDistinctDays: 3` en los 4 JSON.
    2. En la calibración (`clamp(2 × mediana, 3000, 8000)`), vigilar si `8000 ms` como techo es suficiente si Belén escribe despacio en tablet/teclado; y en el caso de niños con TDAH, usar **mediana** (como ya proponen) es ideal porque ignora picos aislados de distracción.

### **E3.** Las edades orientativas, ¿le parecen razonables? (Solo guían; no bloquean nada.)

- **Respuesta:** **De acuerdo con 2 ajustes puntuales.**
- **Evidencia en los archivos:**
  - Revisados los 40 rangos `age.typical` en [INITIAL_LEARNING_JOURNEY.md](INITIAL_LEARNING_JOURNEY.md) §2: no hay ninguna inversión de edad respecto a prerrequisitos duros y las edades encajan bien con 1.º–4.º de primaria, respetando [CURRICULUM_ARCHITECTURE.md](CURRICULUM_ARCHITECTURE.md) §6 (no bloquean ni comparan a Belén con Simón).
  - **Ajustes sugeridos:**
    1. **[ar.mul.facts_derived.json](../curriculum/skills/ar.mul.facts_derived.json)** (`[8, 10]`): razonable para Belén (8 años, 3.º), pero en muchos currículos el inicio de `×3` y `×4` empieza en 7–8; `[7, 10]` evita que un padre vea `[8, 10]` y sienta prisa o freno.
    2. **[ar.mul.multiples_of_ten.json](../curriculum/skills/ar.mul.multiples_of_ten.json)** (`[9, 11]`), **[ar.mul.area_model.json](../curriculum/skills/ar.mul.area_model.json)** (`[9, 11]`) y **[ar.mul.column_algorithm.json](../curriculum/skills/ar.mul.column_algorithm.json)** (`[9, 12]`): son realistas para multiplicación de 2×2 cifras, aunque en 3.º grado (8–9 años) muchos colegios ya introducen `2×1` cifras (`47 × 6`). Si se parte en 2×1 y 2×2, `2×1` encaja en `[8, 10]` y `2×2` en `[9, 11]`.

---

## F. Ejercicios y lenguaje

### **F1.** Los enunciados de ejemplo, ¿son claros para un niño de esa edad? Señale los confusos.

- **Respuesta:** **Cambiaría varios enunciados** (y hay un problema estructural de `evidenceMap` en 17 ejercicios).
- **Enunciados confusos o mejorables en `curriculum/exercises/` (especialmente pensando en lectura clara y baja carga cognitiva para TDAH):**
  1. **[ex.count.sequence.json](../curriculum/exercises/ex.count.sequence.json):** _«Cuenta con el loro hasta donde llegue el tesoro.»_ — Vago: no dice qué número hay que escribir ni cómo interactúa con `responses: ["type_number"]`.
  2. **[ex.count.group_as_unit.json](../curriculum/exercises/ex.count.group_as_unit.json):** _«Hay 3 bolsas con 4 gemas cada una. ¿Cuántas bolsas hay y cuántas gemas en total?»_ — Pregunta algo que acaba de afirmar literalmente («Hay 3 bolsas… ¿Cuántas bolsas hay?») y hace **dos preguntas en una sola frase** (malo para TDAH y ambiguo para `type_number`). Mejor mostrar el dibujo sin decir el número en el texto y pedir los dos datos en dos pasos separados.
  3. **[ex.pv.equivalent_groupings.json](../curriculum/exercises/ex.pv.equivalent_groupings.json):** _«Cambia una decena por diez unidades. ¿Cuántas decenas y unidades quedan en 53?»_ — Pide dos respuestas a la vez («decenas y unidades»), ambiguo para un solo campo numérico (`type_number`).
  4. **[ex.mul.multiples_of_ten.json](../curriculum/exercises/ex.mul.multiples_of_ten.json):** _«Si 4 × 12 = 48, ¿cuánto es 400 × 12? Explica por qué.»_ — Usa 12 y 400/4800 (fuera de lo trabajado en valor posicional) y mezcla cálculo + explicación en una sola consigna.
  5. **[ex.mul.column_algorithm.json](../curriculum/exercises/ex.mul.column_algorithm.json):** _«Multiplica 47 × 6 en columnas y explica de dónde sale cada cifra que llevas.»_ — Doble demanda en una sola frase; con TDAH conviene separar pantalla 1 (resolver) y pantalla 2 (elegir/explicar de dónde salió el 4).
  6. **[ex.mul.arrays.json](../curriculum/exercises/ex.mul.arrays.json)**, **[ex.mul.derive_by_partitioning.json](../curriculum/exercises/ex.mul.derive_by_partitioning.json)** y **[ex.prop.commutative.json](../curriculum/exercises/ex.prop.commutative.json):** usan la palabra **«arreglo»** (ver F2) y en `derive_by_partitioning` _«en 5 × 6 y otra parte»_ queda algo vago para 8 años.
  7. **[ex.rep.numerals.json](../curriculum/exercises/ex.rep.numerals.json):** _«Une cada cifra con el grupo…»_ — La habilidad llega hasta 20; del 10 al 20 son **números**, no «cifras».
  8. **[ex.rep.five_and_ten.json](../curriculum/exercises/ex.rep.five_and_ten.json):** _«¿Cuántos espacios faltan para llenar los 10?»_ — Suena más natural _«¿Cuántos faltan para llegar a 10?»_ o _«para llenar la caja de 10»_.
  9. **[ex.addsub.jumps_of_ten.json](../curriculum/exercises/ex.addsub.jumps_of_ten.json)**, **[ex.count.on_and_back.json](../curriculum/exercises/ex.count.on_and_back.json)** y **[ex.mul.repeated_addition.json](../curriculum/exercises/ex.mul.repeated_addition.json):** _«¿Dónde llegas?»_ → más natural en español _«¿A qué número llegas?»_.
  10. **Desajuste crítico de evaluación (`evidenceMap` vs. `probeExercises`):** en **17 ejercicios** (incluyendo `ex.mul.facts_foundational`, `ex.mul.facts_derived`, `ex.addsub.facts_to_20`, `ex.mul.derive_by_doubling`, `ex.mul.derive_by_partitioning`, `ex.mul.area_model`, `ex.mul.column_algorithm`), el ejercicio solo pregunta el resultado (p. ej. _«¿Cuánto es 7 × 8?»_, `responses: ["type_number"]`) y su `evidenceMap` solo apunta a `e_proc` — **no** a `e_conc`. Sin embargo, los JSON de habilidad los citan en `assessment.criteria[c_conc].probeExercises`. Eso incumpliría la regla **V14** de [KNOWLEDGE_GRAPH_DESIGN.md](KNOWLEDGE_GRAPH_DESIGN.md) §7 cuando pasen de `draft` (toda habilidad necesita al menos un ejercicio que dé evidencia conceptual). Además, **10 ejercicios** declaran solo 1 representación mientras `mastery.conceptual.minDistinctRepresentations` exige 2 (coherente con S10 como plantilla inicial, pero necesario al expandir la biblioteca).

### **F2.** ¿Los términos («grupos iguales», «arreglo», «decenas y unidades») son los que usan en el colegio?

- **Respuesta:** **Cambiaría «arreglo» y matizaría otros 3 términos** (respetando D9: sin atarse a un colegio concreto, pero usando español natural infantil).
  - **«Grupos iguales»** y **«decenas y unidades»**: correctos y universales en primaria hispanohablante.
  - **«Arreglo»** (`ar.mul.arrays`, `ex.mul.arrays`, `ex.prop.commutative`, `ex.mul.derive_by_partitioning`): **cambiaría**. Es un calco directo de _array_. En colegios hispanohablantes los niños dicen **«filas y columnas»**, **«cuadrícula»** o **«rectángulo de cuadros/gemas»**. En el texto para niños conviene usar «filas y columnas» o «cuadrícula» y reservar «arreglo» (si acaso) para el texto de adultos.
  - **«Marco de diez»** (`ten_frame`): comprensible con la imagen, pero en español escolar suele decirse también **«caja de 10»** o **«tablero de 10»**.
  - **«Cifras que se llevan» / «acarreo»** (`ar.mul.column_algorithm`): en textos infantiles conviene evitar «acarreo» y usar lenguaje consistente con lo que dice la familia («lo que llevamos» / «reagrupamos»).
  - **«Hechos»** (`facts_to_20`, `facts_foundational`, `facts_derived`): calco de _math facts_. Perfecto en documentos técnicos/para adultos; si se muestra a niños o en el panel familiar, «tablas» o «sumas/restas básicas» resulta más cercano.

### **F3.** ¿Hay alguna representación que el colegio use y que falte?

- **Respuesta:** **Cambiaría** (añadiría al menos 3 representaciones al vocabulario cerrado de [common.schema.json](../curriculum/schema/common.schema.json), que hoy tiene 15: `objects`, `fingers`, `dot_pattern`, `ten_frame`, `number_line`, `open_number_line`, `hundreds_chart`, `base_ten_blocks`, `array`, `equal_groups`, `bar_model`, `story_context`, `numeral_symbol`, `equation`, `words`):
  1. **Tabla pitagórica / tabla de multiplicar 10×10 (`multiplication_chart`):** clave en 3.º grado y extraordinaria para **Belén** (permite ver patrones, simetría conmutativa, dobles y que solo quedan 15 hechos derivados sin sentirse abrumada por «cien tablas»). Hoy solo existe `hundreds_chart`.
  2. **Tabla de valor posicional / ábaco de columnas C-D-U (`place_value_chart`):** puente estándar en el colegio entre los bloques base diez (`base_ten_blocks`) y las operaciones en columnas (`column_algorithm`).
  3. **Vínculos numéricos / esquema parte-todo (`number_bond`):** muy usado en 1.º–3.º para `part_whole`, `parts_of_ten`, `part_part_whole`, `derive_by_partitioning` y familias de operaciones (`inverse_relation`, `inverse_of_mult`).
  4. **Modelo de área abierto (`area_model`) separado de `array`:** hoy `ar.mul.area_model.json` reutiliza `"array"`, pero un arreglo discreto de puntos (`3 × 5`) es conceptualmente distinto de un rectángulo abierto rotulado por decenas y unidades (`10 + 2` por `10 + 4`).
  5. _(Opcional, muy útil con TDAH)_ **Rekenrek (cuentas 5+5 en dos colores)** para `five_and_ten`, `make_ten` y `doubles_near_doubles`, y **reloj/monedas** (de hecho `ar.mul.facts_foundational.json` ya cita el reloj para ×5 en `concept` y `strategies`, pero no existe como representación).

---

## G. Cobertura

### **G1.** ¿Cuál de estos temas excluidos incluiría primero?

_(Fuera a propósito: problemas de comparar, siguiente número amigable / intercambio / diferencia constante, números de tres cifras o más, división larga, estimación, fracciones, geometría, patrones y datos.)_

- **Respuesta:** **1.º Números de tres cifras (centenas)** y **2.º Estimación / redondeo cercano** (y en 3.º lugar, problemas de comparar).
- **Por qué en ese orden, según el grafo actual:**
  - **Números de tres cifras (hasta 1000)** es el único tema excluido que **ya está implícitamente exigido** por las propias habilidades del final del grafo (`ar.mul.multiples_of_ten` usa 400 y 4800; `ar.mul.area_model` produce 168; `ar.mul.column_algorithm` produce 282 con centenas). Incluir un nodo `ns.pv.hundreds` cierra una brecha real de coherencia interna.
  - **Estimación** (saber si `47 × 6` debe rondar `50 × 6 = 300`) es el mejor antídoto contra el error de «cifras sueltas» (`digit_not_number`) en `column_algorithm` y entrena la autorregulación en niños con TDAH («¿tiene sentido mi respuesta?»).
  - **Problemas de comparar** («tiene 4 más que…» / «3 veces más que…») es ideal después para **Simón** (profundización según D6) y para completar las estructuras de VdW cap. 9 (P8–P9).

### **G2.** ¿Falta algo de 1.º a 3.º grado que sea fundamental y no aparezca?

- **Respuesta:** Sí, **3 fundamentos de 1.º–3.º** que impactan directamente en Belén (3.º) y en la transición a columnas:
  1. **Valor posicional de centenas (hasta 1000)** — imprescindible por coherencia con Capa 7–9 (ver A2 y G1).
  2. **Suma y resta de dos cifras con reagrupación / estrategia de resta hasta 20** — hoy existe `ar.addsub.jumps_of_ten` para sumar/restar de dos cifras, pero falta explícitamente el paso de decenas al restar y las estrategias de resta en `facts_to_20` (hoy solo hay estrategias de suma).
  3. **Propiedad distributiva y asociativa explícitas / multiplicación 2×1 cifras antes de 2×2** — la distributiva hoy vive implícita dentro de `derive_by_partitioning` y `area_model`, y la propiedad del 0 y del 1 vive dentro de `facts_foundational`; para **Simón** (profundización D6) y **Belén** (entender por qué `47 × 6` funciona), separar claramente `2×1` cifras y explicitar «partir y compensar (`×9 = ×10 − ×1`)» da mucha más claridad. _(Fuera de aritmética pura, en 3.º grado también entran las fracciones unitarias como significado de parte de un todo, pero está bien dejado en el dominio reservado `fractions-proportions` para una fase posterior.)_

---

## H. Para terminar

### ¿Aprueba pasar de `draft` a `reviewed` (todos / algunos / ninguno)?

- **Veredicto:** **Algunos** (la arquitectura del grafo y la filosofía pedagógica son muy sólidas, pero conviene hacer una pasada corta de correcciones antes de marcar como `reviewed` los bloques con desajustes).
- **Listos para pasar a `reviewed` casi sin cambios (base muy sólida):**
  - Tramo A–B (salvo ajustar umbrales de `subitize` y `sequence`, y la palabra «cifra» en `numerals`): `ns.count.one_to_one`, `ns.count.cardinality`, `ns.count.on_and_back`, `ns.count.skip_count`, `ns.count.group_as_unit`, `ns.cmp.more_less_same`, `ns.cmp.one_two_more_less`, `ns.cmp.order_numbers`, `ns.rep.five_and_ten`, `ns.comp.part_whole`, `ns.comp.parts_of_ten`.
  - Tramo C–D (salvo los ajustes indicados abajo): `ar.addsub.join_separate`, `ar.addsub.part_part_whole`, `ar.addsub.inverse_relation`, `ar.addsub.counting_on`, `ar.addsub.doubles_near_doubles`, `ns.pv.unitizing_ten`, `ns.pv.tens_and_ones`, `ns.pv.equivalent_groupings`.
  - Tramo E (base): `ar.mul.equal_groups`, `ar.mul.repeated_addition`, `ar.div.sharing`, `ar.div.inverse_of_mult`.
- **Mantener en `draft` hasta ajustar:**
  - `ar.addsub.make_ten` (falta `requires: ["fluency"]` en `parts_of_ten` para cuadrar con la doc).
  - `ar.addsub.facts_to_20` (sacar `counting_on` del `anyOf` duro, añadir `inverse_relation` y alinear `minDistinctDays`).
  - `ar.addsub.jumps_of_ten` (añadir prerrequisito duro de suma/resta y corregir `misconceptions.splits_all`).
  - `ns.pv.ten_more_less` (corregir `misconceptions.digit_rule` que habla de «añade un cero» y decimales).
  - `ns.rep.subitize`, `ns.count.sequence`, `ns.rep.numerals` (ajustar umbrales y «cifra» → «número»).
  - `ar.mul.arrays`, `ar.prop.commutative` (cambiar «arreglo» en texto para niños).
  - `ar.mul.facts_foundational`, `ar.mul.facts_derived` (alinear 2 vs. 3 días con el motor, definir cobertura por hecho/tabla, añadir `transfer` o aclararlo, cubrir ×0 fuera de `tables.js` y enriquecer `misconceptions`).
  - `ar.mul.derive_by_doubling`, `ar.mul.derive_by_partitioning` (pasar `commutative` a `soft` en `doubling`, incluir compensación «un grupo menos» para ×9 en `partitioning`).
  - `ar.div.grouping` (decidir si incluye resto o no).
  - `ar.mul.multiples_of_ten`, `ar.mul.area_model`, `ar.mul.column_algorithm` (resolver el hueco de centenas y el orden `2×1` antes de `2×2`, limpiar referencia a decimales en `multiples_of_ten`, añadir errores clásicos de acarreo/desplazamiento en `column_algorithm`, y revisar prerrequisitos de suma y `facts_derived`).

### Tres cambios que haría primero

1. **Corregir la coherencia del grafo y los desajustes JSON ↔ docs:** pasar `ar.prop.commutative` a `soft` en `ar.mul.derive_by_doubling`; sacar `ar.addsub.counting_on` del `anyOf` de `ar.addsub.facts_to_20` (añadiendo `inverse_relation` como `soft`); añadir prerrequisito de suma a `ar.addsub.jumps_of_ten`; alinear `minDistinctDays` (2 vs. 3 días) entre los 4 `fact_set` y [ADAPTIVE_LEARNING_ENGINE.md](ADAPTIVE_LEARNING_ENGINE.md) §6; y resolver los 3 errores de `misconceptions` (`jumps_of_ten.splits_all`, `ten_more_less.digit_rule`, `multiples_of_ten.tack_zero`).
2. **Cerrar la brecha hacia las columnas (Capas 7–9) pensando en Belén:** añadir el puente de **centenas** (o acotar `multiples_of_ten` y el primer escalón de `area_model` a **2×1 cifras** antes de 2×2), incluir la estrategia de **compensar (`×9 = ×10 − ×1`)** en `derive_by_partitioning`, y añadir a `ar.mul.column_algorithm` los errores reales de acarreo y desplazamiento.
3. **Pulir ejercicios y representaciones antes de implementar:** sustituir «arreglo» por «filas y columnas / cuadrícula» en los textos para niños, desdoblar los enunciados con doble pregunta (clave para TDAH), añadir `multiplication_chart`, `place_value_chart` y `number_bond` a [common.schema.json](../curriculum/schema/common.schema.json), y completar al menos un ejercicio con `e_conc` (regla V14) y `distractorErrors` en cada habilidad antes de salir de `draft`.

### Comentarios libres

- El diseño base es **excepcionalmente coherente** con las necesidades reales de Belén y Simón: la regla D (`derivable` vs. `recalled` con calibración personal y sin cronómetro punitivo), la separación de las cinco dimensiones, el ritmo `gentle` sin rebajar objetivos (P26) y la inferencia verificada + profundidad antes de acelerar (D6, D10) están muy por encima de lo habitual en apps de matemáticas.
- Para el contraste con la otra IA o con tu hermano (el profesor de matemáticas): si le entregan el Word, conviene adjuntarle al menos la tabla de [INITIAL_LEARNING_JOURNEY.md](INITIAL_LEARNING_JOURNEY.md) §2 y §5, un resumen de las decisiones **D6–D12** de [PLANNING_LOG.md](PLANNING_LOG.md), y los tres JSON de muestra (`ar.mul.equal_groups.json`, `ar.mul.facts_derived.json`, `ns.pv.tens_and_ones.json`) junto con sus ejercicios en `curriculum/exercises/`.
