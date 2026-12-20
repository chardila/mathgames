# Pista a petición en el modo tablas (H-29): diseño

**Estado:** APROBADO (2026-12-20).
**Fecha:** 2026-12-20. **Hallazgo:** H-29 en `docs/BACKLOG.md`. **Depende de:** H-28 (cobertura por tabla), `docs/ADAPTIVE_LEARNING_ENGINE.md` §6.

## 1. Intención

H-28 define «derivable» como: acierta a la primera, sin ayuda, en varios días, sin límite de tiempo. El modo tablas no deja observarlo. La pista sale sola a los 5 s, y desde ese momento el acierto cuenta como `hint`. Además, un acierto lento sin pista (`slow`) no suma nada. Una niña que deriva despacio, como Belén, nunca llegaría a «derivable» aunque lo domine. La cobertura por tabla quedaría sin datos.

El cambio: la pista pasa a ser una ayuda que la niña **pide**, y el motor cuenta aparte los aciertos sin ayuda, sean rápidos o lentos.

Belén suele pedir ayuda cuando se atasca (dato del usuario, 2026-12-20). Por eso es viable.

## 2. Objetivos, no objetivos y anti-objetivos

**Objetivos**

- Un acierto a la primera sin ayuda cuenta como «sin ayuda» aunque tarde mucho.
- Pedir ayuda es siempre posible, con un solo toque, y sin que se note como un castigo.
- Nadie se queda bloqueado: si pasa mucho rato sin respuesta, la ayuda sale sola.

**No objetivos**

- No se implementa el cálculo de cobertura ni el nivel `derivable` del nodo. Eso es del hito del motor.
- No se tocan los cambios 2 y 3 de ENGINE §6 (guardar el modo de respuesta y los últimos tiempos). El modo sigue siendo siempre `type`, y `recent` ya guarda `ms` por intento.
- No se cambia `mastered` (3 aciertos rápidos en 2 días), ni el repaso, ni la composición de la ronda.
- No se cambia el anillo de tiempo visible ni el ajuste de retrocesos.

**Anti-objetivos**

- Que la pista vuelva a salir pronto y sola. Eso devolvería el problema.
- Un mensaje que haga sentir mal a quien pide ayuda.

## 3. Enfoques

|                 | Qué hace                                                                                           | Coste                                   |
| --------------- | -------------------------------------------------------------------------------------------------- | --------------------------------------- |
| A               | La pista nunca sale sola.                                                                          | Puede quedarse bloqueada sin salida.    |
| **B (elegido)** | Botón «Ayuda» y, si pasan 30 s sin respuesta ni petición, la pista sale sola y cuenta como `hint`. | Casi nunca se activa; no añade ajustes. |
| C               | Ajuste por perfil para el tiempo o para quitar la pista automática.                                | Una opción más para los padres.         |

El usuario eligió B con 30 s. El valor es una constante y se puede cambiar después.

## 4. Diseño

### 4.1 Interfaz (`app.js`, `index.html`, `styles.css`)

- Botón «Ayuda» (`data-action="tables-help"`) en la pantalla del juego, visible solo en el modo tablas y solo mientras la etapa es `ask`. Al tocarlo llama a `enterHintStage()` y marca `run.helpAsked = true`. En las etapas `hint` y `answer` se oculta.
- El botón no roba el foco del teclado numérico. Queda fuera del recorrido del teclado numérico y se puede tocar en pantalla.
- Textos nuevos en `I18N`, en `es` y `en`: `tables_help_button` («Ayuda» / «Help»).
- `HINT_DELAY_MS` (5000) se sustituye por `HINT_FALLBACK_MS = 30000` en `tables.js`, con su export. `nextTablesStation` arranca el temporizador de etapa con ese valor. Esa misma ruta ya se pausa y se reanuda (`state.stageDeadline`), así que la pausa sigue funcionando.
- `enterHintStage`, `enterAnswerStage` y `ANSWER_DELAY_MS` (10 s tras ver la pista) no cambian. Una respuesta equivocada en la etapa `ask` sigue mostrando la pista, como hoy.
- El mensaje de la mascota al pedir ayuda es el mismo (`tables_hint_intro`). No se añade ningún mensaje que mencione que pidió ayuda.

### 4.2 Motor (`tables.js`)

- `defaultFact()` añade `unaided` (entero) y `unaidedDays` (fechas distintas, las últimas 3).
- `recordTablesAnswer`: con `fast` o `slow` suma a `unaided` y registra el día en `unaidedDays`. Con `hint` o `answer` los pone a cero y vacía los días, igual que `fast`. El descenso gradual de nivel de ENGINE §6 («Bajar de nivel») pertenece al motor; aquí solo se registran contadores.
- `normalizeFact` repara los dos campos. En datos antiguos que no los traen, los siembra con `fast` y `fastDays`, porque todo acierto rápido fue sin ayuda. Así el progreso previo de Belén no parte de cero.
- `classifyOutcome` no cambia. Las salidas `fast`, `slow`, `hint` y `answer` siguen igual, y `recent` no se toca.

### 4.3 Datos y compatibilidad

Los campos nuevos son aditivos. Los perfiles guardados siguen cargando y los consumidores actuales de `tables.js` no se ven afectados.

## 5. Decisiones que tomé yo (a revisar)

1. Los contadores `unaided` se reinician con una pista o respuesta mostrada, igual que `fast`. Mantiene una sola regla simple en el registro.
2. El botón no cuenta como fallo: la pista pedida cuenta `hint` solo para el contador de «sin ayuda» y de `fast`, igual que la pista automática de hoy.
3. Tras pedir la pista siguen los 10 s hasta que sale la respuesta. No lo toco en este cambio. Si resulta apresurado para Belén, se analiza aparte.
4. Si el anillo de tiempo está activo en el perfil, su tiempo agotado sigue mostrando la respuesta. Es independiente de la pista y no cambia.

5. Efecto no previsto, aceptado tras la revisión final: un acierto sin ayuda entre 5 y 30 s antes contaba como `hint` y ahora cuenta como `slow`. Ya no baja un hecho dominado a `practicing`, ni suma fallos de sonda, ni programa reintento. Es la consecuencia buscada (no penalizar la lentitud), pero cambia el dominio y el repaso. Conviene vigilarlo con datos reales de Belén.

## 6. Pruebas

- `tests/tables.test.js`: aciertos `fast` y `slow` suman `unaided` y `unaidedDays`; `hint` y `answer` los reinician; normalizar un hecho antiguo siembra desde `fast`; normalizar basura da 0 y `[]`; `classifyOutcome` sigue igual.
- `tests/browser.test.js`: ya no sale pista a los 5 s; el botón la muestra, cuenta como `hint` y se oculta; a los 30 s sale sola; un acierto a los 8 s sin pedir ayuda cuenta como `slow` y suma `unaided`. Los pasos que hoy esperan la pista automática se adaptan.
- `npm test`, `npm run validate` y `npm run test:browser` en verde.

## 7. Documentos y detalles

- `service-worker.js`: subir `CACHE_VERSION`.
- `ADAPTIVE_LEARNING_ENGINE.md` §6: el cambio 1 queda hecho; los cambios 2 y 3 siguen pendientes.
- `BACKLOG.md`: H-29 pasa a `hecho`; la línea de H-28 («depende de H-29») se actualiza.
- `PLANNING_LOG.md`: nueva decisión D14.16 (pista a petición con respaldo a 30 s).
