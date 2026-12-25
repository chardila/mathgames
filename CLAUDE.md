# Tablas del Tesoro

Fork de AllesSuper/math-treasure-quest (MIT), en español e inglés, para que una niña memorice las tablas de multiplicar.

- JavaScript puro, sin build. `npm test` y `npm run validate` antes de commitear; `npm run test:browser` para el flujo completo.
- Textos en `I18N` de `app.js` (`es` y `en`; `en` es el respaldo). Toda clave nueva va en ambos idiomas.
- Al cambiar archivos cacheados, subir `CACHE_VERSION` en `service-worker.js`.
- **Hallazgos y backlog: `docs/BACKLOG.md`.** Los hallazgos `por-analizar` no son trabajo aprobado: no los implementes sin que el usuario los analice y acepte. Al encontrar algo nuevo, añádelo allí.
- **Hoja de ruta y diseños en curso:** sección "Hoja de ruta" de `docs/BACKLOG.md` y `docs/superpowers/specs/`. Un diseño en estado BORRADOR no está aprobado: retoma la conversación desde su sección "Pendiente de decidir".

## Mapa del código

`app.js` (unas 3600 líneas) es solo la interfaz; no lo leas entero: busca la función con grep y lee solo ese tramo con `offset`/`limit`. Lo puro vive en archivos aparte, cada uno con una variable global y `module.exports` (sin build), y `app.js` los usa por alias y vuelve a exportarlos para las pruebas:

- `mascots.js` (`MascotKit`): la mascota que reacciona: `MASCOTS` (21 animales), `normalizeMascot`, `reactionFor` (evento → cara), `nextPoke`, `cellPosition`, `sheetUrl`, y para el ratón `directionFor`, `lookPosition`, `lookUrl` (hojas `mascots/<id>-look.webp`, solo con puntero fino y fuera del precaché). Las hojas están en `mascots/<id>.webp` (se regeneran con `tools/build-mascots.sh`); la elección vive en `settings.mascot`.
- `columns.js` (`ColumnsEngine`): multiplicación en columnas: `generateProblem`, `steps`, `check` (primer paso mal), `nextLevel`; la interfaz es `startColumnsRun`, `nextColumnsProblem`, `handleColumnsKey`, `submitColumns` en `app.js` y la pantalla `screen-columns`.
- `i18n.js` (`TextCatalog`): `LANGUAGES`, `I18N` (`en`, `es`), `LEARNING_TEXT`, `BADGE_LABELS`.
- `logic.js` (`GameLogic`), de arriba abajo: `randInt`, `clamp`, niveles `MIN_LEVEL`/`MAX_LEVEL`/`START_LEVEL`; generadores `generateAddition`, `generateSubtraction`, `generateMultiplication`, `generateDivision`, `createRoundModes`, `generateTask`; validación y ayuda `validateTask`, `buildHint`, `generateChoices`, `choiceCountForLevel`, `computeTimeBudget`, `answerRange`, `validateAnswer`; nivel adaptativo `updateAvgMs`, `normalizeLearning`, `migrateLearningStart`; temas y camino del mapa `THEME_OPTIONS`, `resolveTheme` (ajuste `auto`/`day`/`night` a tema real), `nextTheme` (el botón de tema del inicio), `JOURNEY_MAX_STOPS` (10), `journeyStops`, `journeyStopFor` (estación real a hito del camino); perfiles `DEFAULT_SETTINGS`, `TABLE_STATION_OPTIONS`, `MAIN_MODES`, `isPlainObject`, `defaultProgress`, `defaultEquipped`, `normalizeCosmetics`, `normalizeSettings`, `cleanProfileName`, `nextProfileId`, `createProfile`, `normalizeProfile`, `normalizeProfileStore`, `migrateLegacyStorage`, `buildBackup`/`parseBackup`, `planStorageLoad`, `parentChallenge` (devuelve `{text, answer}`); `updateLearning`, `buildSolution`; catálogo `TREASURE_PALETTES`, `TREASURE_SHAPES`, `buildTreasures`/`TREASURES`, `dailyTreasureIndex`, `countTreasures`, `taskDifficultyScore`, `vibrationForTask`, `extraTimeForTask`, `SHOP_POWERUPS`, `SHOP_COSMETICS`, `VICTORY_MELODIES`, `earnedBadges`.
- Un archivo nuevo de lógica o de textos va en `PRECACHE_URLS` de `service-worker.js` (sube `CACHE_VERSION`), en `index.html` antes de `app.js`, en `npm run validate` y en el flujo de CI.

Iconos: `<symbol id="i-…">` en el sprite de `index.html`; `app.js` los pinta con `iconSvg(id)` (clase `ui-ic`; en el juego, `ic`). La interfaz no usa emojis, salvo las banderas de idioma. Un icono va al lado del nodo `data-i18n`, nunca dentro.

Dentro de `app.js`, arriba están los alias `Tables` (de `tables.js`) y `Characters` (de `characters.js`) y, de arriba abajo:

1. **`startApp()`**, la interfaz (solo en el navegador), en este orden:
   - almacenamiento: `STORAGE_KEYS` (`ms_lang` y `ms_profiles`, que guarda todos los perfiles; `ms_settings` y `ms_progress` son las claves antiguas que migra `migrateLegacyStorage`), `storageGet`, `storageSet`, `saveProfiles`;
   - estado y textos: `state` (`state.profile` es el perfil activo; `state.settings` y `state.progress` apuntan a él), `t`, `applyI18n`, `showScreen`, `els`, `beep`;
   - menú e idioma: `refreshMenuStats`, `renderLanguageGrids`, `setLanguage`, `refreshDynamicText`;
   - teclado: `buildNumpad`, `renderNumpadLabels`, `handleKey`, `renderAnswer`;
   - ronda: `newRun`, `resetRunTimers`, `startRun`;
   - modo tablas: `startTablesRun`, `presentTables`, `nextStation` (elige entre `nextTablesStation` y `nextTask`), `nextTablesStation`, `startStageTimer`/`clearStageTimer`, `enterHintStage`, `enterAnswerStage`, `submitTablesAnswer`, `announceFillMilestones`;
   - ronda clásica: `grantDailyBonus`, `smoothPath`, `mapIsLandscape`, `buildMap` (un solo `<svg id="map-svg">`, se rehace al girar la pantalla), `wireMapOrientation`, `moveWalker`, `updateMapProgressLabel`, `showQuestion`, `nextTask`, `setupAnswerMode`, `renderChoices`, `checkAnswer`, `submitAnswer`, `onCorrect`, `rewardCorrect`, `recordLearning`;
   - fallos: `onWrong`, `recordMiss`, `goBackOnMiss`, `showSolution`, `advanceAfterWrong`;
   - efectos: `markIcon`, `setFeedback` (acierto/error con icono), `mascotSay`, `showReaction`, `applyMascot`, `pokeMascot`, `showComboTag`, `floatCoins`, `showToast`, `haptic`;
   - cronómetro: `restartTimer`, `updateTimerRing`, `onTimeout`, `stopTimer`;
   - final de ronda: `awardBadge`, `evaluateBadges`, `finishRun`, `renderTablesSummary`, `renderReview`, `openChest`, `revealTreasure`;
   - música y presentación de tablas: `stopMelody`, `playMelody`, `playVictoryMelody`, `playTableIntro`, `showTableIntro`, `hideTableIntro`, `finishTableIntro`;
   - potenciadores y tienda: `powerupIcon`, `buildPowerupButton`, `renderPowerups`, `placePowerupTip`, `showPowerupTip`, `dismissPowerupTip`, `usePowerup`, `jokerSolve`, `removeTwoWrong`, `addBlitzTime`, `armShield`, `ensureShop`, `openShop`, `renderShop`, `buyPowerup`;
   - cosméticos y tesoros: `equipped`, `ownsCosmetic`, `renderCosmetics`, `buyOrEquipCosmetic`, `applyMapTheme`, `applyTheme`/`renderThemeToggles`/`cycleTheme`/`wireTheme` (tema día/noche del perfil), `renderHowto`, `renderTreasures`, `openTreasures` (pantalla "Mis tesoros"), `renderMascotPicker`, `openMascots`, `keepMascot`, `chooseMascot` (pantalla "Elige tu mascota"; `useProfile` la abre una vez, `settings.mascotChosen`);
   - navegación e inicio: `leaveRun`, `tellRefund` (avisa las monedas devueltas por los accesorios retirados), `goHome` (inicio de tablas o menú clásico según el perfil), `renderHomeCharacters`, `wireHomeCharacters`, `renderHomeGreeting`;
   - perfiles: `profileMascot` (la mascota es la imagen del jugador; no hay avatar), `goToProfiles`, `renderProfileGrid`, `useProfile`, `selectModeCard`, `describeMode` (la descripción del modo elegido, en el panel), `wireModeSelection`;
   - zona de padres: `openGate`, `closeGate`, `checkGate`, `goToParents`, `renderParentProfiles`, `addProfile`, `editingProfile`, `openEditor`, `deleteEditingProfile`;
   - álbum (zona de padres): `albumCell`, `albumHead`, `renderAlbum`, `openAlbum`;
   - ajustes del perfil: `syncToggles`, `buildEditorSelects`, `wireToggles`, `resetProgress`;
   - acciones y arranque: `handleAction` (un `switch` sobre `data-action`), `wireActions`, `registerServiceWorker`, `init`.
2. **Final del archivo:** arranque en el navegador y `module.exports` para Node.

Otros archivos: `index.html` (una `section` por pantalla, con id `screen-*`), `styles.css` (estilos de las pantallas que no son de juego; sin colores propios, todo sale de `theme.css`, lo vigila `tests/skin.test.js`), `home.css` (los dos inicios, `screen--home`: mapa de islas y panel; `showScreen` pone `body.is-home`), `screens.css` (pantallas de los niños a toda la ventana, `screen--full`, y con mapa y panel, `screen--split`; `showScreen` pone `body.is-full`), `theme.css` (tokens de color día/noche), `game.css` (pantalla de juego: mapa, panel, barra superior), `fonts/` (Nunito 800 y 900 en woff2, licencia OFL), `tools/screenshots.js` (capturas de la pantalla de juego: `node tools/screenshots.js <prefijo> day|night`), `tools/screens.js` (capturas de todas las pantallas y diálogos, día y noche: `node tools/screens.js <prefijo>`; con `--home`, solo los inicios a cinco tamaños), `tools/perf-check.js` (barrido de rendimiento con CPU ×4: tareas largas y animaciones simultáneas), `service-worker.js` (`CACHE_VERSION`), `tables.js` (motor puro del modo tablas: registro por operación, dominio, repaso y composición de la ronda; global `TablesEngine`), `characters.js` (un personaje y una melodía por tabla; global `TableCharacters`) y `tests/*.test.js` (`browser.test.js` es Playwright; `details.browser.test.js`, las comprobaciones rápidas de detalles; `npm run test:browser` corre las dos).
