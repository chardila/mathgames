# Conservar los datos Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** La zona de padres pide almacenamiento persistente y muestra cuándo se guardó la última copia.

**Architecture:** Todo es interfaz, en `app.js`: la fecha va en una clave propia de `localStorage` y el estado de `navigator.storage` se consulta al entrar en la zona de padres. No cambia el almacén de perfiles ni el formato de la copia.

**Tech Stack:** JavaScript puro sin build; Playwright en `tests/browser.test.js`.

**Spec:** `docs/superpowers/specs/2026-12-24-conservar-los-datos-design.md`

## Global Constraints

- Rama `feat/conservar-datos`.
- Textos nuevos en `es` y `en` de `I18N` (`i18n.js`).
- Sin emojis ni colores propios: las líneas nuevas usan `class="muted"`.
- El juego debe arrancar y funcionar en un navegador sin `navigator.storage`.
- Nada de avisos visibles para los niños.
- `CACHE_VERSION`: `tablas-del-tesoro-v54`.

## Review Focus

- `ms_backup_date` con basura o una fecha imposible (`2026-13-45`): se muestra «Aún no has guardado ninguna copia», nunca `Invalid Date`.
- La fecha no se corre un día por la zona horaria.
- `persisted()` o `persist()` rechazan la promesa: la segunda línea no sale y no hay errores.
- `localStorage` no deja escribir la fecha: la copia se descarga igual.
- Cambiar de idioma dentro de la zona de padres: las dos líneas cambian.

---

### Task 1: Fecha de la última copia y almacenamiento persistente

**Files:**

- Modify: `app.js` (`STORAGE_KEYS`, `state`, `els`, `exportBackup`, `goToParents`, `refreshDynamicText`)
- Modify: `index.html` (debajo de `.backup-row`, antes de `#backup-status`)
- Modify: `i18n.js` (bloques `en` y `es`, junto a `backup_*`)
- Modify: `service-worker.js` (`CACHE_VERSION`)
- Modify: `docs/BACKLOG.md` (H-61)
- Test: `tests/browser.test.js` (bloque nuevo tras el de `backupContext`, cerca de la línea 2434)

**Interfaces:**

- Consumes: `storageGet(key, fallback)`, `storageSet(key, value)`, `Tables.localDateKey(date)`, `t(key, params)`; en las pruebas, `openParents(page)`.
- Produces: `STORAGE_KEYS.backupDate = "ms_backup_date"`; `state.persisted` (`true`, `false` o `null` si no se sabe); `renderDataSafety()` pinta las dos líneas; `askPersistence()` consulta, pide si hace falta y vuelve a pintar; elementos `<p id="backup-last" class="muted">` y `<p id="backup-persist" class="muted" hidden>`.

Claves de texto:

| Clave          | es                                                                     | en                                                           |
| -------------- | ---------------------------------------------------------------------- | ------------------------------------------------------------ |
| `backup_last`  | Última copia en este aparato: {date}                                   | Last copy on this device: {date}                             |
| `backup_never` | Aún no has guardado ninguna copia.                                     | You have not saved a copy yet.                               |
| `persist_yes`  | El navegador protege los datos: sí                                     | The browser protects the data: yes                           |
| `persist_no`   | El navegador protege los datos: no. Guarda una copia de vez en cuando. | The browser protects the data: no. Save a copy now and then. |

- [ ] **Step 1: Escribir las pruebas que fallan**

Cada caso usa su propio contexto (`es`), sustituye `navigator.storage` con `addInitScript` y `Object.defineProperty(navigator, "storage", { configurable: true, value })`, y recoge `pageerror`.

| Caso         | `navigator.storage`                                                                | Comprobaciones                                                                                                                              |
| ------------ | ---------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| concedido    | `persisted` → `false`, `persist` → `true`, cuenta las llamadas en `window.__asked` | `__asked` es 0 antes de abrir la zona de padres y 1 después; `#backup-persist` = texto `persist_yes`; `#backup-last` = texto `backup_never` |
| ya protegido | `persisted` → `true`                                                               | `__asked` es 0; texto `persist_yes`                                                                                                         |
| negado       | `persisted` → `false`, `persist` → `false`                                         | texto `persist_no`                                                                                                                          |
| sin API      | `value: undefined`                                                                 | `#backup-persist` oculto                                                                                                                    |
| rechaza      | `persisted` → `Promise.reject(new Error("x"))`                                     | `#backup-persist` oculto, sin `pageerror`                                                                                                   |

En el caso «concedido», además:

```js
const today = await page.evaluate(() =>
  new Date().toLocaleDateString("es", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }),
);
// tras pulsar backup-export (con waitForEvent("download"))
check((await last.textContent()).includes(today), "backup date shows today");
// tras reload, elegir idioma guardado y openParents
check(
  (await last.textContent()).includes(today),
  "backup date survives a reload",
);
// tras pulsar [data-lang="en"] en #settings-language-grid
check(
  (await last.textContent()).startsWith("Last copy"),
  "backup date follows the language",
);
```

Y dos casos más: con `localStorage.setItem("ms_backup_date", '"2026-13-45"')` la línea es `backup_never`; con `'"2026-01-01"'` incluye `"1 ene 2026"` en un contexto con `timezoneId: "America/Bogota"`. Con `Storage.prototype.setItem` lanzando solo para `ms_backup_date`, la descarga ocurre y `#backup-status` dice `backup_saved`.

- [ ] **Step 2: Verificar que fallan**

Run: `npm run test:browser`
Expected: FAIL en la primera comprobación nueva (no existe `#backup-persist`).

- [ ] **Step 3: Implementar `renderDataSafety()` y `askPersistence()`**

- `renderDataSafety()`: la fecha solo vale si cumple `YYYY-MM-DD` y `Tables.localDateKey(new Date(y, m - 1, d))` devuelve el mismo texto; se escribe con `toLocaleDateString(state.lang, { day: "numeric", month: "short", year: "numeric" })`. `#backup-persist` se oculta si `state.persisted === null`.
- `askPersistence()`: si no hay `navigator.storage` con `persisted` y `persist`, o si cualquiera rechaza, deja `null`.
- `goToParents` llama a las dos; `exportBackup` guarda `storageSet(STORAGE_KEYS.backupDate, day)` y repinta; `refreshDynamicText` llama a `renderDataSafety()`.

- [ ] **Step 4: Subir `CACHE_VERSION` a v54 y marcar H-61 como `hecho` en `docs/BACKLOG.md`**, anotando que falta ver en la Fire qué dice la segunda línea.

- [ ] **Step 5: Verificar**

Run en paralelo: `npm test`, `npm run validate` y `npm run test:browser`
Expected: los tres terminan con código 0.

- [ ] **Step 6: Commit**

```bash
git add app.js i18n.js index.html service-worker.js tests/browser.test.js docs/BACKLOG.md
git commit -m "feat: proteger los datos y mostrar la última copia (H-61)"
```
