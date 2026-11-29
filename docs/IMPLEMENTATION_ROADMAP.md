# Hoja de ruta de implementación (Etapa 7)

> **Estado:** BORRADOR. Ordena el trabajo futuro; **no aprueba nada de él**. Cada hito necesita su propio diseño en `docs/superpowers/specs/` y su plan antes de tocar código. Hasta entonces, el código de la aplicación no cambia.

## 1. Principios de la secuencia

1. **Primero lo que ayuda ya a Belén.** Registrar los fallos y cómo respondió (C1, C2) mejora el modo tablas actual sin esperar al currículo.
2. **Datos antes que motor, motor antes que interfaz.** El currículo y su validador se pueden usar sin tocar la app.
3. **Cada hito deja la app funcionando** y los perfiles existentes cargando igual (normalización aditiva).
4. **Lo que más pesa en el riesgo se prueba pronto**, con evidencia de los niños (FAMILY_VALIDATION_PLAN).
5. **Sin construir antes de revisar:** los 40 nodos pasan la revisión del profesor (D13) antes del hito M3.

## 2. Estructura propuesta del repositorio

```
curriculum/          datos: dominios, habilidades, ejercicios, grupos, esquemas (ya existe)
  index.json         lista de archivos para precaché y carga (nuevo, M2)
engines/
  graph.js           grafo: frontera, cierre de prerrequisitos, validación (global CurriculumGraph)
  learner.js         eventos → estado, regla D, recomendación (global CurriculumLearner)
tables.js            sin cambios de contrato; se añaden campos aditivos (M1)
tests/
  graph.test.js  learner.test.js  curriculum.test.js  (nuevas, en Node)
tools/
  validate-curriculum.js   el validador V1-V19, como `npm run validate:curriculum`
```

Sigue el estilo de `tables.js` (JavaScript puro, funciones puras, global + `module.exports`, sin build). **No** se añade base de datos de grafos, SQLite, ML ni IA generativa; el currículo son archivos JSON (D5).

## 3. Hitos

| Hito | Nombre                               | Qué entrega                                                                                                                  | Depende de | Complejidad |
| ---- | ------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------- | ---------- | ----------- |
| M0   | Currículo revisado y validador       | Revisión del profesor aplicada; `tools/validate-curriculum.js` con V1-V19; `npm run validate:curriculum` en CI local         | D13        | Baja        |
| M1   | Mejor evidencia en el modo tablas    | C1 (guardar la respuesta errónea y el modo de respuesta) y C2 (campos aditivos en `tables.facts`), con `normalizeFact`       | —          | Baja        |
| M2   | Carga offline del currículo          | `curriculum/index.json`, precaché en el service worker, carga con `fetch` y comprobación de versión; `CACHE_VERSION` sube    | M0         | Media       |
| M3   | Motor del grafo                      | `engines/graph.js`: frontera, cierre duro, inferencia hacia atrás, intersección de rutas necesarias; pruebas en Node         | M0         | Media       |
| M4   | Motor del aprendiz                   | `engines/learner.js` + `learner` en el perfil (C3) con `normalizeLearner`; estados, regla D, banderas, repaso, recomendación | M1, M3     | Media-Alta  |
| M5   | Adaptador del modo tablas            | C5: eventos de `tables.js` → eventos del currículo para `facts_foundational` y `facts_derived`                               | M1, M4     | Media       |
| M6   | Panel de padres: mapa de habilidades | C6: razones, demostrado frente a inferido (D10), sugerencias para el adulto; sin puntos ni tiempo de uso                     | M4         | Media       |
| M7   | Primeras actividades del currículo   | Un tipo de actividad nuevo, **de comprensión** (arreglos y grupos iguales), usando evidencia del motor; no solo tarjetas     | M4, M6     | Alta        |
| M8   | Validación con la familia            | Sondeos, registro y revisión de 4 semanas (FAMILY_VALIDATION_PLAN) con M5-M7 en uso                                          | M5-M7      | Media       |
| M9   | Multiplicación en columnas           | Trabajo 3 de la hoja de ruta existente, ahora al final del recorrido (D8) y apoyado en `area_model`                          | M4, M7     | Alta        |

### Primer hito de implementación

**M0 + M1**, que no dependen entre sí y se pueden hacer en cualquier orden:

- M0 no toca la aplicación: es un validador en Node y la revisión del profesor.
- M1 es un cambio pequeño al modo tablas con las pruebas existentes, y es lo que más ayuda a Belén hoy: dejar de perder los fallos (H-04) y distinguir «sabía y se equivocó» de «no sabía».

### Qué NO construir todavía

- Motor de recomendación o panel completo **antes** de tener evidencia buena (M1) y el grafo revisado (M0).
- Más dominios (fracciones, geometría, datos): el recorrido de 40 nodos primero.
- Puntos, rachas, clasificaciones o comparaciones entre hermanos.
- Sincronización, cuentas o servidor (descartado: todo local).
- Modelos estadísticos o IA para estimar el conocimiento: las reglas explícitas bastan y se pueden revisar.
- Un editor de currículo con interfaz: se editan JSON y se valida.

## 4. Cambios a la aplicación (C1-C6) por hito

| Cambio | Qué                                                                         | Hito  | Compatibilidad                                                 |
| ------ | --------------------------------------------------------------------------- | ----- | -------------------------------------------------------------- |
| C1     | Guardar respuesta errónea y modo de respuesta en el modo tablas             | M1    | Campo opcional; perfiles viejos cargan igual                   |
| C2     | Campos aditivos en `tables.facts[...]` con `normalizeFact`                  | M1    | Se rellenan por defecto; `state`, `fast`, días siguen igual    |
| C3     | `learner` en el perfil con `normalizeLearner`                               | M4    | Perfil sin `learner` se carga con uno vacío                    |
| C4     | `engines/graph.js` y `engines/learner.js` puros con pruebas en Node         | M3-M4 | Sin dependencias; se añaden al precaché                        |
| C5     | Adaptadores `tables.js` → eventos del currículo                             | M5    | `tables.js` no cambia de contrato                              |
| C6     | Panel de padres: mapa de habilidades con razones y lo inferido por separado | M6    | Pantalla nueva en la zona de padres; las existentes no cambian |

**Lo que no cambia:** `ms_profiles` y su versión se leen y escriben como hoy; `tables.js` mantiene su API y pruebas; el modo tablas actual sigue siendo el camino de los hechos de multiplicar.

## 5. Detalle técnico clave

**Validador (`tools/validate-curriculum.js`).** Reglas V1-V19 de `docs/KNOWLEDGE_GRAPH_DESIGN.md`: esquema, ids únicos, nombre de archivo igual al id, referencias existentes, sin ciclos (DFS con tres colores), `anyOf` bien formado, simetría de `alternative_to`, coherencia de `requires` y `mastery`, ejercicio con evidencia para cada habilidad, miembros de grupos. Sale con código ≠ 0 si hay errores. El validador desechable de la Etapa 6 es su punto de partida.

**Precaché.** `curriculum/index.json` lista los archivos y una versión; el service worker los precachea con su lista manual actual y `CACHE_VERSION` sube cada vez que cambian. Un script comprueba que todo archivo de `curriculum/` aparece en el índice (si no, la app falla sin red).

**Carga.** Al abrir, la app lee `index.json` y las habilidades (~40 archivos pequeños). Si falla la carga, **sigue funcionando el modo tablas actual**; el currículo es aditivo, no un requisito.

**Almacenamiento.** Los eventos están acotados (25 por habilidad, 600 en total; ≈90 KB). Se mide el tamaño total de `ms_profiles` antes de M4.

**Rutas necesarias en todas las alternativas.** `graph.js` debe devolver, junto con las elecciones `anyOf`, lo necesario en cualquier ruta (hallazgo de la Etapa 6).

## 6. Estrategia de pruebas

| Capa                     | Cómo                                                                                                                    |
| ------------------------ | ----------------------------------------------------------------------------------------------------------------------- |
| Datos del currículo      | El validador en `npm run validate:curriculum`; casos negativos (ciclo, `anyOf` mal formado, id duplicado) con fixtures. |
| `graph.js`               | Pruebas unitarias en Node sobre grafos pequeños y sobre el currículo real: frontera, inferencia, rutas.                 |
| `learner.js`             | Pruebas de los **5 escenarios S1-S5** de ADAPTIVE §12 convertidos en pruebas; propiedad: el tiempo nunca baja un nivel. |
| Normalización            | Perfiles guardados antes del trabajo cargan igual y se reparan si están rotos (patrón existente).                       |
| Adaptadores              | Eventos de `tables.js` producen los eventos esperados para casos conocidos.                                             |
| Interfaz                 | `npm run test:browser` (Playwright) con selectores estables; flujo: abrir perfil, ver recomendación y razón.            |
| Offline                  | Prueba que la app abre sin red y carga el currículo desde el precaché tras subir `CACHE_VERSION`.                       |
| Regresión de «no romper» | `npm test` y `npm run validate` antes de cada commit (regla del proyecto).                                              |

Cada hito exige: pruebas verdes, validador sin errores, `I18N` en `es` y `en` para toda clave nueva y `CACHE_VERSION` si cambian archivos cacheados.

## 7. Riesgos

| Riesgo                                              | Prob. | Impacto | Mitigación                                                                                                                   |
| --------------------------------------------------- | ----- | ------- | ---------------------------------------------------------------------------------------------------------------------------- |
| Currículo mal armado (prerrequisitos o umbrales)    | Alta  | Alto    | Revisión del profesor (M0); validación con niños (M8); cambios de datos, no de código.                                       |
| El motor recomienda mal y frustra a Belén           | Media | Alto    | Modo de solo sugerencia al adulto primero; el adulto siempre puede elegir; criterios de parada (§10 del plan de validación). |
| Evidencia insuficiente (se pierden fallos)          | Alta  | Alto    | M1 va primero.                                                                                                               |
| `app.js` crece (4300 líneas, clausura única, H-13)  | Alta  | Medio   | La lógica nueva va en módulos aparte puros; la interfaz se añade sin tocar el resto.                                         |
| Desbordar `localStorage`                            | Baja  | Medio   | Eventos acotados; medir antes de M4; exportar a archivo como respaldo.                                                       |
| Fallo offline al añadir archivos                    | Media | Alto    | Índice con comprobación automática; prueba offline en cada hito.                                                             |
| Convertir el currículo en un cuestionario sin juego | Media | Medio   | M7 con actividades de comprensión; sondeos del adulto fuera del juego.                                                       |
| Etiquetar a los niños por un diagnóstico            | Baja  | Alto    | Decisiones basadas en evidencia observada; sin etiquetas en la interfaz.                                                     |
| Alcance: «un currículo completo»                    | Alta  | Alto    | 40 nodos y dos dominios; ampliar solo con evidencia de que sirve.                                                            |

## 8. Preguntas abiertas

| #   | Pregunta                                                                                                                                                       |
| --- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Q13 | ¿Empezamos por **M0 + M1** (recomendado) o prefiere ver primero algo visible en pantalla?                                                                      |
| Q14 | ¿El trabajo 3 (columnas) se mantiene al final (M9, D8) o hay urgencia escolar que lo adelante? Si se adelanta, se haría una versión limitada sin el currículo. |
| Q15 | ¿Se puede exportar el progreso a un archivo como respaldo antes de M4? Recomiendo que sí.                                                                      |
