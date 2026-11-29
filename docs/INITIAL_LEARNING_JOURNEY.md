# Recorrido inicial: del conteo a los fundamentos de la aritmética (Etapa 6)

> **Estado:** BORRADOR. Es el documento D del encargo. Describe los 40 nodos de `curriculum/skills/` (todos `status: "draft"`) y cómo se recorren. **Nada de esto ha sido revisado pedagógicamente por una persona**; la lista de decisiones que necesitan revisión está en §9. Las citas son `source-supported` solo donde el libro lo dice; el resto (ubicación en el grafo, edades, umbrales, actividades) es propuesta nuestra.

## 1. Qué es y cómo leerlo

El recorrido **no es una secuencia**: es el grafo de 40 habilidades, con 3 puntos de entrada (`one_to_one`, `sequence`, `subitize`), 9 capas de profundidad y varias rutas posibles. Los «tramos» de §4 son una forma de explicarlo, no un orden obligatorio, y se solapan (el valor posicional avanza junto a la suma y la resta). Las edades son orientativas y no intervienen en ninguna regla (CURRICULUM_ARCHITECTURE §6).

| Qué                   | Cuántos                                                                                               |
| --------------------- | ----------------------------------------------------------------------------------------------------- |
| Habilidades           | **40**: 14 `concept`, 11 `skill`, 7 `strategy`, 4 `big_idea`, 4 `fact_set`                            |
| Ejercicios de ejemplo | 40 (uno por habilidad; solo plantillas)                                                               |
| Grupos                | 6: 4 `cluster` y 2 `path` (`grp.path.counting_to_multiplication`, `grp.path.toward_column_algorithm`) |
| Dominios activos      | `number-sense` y `arithmetic`                                                                         |

**Comprobado con el validador de referencia** (desechable, no versionado): esquema, ids únicos, nombre de archivo igual al id, todas las referencias existen, sin ciclos, `requires` coherente, `alternative_to` simétrica, y cada habilidad tiene al menos un ejercicio que le da evidencia. Resultado: **sin errores**. Avisos: solo las tres entradas sin prerrequisitos, que son intencionales.

## 2. El mapa completo

`Capa` = longitud del camino más corto de prerrequisitos duros hasta la raíz. «Depende de» abrevia los ids sin el dominio (`ns.` o `ar.`); `[a o b]` significa que basta uno. Tabla generada desde los JSON.

| Capa | Habilidad (id)                                                                   | Tipo     | Edad orient. | Depende de (hard)                                                          | Blandos                                                               |
| ---- | -------------------------------------------------------------------------------- | -------- | ------------ | -------------------------------------------------------------------------- | --------------------------------------------------------------------- |
| 1    | `ns.count.one_to_one` Una palabra por objeto                                     | concept  | 3–5          | —                                                                          | —                                                                     |
| 1    | `ns.count.sequence` La secuencia de números                                      | skill    | 3–6          | —                                                                          | —                                                                     |
| 1    | `ns.rep.subitize` Ver cuántos hay de un vistazo                                  | skill    | 3–6          | —                                                                          | —                                                                     |
| 2    | `ns.count.cardinality` El último número dice cuántos hay                         | big_idea | 3–6          | `count.one_to_one`                                                         | —                                                                     |
| 3    | `ar.addsub.join_separate` Juntar y separar                                       | concept  | 5–7          | `count.cardinality`                                                        | `comp.part_whole`                                                     |
| 3    | `ns.cmp.more_less_same` Más, menos y lo mismo                                    | concept  | 3–6          | `count.cardinality`                                                        | —                                                                     |
| 3    | `ns.comp.part_whole` Los números están hechos de otros números                   | big_idea | 4–7          | `count.cardinality`                                                        | —                                                                     |
| 3    | `ns.count.group_as_unit` Un grupo cuenta como una sola cosa                      | big_idea | 5–8          | `count.cardinality`                                                        | `count.skip_count`                                                    |
| 3    | `ns.count.on_and_back` Contar hacia delante y hacia atrás desde cualquier número | skill    | 4–7          | `count.cardinality`; `count.sequence`                                      | —                                                                     |
| 3    | `ns.count.skip_count` Contar de a saltos                                         | skill    | 5–8          | `count.cardinality`; `count.sequence`                                      | —                                                                     |
| 3    | `ns.rep.five_and_ten` Cerca de cinco y de diez                                   | concept  | 5–7          | `count.cardinality`                                                        | —                                                                     |
| 3    | `ns.rep.numerals` Leer y escribir los números                                    | skill    | 4–7          | `count.cardinality`                                                        | —                                                                     |
| 4    | `ar.addsub.counting_on` Contar desde el número mayor                             | strategy | 5–7          | `count.on_and_back`; `addsub.join_separate`                                | —                                                                     |
| 4    | `ar.addsub.doubles_near_doubles` Dobles y casi dobles                            | strategy | 6–8          | `addsub.join_separate`; `comp.part_whole`                                  | —                                                                     |
| 4    | `ar.addsub.part_part_whole` Partes y total                                       | concept  | 6–8          | `comp.part_whole`; `addsub.join_separate`                                  | —                                                                     |
| 4    | `ar.mul.equal_groups` Grupos iguales                                             | concept  | 6–8          | `count.group_as_unit`; `addsub.join_separate`                              | `count.skip_count`                                                    |
| 4    | `ns.cmp.one_two_more_less` Uno más, dos más, uno menos, dos menos                | skill    | 5–7          | `count.on_and_back`; `cmp.more_less_same`                                  | —                                                                     |
| 4    | `ns.cmp.order_numbers` Ordenar números                                           | skill    | 5–8          | `cmp.more_less_same`; `rep.numerals`                                       | —                                                                     |
| 4    | `ns.comp.parts_of_ten` Las parejas del diez                                      | fact_set | 5–7          | `comp.part_whole`; `rep.five_and_ten`                                      | —                                                                     |
| 4    | `ns.pv.unitizing_ten` Una decena es una unidad                                   | big_idea | 5–8          | `count.group_as_unit`                                                      | `count.skip_count`                                                    |
| 5    | `ar.addsub.facts_to_20` Hechos de suma y resta hasta 20                          | fact_set | 6–9          | `[addsub.counting_on` o `addsub.make_ten` o `addsub.doubles_near_doubles]` | —                                                                     |
| 5    | `ar.addsub.inverse_relation` Restar es sumar al revés                            | concept  | 6–8          | `addsub.part_part_whole`                                                   | —                                                                     |
| 5    | `ar.addsub.make_ten` Hacer diez                                                  | strategy | 6–8          | `comp.parts_of_ten`; `addsub.join_separate`                                | —                                                                     |
| 5    | `ar.div.grouping` Cuántos grupos caben                                           | concept  | 7–9          | `mul.equal_groups`                                                         | —                                                                     |
| 5    | `ar.div.sharing` Repartir en partes iguales                                      | concept  | 7–9          | `mul.equal_groups`                                                         | —                                                                     |
| 5    | `ar.mul.arrays` Arreglos de filas y columnas                                     | concept  | 7–9          | `mul.equal_groups`                                                         | —                                                                     |
| 5    | `ar.mul.repeated_addition` Sumar grupos iguales y contar de a saltos             | strategy | 7–9          | `mul.equal_groups`; `count.skip_count`                                     | —                                                                     |
| 5    | `ns.pv.tens_and_ones` Decenas y unidades                                         | concept  | 6–8          | `pv.unitizing_ten`; `rep.numerals`                                         | —                                                                     |
| 6    | `ar.div.inverse_of_mult` Dividir es buscar el factor que falta                   | concept  | 8–10         | `[div.sharing` o `div.grouping]`                                           | `mul.facts_foundational`                                              |
| 6    | `ar.mul.facts_foundational` Hechos fundamentales: ×1, ×2, ×5, ×10 y ×0           | fact_set | 7–9          | `[mul.repeated_addition` o `mul.arrays]`                                   | `prop.commutative`; `addsub.doubles_near_doubles`; `pv.ten_more_less` |
| 6    | `ar.prop.commutative` El orden no cambia el producto                             | concept  | 7–9          | `mul.arrays`                                                               | —                                                                     |
| 6    | `ns.pv.equivalent_groupings` Formas distintas de formar el mismo número          | concept  | 6–9          | `pv.tens_and_ones`                                                         | —                                                                     |
| 6    | `ns.pv.ten_more_less` Diez más y diez menos                                      | skill    | 6–8          | `pv.tens_and_ones`                                                         | `count.skip_count`                                                    |
| 7    | `ar.addsub.jumps_of_ten` Saltos de diez en la recta                              | strategy | 7–9          | `pv.ten_more_less`                                                         | `addsub.make_ten`                                                     |
| 7    | `ar.mul.derive_by_doubling` Duplicar para llegar a otro hecho                    | strategy | 8–10         | `mul.facts_foundational`; `prop.commutative`                               | `mul.arrays`                                                          |
| 7    | `ar.mul.derive_by_partitioning` Partir un factor en hechos conocidos             | strategy | 8–10         | `mul.facts_foundational`; `mul.arrays`                                     | —                                                                     |
| 7    | `ar.mul.multiples_of_ten` Multiplicar por decenas y centenas                     | skill    | 9–11         | `mul.facts_foundational`; `pv.equivalent_groupings`                        | —                                                                     |
| 8    | `ar.mul.area_model` Modelo de área y productos parciales                         | skill    | 9–11         | `mul.multiples_of_ten`; `mul.derive_by_partitioning`                       | `mul.arrays`                                                          |
| 8    | `ar.mul.facts_derived` Hechos derivados: ×3, ×4, ×6, ×7, ×8 y ×9                 | fact_set | 8–10         | `[mul.derive_by_doubling` o `mul.derive_by_partitioning]`                  | `prop.commutative`                                                    |
| 9    | `ar.mul.column_algorithm` Multiplicación en columnas, paso a paso                | skill    | 9–12         | `mul.area_model`                                                           | `addsub.jumps_of_ten`; `mul.facts_derived`                            |

## 3. Representaciones y actividades

Cada habilidad lista sus representaciones y tipos de actividad en su JSON. Las representaciones siguen la progresión que describen las fuentes: primero **modelar la acción** con objetos y dibujos, luego **generalizar** con modelos como la recta o el arreglo, y al final trabajar con símbolos (F&D cap. 5, pp. 78-80; VdW cap. 12, p. 279: modelo directo → estrategias propias → algoritmo). Los pasos entre representaciones son evidencia en sí mismos: `minDistinctRepresentations` exige éxitos en al menos dos.

## 4. Los seis tramos

### A. Contar y saber cuántos hay

- **Habilidades:** `one_to_one`, `cardinality`, `sequence`, `subitize`, `on_and_back`, `skip_count`, `group_as_unit`.
- **Representaciones:** objetos que se mueven, patrones de puntos, recta.
- **Actividades:** contar y decir el total, hacer un grupo con una cantidad pedida, destapar una parte escondida.
- **Qué observar:** si recuenta tras contar, si da la cantidad pedida, si empieza desde uno cada vez (VdW p. 171, entrevista de cardinalidad).
- **Criterio de avance:** `cardinality` cumple conceptual y transferencia antes de abrir las comparaciones y la suma.
- **Si no avanza:** volver a objetos en fila y a una palabra por objeto; no hace falta repetir el recitado.

### B. Números y relaciones

- **Habilidades:** `numerals`, `five_and_ten`, `more_less_same`, `order_numbers`, `one_two_more_less`, `part_whole`, `parts_of_ten`.
- **Representaciones:** marco de diez, recta, patrones de puntos.
- **Qué observar:** si ve un número como «cinco y algo»; si infiere cuánto queda al quitar uno (F&D pp. 35-36).
- **Criterio de avance:** `part_whole` conceptual antes de la suma con estrategias; `parts_of_ten` en nivel `derivable` antes de `make_ten`.
- **Si no avanza:** más apoyo en el marco de diez y en esconder una parte.

### C. Suma y resta

- **Habilidades:** `join_separate`, `part_part_whole`, `inverse_relation`, `counting_on`, `doubles_near_doubles`, `make_ten`, `facts_to_20`.
- **Representaciones:** historias, objetos, modelo de barras, marcos de diez.
- **Qué observar:** cómo resuelve (cuenta todo, desde el mayor, usa un doble o un diez); se pregunta «¿cómo lo supiste?» (VdW p. 220).
- **Criterio de avance:** una estrategia razonada basta para abrir `facts_to_20`; no hace falta que las tres estén cumplidas.
- **Si no avanza:** **cambiar de estrategia o de representación, no repetir** (VdW p. 218, p. 242). Si cuenta de uno en uno siempre, volver a `counting_on` y `part_whole` (VdW p. 220: los niños están listos para estrategias de razonamiento cuando cuentan desde el mayor y ven que los números se descomponen).

### D. Valor posicional

- **Habilidades:** `unitizing_ten`, `tens_and_ones`, `equivalent_groupings`, `ten_more_less`, `jumps_of_ten`.
- **Representaciones:** bloques de base diez, tabla de cien, recta vacía.
- **Qué observar:** si habla de «cinco decenas y tres» o solo de «cinco y tres» (VdW p. 248).
- **Criterio de avance:** `equivalent_groupings` y `ten_more_less` antes de `multiples_of_ten` y de `jumps_of_ten`.
- **Si no avanza:** volver a empaquetar (paquetes de diez y sueltos) y a `group_as_unit`.

### E. Multiplicación y división

- **Habilidades:** `equal_groups`, `arrays`, `repeated_addition`, `commutative`, `facts_foundational`, `derive_by_doubling`, `derive_by_partitioning`, `facts_derived`, `sharing`, `grouping`, `inverse_of_mult`.
- **Representaciones:** objetos y platos, arreglos, recta con saltos, historias.
- **Qué observar:** «¿cuántos grupos y cuántos en cada uno?»; si usa un hecho conocido para llegar a otro.
- **Criterio de avance:** los fundamentales deben estar en nivel `derivable` (regla D) antes de las estrategias de derivación (VdW p. 235).
- **Si no avanza en `facts_derived`:** no más tarjetas. Volver a una estrategia de derivación y a los fundamentales; si persiste, a `arrays` y `commutative` y luego a `equal_groups`.

### F. Hacia el algoritmo (al final, decisión D8)

- **Habilidades:** `multiples_of_ten`, `area_model`, `column_algorithm`.
- **Representaciones:** bloques base diez, modelo de área, ecuación; el registro en columnas se escribe después del modelo.
- **Qué observar:** «¿de dónde sale esta cifra que llevo?» (si el niño no sabe explicarlo, el algoritmo es memoria de pasos).
- **Criterio de avance:** `area_model` antes de `column_algorithm`; en el algoritmo, comparar siempre con una estrategia propia.
- **Si no avanza:** volver al modelo de área y a las estrategias de partir.

## 5. Un ejemplo concreto: de contar tesoros a multiplicar

Un recorrido posible, con números del juego. **No es el único.** Cada paso nombra la habilidad y lo que cuenta como evidencia.

1. **Tres tesoros sobre la mesa.** Los toca y los cuenta (`one_to_one`). Se le pregunta «¿cuántos hay?» sin contar de nuevo (`cardinality`). _Evidencia:_ responde con el último número. _Si recuenta:_ se pide la misma cantidad de fichas que de puntos.
2. **Ocho tesoros en un marco de diez.** Ve «cinco y tres» y «dos para llenar el diez» (`five_and_ten`). Mueve fichas para ver otras parejas (`part_whole`, `parts_of_ten`).
3. **Le dan 4 más.** «Tenía 8, le dieron 4: ¿cuántos tiene?» (`join_separate`). Cuenta desde el 8 (`counting_on`); con el tiempo llena el diez y suma 2 + 2 (`make_ten`). Se pregunta cómo lo hizo; su estrategia es el dato.
4. **Doce tesoros en bolsas de diez.** Una bolsa y 2 sueltos: «doce» (`group_as_unit`, `unitizing_ten`, `tens_and_ones`). El niño dice «una decena y dos».
5. **Cuatro bolsas con seis tesoros cada una.** Cuenta bolsas y tesoros por bolsa (`equal_groups`) y no suma 4 + 6. Cuenta de seis en seis (`repeated_addition`).
6. **Las pone en filas.** 4 filas de 6 (`arrays`). Gira el arreglo: 6 filas de 4 es lo mismo (`commutative`).
7. **Hechos fundamentales.** 2 × 6 es el doble de 6; 5 × 6 son saltos de cinco (`facts_foundational`). Practica en el modo tablas.
8. **4 × 6 sin contar.** «Dos veces 2 × 6» (`derive_by_doubling`) o «5 × 6 menos 6» (`derive_by_partitioning`). Cualquiera de las dos sirve (`facts_derived`).
9. **¿Cuántas bolsas de 6 con 24 tesoros?** `grouping`; y `inverse_of_mult`: «¿qué número por 6 da 24?».
10. **Mucho más tarde:** 40 bolsas de 12 tesoros (`multiples_of_ten`), el rectángulo partido (`area_model`) y, por último, la multiplicación en columnas escrita (`column_algorithm`).

Los pasos 3, 5 y 8 son los que más distinguen entre quien entiende y quien repite pasos: por eso el motor pide **explicar la estrategia** y variar la forma del problema (ADAPTIVE_LEARNING_ENGINE §7).

## 6. Rutas alternativas del grafo

| Habilidad                   | Basta una de estas…                               | Por qué                                                                     |
| --------------------------- | ------------------------------------------------- | --------------------------------------------------------------------------- |
| `ar.addsub.facts_to_20`     | `counting_on`, `make_ten`, `doubles_near_doubles` | Cualquier estrategia razonada abre los hechos; las demás se añaden después. |
| `ar.mul.facts_foundational` | `repeated_addition`, `arrays`                     | Ver los grupos con saltos o con filas.                                      |
| `ar.mul.facts_derived`      | `derive_by_doubling`, `derive_by_partitioning`    | Dos formas de llegar al mismo hecho (también `alternative_to`).             |
| `ar.div.inverse_of_mult`    | `sharing`, `grouping`                             | Repartir o formar grupos: dos puertas al factor que falta.                  |

Además, `doubles_near_doubles` y `make_ten` son alternativas entre sí, igual que las dos estrategias de derivación. **Mejora al diseño del grafo detectada aquí:** `facts_foundational` solo declara un `anyOf`, pero ambas ramas necesitan `equal_groups`. El motor debe devolver, junto a las elecciones, lo que es **necesario en todas las rutas** (la intersección de las alternativas); se anota para `engines/graph.js`.

## 7. Dos entradas distintas al mismo grafo

Ilustran cómo el motor usa el grafo; **no son diagnósticos de ningún niño**. La colocación real sale de sondeos cortos (ADAPTIVE_LEARNING_ENGINE §11).

**Perfil que entiende pero no automatiza** (como el de la familia con las tablas): demuestra hasta `facts_foundational` con comprensión, pero los hechos derivados no se asientan. Calculado sobre el grafo real, su frontera incluye `derive_by_doubling` y `derive_by_partitioning`, **y también habilidades de base nunca demostradas**: `counting_on`, `part_whole`, `five_and_ten`, `more_less_same`. El motor las propone **antes** de insistir en más repetición, porque las fuentes dicen que las estrategias de razonamiento necesitan contar desde el mayor y ver que los números se descomponen (VdW p. 220). Al abrir un hecho derivado ofrece una estrategia (duplicar o partir) con arreglos, no tarjetas.

**Perfil avanzado que ya multiplica**: si demuestra `arrays` con transferencia, la inferencia hacia atrás marca como `inferred` (sin comprobar): `equal_groups`, `group_as_unit`, `cardinality`, `one_to_one` y `join_separate`. Su frontera pasa a: `facts_foundational`, `commutative`, `sharing`, `grouping`, `unitizing_ten`, `part_whole`, `five_and_ten`, `numerals`, `more_less_same`, `subitize`, `sequence`. Antes de acelerar, el motor propone **profundidad** (por ejemplo, «¿de cuántas formas se puede formar 24 con grupos iguales?»; D6) y sondeos que verifican lo inferido. Lo que no esté sólido (p. ej., `part_whole`) se ve en el panel de padres como «inferido, sin comprobar» (D10).

## 8. Oportunidades de evaluación

| Dónde                      | Qué se mira                                                                           | Fuente                        |
| -------------------------- | ------------------------------------------------------------------------------------- | ----------------------------- |
| Cardinalidad               | Si recuenta tras contar; si da la cantidad pedida.                                    | VdW p. 171                    |
| Suma con estrategias       | Qué método usa (cuenta todo, desde el mayor, doble, diez).                            | VdW p. 220                    |
| Hechos de ×                | Si cuenta, razona con una estrategia o recupera; pedir «cuál usaste».                 | VdW p. 241                    |
| Comprensión de multiplicar | Explicar con un arreglo o una historia; cambiar la forma (`b × a`, factor que falta). | Diseño nuestro (ver motor §7) |
| Valor posicional           | Lenguaje de base diez; reagrupar de formas equivalentes.                              | VdW pp. 248-249               |
| Algoritmo                  | Explicar de dónde sale cada cifra que se lleva con el modelo de área.                 | VdW pp. 308-309; F&D 117-120  |

## 9. Cobertura, huecos y decisiones que necesitan revisión humana

**Fuera de este recorrido a propósito** (se pueden añadir sin cambiar el formato): problemas de comparar en suma y resta; estrategias de siguiente número amigable, intercambio y diferencia constante (F&D pp. 137-150, leídos solo hasta la p. 140); números de tres cifras y mayores; división larga y su algoritmo (VdW pp. 310-316, leído solo hasta la p. 313); estimación; fracciones; geometría y medida; patrones y datos.

**Relación con el modo tablas.** `tables.js` ya cubre los 55 hechos: el orden `1, 2, 5, 10` corresponde a `facts_foundational` y `3, 4, 9, 6, 7, 8` a `facts_derived`. El modo tablas **no** incluye ×0 (que el currículo sí considera). Ambos nodos son `fact_set` y su evidencia de fluidez vendrá de ese motor.

**Decisiones pedagógicas que necesitan su revisión (o la de un docente):**

1. **×10 entre los fundamentales.** Van de Walle da 2, 5, 0 y 1 como fundamentales (pp. 232-234) y deriva los 9 desde el 10 (p. 234). Yo puse el 10 entre los fundamentales (coincide con el orden de `tables.js`), pero es decisión nuestra.
2. **`group_as_unit` separado de `unitizing_ten`.** Lo corregí al revisar: multiplicar no debe exigir entender decenas, solo ver un grupo como unidad.
3. **`commutative` como prerrequisito duro de `derive_by_doubling`.** Se justifica porque duplicar funciona con cualquier orden (VdW p. 237), pero podría ser solo recomendado.
4. **`facts_to_20` abre con cualquier estrategia**, incluida `counting_on`, que es la más temprana. Podría exigir una estrategia de razonamiento «real» (doble o diez).
5. **Umbrales uniformes** (4 éxitos en 2 días, etc.). Son valores de partida iguales para todos los nodos; algunos probablemente deban ser distintos.
6. **`column_algorithm` solo exige `area_model` como duro.** `facts_derived` es solo recomendado. Un niño podría hacer columnas con hechos aún lentos; es coherente con no atar a la rapidez, pero conviene decidirlo.
7. **Edades**: orientativas y mías; las fuentes no las fijan.
8. **Textos para niños**: los enunciados de los ejercicios están en español e inglés, pero son plantillas, no pasaron por revisión de lengua.

## 10. Supuestos y preguntas abiertas

| #   | Tipo     | Texto                                                                                                                                                                                                                                                                                                 |
| --- | -------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| S10 | Supuesto | Un ejercicio de ejemplo por habilidad basta para validar el esquema; la biblioteca real de ejercicios se escribe en la implementación.                                                                                                                                                                |
| S11 | Supuesto | Los 40 ids no cambian a partir de ahora, salvo que una revisión lo justifique antes de pasar de `draft`. Ya cambió el id del ejercicio de ejemplo de cardinalidad (`ex.count.how_many_after_counting` → `ex.count.cardinality`), todavía en borrador.                                                 |
| Q10 | Pregunta | ~~Resuelta (D13): revisa un profesor de matemáticas de la familia.~~ **¿Quién revisa pedagógicamente los 40 nodos?** Las fuentes dan principios, pero la revisión de qué es prerrequisito de qué y a qué edad conviene que la haga una persona con experiencia docente. ¿Usted, el colegio, un tutor? |
