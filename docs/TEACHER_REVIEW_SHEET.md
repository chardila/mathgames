# Hoja de revisión pedagógica

**Para:** profesor de matemáticas (revisión pedida por la familia, decisión D13).
**Qué se revisa:** 40 habilidades en `curriculum/skills/` (todas `draft`), sus ejercicios de ejemplo y el mapa de `docs/INITIAL_LEARNING_JOURNEY.md`.
**Tiempo orientativo:** 45-60 minutos para una pasada; no hace falta leerlo todo.

## Cómo leer el material

- **Un mapa en una tabla:** `docs/INITIAL_LEARNING_JOURNEY.md`, sección 2. Cada fila es una habilidad; la columna «Depende de» indica los prerrequisitos duros; `[a o b]` significa que basta uno.
- **El detalle de una habilidad:** un archivo JSON en `curriculum/skills/`. Para empezar: `ar.mul.equal_groups.json`, `ar.mul.facts_derived.json` y `ns.pv.tens_and_ones.json`. Los campos de interés son `description`, `prerequisites`, `misconceptions`, `mastery` y `evidence`.
- **El recorrido contado:** sección 5 del mismo documento (de contar tesoros a multiplicar).

## Cómo responder

Para cada pregunta, marque **De acuerdo / Cambiaría / No sé** y anote en una línea. Si prefiere, anote directamente sobre la tabla del mapa.

## A. El orden y los prerrequisitos

| #   | Pregunta                                                                                                                                                             | Resp. | Nota |
| --- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----- | ---- |
| A1  | ¿Los prerrequisitos **duros** son realmente imprescindibles? Señale los que serían solo recomendables.                                                               |       |      |
| A2  | ¿Falta algún paso entre dos habilidades que usted vea que los niños necesitan?                                                                                       |       |      |
| A3  | `ar.mul.derive_by_doubling` exige `commutative` como duro. ¿Está de acuerdo?                                                                                         |       |      |
| A4  | `ar.addsub.facts_to_20` se abre con cualquiera de tres estrategias, incluida «contar desde el mayor». ¿Debería exigir una estrategia de razonamiento (doble o diez)? |       |      |
| A5  | `ar.mul.column_algorithm` exige solo el modelo de área como duro; los hechos derivados son recomendados. ¿Le parece bien?                                            |       |      |
| A6  | ¿Hay habilidades que **sobran** para llegar a multiplicar con comprensión?                                                                                           |       |      |

## B. Los hechos de multiplicar

| #   | Pregunta                                                                                                                    | Resp. | Nota |
| --- | --------------------------------------------------------------------------------------------------------------------------- | ----- | ---- |
| B1  | Pusimos ×10 entre los fundamentales (con ×0, ×1, ×2, ×5). ¿Está de acuerdo, o prefiere derivar el 10 y el 9 de otra manera? |       |      |
| B2  | ¿Los hechos derivados se reparten bien entre «duplicar» y «partir»? ¿Falta otra estrategia que usted enseñe?                |       |      |
| B3  | La división se plantea como «repartir» y «formar grupos», y luego «factor que falta». ¿Es el orden que usted usaría?        |       |      |

## C. Valor posicional y cálculo

| #   | Pregunta                                                                                                                      | Resp. | Nota |
| --- | ----------------------------------------------------------------------------------------------------------------------------- | ----- | ---- |
| C1  | ¿El valor posicional (decenas y unidades, agrupaciones equivalentes, diez más / diez menos) está en el lugar correcto?        |       |      |
| C2  | ¿Los saltos de diez en la recta vacía tienen sentido antes de las columnas, tal como están?                                   |       |      |
| C3  | La multiplicación en columnas queda **al final** (decisión de la familia). ¿Qué lagunas ve más probables antes de llegar ahí? |       |      |

## D. Concepciones erróneas

| #   | Pregunta                                                                                       | Resp. | Nota |
| --- | ---------------------------------------------------------------------------------------------- | ----- | ---- |
| D1  | Las concepciones erróneas listadas (campo `misconceptions`), ¿son las que usted ve en el aula? |       |      |
| D2  | ¿Cuáles faltan? (Anote las 3 más frecuentes en 3.º grado.)                                     |       |      |
| D3  | Las respuestas sugeridas (qué hacer cuando aparece una), ¿las usaría?                          |       |      |

## E. Criterios de dominio

| #   | Pregunta                                                                                                                                                                  | Resp. | Nota |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----- | ---- |
| E1  | Los umbrales (por ejemplo, 4 éxitos en 2 días distintos) son iguales para todas las habilidades. ¿Cuáles deberían ser más exigentes o más ligeros?                        |       |      |
| E2  | **Hechos básicos:** se distingue «derivable» (los resuelve con una estrategia, sin límite de tiempo) de «recordado» (además, rápido según el propio niño). ¿Es razonable? |       |      |
| E3  | Las edades orientativas, ¿le parecen razonables? (Solo guían; no bloquean nada.)                                                                                          |       |      |

## F. Ejercicios y lenguaje

| #   | Pregunta                                                                                          | Resp. | Nota |
| --- | ------------------------------------------------------------------------------------------------- | ----- | ---- |
| F1  | Los enunciados de ejemplo, ¿son claros para un niño de esa edad? Señale los confusos.             |       |      |
| F2  | ¿Los términos («grupos iguales», «arreglo», «decenas y unidades») son los que usan en el colegio? |       |      |
| F3  | ¿Hay alguna representación que el colegio use y que falte?                                        |       |      |

## G. Cobertura

Quedaron fuera a propósito: problemas de comparar, estrategias de siguiente número amigable, intercambio y diferencia constante, números de tres cifras o más, división larga, estimación, fracciones, geometría, patrones y datos.

| #   | Pregunta                                                          | Resp. | Nota |
| --- | ----------------------------------------------------------------- | ----- | ---- |
| G1  | ¿Cuál de estos temas incluiría primero?                           |       |      |
| G2  | ¿Falta algo de 1.º a 3.º grado que sea fundamental y no aparezca? |       |      |

## H. Para terminar

- ¿Aprueba pasar de `draft` a revisado (todos / algunos / ninguno)? Si son algunos, indique los ids.
- Tres cambios que haría primero:
  1.
  2.
  3.
- Comentarios libres:

> Sus respuestas se transcribirán a `docs/PLANNING_LOG.md` como decisiones y, si procede, se cambiarán los JSON; nada pasa de `draft` a `approved` sin su visto bueno.
