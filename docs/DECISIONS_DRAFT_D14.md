# Borrador de decisiones D14: currículo sin revisión docente

> **Estado:** grupo 1 APROBADO y aplicado el 2026-12-19 (D14.1–D14.6 en `docs/PLANNING_LOG.md`); grupo 2 respondido por la familia el 2026-12-19 (D14.7–D14.14 en `docs/PLANNING_LOG.md`); quedan pendientes de diseño H-27 (centenas) y H-28 (hechos por tabla). Si se aprueba, cada fila pasa a `docs/PLANNING_LOG.md` como D14.x con la nota «decidido por la familia, sin revisión docente», y los cambios de JSON se hacen en un commit aparte.
> **Origen:** las 17 preguntas de [TEACHER_FOLLOWUP_QUESTIONS.md](TEACHER_FOLLOWUP_QUESTIONS.md), por si no se consigue la revisión de un profesor (D13).
> **Criterio:** decidir ahora lo que es reversible y de bajo riesgo; probar con Belén y Simón lo que cambia el orden del recorrido. Mientras no haya revisión docente, ninguna habilidad pasa a `reviewed` (la regla V9 de [KNOWLEDGE_GRAPH_DESIGN.md](KNOWLEDGE_GRAPH_DESIGN.md) trata ese estado como garantía).

## Grupo 1: decidir ahora (propuesta: aprobar)

Son cambios pequeños, reversibles, y que no mueven el orden de lo que aprende el niño. Cada uno se puede deshacer con una línea de JSON.

| #     | Pregunta | Decisión propuesta                                                                                                                                                                               | Qué se toca                                                                                                  | Riesgo                                                                             |
| ----- | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------- |
| D14.1 | P4       | Enseñar «un grupo menos» (9 × 6 = 10 × 6 − 6; 4 × 6 = 5 × 6 − 6) como estrategia de `derive_by_partitioning`. No se crea nodo nuevo.                                                             | `description`, `objectives` y `strategies` de `ar.mul.derive_by_partitioning`                                | Bajo. Ya aparece en `facts_derived` y en el recorrido §5; solo falta en el nodo.   |
| D14.2 | P5       | Mencionar los cuadrados (6 × 6, 7 × 7, 8 × 8) como ancla para derivar vecinos.                                                                                                                   | `strategies` de `ar.mul.facts_derived`                                                                       | Bajo. Es texto.                                                                    |
| D14.3 | P7       | `facts_to_20` se abre con «hacer diez» o con dobles; «contar desde el mayor» pasa a recomendado.                                                                                                 | `prerequisites` y `rationale` de `ar.addsub.facts_to_20`                                                     | Medio-bajo. Mueve una puerta; `npm run validate` comprueba que el grafo siga bien. |
| D14.4 | P8       | Añadir `ar.addsub.inverse_relation` como recomendado de `facts_to_20`.                                                                                                                           | `prerequisites` de `ar.addsub.facts_to_20`                                                                   | Bajo. Hay que confirmar que no cree un ciclo.                                      |
| D14.5 | P9       | Sacar el resto de `ar.div.grouping` (quitar «y cuánto sobra» de la descripción). El resto queda para más adelante.                                                                               | `description` de `ar.div.grouping`                                                                           | Bajo. Hoy ni los objetivos ni el ejemplo lo trabajan.                              |
| D14.6 | P14      | En textos que ve el niño: «filas y columnas» en vez de «arreglo», «tablas» en vez de «hechos» y «lo que llevamos» en vez de «acarreo». Los identificadores y los textos para adultos no cambian. | Textos de `curriculum/exercises/` dirigidos al niño; `ar.mul.arrays` y `ar.prop.commutative` si los muestran | Bajo. Hay que mantener español e inglés a la par.                                  |

**Comprobación antes de aplicar:** `npm run validate` y `npm test`. Si D14.3 o D14.4 rompen el validador, se descartan y se vuelve a hablar.

## Grupo 2: probar con Belén y Simón antes de decidir

Cambian el orden o los umbrales. Una decisión sin datos puede equivocarse en cualquier dirección, así que la propuesta es **dejarlos como están, anotar una señal de aviso y decidir cuando se vea.**

| #      | Pregunta | Hoy                                                                            | Señal que haría cambiarlo                                                                                             | Cambio que se haría                                                          |
| ------ | -------- | ------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| D14.7  | P1       | El valor posicional llega a 99; «múltiplos de diez» usa 400 × 12.              | El niño no explica «12 centenas» o falla `400 × 12` aunque acierta `4 × 12`.                                          | Añadir una habilidad de centenas, o limitar los ejemplos a resultados < 100. |
| D14.8  | P2       | `area_model` usa 12 × 14; `column_algorithm`, 47 × 6.                          | Se atasca en `12 × 14` pero resuelve `47 × 6` partido.                                                                | Hacer 2 × 1 antes en `area_model`.                                           |
| D14.9  | P3       | `jumps_of_ten` es recomendado en `column_algorithm`.                           | En columnas falla la suma, no la multiplicación (por ejemplo 24 + 4).                                                 | Pasar `jumps_of_ten` a duro.                                                 |
| D14.10 | P6       | `facts_derived` es recomendado en `column_algorithm`.                          | Pierde el hilo en el paso de derivar el hecho (7 × 6) dentro del algoritmo.                                           | Pedir `facts_derived` en `derivable` como duro (nunca `recalled`, por D7).   |
| D14.11 | P11-P13  | 11 éxitos sin ayuda en toda habilidad; `fact_set` evaluado en bloque.          | Sesiones de 8 actividades que no alcanzan para cerrar una habilidad, o que se da por sabida una tabla con 3 aciertos. | Umbrales por tipo de habilidad; evaluar `fact_set` por tabla.                |
| D14.12 | P15      | 15 representaciones; faltan tabla 10×10, tabla de valor posicional y vínculos. | El colegio de Belén usa alguna, o el niño las pide al estudiar.                                                       | Añadirlas a `common.schema.json`.                                            |
| D14.13 | P16      | `facts_derived` 8-10; columnas 9-12.                                           | Belén o Simón están claramente fuera del rango cuando llegan a la habilidad.                                          | Ajustar `age.typical` (solo guía; no bloquea).                               |
| D14.14 | P10, P17 | `inverse_of_mult` se abre con repartir **o** formar grupos; sin tema nuevo.    | Un niño llega a `inverse_of_mult` con un solo significado y se confunde; o el recorrido llega al final.               | Exigir ambos; elegir el siguiente tema (centenas es el más probable).        |

## Cómo se usa

1. **Usted revisa el grupo 1** y marca cada fila: aprobar / cambiar / descartar. Con eso se aplican los cambios (un commit) y se registran como D14.1-D14.6.
2. **El grupo 2 se anota** en `docs/BACKLOG.md` (H-24) con sus señales. Se revisa al terminar la primera semana de uso con Belén en el recorrido de multiplicación, y de nuevo cuando empiece el trabajo 3 (columnas) de la hoja de ruta.
3. **Si aparece un profesor** (aunque sea para 15 minutos), se le llevan solo las filas del grupo 2 cuyas señales ya se hayan visto.

## Lo que este borrador no resuelve

- Nada de esto sustituye a un profesor: son decisiones razonables, no validadas. Por eso ninguna habilidad pasa a `reviewed`.
- Los umbrales (D14.11) se calibraron a ojo en el diseño original. Los datos de uso real son la única forma de afinarlos.
