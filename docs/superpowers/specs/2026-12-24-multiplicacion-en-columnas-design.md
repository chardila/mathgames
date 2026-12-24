# Multiplicación en columnas: diseño

**Estado:** APROBADO (2026-12-24).

## Intención

Trabajo 3 de la hoja de ruta. Simón (6, avanzado) ya hace 2 cifras × 1 en papel y quiere practicar; Belén (8) lo usará después. La app es para **practicar**, no para enseñar el método desde cero. Es un modo aparte, sin currículo ni motor de aprendizaje (Q14: versión limitada; M2-M4 sigue esperando pruebas).

**Meta:** resolverla como en el cuaderno y, si falla, ver en qué paso.
**No metas:** 2 cifras × 2, suma y resta en columnas, cronómetro, potenciadores, explicación con modelo de área, informe para padres.

## Enfoques (elegido: corregir al terminar)

| Enfoque | A cambio |
|---|---|
| **Corregir al terminar** (elegido) | Un error arrastrado se ve al final |
| Cifra por cifra | Puede probar números hasta acertar |
| Preguntar cada paso | Lento para quien ya sabe hacerlo |

## Qué ve el niño

```
  Columnas · 2 de 5                      [mascota]

              [4]  [ ]        <- lo que llevamos
                    4    7
               ×         6
              -----------
              [2]  [8]  [2]

     1 2 3 / 4 5 6 / 7 8 9 / Nada 0 ⌫
                 [ Listo ]
```

- El cursor va como en el papel: cifra de abajo (derecha) → lo que llevamos → cifra siguiente. «Nada» salta una llevada. También puede tocar cualquier casilla.
- Hay siempre una casilla de resultado más que cifras tiene el número de arriba, para no revelar el tamaño; puede quedar vacía.

## Reglas (decisiones mías, corrígelas si no)

- **Acierto = resultado correcto.** Las casillas de llevar solo sirven para señalar el paso: una llevada mal escrita con resultado bien no cuenta como error.
- **Primer fallo:** se marca la primera columna mal, de derecha a izquierda, con «Mira las decenas: 6 × 4 más lo que llevas». No da la respuesta.
- **Segundo fallo en la misma columna:** muestra la cuenta (6 × 4 + 4 = 28: escribe 8, llevas 2) para que nunca se atasque.
- **Ronda:** 5 multiplicaciones. 1 moneda por cada una bien al primer «Listo». Al final, el cofre de siempre.
- **Nivel:** empieza en 2 × 1 (12-99 por 2-9). Con 4 de 5 al primer intento, la ronda siguiente es 3 × 1; con 1 o menos en 3 × 1, vuelve. Se guarda por perfil.
- **Entrada:** una isla «Columnas» en la pantalla de elegir modo. Un perfil de tablas no la ve; para Belén se decide después.

## Cómo se construye (a mi criterio)

- **`columns.js`** nuevo, lógica pura (`ColumnsEngine`): generar el ejercicio, calcular los pasos, hallar la primera columna mal y ajustar el nivel. Va en `PRECACHE_URLS`, `index.html`, `npm run validate` y el CI.
- **Pantalla propia** `screen-columns` (`screen--full`), sin el mapa: la cuadrícula y el teclado no caben bien en el panel de juego (H-46).
- Reutiliza `newRun`, `resetRunTimers`, `finishRun`, `goHome` y el estilo del teclado (`buildNumpad`) de `app.js`; la mascota con `data-mascot-view`. `finishRun` debe tratar `kind: "columns"` como el de tablas (sin récords de racha ni velocidad).
- Progreso en `progress.columns`; textos en `es` y `en`; colores de `theme.css`; `CACHE_VERSION` v56.
- El teclado físico (cifras, borrar, Enter) también funciona.

## Verificación

- `tests/columns.test.js`: pasos y llevadas (47×6, 99×9, 205×4 con un cero), primera columna mal, cambio de nivel.
- Prueba de navegador: ronda completa, un fallo en las decenas, segundo fallo, salir a mitad, tamaños de tablet y teléfono sin desbordar.
- `npm test`, `npm run validate`, `npm run test:browser`; capturas día y noche.
