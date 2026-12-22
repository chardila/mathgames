# La mascota como única identidad, sin accesorios — plan de implementación

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** quitar el avatar y los accesorios comprables; la mascota identifica a cada niño y las monedas gastadas se devuelven.

**Architecture:** la devolución vive en `normalizeCosmetics` (`logic.js`), por donde pasa todo perfil cargado o importado. Los botones de perfil pintan la hoja de sprites de la mascota de ese perfil. «Elegir una vez» es un ajuste nuevo, `settings.mascotChosen`, que `useProfile` consulta.

**Tech Stack:** JavaScript sin build, CSS con tokens de `theme.css`, pruebas en Node y Playwright.

**Spec:** `docs/superpowers/specs/2026-12-22-mascota-sin-avatar-ni-accesorios-design.md`

## Global Constraints

- Textos nuevos en `es` y `en` (`i18n.js`).
- `CACHE_VERSION` pasa a `tablas-del-tesoro-v47` (una vez, en la tarea 1).
- Precios a devolver: `acc-hat` 40, `acc-glasses` 50, `acc-scarf` 60, `acc-crown` 120.
- Aviso: es «Los accesorios ya no están. Te devolvimos {n} monedas.»; en «Accessories are gone. We gave you back {n} coins.»
- Sin colores propios fuera de `theme.css` (`tests/skin.test.js`).
- Los temas de mapa, las melodías, las ayudas, los tesoros y el llenado de los personajes no cambian.
- `npm test` y `npm run validate` antes de cada commit; `npm run test:browser` al cerrar cada tarea.
- No tocar las capturas sin seguimiento `docs/screenshots/fase-2/t3-*`.

## Review Focus

- Datos raros al devolver (`coins` no numérico, ids repetidos, `"__proto__"`): sin NaN, sin devolución doble (tarea 1).
- Importar una copia antigua: devuelve sobre esa copia, una sola vez (tarea 1).
- Cerrar la app entre la devolución y el aviso: el aviso sale en la siguiente entrada (tarea 1).
- «¿Quién juega?» en 390 px con cuatro perfiles y nombres de 20 letras: mascotas cuadradas, sin desbordar (tarea 2).
- Salir de «Elige tu mascota» con «Atrás» o recargar a medias: «Atrás» no vuelve a preguntar; recargar sí (tarea 3).

---

### Task 1: Accesorios fuera y monedas devueltas

**Files:**

- Modify: `logic.js` (`defaultProgress`, `defaultEquipped`, `normalizeCosmetics`, `SHOP_COSMETICS`, `ACCESSORY_SLOTS`, `AVATAR_FIT`, `avatarAccessory`, exportaciones)
- Modify: `characters.js` (`ACCESSORIES`, `accessorySvg`, `accessoryPreviewSvg`, `characterSvg`)
- Modify: `app.js` (alias, `fillAvatar`, `cosmeticArt`, las dos llamadas a `characterSvg`, `goHome`, `module.exports`)
- Modify: `i18n.js` (`refund_notice`, `shop_cosmetics`), `styles.css` (`.avatar-acc*`), `service-worker.js`, `tools/screens.js` (semilla sin accesorio)
- Test: `tests/profiles.test.js`, `tests/characters.test.js`, `tests/browser.test.js`

**Interfaces:**

- Produces: `characterSvg(table, fill, fit)`; `progress.refundCoins: number` (por defecto 0, monedas devueltas y aún sin avisar); `equipped = { theme, melody }`; `SHOP_COSMETICS` con 6 artículos (`theme` y `melody`). Desaparecen `avatarAccessory`, `ACCESSORY_SLOTS`, `AVATAR_FIT`, `ACCESSORIES`, `accessoryPreviewSvg`.

- [ ] **Step 1: Pruebas de Node que fallan** (`tests/profiles.test.js`)

```js
const refund = (progress) =>
  app.normalizeProfile({ id: "p1", progress }).progress;
const one = refund({
  coins: 120,
  cosmetics: ["acc-hat", "theme-ocean"],
  equipped: { accessory: "hat", theme: "ocean" },
});
check(one.coins === 160 && one.refundCoins === 40, "one accessory refunded");
check(
  JSON.stringify(one.cosmetics) === '["theme-ocean"]' &&
    one.equipped.theme === "ocean" &&
    !("accessory" in one.equipped),
  "accessory removed, theme kept",
);
const all = refund({
  coins: 0,
  cosmetics: ["acc-hat", "acc-glasses", "acc-scarf", "acc-crown", "acc-hat"],
});
check(
  all.coins === 270 && all.refundCoins === 270,
  "each accessory refunded once",
);
const again = refund(JSON.parse(JSON.stringify(all)));
check(
  again.coins === 270 && again.refundCoins === 270,
  "a second load refunds nothing and keeps the pending notice",
);
const odd = refund({
  coins: "x",
  cosmetics: ["__proto__", "constructor", "acc-hat"],
});
check(
  odd.coins === 40 && odd.refundCoins === 40,
  "damaged data never gives NaN",
);
check(
  refund({ coins: 5 }).coins === 5 && refund({ coins: 5 }).refundCoins === 0,
  "nothing bought, nothing changes",
);
const old = app.parseBackup(
  app.buildBackup({
    version: 1,
    lastId: "p1",
    profiles: [
      {
        id: "p1",
        name: "A",
        progress: { coins: 10, cosmetics: ["acc-crown"] },
      },
    ],
  }),
);
check(
  old.ok && old.store.profiles[0].progress.coins === 130,
  "an old backup is refunded on import",
);
```

Comprueba antes la firma real de `buildBackup`/`parseBackup` en `logic.js` y ajusta solo la llamada. En las pruebas existentes: el catálogo son 6 y los tipos `theme`/`melody`; `equipped` por defecto es `{theme: "classic", melody: "classic"}`; borra las pruebas de `avatarAccessory` y las de `equipped.accessory`.

En `tests/characters.test.js`: quita el argumento de accesorio de todas las llamadas (`characterSvg(t, 3, false|true)`), borra las pruebas de accesorios y añade `check(!C.characterSvg(5, 5).includes("acc-"), "no accessories drawn");`.

- [ ] **Step 2:** `npm test` — Expected: FAIL en «one accessory refunded».
- [ ] **Step 3: Implementar.** En `normalizeCosmetics(progress)`, antes de filtrar: por cada id **único** presente en `RETIRED_ACCESSORIES = { "acc-hat": 40, "acc-glasses": 50, "acc-scarf": 60, "acc-crown": 120 }` (consulta con `hasOwnProperty`), sumar el precio a `coins` y a `refundCoins` (tratar un valor no numérico como 0); el filtro posterior borra los ids. Añadir `refundCoins: 0` a `defaultProgress`. Borrar catálogo, dibujos y estilos de accesorios. `fillAvatar` queda solo con `el.textContent = profile.avatar` (la tarea 2 lo borra). La geometría de `characterSvg` (incluido el margen superior de `fit`) no cambia. `shop_cosmetics`: es «Para tu mapa y tu música», en «For your map and your music».
- [ ] **Step 4:** `npm test && npm run validate` — Expected: PASS, 0 errores.
- [ ] **Step 5: Prueba de navegador que falla** (`tests/browser.test.js`). En el bloque de la tienda de tablas: los dos recuentos pasan de 10 a 6; las pasadas de la corona y la comprobación del emoji se sustituyen por:

```js
await seedProfiles(
  [
    tablesAna({
      coins: 20,
      cosmetics: ["acc-crown"],
      equipped: { accessory: "crown" },
      lastPlayed: require("../tables.js").localDateKey(new Date()),
    }),
  ],
  "p1",
  shopPage,
);
await pickProfile("Ana", shopPage);
check(
  (await shopPage.locator(".toast").allTextContents())
    .join("")
    .includes("Te devolvimos 120 monedas"),
  "the refund is announced",
);
check(
  (await saved(shopPage)).coins === 140 &&
    (await saved(shopPage)).refundCoins === 0,
  "refunded and notice spent",
);
await shopPage.reload();
await pickProfile("Ana", shopPage);
check(
  (await shopPage.locator(".toast").count()) === 0 &&
    (await saved(shopPage)).coins === 140,
  "announced and refunded only once",
);
```

El recuento de la tienda clásica (línea ~348) también pasa a 6.

- [ ] **Step 6:** `npm run test:browser` — Expected: FAIL en «the refund is announced».
- [ ] **Step 7: Implementar el aviso** en `goHome()`, después de mostrar la pantalla de cualquiera de los dos inicios: si `state.progress.refundCoins > 0`, `showToast(t("refund_notice", { n }), "i-coin")`, poner a 0 y `saveProfiles()`. Subir `CACHE_VERSION` a `tablas-del-tesoro-v47`. Quitar `cosmetics`/`equipped` de accesorio de la semilla de `tools/screens.js`.
- [ ] **Step 8:** `npm test && npm run validate && npm run test:browser` — Expected: PASS.
- [ ] **Step 9: Commit** `feat: fuera los accesorios; se devuelven las monedas`

---

### Task 2: La mascota en lugar del avatar

**Files:**

- Modify: `logic.js` (`PROFILE_AVATARS`, `createProfile`, `normalizeProfile`, `migrateLegacyStorage`)
- Modify: `app.js` (`fillAvatar`, `renderProfileGrid`, `renderParentProfiles`, `addProfile`, `openEditor`, `renderAvatarPicker`, `els.editAvatars`, `module.exports`)
- Modify: `index.html` (fila «Avatar» del editor), `i18n.js` (`edit_avatar` fuera), `styles.css` (`.profile-avatar` → `.profile-mascot`, `.avatar-grid`, `.avatar-btn*`)
- Test: `tests/profiles.test.js`, `tests/browser.test.js`, `tests/skin.test.js` si cita avatares

**Interfaces:**

- Produces: `createProfile(name, existingIds, fallbackName)`; perfil sin campo `avatar`; `profileMascot(profile): HTMLSpanElement` en `app.js` (clase `profile-mascot`, `aria-hidden`, `data-mascot-id`).

- [ ] **Step 1: Pruebas que fallan.** En `profiles.test.js`: `createProfile("  Ana  ", ["p1","p2"], "Jugador")`; `!("avatar" in ana)`; `!("avatar" in app.normalizeProfile({ id: "p1", avatar: "🐼" }))`; `app.PROFILE_AVATARS === undefined`; ajusta las demás llamadas a `createProfile`. En `browser.test.js`, el paso «add + rename + avatar» deja de pulsar un avatar (`ana.settings.timer === true`, sin `avatar`) y se añade:

```js
// Each button shows that profile's own mascot.
await seedProfiles(
  ["panda", "cat", "owl", "fox"].map((mascot, i) => ({
    id: "p" + (i + 1),
    name: "Nombre muy largo " + (i + 1) + "xx",
    settings: { mascot },
  })),
  "p1",
  shopPage,
);
const pics = shopPage.locator("#profile-grid .profile-mascot");
check(
  (
    await pics.evaluateAll((els) =>
      els.map((e) => e.style.backgroundImage.match(/mascots\/(\w+)\.webp/)[1]),
    )
  ).join() === "panda,cat,owl,fox",
  "who plays shows each profile's mascot",
);
check(
  (await pics.evaluateAll((els) =>
    els.every((e) => {
      const b = e.getBoundingClientRect();
      return b.width >= 64 && Math.abs(b.width - b.height) < 1;
    }),
  )) && (await noOverflow(shopPage)),
  "square mascots, no overflow at 390 px",
);
await openParents(shopPage);
check(
  (await shopPage.locator("#parent-profiles .profile-mascot").count()) === 4,
  "parents list shows the mascots",
);
await shopPage.locator("#parent-profiles [data-edit-id]").first().click();
check(
  (await shopPage.locator("#edit-avatars, .avatar-btn").count()) === 0,
  "the editor has no avatar row",
);
```

(`shopPage` mide 390×844.)

- [ ] **Step 2:** `npm test` y `npm run test:browser` — Expected: FAIL.
- [ ] **Step 3: Implementar.** `profileMascot` usa `Mascots.sheetUrl(profile.settings.mascot)` y `Mascots.cellPosition("neutral")` con `background-size: 500% 200%`, como `.mascot-card-img`. **Sin** `data-mascot-view`: `applyMascot` las pintaría todas con la mascota activa. Tamaño: 80 px en «¿Quién juega?», 56 px en la lista de padres. Borrar lo del avatar (`.avatar-btn` también sale de las reglas compartidas con `.mascot-card`).
- [ ] **Step 4:** `npm test && npm run validate && npm run test:browser` — Expected: PASS.
- [ ] **Step 5: Commit** `feat: la mascota identifica al jugador; fuera el avatar`

---

### Task 3: Elegir mascota una vez, y cierre

**Files:**

- Modify: `logic.js` (`DEFAULT_SETTINGS.mascotChosen: false`), `app.js` (`useProfile`, `chooseMascot`, `handleAction`), `index.html` (botón «Atrás» de `#screen-mascots`: `data-action="mascots-back"`)
- Modify: `tools/screens.js`, `tools/screenshots.js`, `tools/perf-check.js` (semillas con `mascotChosen: true`), `CLAUDE.md`, la spec (estado)
- Test: `tests/profiles.test.js`, `tests/browser.test.js`

**Interfaces:**

- Consumes: `profileMascot` (tarea 2), el aviso de `goHome` (tarea 1).
- Produces: `settings.mascotChosen: boolean`; acción `mascots-back` (marca y va al inicio).

- [ ] **Step 1: Pruebas que fallan.** Node: `app.normalizeSettings({}).mascotChosen === false`; se conserva `true`; `"si"` → `false`. Navegador: en los ayudantes, `seedProfiles` pone `settings.mascotChosen = true` salvo que el perfil ya traiga la clave, y `pickProfile` pulsa `.mascot-card[aria-pressed="true"]` si `#screen-mascots` queda activa (para los perfiles creados por la propia app). Añade un bloque propio que use el clic directo en `.profile-btn`:

```js
const ask = (extra) => [
  {
    id: "p1",
    name: "Ana",
    settings: {
      mascot: "panda",
      mascotChosen: false,
      mainMode: "tables",
      ...extra,
    },
  },
];
const enter = () => shopPage.locator("#profile-grid .profile-btn").click();
await seedProfiles(ask(), "p1", shopPage);
await enter();
check(
  (await isActive("#screen-mascots", shopPage)) &&
    (await shopPage
      .locator('.mascot-card[data-mascot-id="panda"]')
      .getAttribute("aria-pressed")) === "true",
  "first entry asks for a mascot, current one marked",
);
await shopPage.reload();
await enter();
check(
  await isActive("#screen-mascots", shopPage),
  "asked again if it was never answered",
);
await shopPage.locator('.mascot-card[data-mascot-id="panda"]').click();
check(
  await isActive("#screen-tables-home", shopPage),
  "tapping the marked one is enough",
);
await shopPage.reload();
await enter();
check(await isActive("#screen-tables-home", shopPage), "asked only once");
await seedProfiles(ask({ mainMode: "mix" }), "p1", shopPage);
await enter();
await shopPage.locator('#screen-mascots [data-action="mascots-back"]').click();
check(
  (await isActive("#screen-menu", shopPage)) &&
    (await store(shopPage)).profiles[0].settings.mascotChosen === true,
  "back keeps the current mascot and does not ask again",
);
```

Añade además: con `mascotChosen: false` y `cosmetics: ["acc-hat"]`, el aviso de devolución no está mientras se ve el selector y aparece tras elegir.

- [ ] **Step 2:** `npm test` y `npm run test:browser` — Expected: FAIL en «first entry asks for a mascot».
- [ ] **Step 3: Implementar.** `useProfile`: si `!state.settings.mascotChosen`, `openMascots()` en lugar de `goHome()`. `chooseMascot` y `mascots-back` ponen `mascotChosen = true` antes de `goHome()` y guardan.
- [ ] **Step 4:** `npm test && npm run validate && npm run test:browser` — Expected: PASS.
- [ ] **Step 5: Cierre.** `CLAUDE.md`: quitar `SHOP_BUDDIES`, `buyOrEquipBuddy`, `PROFILE_AVATARS`, `avatarAccessory`, `renderAvatarPicker`; la regla de emojis queda «salvo las banderas de idioma»; añadir `nextTheme` si falta. Spec: «APROBADO; implementado». Correr `node tools/screens.js mascota` y mirar `profiles`, `parents`, `profile-edit`, `shop` y `tables-home` de día y de noche antes de commitear esas cinco (las demás no se añaden).
- [ ] **Step 6: Commit** `feat: elegir mascota al entrar por primera vez` y push.
