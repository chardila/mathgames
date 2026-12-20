# Premios del modo tablas y pantalla de juego (H-15): diseño

**Estado:** APROBADO (2026-12-20).
**Fecha:** 2026-12-20. **Hallazgo:** H-15 en `docs/BACKLOG.md`.

## 1. Intención

El modo tablas comparte con el clásico la función `rewardCorrect` y la evaluación de insignias. Por eso en tablas se ganan rachas, combos, bono por tiempo e insignias de velocidad, que son premios de presión. En la primera ronda de prueba salieron cuatro insignias.

Para Belén, a quien los temporizadores ponen nerviosa y que ahora puede pedir ayuda sin penalización (H-29), esos premios empujan en sentido contrario al que buscamos. El modo tablas debe premiar el **progreso** (personajes que se llenan, hechos dominados, monedas), no la velocidad ni las rachas.

Decisión del usuario (2026-12-20): opción A, premiar solo el progreso de tablas. Las insignias de racha, combo y velocidad quedan solo para el modo clásico.

## 2. Objetivos, no objetivos y anti-objetivos

**Objetivos**

- En una ronda de tablas no se suman racha, combo, bono por tiempo ni `blitzWins`, ni se ganan sus insignias.
- Al empezar cualquier ronda, los contadores de la pantalla de juego (racha y monedas) vuelven a 0.
- En los otros juegos, el botón 50:50 no aparece cuando la tarea se responde escribiendo.

**No objetivos**

- No cambia la economía: las monedas por acierto sin ayuda, las estrellas, la tienda y los tesoros siguen igual.
- No se quitan insignias que ya se ganaron en tablas.
- No se toca el modo clásico, que conserva todos sus premios.
- No se resuelve el resto de H-14 (tope del retroceso, presupuesto del cronómetro).

**Anti-objetivos**

- Que un premio castigue pedir ayuda.
- Que algo se mueva en la pantalla de juego al quitar elementos.

## 3. Enfoques

|                 | Qué hace                                                                         | Coste                                         |
| --------------- | -------------------------------------------------------------------------------- | --------------------------------------------- |
| **A (elegido)** | En tablas solo premios de progreso. Rachas, combos y velocidad, solo en clásico. | Hay que separar la lógica por tipo de ronda.  |
| B               | Quitar solo lo que depende del tiempo y conservar rachas y combos.               | Las rachas siguen empujando a no pedir ayuda. |
| C               | Dejarlo como está y arreglar solo contadores y 50:50.                            | Los premios de presión siguen en tablas.      |

## 4. Diseño

### 4.1 Premios por tipo de ronda (`app.js`)

- `rewardCorrect(firstTry)`: si la ronda es de tablas, no suma el bono de 2 monedas cada 5 aciertos seguidos, no calcula `combo` (queda en 1), no muestra la etiqueta de combo y no suma el bono por tiempo ni `blitzWins`. Sí conserva: monedas por acierto sin ayuda, estrellas, marcador de hitos cada 5 aciertos y mensajes.
- El contador de racha (`🔥`) se oculta en tablas (por CSS, con `data-kind="tables"`). Dentro de la ronda sigue calculándose `streak` y `bestStreak`, por si el motor lo usa más adelante, pero no se muestran ni se guardan en el perfil.
- `finishRun`: en tablas no actualiza `progress.bestStreak`, `progress.bestCombo` ni `progress.blitzWins`. Los demás cambios del perfil (`coins`, `treasures`) no cambian. El resumen de tablas no muestra la racha.
- Insignias: una función pura nueva `earnedBadges(kind, progress, run)` devuelve los ids que corresponden y reemplaza el cuerpo de `evaluateBadges`. En clásico devuelve las ocho de hoy. En tablas solo `first_treasure`, `coins100` y `explorer`. Se exporta para probarla en Node.
- Por qué `perfect` no va en tablas (mi decisión): significa «todo a la primera y sin ayuda», y premiaría no pedir ayuda, contra lo que buscamos desde H-29.

### 4.2 Contadores (`app.js`)

`startRun` y `startTablesRun` ponen `gameStreak` y `gameCoins` en 0, y ocultan la etiqueta de combo.

### 4.3 50:50 al escribir (`app.js`)

`renderPowerups` no pinta el botón `fifty` cuando hay una tarea activa sin opciones (`activeTask && !activeTask.choice`). `removeTwoWrong` no cambia: ya devuelve `false` sin gastar el potenciador.

### 4.4 Datos y compatibilidad

No hay campos nuevos ni cambios de formato. Los perfiles guardados siguen cargando, y las insignias ya ganadas se conservan.

## 5. Decisiones que tomé yo (a revisar)

1. Fuera de tablas también `perfect` (ver 4.1).
2. Se conservan `first_treasure`, `coins100` y `explorer` en tablas, porque dependen de rondas terminadas y monedas, no de tiempo ni rachas.
3. Las monedas siguen dándose solo por acierto sin ayuda, como hoy. Darlas también con ayuda cambiaría la economía de la tienda y no lo toco aquí.
4. Las estrellas también siguen igual (sin ayuda), aunque en tablas no se pueden gastar.

## 6. Pruebas

- Unitarias de `earnedBadges`: en clásico las ocho condiciones dan su insignia; en tablas, con los mismos datos, solo salen las tres permitidas.
- Navegador: en una ronda de tablas con 6 aciertos seguidos no aparece la etiqueta de combo, no hay insignia `streak5` ni `speedy`, y `progress.bestStreak` no cambia; el chip de racha no se ve. En una ronda clásica sí se ganan. Al empezar una segunda ronda, racha y monedas muestran 0. Con un perfil que escribe, el botón 50:50 no aparece en «Otros juegos».
- `npm test`, `npm run validate` y `npm run test:browser` en verde.

## 7. Documentos y detalles

- `service-worker.js`: subir `CACHE_VERSION` (v7).
- `BACKLOG.md`: H-15 a `hecho`. `PLANNING_LOG.md`: D14.17 (premios del modo tablas solo de progreso).
