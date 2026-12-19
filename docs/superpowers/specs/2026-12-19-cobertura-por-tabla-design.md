# Cobertura por tabla en los `fact_set` de multiplicar (H-28)

> **Estado:** APROBADO por la familia el 2026-12-19. Nada de esto está implementado.
> **Origen:** decisiones D14.10 y D14.11 de `docs/PLANNING_LOG.md`; hallazgo H-28 de `docs/BACKLOG.md`.
> **Revisión:** la v1 se revisó con un modelo más fuerte, contrastada con Van de Walle (VdW) y Fosnot y Dolk (F&D). Esta versión incorpora sus hallazgos y las tres decisiones de la familia (tabla por factor, puerta que no se cierra, pista solo a petición).
> **Tamaño:** cambio pequeño-mediano: un bloque nuevo en el esquema, una regla de validación (V20), dos JSON y cuatro documentos. No toca `tables.js` ni `app.js`; deja anotada una dependencia con el modo tablas (H-29).

## Intención y por qué

Belén domina ×2, ×3, ×4, ×5 y ×9, y le cuestan ×6, ×7 y ×8. Hoy `ar.mul.facts_derived` declara `fluency` como «3 aciertos sin ayuda en 2 días» para **todo el nodo**, sin decir cuántos hechos ni cuáles. Vale que acierte tres veces la tabla del 3, y el nodo no distingue lo que le falta.

Esto pesa porque `ar.mul.column_algorithm` exige `facts_derived` en nivel «derivable» (D14.10). La regla que resuma los hechos decide cuándo se abren las columnas.

El motor guarda la fluidez por hecho (`ADAPTIVE_LEARNING_ENGINE.md` §6). Falta declarar en el currículo cómo se resumen esos hechos en el nodo.

## Metas, no metas y antimetas

- **Meta:** que el nodo diga cuántas tablas debe tener derivables para dar la fluidez por cumplida, y que el panel de padres muestre cuáles faltan, con las mismas tablas que ve la familia.
- **Meta:** que las columnas no esperen a ×6, ×7 y ×8 (opción B de la familia) y que, una vez abiertas, no se cierren por un mal día.
- **No meta:** implementar el cálculo en el motor (hito del motor de aprendizaje). Aquí se fija el contrato y se valida.
- **No meta:** los `fact_set` de suma (`parts_of_ten`, `facts_to_20`), que no tienen motor de hechos todavía.
- **Antimeta:** que el tiempo entre en la regla. «Derivable» no mira tiempo (D7), y la regla no puede depender de una pista que sale sola.

## Base en los libros (verificada en la revisión)

- **Apoya:** las tres fases (contar, razonar, dominio) y no apresurarlas (VdW pp. 218-219); derivar con relaciones antes que memorizar hechos sueltos (VdW pp. 220-221; F&D cap. 6, pp. 97-99); fundamentales primero y bien sabidos (VdW pp. 232, 235, 244); quitar cronómetros (VdW pp. 222, 243-244); trabajar un grupo de hechos cada vez (VdW pp. 238, 241); no usar los hechos como barrera (VdW p. 244; p. 137).
- **Columnas (D8):** modelos y estrategias propias primero (VdW pp. 280-282, 306-309). Los libros **no exigen** hechos derivados antes del algoritmo; D14.10 es compatible, pero es decisión de la familia.
- **Agrupar por factor:** VdW habla de «los hechos del 3» o «los del 7» (p. 223) y deriva por factor (p. 237) o por categoría (los nueves, p. 234). No existe en los libros una «tabla de origen exclusiva».
- **Sin respaldo en los libros:** el umbral «4 de 6» y cualquier número fijo. Es propuesta nuestra, a ajustar con observación familiar.
- **Límite:** F&D trata solo suma y resta; sus ideas sobre multiplicar se aplican por analogía.

## Cómo funciona

**Unidad: la tabla por factor.** Una tabla ×t incluye **todos los hechos del nodo que tienen t como factor**, igual que `factTables` de `tables.js` y que el álbum de la familia. Un hecho cuenta en las dos tablas de sus factores.

Qué hechos pertenecen a cada nodo no cambia: lo fija la tabla de origen de `tables.js` (`homeTable`), que reparte los 55 hechos entre `facts_foundational` (34) y `facts_derived` (21).

En `facts_derived` (6 tablas, 6 hechos cada una):

| Tabla | Hechos                       |
| ----- | ---------------------------- |
| ×3    | 3-3, 3-4, 3-6, 3-7, 3-8, 3-9 |
| ×4    | 3-4, 4-4, 4-6, 4-7, 4-8, 4-9 |
| ×6    | 3-6, 4-6, 6-6, 6-7, 6-8, 6-9 |
| ×7    | 3-7, 4-7, 6-7, 7-7, 7-8, 7-9 |
| ×8    | 3-8, 4-8, 6-8, 7-8, 8-8, 8-9 |
| ×9    | 3-9, 4-9, 6-9, 7-9, 8-9, 9-9 |

**Regla.** Una tabla está **cubierta** cuando sus 6 hechos están en nivel `derivable`. La fluidez del nodo se cumple con **al menos 4 tablas cubiertas**.

- Cubrir 4 tablas garantiza al menos **18 de los 21 hechos**: lo que queda son, como mucho, los 3 hechos entre las dos tablas que faltan.
- Con ×3, ×4, ×9 y ×6 (lo que Belén ya domina más ×6), quedan abiertos solo 7-7, 7-8 y 8-8.
- El 4 de 6 es un valor de partida, sin respaldo en los libros.

**Qué hace «derivable» a un hecho.** Acierto **a la primera, sin pista vista y sin límite de tiempo**, en 3 ocasiones y en al menos 2 días distintos (`ADAPTIVE_LEARNING_ENGINE.md` §6). La pista **solo aparece si la niña la pide**, y entonces ese intento no cuenta como «sin ayuda» pero sí como práctica. Cuando el hecho se pide en las dos orientaciones (3×8 y 8×3), un éxito en una sola no basta para darlo por derivado (VdW p. 237; marca `tied_to_form`, ENGINE §7).

**La puerta no se cierra.** Cuando la fluidez del nodo se cumple, los dependientes (por ejemplo `column_algorithm`) ven el requisito cumplido y **siguen viéndolo** aunque un hecho baje de nivel después. Los hechos que bajan se repasan, pero no bloquean. Para el estado del nodo (ENGINE §5), los fallos que cuentan para `needs_review` son solo los de las tablas cubiertas; los fallos en tablas aún en curso no arrastran al nodo.

**Declaración en el JSON** (solo en `fact_set` de multiplicar):

```json
"factSet": { "operation": "multiplication", "homeTables": [3, 4, 9, 6, 7, 8] },
"mastery": {
  "fluency": {
    "minCorrectUnaided": 3,
    "minDistinctDays": 2,
    "coverage": {
      "unit": "factor_table",
      "tables": [3, 4, 6, 7, 8, 9],
      "minTables": 4,
      "factLevel": "derivable"
    },
    "timeMayRaiseButNeverLower": true
  }
}
```

Cuando hay `coverage`, `minCorrectUnaided` y `minDistinctDays` son los umbrales **por hecho**; sin `coverage` siguen significando lo de siempre (ENGINE §4). `facts_foundational` declara `homeTables: [1, 2, 5, 10]` y `tables: [1, 2, 5, 10]` con `minTables: 4`: son pocas y son la base.

**×0.** No está en `tables.js` ni en la cobertura. Se evalúa en la dimensión conceptual (historias de platos vacíos, VdW p. 234), no con fluidez.

## Cambios previstos

1. **`curriculum/schema/assessment.schema.json`:** añadir `coverage` a `masteryRule` (`unit`: solo `factor_table`; `tables`: enteros 1 a 10; `minTables` ≥ 1; `factLevel`: solo `derivable`).
2. **`curriculum/schema/skill.schema.json`:** añadir `factSet` opcional (`operation`: `multiplication`; `homeTables`: enteros 1 a 10).
3. **`tools/curriculum-validator.js`:** regla nueva **V20** (error; V15 a V19 ya existen). Comprueba en el código, porque `checkSchema` no implementa `uniqueItems` ni `if`/`then`:
   - `factSet` solo en nodos `fact_set`.
   - `coverage` solo en `mastery.fluency` y solo si hay `factSet`.
   - `tables` y `homeTables` sin repetir; `minTables ≤ tables.length`.
   - Las `homeTables` de los `fact_set` de multiplicar son disjuntas y su unión es `TABLE_ORDER` de `tables.js`, con una sola fuente.
   - Añadir sus pruebas en `tests/curriculum.test.js`.
4. **`curriculum/skills/ar.mul.facts_derived.json` y `ar.mul.facts_foundational.json`:** añadir `factSet` y `coverage`. En `facts_derived`, corregir «unos 15 hechos (VdW p. 235)»: son 21 (15 con 3, 4, 6, 7 y 8, más 6 con el 9, que VdW trata aparte, p. 234).
5. **Documentos:**
   - `ADAPTIVE_LEARNING_ENGINE.md` §4 (lectura por hecho cuando hay `coverage`), §5 (qué fallos cuentan para el nodo) y §6 (evidencia de «derivable», pista a petición, nodo y puerta que no se cierra).
   - `KNOWLEDGE_GRAPH_DESIGN.md`: regla V20 y qué significa `requires: ["fluency"]` sobre un `fact_set`.
   - `CURRICULUM_ARCHITECTURE.md` §5: «derivable» es «correcto sin ayuda»; **elimina** «o con la pista de estrategia», que contradecía a ENGINE §6. También documenta `factSet`.
   - `docs/BACKLOG.md`: H-28 pasa a «diseño aprobado» cuando se apruebe, y se añade **H-29** (abajo).

## Dependencia con el modo tablas (H-29)

Hoy el modo tablas muestra la pista sola a los `HINT_DELAY_MS` = 5000 ms (`app.js`) y `classifyOutcome` la registra como `hint`. Con eso, «sin ayuda» equivale a «responder en menos de 5 s», y Belén, que deriva despacio, nunca llegaría a «derivable». Esta regla **no se puede observar con el modo tablas actual**.

Es un cambio aparte, no de este diseño: que en las actividades que alimentan esta regla la pista salga solo a petición, y que se registren por separado las respuestas correctas lentas y sin ayuda (ya previsto en ENGINE §6, cambios 1 a 3). Queda anotado como H-29, `por-analizar`, y bloquea el uso real de la cobertura, no su declaración.

## Enfoques considerados

- **A. Todas las tablas.** Las columnas esperarían a ×6, ×7 y ×8. Descartado por la familia (puede frenar a Belén en lo que más le cuesta).
- **B1. Tabla de origen (v1).** Cada hecho cuenta en una sola tabla, la de `homeTable`. Descartada tras la revisión: «×8 cubierta» significaría solo 8×8, con 4 tablas se cumplía con 10 de 21 hechos, no coincide con el álbum ni con lo que dice la familia, y los libros no la usan.
- **B2. Tabla por factor (elegida).** Cada hecho cuenta en las tablas de sus dos factores. Coincide con el álbum, con `factTables` y con VdW. Elegida por la familia.
- **C. Porcentaje de hechos sueltos.** Más flexible, pero no dice qué tabla falta. Descartada.

## Lo que queda para quien lo construya

- **Valor de `minTables`:** 4 es de partida; se ajusta con observación.
- **Mensajes del panel:** textos en español e inglés. La revisión sugiere mostrar junto a cada hecho pendiente la estrategia que podría usar (el hecho cercano, partir o «un grupo menos»), no solo «le falta ×7» (VdW pp. 112, 236-238, 243).
- **El cálculo en el motor** (nivel de cada hecho, tablas cubiertas, puerta que no se cierra): en el hito del motor de aprendizaje, leyendo `tables.js`.
- **Primeros ejercicios de `column_algorithm`:** que usen hechos que la niña ya deriva, y que pueda consultar una tabla sin penalización. Va en el diseño del trabajo 3 (columnas), no aquí.
- **Dificultad real de ciertos hechos:** 8×3 y 9×3 cuestan por la suma de «doble y un grupo más», y 4×8 por el doble de 16 (VdW p. 237). Las actividades de esos hechos deberían ofrecer una estrategia alternativa.

## Revisión como constructor

Leído como si fuera a planificarlo sin volver a la familia:

- **Resuelto por el proyecto:** pertenencia de hechos a nodos (`homeTable`), reglas por hecho (ENGINE §6), numeración de reglas (V20).
- **Llamadas mías, a confirmar:** el valor 4 de 6; que `facts_foundational` exija sus 4 tablas; que la puerta se cierre solo si la familia reinicia el progreso.
- **A vigilar:** las pruebas del validador fijan recuentos y la lista de avisos; hay que ver cuáles cambian al añadir V20.
