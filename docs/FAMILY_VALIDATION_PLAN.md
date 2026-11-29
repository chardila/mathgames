# Plan de validación con la familia (Etapa 7)

> **Estado:** BORRADOR. Describe cómo comprobar, con Belén y Simón, que el motor sirve y que el currículo está bien armado. **No es una evaluación de los niños ni del diagnóstico de nadie**: lo que se evalúa es el currículo y la aplicación. Las decisiones de pedagogía se basan en lo observado (D-principios del encargo), no en etiquetas.

## 1. Qué queremos saber

| Pregunta                                                 | Tipo        | Cómo se responde                                                                |
| -------------------------------------------------------- | ----------- | ------------------------------------------------------------------------------- |
| ¿El currículo está bien armado (orden, prerrequisitos)?  | Contenido   | Revisión del profesor (`docs/TEACHER_REVIEW_SHEET.md`) y casos de §5.           |
| ¿La aplicación recomienda lo que un adulto recomendaría? | Motor       | Comparar cada recomendación con la opinión del adulto durante dos semanas (§4). |
| ¿El niño aprende, o solo aprende a jugar?                | Eficacia    | Sondeos fuera del juego (§3) antes y después, con otra forma del problema.      |
| ¿Se entiende y se tolera usarla?                         | Usabilidad  | Observación de sesiones y registro de abandonos (§6).                           |
| ¿El panel de padres dice algo útil y verdadero?          | Información | Preguntar al adulto qué decidió gracias al panel y qué le faltó (§7).           |

**Qué no se mide:** puntos, tiempo total de uso ni «rachas» como señal de aprendizaje. Un niño puede jugar mucho y no aprender, y uno que aprende puede usarla poco.

## 2. Principios

1. **Un fallo es un dato, no una nota.** Ni el niño ni el panel lo muestran como castigo.
2. **Distinguir dificultad del contenido de dificultad de la aplicación.** Si el niño falla porque no encuentra el botón, no es evidencia de matemáticas (§6).
3. **Sin presión de tiempo para Belén.** Los sondeos no usan cronómetro; la rapidez solo se anota como observación.
4. **Los sondeos son del adulto, no del niño.** El niño los vive como un juego o una conversación corta, de 5 a 10 minutos.
5. **Los datos se quedan en el dispositivo** (`localStorage`); el registro de observaciones del adulto es un archivo propio de la familia.

## 3. Eficacia: sondeos con otra forma

Un sondeo mide lo mismo que se practicó pero **con otra forma** (otros números, otra representación, pedir explicación), para no confundir recordar el ejercicio con entender (ADAPTIVE §7).

| Cuándo           | Qué se sondea                                                                               | Quién  |
| ---------------- | ------------------------------------------------------------------------------------------- | ------ |
| Antes de empezar | 5 habilidades de la frontera estimada de cada niño (colocación, ADAPTIVE §11), conversando. | Adulto |
| Cada 2 semanas   | Las habilidades en curso: un problema nuevo por habilidad, con «¿cómo lo supiste?».         | Adulto |
| Cada 4 semanas   | Retención: 3 habilidades ya dominadas hace más de 14 días, sin repasar antes.               | Adulto |
| Tras cada hito   | El adulto repite el sondeo de la habilidad recién cumplida con otra representación.         | Adulto |

**Qué cuenta como mejora:** que una habilidad pase de «no la hace» a «la hace con otra forma y explica», que un hecho derivado pase de contar a razonar, o que la retención se sostenga. **Qué no cuenta:** más aciertos en el mismo juego.

## 4. Calidad de las recomendaciones del motor

Durante las dos primeras semanas, el adulto anota en cada sesión una línea por cada recomendación: _¿la habría elegido yo?_ (sí / no / más o menos) y, si no, por qué. Con 20-30 recomendaciones se ve si hay un patrón (por ejemplo, propone habilidades nuevas demasiado pronto).

**Señales de que algo está mal:**

- Propone una habilidad que el niño claramente no puede hacer (prerrequisito mal puesto, o evidencia inferida demasiado generosa).
- Repite lo que ya domina (umbral demasiado alto o repasos mal programados).
- Insiste en la misma habilidad sin cambiar de estrategia (falla la escalera de remediación, ADAPTIVE §10).
- Pasa a algo nuevo tras una racha de errores (falla la regla de `needs_review`).

## 5. Casos de prueba del currículo con los niños

Se eligen pocos casos concretos que ponen a prueba el grafo, no todos los nodos:

| Caso | Hipótesis a comprobar                                                                                             | Qué se observa                                          |
| ---- | ----------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------- |
| C-1  | Un niño que entiende multiplicar puede estar sin comprobar en habilidades de base (`part_whole`, `five_and_ten`). | Si los sondeos de lo `inferido` confirman o desmienten. |
| C-2  | Un niño que entiende pero no memoriza mejora con estrategias de derivación más que con repetición.                | Hechos derivados antes y después, con y sin estrategia. |
| C-3  | `facts_foundational` en nivel `derivable` basta para empezar a derivar.                                           | Si el niño deriva con éxito o se bloquea.               |
| C-4  | Las dos puertas de `inverse_of_mult` (repartir o formar grupos) son equivalentes.                                 | Si uno de los caminos produce más tropiezos.            |
| C-5  | La multiplicación en columnas al final del recorrido (D8) llega sin lagunas de valor posicional.                  | Dónde se atasca: valor posicional, hechos o registro.   |

Para Simón: antes de acelerar, comprobar la **profundidad** (D6): ¿explica, generaliza, inventa problemas?, o solo da respuestas correctas.

## 6. Usabilidad frente a dificultad conceptual

Cuando un niño no avanza, hay que separar la causa. Orden de comprobación para el adulto:

1. **¿Entendió qué se le pide?** (lectura de la consigna, idioma, ejemplo).
2. **¿Puede usar el control?** (teclado numérico, arrastrar, tocar bien; fallos de interfaz).
3. **¿Está en condiciones de jugar?** (cansancio, hambre, ruido; si hay mucha distracción, parar).
4. **Entonces sí:** ¿es una dificultad de la habilidad? Se aplica la escalera de remediación del motor.

El adulto marca cada sesión problemática con una de cuatro etiquetas (`consigna`, `control`, `condiciones`, `contenido`). Un patrón alto en `consigna` o `control` es un hallazgo para el BACKLOG, no un problema del niño.

## 7. Qué ve el adulto (panel de padres)

**Debe mostrar:**

- Mapa de habilidades con su estado y **la razón** de cada recomendación (códigos de razón de ADAPTIVE §9).
- Lo **demostrado** separado de lo **inferido, sin comprobar** (D10).
- Señales de «entiende pero no automatiza» o «hace pasos sin concepto» con una sugerencia concreta para el adulto.
- Qué practicar esta semana y por qué, en lenguaje llano.

**No debe mostrar:** puntuaciones, comparaciones entre hermanos, minutos de uso como medida de aprendizaje, ni etiquetas sobre el niño.

**Cómo se valida:** cada dos semanas, tres preguntas al adulto: _¿qué hizo distinto gracias al panel?_, _¿algo era incorrecto o confuso?_, _¿qué echó de menos?_

## 8. Registro de observaciones

Una hoja sencilla por sesión (papel o archivo), con estos campos:

| Campo                                       | Ejemplo                                    |
| ------------------------------------------- | ------------------------------------------ |
| Fecha, niño, duración                       | 2026-12-03, Belén, 12 min                  |
| Habilidades vistas                          | `ar.mul.arrays`, `ar.prop.commutative`     |
| Estrategia observada                        | cuenta filas de a 5; no usa el hecho del 2 |
| Estado del niño                             | cansada, se distrajo a los 8 min           |
| Etiqueta (§6)                               | `condiciones`                              |
| Recomendación del motor ¿la habría elegido? | sí / no / más o menos                      |
| Comentarios libres                          |                                            |

Una vez por semana se hace un repaso de 10 minutos: patrones, decisiones y hallazgos para el BACKLOG.

## 9. De la observación a cambios en el currículo

| Observación                                  | Posible cambio                                                | Quién decide      |
| -------------------------------------------- | ------------------------------------------------------------- | ----------------- |
| Un prerrequisito duro no se necesita         | Pasar a `soft` o quitarlo; subir versión del nodo             | Adulto + profesor |
| Falta un paso entre dos habilidades          | Nuevo nodo `draft`; revisar el grafo con el validador         | Adulto + profesor |
| Un umbral es demasiado fácil o difícil       | Cambiar `mastery` del nodo; recalcula el estado desde eventos | Adulto            |
| Una concepción errónea común no está listada | Añadir a `misconceptions` con señal y respuesta               | Profesor          |
| Un ejercicio no mide lo que dice             | Reescribir, no reutilizar evidencia anterior                  | Adulto + profesor |

Todo cambio pasa por el validador y se anota en `docs/PLANNING_LOG.md` hasta que exista un registro de cambios del currículo. **Nada pasa de `draft` a `approved` sin la firma del profesor** (D13).

## 10. Criterios para seguir o parar

**Seguir** si, tras 4 semanas: el adulto coincide con las recomendaciones en la mayoría de los casos, los niños aceptan las sesiones sin conflicto y hay al menos una mejora medida con sondeo de otra forma en cada niño.

**Parar y rediseñar** si: las recomendaciones fallan de forma repetida en el mismo sentido, el niño evita la aplicación o muestra más ansiedad (señal de cambiar el diseño, no al niño), o el panel exige más tiempo al adulto del que ahorra.

## 11. Supuestos y preguntas

| #   | Tipo     | Texto                                                                                                                   |
| --- | -------- | ----------------------------------------------------------------------------------------------------------------------- |
| S12 | Supuesto | El adulto dispone de unos 15 minutos por día para sondeos y registro; si no, se reduce a los sondeos de cada 2 semanas. |
| Q11 | Pregunta | ¿Quién hace los sondeos con cada niño? Recomiendo un adulto distinto del que hace la sesión de juego, para no sesgar.   |
| Q12 | Pregunta | ¿Quiere que el colegio vea algo de esto? Por defecto, **no**: todo queda en la familia.                                 |
