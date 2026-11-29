# Evaluación del estado actual (Etapa 1)

> **Estado:** BORRADOR de planificación. Se basa en la lectura del código en la rama `main` (commit `86ee78a`). No modifica la aplicación. Las referencias son por nombre de función, no por línea.

## 1. Resumen en cinco líneas

1. Hoy es **un juego de tablas de multiplicar muy bien resuelto**, con un motor puro y probado (`tables.js`) y perfiles por niño.
2. Lo que sabe del niño se reduce a **55 hechos de multiplicación** y **un nivel numérico por operación** (suma, resta, multiplicación, división).
3. No existe ninguna representación de **habilidades, prerrequisitos ni comprensión**. Nada distingue entender de memorizar.
4. La estructura de perfiles permite colgar un modelo nuevo sin romper nada, siempre que se sumen campos y no se cambien los existentes.
5. Lo que **hay que conservar intacto**: el modo tablas, los perfiles, la normalización defensiva de datos y la caché sin conexión.

## 2. Arquitectura actual

| Pieza              | Archivo                        | Qué hace                                                                                                                                          |
| ------------------ | ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| Motor de tablas    | `tables.js` (711 líneas)       | Lógica **pura** (sin `Date`, sin `localStorage`; recibe `today` y `elapsedMs`). Global `TablesEngine` + `module.exports`. Sin mutar entradas.     |
| Aplicación         | `app.js` (4347 líneas)         | Textos (`I18N`), lógica pura de juegos clásicos, catálogo de tienda y tesoros, y `startApp()` con **toda** la interfaz en una sola clausura.      |
| Personajes         | `characters.js`                | Un personaje y una melodía por tabla (presentación, no aprendizaje).                                                                              |
| Pantallas y estilo | `index.html`, `styles.css`     | Una `section` por pantalla (`screen-*`).                                                                                                          |
| Sin conexión       | `service-worker.js`            | Cache-first, `CACHE_VERSION = "tablas-del-tesoro-v3"`, lista de precarga **escrita a mano**; ignora peticiones de otro origen.                    |
| Pruebas            | `tests/*.test.js` (7 archivos) | Node plano (sin framework), más Playwright para el flujo completo. `npm test` encadena seis archivos; `quality.yml` también valida sintaxis/JSON. |

Restricciones del proyecto que seguirán vigentes: JavaScript puro, sin compilación, sin dependencias de ejecución, español e inglés, y `CACHE_VERSION` al cambiar archivos cacheados.

## 3. Modelo de datos actual

Todo vive en `localStorage["ms_profiles"]`:

```
{ version: 1, lastId, profiles: [ {
    id: "p1", name, avatar,
    settings: { sound, music, timer, blitz, quick, choices, setbacks, tableStations, mainMode },
    progress: { coins, treasures, badges, stars, collection, inventory, buddies, cosmetics, equipped,
                avgMs, totalCorrect, lastPlayed, bestStreak, bestCombo, blitzWins,
                learning: { add|sub|mul|div: { level 1..5, successes 0..3, attempts, correct, avgMs } },
                learningStartVersion },
    tables:   { facts: { "7-9": { state, seen, fast, fastDays[≤3], lastSeen, avgMs,
                                  everMastered, reviewStep 0..3, nextReview } ... 55 hechos },
                probes: { <tabla>: { fast, fail, introduce } }, presented: [tablas] }
} ] }
```

Otras claves: `ms_lang`; `ms_settings` y `ms_progress` son copias antiguas que ya no se leen tras migrar.

**Observación clave:** el almacén ya está **aislado por perfil** y se repara al cargar (`normalizeProfileStore` → `normalizeProfile` → `normalizeSettings`, `migrateLearningStart`, `normalizeCosmetics`, `Tables.normalizeTables`). Es el patrón correcto para añadir un campo nuevo (por ejemplo `learner`) con valores por defecto.

## 4. Algoritmos de aprendizaje que ya existen

**A. Registro por hecho (`recordTablesAnswer`, `classifyOutcome`)**

- Cada respuesta se clasifica en solo cuatro resultados: `fast` (< 3 s sin ayuda), `slow`, `hint` (apareció la pista, a los 5 s) o `answer` (se mostró la respuesta, a los 10 s). Los dos últimos cuentan como fallo.
- **Dominio:** `fast ≥ 3` en **al menos 2 días distintos** (`fastDays`). Es un criterio de **fluidez**, no de comprensión.
- Un fallo (`hint`/`answer`) pone `fast = 0` y devuelve el hecho a `practicing`.
- Un hecho `mastered` se repasa a 1, 3, 7 y 14 días (`REVIEW_INTERVALS`); un `fast` en el repaso sube un escalón, un `slow` mantiene el escalón.
- `avgMs` es una media móvil (0,7 / 0,3).
- Los hechos conmutativos son uno solo (`factKey`: `7-9` = `9×7`).

**B. Composición de la ronda (`buildTablesRound`)**

Orden de prioridad: repasos vencidos (máx. 1/5 de la ronda) → hechos nuevos de tablas ya "a introducir" (2 por ronda, repetidos 3 veces espaciados) → sondeos (hasta 3) → práctica → dominados no vistos → relleno. Después separa repetidos vecinos. `scheduleRetry` devuelve un hecho que necesitó ayuda 3–4 estaciones más tarde.

**C. Sondeos por tabla (`probes`, `probeOrder`)**

Es el único mecanismo de **diagnóstico** que existe: antes de enseñar una tabla se prueban algunos hechos sin presentarla. Dos fallos activan `introduce`; dos rápidos sin fallos la priorizan. Es una idea reutilizable: "sondear antes de enseñar".

**D. Nivel adaptativo clásico (`updateLearning`)**

Un número por operación: cuatro aciertos suben 0,125 de nivel; un fallo lo baja 0,125. Alimenta el generador de tareas y `computeTimeBudget`. No sabe **qué** falló ni **por qué**.

**E. Ayudas (`tablesTrick`, `buildHint`, `buildSolution`)**

Trucos por tabla (×1, ×10, ×9, ×2, ×5, ×4, ×3, partir en 5 + resto). Es **estrategia de cálculo**, un tipo de contenido que el currículo nuevo deberá nombrar como habilidad.

## 5. Qué se puede reutilizar

| Elemento                                                 | Cómo                                                                                                     |
| -------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| Patrón de módulo puro con `today`/`elapsedMs` inyectados | Es la plantilla para el motor del aprendiz y el grafo (deterministas y probables en Node).               |
| `normalizeX` defensivo por perfil                        | Plantilla para `normalizeLearner`.                                                                       |
| Repaso espaciado 1/3/7/14 y `isDue`                      | Se generaliza de "hecho" a "habilidad" (ver Etapa 5).                                                    |
| `tables.facts` completo                                  | Pasa a ser **evidencia de fluidez** de las habilidades de multiplicación, sin migrar ni descartar datos. |
| Sondeos                                                  | Base de una evaluación diagnóstica por habilidad.                                                        |
| Álbum de 100 casillas (`albumCells`, `renderAlbum`)      | Ya es una vista para padres; se amplía a un mapa de habilidades.                                         |
| Zona de padres con puerta (`parentChallenge`)            | Misma entrada para el panel de comprensión.                                                              |
| Niveles `learning.add/sub/mul/div`                       | Pueden convivir; se usan como **pista inicial** del nivel, no como verdad.                               |

## 6. Limitaciones frente a la visión

1. **No hay unidad "habilidad".** Solo existen "operación" (add/sub/mul/div) y "hecho" (55 de ×). Nada para conteo, composición, valor posicional ni estrategias.
2. **Dominio = rapidez.** `classifyOutcome` usa 3 s como umbral. Para Belén, que entiende el concepto pero retiene mal, la rapidez es justo lo que no mide su comprensión; para Simón no dice si **comprende** o solo recuerda.
3. **Los errores no se registran.** En `submitTablesAnswer`, una respuesta errónea solo muestra ayuda: "no setback and no general learning record". No se guarda el valor escrito, así que no se puede clasificar el tipo de error ni detectar concepciones erróneas.
4. **La evidencia es mínima.** No se guarda la representación usada (bloques, recta, escritura), el tipo de actividad ni los intentos. Solo la categoría final.
5. **Todo gira en torno a una sola actividad.** El generador clásico (`generateTask`) produce operaciones aritméticas con opción múltiple y un nivel 1–5. No hay actividades de conteo, de comparar, de descomponer, etc.
6. **La retención solo existe para hechos de ×.** No hay repaso para otros conceptos.
7. **Sin transferencia.** Nada mide si el niño aplica algo en un contexto nuevo.
8. **Sin explicación de recomendaciones.** La ronda se compone por reglas, pero no se registra el motivo para mostrarlo al padre.

## 7. Deuda técnica relevante

- **`app.js` de 4347 líneas con la interfaz en una clausura** (BACKLOG H-13, `por-analizar`). Añadir actividades nuevas ahí aumenta el problema. Recomendación para la fase de diseño: las **actividades nuevas viven en archivos propios** y reciben `state` por parámetros; no se añaden a `startApp()`.
- **Lista de precarga manual** en `service-worker.js`: todo archivo nuevo (incluidos los JSON de currículo) debe añadirse a mano o no funcionará sin conexión. Hay `offline.test.js`; conviene comprobar que cubra cada archivo nuevo.
- **Escritura del almacén completo** desde cada pestaña (H-21): dos contextos abiertos se pisan. Un modelo de aprendiz más rico hace más doloroso perder datos.
- **Sin copia de seguridad** (H-10): el historial pedagógico es mucho más valioso que las monedas. Exportar/importar JSON pasa de "deseable" a "necesario" antes de acumular evidencia.
- **`validate-json.js` solo valida `manifest.json` y `package.json`**: hay que ampliarlo para el currículo.
- **Cliente `node:test` ausente**: las pruebas son scripts propios con `assert`. Se mantiene ese estilo (sin dependencias).
- **Tamaño de `localStorage`** (~5 MB): un registro de evidencia detallado debe ser acotado (ventana reciente + resúmenes).

## 8. Restricciones de compatibilidad

- `ms_profiles` es la fuente de verdad. Cualquier campo nuevo debe tener valor por defecto y no romper perfiles ya guardados: se prueba cargando el JSON actual.
- `tables.js` no cambia su interfaz pública (`TablesEngine`). El nuevo motor **lo envuelve o lo consulta**, no lo reescribe.
- Los textos nuevos van en `es` y `en` de `I18N`. Las habilidades del currículo necesitan nombre y descripción en ambos idiomas (decisión pendiente: dónde viven, en el JSON o en `I18N`).
- No se introducen dependencias, compilación ni servicios externos.

## 9. Lo que no debe cambiar

El modo tablas (rondas, pistas, personajes, álbum), los perfiles y la puerta de padres, el juego clásico, la tienda y los tesoros, y el comportamiento sin conexión. La evolución es **aditiva**.

## 10. Supuestos y preguntas abiertas de esta etapa

| #   | Tipo     | Texto                                                                                                                                            |
| --- | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| S1  | Supuesto | Los juegos clásicos (suma, resta, etc.) seguirán existiendo; los nuevos tipos de actividad conviven con ellos.                                   |
| S2  | Supuesto | El idioma principal de los documentos es el español; los identificadores y nombres de archivo van en inglés, como pidió el encargo.              |
| P1  | Pregunta | ¿El currículo vive solo en inglés técnico con textos del niño en `I18N`, o cada habilidad lleva su descripción en ambos idiomas dentro del JSON? |
| P2  | Pregunta | Hay un `Books/` sin seguir en git (49 MB, con derechos de autor). Propongo **no versionarlo** y añadirlo a `.gitignore`. ¿De acuerdo?            |
