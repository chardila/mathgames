# Registro de planificación: currículo y motor adaptativo

> **Estado:** BORRADOR vivo. Recoge, etapa por etapa, los supuestos, las decisiones y las preguntas abiertas. Las decisiones de la columna "Quién" marcadas con **Usted** necesitan su respuesta.

## Contexto aportado por la familia (2026-11-29)

- **Belén, 8 años, 3.º.** Entiende los conceptos del curso, pero no ha podido memorizar las tablas. La barrera es la atención y la retención. Los temporizadores la ponen nerviosa (ya anotado en el diseño de tablas).
- **Simón, 6 años, 1.º.** Muy avanzado. Entiende multiplicar y dividir por conversar en casa y por escuchar los temas de 3.º de su hermana, pero sigue el currículo del colegio.
- El diagnóstico y las capacidades de cada niño **no se usan** para decidir pedagogía; se usa lo que el motor observe (ver REFERENCES §3).

## Decisiones tomadas

| #      | Fecha      | Decisión                                                                                                                                                                                                                                    | Quién          |
| ------ | ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------- |
| D1     | 2026-11-29 | Trabajo por etapas, con commit al final de cada una y parada para revisión.                                                                                                                                                                 | Usted          |
| D2     | 2026-11-29 | Solo documentación y ejemplos de currículo: no se toca el código de la aplicación.                                                                                                                                                          | Usted          |
| D3     | 2026-11-29 | Los documentos van en español; identificadores y nombres de archivo, en inglés.                                                                                                                                                             | Propuesta (S2) |
| D4     | 2026-11-29 | El trabajo ocurre en la rama `docs/curriculum-architecture`. `Books/` no se versiona y está en `.gitignore`.                                                                                                                                | Usted (Q3)     |
| D5     | 2026-11-29 | Los textos del currículo viven en el JSON, en español e inglés, no en `I18N`.                                                                                                                                                               | Usted (Q2)     |
| D7     | 2026-11-29 | Fluencia de hechos con dos niveles (`derivable`, `recalled`); el tiempo solo sube de nivel.                                                                                                                                                 | Usted (Q1)     |
| D8     | 2026-11-29 | La multiplicación en columnas va al final del recorrido, tras estrategias de partir/duplicar y valor posicional.                                                                                                                            | Usted (Q5)     |
| D9     | 2026-11-29 | No hay etiqueta «apoya el colegio»: el currículo no se ata al colegio.                                                                                                                                                                      | Usted (Q6)     |
| D10    | 2026-11-29 | El panel de padres muestra lo «inferido, sin comprobar» separado de lo demostrado.                                                                                                                                                          | Usted (Q7)     |
| D11    | 2026-11-29 | Ritmo inicial: Belén `gentle`, Simón `standard`.                                                                                                                                                                                            | Usted (Q8)     |
| D12    | 2026-11-29 | Ventana de recuerdo: 5 s fijos hasta tener 3 hechos de calibración.                                                                                                                                                                         | Usted (Q9)     |
| D13    | 2026-11-29 | La revisión pedagógica de los 40 nodos la hará un profesor de matemáticas de la familia (hermano de la persona usuaria).                                                                                                                    | Usted (Q10)    |
| D6     | 2026-11-29 | Simón: primero profundizar (problemas abiertos, otras representaciones) y después acelerar, con evidencia.                                                                                                                                  | Usted (Q4)     |
| D14.1  | 2026-12-19 | «Un grupo menos» (9 × 6 = 10 × 6 − 6) entra como estrategia de `derive_by_partitioning`. Decidido por la familia, sin revisión docente.                                                                                                     | Usted          |
| D14.2  | 2026-12-19 | Los cuadrados (6 × 6, 7 × 7, 8 × 8) se mencionan como ancla en `facts_derived`.                                                                                                                                                             | Usted          |
| D14.3  | 2026-12-19 | `facts_to_20` se abre con «hacer diez» o dobles; `counting_on` pasa a recomendado.                                                                                                                                                          | Usted          |
| D14.4  | 2026-12-19 | `inverse_relation` es recomendado de `facts_to_20`.                                                                                                                                                                                         | Usted          |
| D14.5  | 2026-12-19 | El resto sale de `ar.div.grouping`; queda para más adelante.                                                                                                                                                                                | Usted          |
| D14.6  | 2026-12-19 | Textos del niño: «cuadrícula» / «filas» en vez de «arreglo». «Hechos» y «acarreo» no aparecen en textos del niño; sin cambio.                                                                                                               | Usted          |
| D14.7  | 2026-12-19 | Centenas: se añadirá un nodo ligero antes de `multiples_of_ten` (P1 = A). Belén ya trabaja números de 3 cifras en el colegio. Hecho: `ns.pv.hundreds` (H-27).                                                                               | Usted          |
| D14.8  | 2026-12-19 | Sin cambio: `area_model` sigue con 12 × 14; Belén ya hace 2 × 2 en cuadrícula (P2 = B).                                                                                                                                                     | Usted          |
| D14.9  | 2026-12-19 | `jumps_of_ten` es requisito duro de `column_algorithm`: Belén a veces falla el paso de decena (P3 = A).                                                                                                                                     | Usted          |
| D14.10 | 2026-12-19 | `facts_derived` es requisito duro de `column_algorithm` en nivel `derivable`, sin rapidez (P6 = A).                                                                                                                                         | Usted          |
| D14.11 | 2026-12-19 | Umbrales: `subitize` y `sequence` sin cambio (P11 = B); `area_model` y `column_algorithm` bajan a 3 conceptual, 4 procedimental y 2 de transferencia (P12 = A); `facts_derived` se evaluará por tabla (P13 = A, pendiente de diseño: H-28). | Usted          |
| D14.12 | 2026-12-19 | No se añaden representaciones; Belén no usa tabla 10×10, valor posicional ni vínculos en el colegio (P15 = B).                                                                                                                              | Usted          |
| D14.13 | 2026-12-19 | `facts_derived` pasa a 7-10 años: ×3 y ×4 empiezan en 2.º (P16 = A).                                                                                                                                                                        | Usted          |
| D14.14 | 2026-12-19 | `inverse_of_mult` exige repartir y formar grupos (P10 = A). Ningún tema nuevo urgente (P17).                                                                                                                                                | Usted          |
| D14.15 | 2026-12-19 | `facts_derived` y `facts_foundational` se evalúan por tabla por factor (4 de 6 y 4 de 4), con puerta que no se cierra y pista solo a petición. Diseño revisado contra VdW y F&D.                                                            | Usted          |
| D14.16 | 2026-12-20 | La pista del modo tablas sale a petición (botón «Ayuda») y, como respaldo, a los 30 s; el motor cuenta aparte los aciertos sin ayuda (`unaided`).                                                                                           | Usted          |
| D14.17 | 2026-12-20 | El modo tablas premia solo el progreso: sin racha, combo, bono por tiempo, insignias de velocidad ni «perfect». Esas insignias quedan para el modo clásico.                                                                                 | Usted          |
| D14.18 | 2026-12-20 | Una ronda del modo tablas presenta como máximo una tabla nueva; las demás esperan a la siguiente. La melodía de victoria depende solo del sonido.                                                                                           | Usted          |
| D14.19 | 2026-12-20 | La tienda del modo tablas no vende compañeros; los ya comprados o equipados se conservan.                                                                                                                                                   | Usted          |

## Etapa 1: estado actual (`docs/CURRENT_STATE_ASSESSMENT.md`)

**Hallazgos clave:** el motor existente es sólido pero solo conoce 55 hechos de ×; el dominio se define por rapidez; los errores no se registran; el almacén por perfil ya permite añadir campos.

**Abiertas:** P1 (¿dónde viven los textos del currículo?), P2 (`.gitignore` para `Books/`).

## Etapa 2: investigación en los libros (`docs/REFERENCES.md`)

**Hallazgos clave que condicionan el diseño:**

1. **Entender no basta para automatizar** (F&D cap. 6): Belén encaja exactamente en ese caso. El motor necesita separar comprensión de automaticidad.
2. **Los libros desaconsejan el cronómetro como criterio y como presión** (VdW pp. 219, 243). El criterio actual de `tables.js` (≤ 3 s para contar como rápido) **entra en tensión** con esto. No es un error: es una decisión a revisar para Belén.
3. **Ante un fallo repetido, cambiar de estrategia o de representación**, no repetir más (VdW p. 218, 242).
4. **Las rutas son no lineales** (F&D pp. 16–18): el grafo necesita prerrequisitos duros y recomendaciones blandas.
5. **El orden `1, 2, 5, 10, 3, 4, 9, 6, 7, 8` de `TABLE_ORDER` ya coincide con el enfoque de hechos fundamentales y derivados** (VdW pp. 232–237). Se conserva.

**Limitación:** los cap. 12–13 de VdW y 4, 5, 7, 8 de F&D solo se vieron en el índice; se leerán antes de escribir las habilidades de valor posicional y cálculo mental (ver REFERENCES §5).

## Etapa 3: estructura del currículo (`docs/CURRICULUM_ARCHITECTURE.md`, `curriculum/`)

**Decisiones de diseño (mías, a revisar):** ids con puntos y nunca renombrados; cinco dimensiones separadas; reglas de dominio como datos; `en` opcional en texto para adultos; `arithmetic` contiene las propiedades de las operaciones.

**Regla D aplicada:** la fluencia de hechos tiene dos niveles (`derivable`, `recalled`). El tiempo solo puede subir de nivel, nunca bajarlo (D7, 2026-11-29, usted).

**Lecturas nuevas que cambiaron el diseño:** las estrategias de multiplicación (partir, duplicar, compensar) son parte del currículo (VdW pp. 302–305); los libros piden estrategias propias y modelos antes del algoritmo (VdW pp. 280–281; F&D pp. 117–120). Eso toca su tarea 3 (multiplicación en columnas): ver Q5.

**Entregados:** 6 esquemas, 6 dominios, 2 habilidades, 1 ejercicio de ejemplo. Validados con un verificador desechable (no versionado).

## Etapa 4: grafo de conocimiento (`docs/KNOWLEDGE_GRAPH_DESIGN.md`)

**Decisiones de diseño (mías, a revisar):** prerrequisitos con `anyOf` para rutas alternativas; la fluidez y la retención no abren puertas salvo que el prerrequisito lo declare (`requires`); la edad no interviene; inferencia hacia atrás marcada `inferred` y verificada después; los grupos `path` solo desempatan.

**Cambios de esquema:** `prerequisites` admite `anyOf` y `requires`; nuevo `group.schema.json`; carpeta `curriculum/groups/`.

**Comprobado con un prototipo desechable:** cierre de prerrequisitos, frontera, inferencia, rutas y detección de ciclos con camino. Los ejemplos del documento salen de ejecutarlo.

**Hallazgo de las fuentes que afecta al grafo:** derivar hechos exige conocer los fundamentales (VdW p. 235), así que ese prerrequisito sí lleva `requires: ["fluency"]` (nivel `derivable`).

## Etapa 5: motor adaptativo (`docs/ADAPTIVE_LEARNING_ENGINE.md`)

**Decisiones de diseño (mías, a revisar):** estados derivados de reglas de datos del currículo; solo cuenta como dominio el éxito sin ayuda, a la primera; el tiempo solo sube de nivel; la ventana de tiempo se calibra con hechos ×1 y ×10 del propio niño (separa el tiempo de teclear del de recordar); elegir opciones no puede llevar un hecho a `recalled`; ningún estado baja por un solo fallo; el ritmo cambia cantidades, no criterios; remediación por escalera (concepción errónea, representación, prerrequisitos, estrategia alternativa, aviso al padre).

**Cambio de esquema:** `evidence.schema.json` ahora exige `evidence`, `attempts`, `responseMode` y `problemKey`, y define `hintLevel` 0–3.

**Diferencia con `tables.js` hoy:** un fallo baja un nivel (no reinicia a cero) y un éxito lento sin ayuda cuenta como evidencia de que sabe derivar. Requiere tres campos aditivos en cada hecho (ver motor §6).

**Comprobado con un prototipo desechable** en cinco escenarios; encontró un hueco (no bajaba de nivel tras un fallo) que se corrigió antes de escribir los ejemplos.

## Etapa 6: recorrido inicial (`docs/INITIAL_LEARNING_JOURNEY.md`, `curriculum/`)

- 40 habilidades, 40 ejercicios de ejemplo y 6 grupos, todos `draft`; validados con un validador de referencia desechable (esquema, referencias, ciclos, `requires`, simetría de `alternative_to`).
- Se leyeron VdW pp. 306-313 y F&D pp. 133-140; quedan sin leer VdW pp. 314-316 y F&D desde la p. 141.
- Corrección durante la etapa: se añadió `ns.count.group_as_unit` para que multiplicar no dependa de entender decenas.
- Supuestos S10-S11 en el documento del recorrido. Q10 resuelta (D13): revisa un profesor de matemáticas de la familia.

## Etapa 7: validación y hoja de ruta (`docs/FAMILY_VALIDATION_PLAN.md`, `docs/IMPLEMENTATION_ROADMAP.md`, `docs/TEACHER_REVIEW_SHEET.md`)

- Plan de validación: sondeos con otra forma, calidad de recomendaciones, usabilidad frente a contenido, registro de observaciones y criterios para parar.
- Hoja de ruta: hitos M0-M9; primer hito M0 + M1. Cambios C1-C6 asignados a hitos.
- Hoja de revisión del profesor (D13) con 8 bloques de preguntas.
- Supuesto S12; preguntas Q11-Q15 abiertas.

## Preguntas abiertas para usted

| #   | Pregunta                                                                                                                                                                                                                                                                                                                                 | Cambia                                    |
| --- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------- |
| Q1  | ~~**Dominio de un hecho para Belén.**~~ **Resuelta: D.** (texto original:) Hoy es "3 respuestas en menos de 3 s en 2 días distintos". Los libros recomiendan no fiarse del tiempo. ¿Quiere que, para ella, el dominio se base en **respuesta correcta sin pista ni ayuda** en varios días, y que el tiempo solo se registre en silencio? | Criterio de dominio de la Etapa 5.        |
| Q2  | ¿Los textos del currículo viven en el JSON (en es y en) o en `I18N`? Recomiendo el JSON, porque así el currículo no depende de la interfaz.                                                                                                                                                                                              | Esquema de habilidad (Etapa 3).           |
| Q3  | ¿Añado `Books/` al `.gitignore`? Son 49 MB con derechos de autor y hoy aparecen como "sin seguir".                                                                                                                                                                                                                                       | Higiene del repositorio.                  |
| Q4  | Para Simón: ¿prefiere que el motor le proponga **saltar** lo que demuestre dominar (compactar) o que **profundice** primero (problemas abiertos) antes de acelerar?                                                                                                                                                                      | Rutas aceleradas (Etapas 6 y 7).          |
| Q5  | ~~Resuelta: al final (D8).~~ Multiplicación en columnas (tarea 3): ¿como habilidad final del recorrido, tras estrategias de partir y duplicar, o antes?                                                                                                                                                                                  | Orden en el grafo (Etapas 4 y 6).         |
| Q6  | ~~Resuelta: no (D9).~~ ¿Etiqueta opcional «apoya el colegio»? Propongo no atar el currículo al colegio.                                                                                                                                                                                                                                  | Metadatos de habilidad.                   |
| Q7  | ~~Resuelta: sí (D10).~~ ¿Se muestra al padre lo «inferido, sin comprobar» separado de lo demostrado? Recomiendo que sí.                                                                                                                                                                                                                  | Panel de padres y regla de inferencia.    |
| Q8  | ~~Resuelta: de acuerdo (D11).~~ Ritmo inicial: `gentle` para Belén (8 actividades por sesión, 2 habilidades a la vez) y `standard` para Simón. ¿De acuerdo, o prefiere sesiones más cortas o largas para alguno?                                                                                                                         | Valores por defecto de los perfiles.      |
| Q9  | ~~Resuelta: de acuerdo (D12).~~ Ventana de tiempo personal: empezar con 5 s fijos y calibrarla cuando haya al menos 3 hechos de calibración. ¿Acepta?                                                                                                                                                                                    | Criterio de `recalled` la primera semana. |
