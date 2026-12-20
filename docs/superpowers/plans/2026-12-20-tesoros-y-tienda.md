# Tesoros y tienda de tablas (H-17) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** El contador de tesoros ignora ids huérfanos, el total sale de `TREASURES.length`, `.buddy-card` hereda la fuente y la tienda del modo tablas no vende compañeros.

**Architecture:** Una función pura `countTreasures(collection)` (exportada) para el conteo; el texto `treasure_count` con `{total}`; `renderShop` oculta la sección de compañeros en modo tablas igual que los potenciadores.

**Tech Stack:** JavaScript puro, sin build. Pruebas con `node` (`npm test`) y Playwright (`npm run test:browser`).

**Spec:** `docs/superpowers/specs/2026-12-20-tesoros-y-tienda-design.md` (aprobado)

## Global Constraints

- `treasure_count` cambia en `I18N`, en `es` y en `en`: `"{n} of {total} treasures"` y `"{n} de {total} tesoros"`. No hay más textos nuevos.
- Subir `CACHE_VERSION` en `service-worker.js` (hoy `tablas-del-tesoro-v8`) a `tablas-del-tesoro-v9`.
- No se modifica `state.progress.collection` ni se quitan compañeros comprados o equipados. `applyBuddy` no cambia.
- El modo clásico no cambia (compañeros en la tienda, mismo conteo salvo huérfanos).
- Antes de cada commit: `npm test` y `npm run validate`. Commits terminan con `Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>`.

## Review Focus

- Una colección con ids huérfanos, duplicados o `undefined` no rompe el conteo ni el cofre (task 1).
- El texto «1 de 50 tesoros» sale igual en el cofre y en «Mis tesoros» para la misma colección (task 1).
- La tienda de un perfil de tablas con compañero equipado no muestra compañeros, y el mapa sigue usando el equipado (task 1).
- Cambiar un perfil de tablas a clásico y abrir la tienda vuelve a mostrar los compañeros (task 1).
- La fuente de `.buddy-card` coincide con la de la aplicación en móvil (task 1).

---

### Task 1: Conteo, total, fuente y tienda de tablas

**Files:**

- Modify: `app.js` (`I18N` `treasure_count` ~125 y ~279; función pura nueva junto a `dailyTreasureIndex`; `revealTreasure` ~3098; `renderTreasures` ~3638; `renderShop` ~3442; `module.exports`), `styles.css` (`.buddy-card` ~1847), `service-worker.js`
- Test: `tests/math.test.js` (unitarias, con `app.countTreasures`), `tests/browser.test.js`

**Interfaces:**

- Consumes: `TREASURES` (50 entradas con `id`), `state.settings.mainMode`, `els.shopBuddies`, el encabezado `.shop-h-buddy`.
- Produces: `countTreasures(collection: any): number` (ids distintos de `collection` que existen en `TREASURES`; `0` si no es un array), exportada.

- [ ] **Step 1: Escribir las pruebas que fallan.**
  - `tests/math.test.js`: `app.countTreasures` con `[TREASURES[0].id, TREASURES[0].id, TREASURES[7].id, "ghost"]` da 2; con `["ghost"]` da 0; con `[]`, `undefined`, `null` y un objeto no array da 0; con todos los ids de `app.TREASURES` da `app.TREASURES.length`.
  - `tests/browser.test.js`:
    - En el bloque del cofre del modo clásico (~línea 406, perfil con `collection: ["existing-treasure"]`, un id huérfano): tras abrir el cofre, `#treasure-reveal .treasure-count` coincide con `/^1 (of|de) 50 /` (el tesoro del día más ninguno válido anterior; el huérfano no cuenta).
    - En el bloque de la tienda de tablas (`shopPage`, ~2042-2125, perfil `tablesAna`): al abrir la tienda no hay `.buddy-card` ni `.shop-h-buddy` visible, y sí hay cosméticos. El mapa del juego sigue mostrando el compañero equipado (`#map-walker` con el emoji de `kid` por defecto, o el del perfil si el bloque equipa otro).
    - En la tienda de un perfil clásico (~línea 290) `.buddy-card` sigue existiendo y su `font-family` calculado es igual al del `body`.
    - El texto «2 de 50 tesoros» de «Mis tesoros» (~línea 2249) sigue siendo el mismo.

- [ ] **Step 2: Ejecutar** `node tests/math.test.js` y `npm run test:browser`. Expected: FALLAN las nuevas (no existe `countTreasures`, el cofre cuenta 2, la tienda de tablas muestra compañeros, la fuente difiere).

- [ ] **Step 3: Implementar.**
  - `app.js`: función de nivel superior `countTreasures(collection)` junto a `dailyTreasureIndex` (fuera de `startApp`) y exportarla. `revealTreasure` y `renderTreasures` la usan para `n`, y los dos pasan `total: TREASURES.length`. `renderTreasures` puede seguir marcando las casillas por separado.
  - `I18N`: `treasure_count` con `{n}` y `{total}` en `es` y en `en`.
  - `renderShop`: si `state.settings.mainMode === "tables"`, `ov.querySelector(".shop-h-buddy").hidden = true` y `els.shopBuddies.hidden = true`; en caso contrario `false`.
  - `styles.css`: `.buddy-card { font: inherit; }`.
  - `service-worker.js`: `CACHE_VERSION` a `tablas-del-tesoro-v9`.

- [ ] **Step 4: Ejecutar** `npm test` y `npm run test:browser`. Expected: PASS.

- [ ] **Step 5: Commit**

```bash
npm test && npm run validate && npm run test:browser
git add app.js styles.css service-worker.js tests/math.test.js tests/browser.test.js
git commit -m "fix: conteo de tesoros, total en el texto, fuente de compañeros y tienda de tablas sin compañeros (H-17)"
```

(El mensaje termina con la línea `Co-Authored-By` de las restricciones.)

---

### Task 2: Documentos

**Files:**

- Modify: `docs/BACKLOG.md` (H-17), `docs/PLANNING_LOG.md` (fila D14.19, tras D14.18)

**Interfaces:** ninguno.

- [ ] **Step 1:** H-17 pasa a `hecho` con una línea de qué se hizo y el diseño y el plan enlazados.
- [ ] **Step 2:** Añadir `D14.19 | 2026-12-20 | La tienda del modo tablas no vende compañeros; los ya comprados o equipados se conservan. | Usted`.
- [ ] **Step 3:** Ejecutar `npm test && npm run validate`. Expected: PASS.
- [ ] **Step 4: Commit**

```bash
git add docs
git commit -m "docs: tesoros y tienda de tablas registrados (H-17, D14.19)"
```
