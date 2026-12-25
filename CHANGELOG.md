# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added

- Per-child profiles with a "Who's playing?" screen. Each child keeps their own settings, coins, treasures and progress; older single-player data is migrated into a first profile.
- Parents area behind a multiplication gate: create, edit and delete profiles and change each child's settings.
- Tables mode: the child types the result, timing is measured silently, a hint with a × b blocks and a trick appears after 5 s and the answer after 10 more. Each fact is tracked on its own, with mastery, spaced review and in-round retries of missed facts. Setbacks and a visible timer are optional per profile.
- One character per table that fills with colour as its facts are mastered, with milestone messages from the parrot and a short introduction song the first time a table appears.
- Character melodies and a music setting; melodies play only with both sound and music on.
- 100-cell fact album in the parents area, showing the state and speed of every fact.
- Cosmetic shop for tables mode (map themes and victory melodies) and a "My treasures" screen.

### Removed

- Shop buddies (the emoji companions that walked the map) are gone: the new map only carries a position marker. Saved data is kept untouched, so old backups still load; coins already spent on buddies are not refunded.
- Shop accessories are gone and the profile avatar with them: each child's mascot is their picture. Coins spent on accessories are given back once, with a notice.

### Changed (interface, phase 1)

- The game screen is now the map: a full-screen sea with flat islands, a dotted path of at most 10 stops ending in a chest, and a pin that marks where you are. The answer panel, a single mascot, the top bar and the power-ups sit on top of it in landscape and portrait.
- Day and night themes (`settings.theme`: auto, day or night; auto follows the device), chosen per profile in the parents area, with colour tokens in `theme.css` and the Nunito font bundled in `fonts/`.
- Answers have clear right and wrong states (colour, icon and shape), a visible time bar with an accessible warning, and touch-sized power-up buttons with a first-use explanation.
- The parents gate is a multi-step sum with a subtraction, for example (15 − 6) × 3 + 4.
- The pin and the trail now move a little with every correct answer along the whole path, instead of jumping between at most 10 milestones; stops light up as the pin passes them and the chest at the end is reached on the last station.
- Accessibility: translated keypad labels, "How to play" matching the mode, named dialogs and headings.
- Known leftovers are listed as findings in `docs/BACKLOG.md` (H-33 and H-35 to H-45).

### Changed

- Forked from AllesSuper/math-treasure-quest v1.3.0 and renamed to "Tablas del Tesoro".
- Reduced the language list to Spanish (default) and English; English is the fallback.
- Completed missing Spanish strings, treasure names, shop items and badge labels.
- Removed upstream German reports and screenshots.
- Settings are only available in the parents area, per profile.
- "Other games" (addition, subtraction, multiplication, division and mixed) follow the profile's typing, setback and shield settings.
- PWA cache bumped to v2.
- On a tablet (720 px wide or more) tables mode uses two columns (map, parrot, question and hint on the left; answer, keypad and Check on the right), and the hint space is kept from the start, so the whole loop fits without scrolling and nothing moves when the hint appears.

## [Unreleased]

### Updated table ranges

- All 100 multiplication pairs from 1×1 to 10×10 are available immediately at
  every difficulty, including Adaptive. Division uses divisor and quotient 1–10,
  with 100 ÷ 10 as its maximum task.
- Starting level raised to 1.5 (addition/subtraction up to 30). A one-time local
  migration raises older low starts while keeping higher progress and later easing.
- Fractional adaptive levels now always select an integer answer-button count.
- Regression tests cover all 100 multiplication and division facts at every
  adaptive step, first-task 1×1/10×10, migration and cache update to v5.

### Added

- Expanded exact division: dividend up to 100, divisors 1–10 and quotients
  1–100, including 100 ÷ 5 = 20 and 3 ÷ 1 = 3.
- Visible countdown in the top bar and task ring in every math mode when
  Timer mode is enabled in the start menu; PWA cache refreshed to v4.

- Third-grade division with exact quotients and inverse multiplication solutions.
- Separate local learning records for all four operations, gentle adaptive steps,
  and translated milestone praise in all 16 languages.
- Seeded curriculum stress tests, learning/timer boundaries, offline cache tests
  and real-browser regression checks for rewards, shop, navigation and storage.
- Extra time shop item exposing the existing +5-second power-up.

### Changed

- Standard rounds now contain 25 stations; quick rounds retain 10. Mixed map
  stations distribute all four operations with counts differing by at most one.
- Multiplication factors are 2–10; answer validation and distractors use the
  corresponding answer ranges. Easy arithmetic starts within 20.
- Actual task operands determine starting timer budgets (multiplication 6–20s,
  division 10–30s, addition/subtraction 12–40s). Timers default off for new users.
- PWA cache version v3 and third-grade metadata; old storage fields retained.

### Fixed

- Extra time survives pause/resume, and solution screens do not restart timers.
- Navigation cancels pending task transitions; solved tasks cannot reuse a Joker.
- Addition/subtraction explanations include intermediate steps after mistakes.

### Planned

- Parent dashboard with progress overview
- Additional adventure worlds

## [1.2.0] - 2026-06-09

### Added

- Tap-to-answer everywhere: every task now offers 4–6 multiple-choice buttons,
  so children no longer type answers.
- Daily treasure: after clearing a run, tapping the chest reveals one of 50
  generated treasure gems, with a new one chosen each day.
- Power-up tray during runs plus a coin shop (Joker, 50:50, Shield) and
  collectible buddies that walk the map with you.
- Stars are now a spendable currency: earn 1 star per first-try-correct answer
  and spend 3 stars to add +10 seconds on a timed task.
- Victory melody on finishing a run and difficulty-scaled haptic feedback
  (vibration) where supported.

### Changed

- Wrong or too-slow answers now show the worked calculation path; tap it (or the
  Continue button) to advance to the next task.
- Sound is enabled by default so the victory melody plays out of the box.

### Removed

- The in-task hint button and the "answer buttons instead of typing" setting are
  gone, since tapping answers is now the only mode.

## [1.1.0] - 2026-06-09

### Added

- Adaptive "Blitz" timer on a subset of tasks: a visual countdown ring that
  adds gentle time pressure. The time budget is learned from the child's own
  answering speed (exponential moving average) and evolves run over run.
- Multiple-choice answers: some tasks now offer 4-8 tappable answer options
  instead of always typing, with the number of options scaling by level.
- Combo multiplier (x1-x4) that grows with the streak and boosts coin rewards.
- Time bonus coins for beating the Blitz timer.
- Friendly mascot with encouraging speech bubbles on correct/wrong answers.
- Daily bonus coins for the first run of each day.
- End-of-run mistake review listing tasks to practise again.
- Two new badges: Blitzrechner (speedy) and Combo-Meister (combo master).
- Prettier adventure map: a gradient trail that fills as you progress, milestone
  flags, glowing star stations for first-try wins, and a bobbing traveler.
- Optional haptic feedback (vibration) on supported devices.
- New settings to toggle Blitz tasks and multiple-choice answers.
- Unit tests for the new choice, timing, and pacing helpers.

## [1.0.0] - 2026-06-09

### Added

- Initial public release of Mathe-Schatzreise.
- Offline-capable PWA (installable via "Add to Home Screen" on iPad Safari).
- Language selection screen on first launch with 16 languages (German first),
  saved to `localStorage` and changeable later in settings.
- Clean i18n dictionary with German fallback for missing keys.
- Three math modes (addition, subtraction, multiplication) plus a mixed mode.
- Range-safe task generation: addition sums <= 100, non-negative subtraction,
  multiplication from 1x1 to 10x11.
- Adventure map with a moving traveler and station-by-station progress.
- Adaptive difficulty, optional timer mode, and optional quick mode (10 tasks).
- Helpful hints shown after mistakes.
- Rewards: stars, streaks, coins, badges, and a random treasure chest each run.
- Premium cartoon look built entirely from original CSS/SVG/HTML graphics.
- Full keyboard and touch support, high-contrast accessible UI, RTL support,
  and `prefers-reduced-motion` handling.
- Service worker caching the full app shell for offline play.
- Node-based unit tests verifying math stays within the requested ranges.
- GitHub Actions workflows for Pages deployment and quality checks.
- Open-source project files: README, LICENSE (MIT), CONTRIBUTING, CODE OF
  CONDUCT, SECURITY, ROADMAP, issue templates, and PR template.

[Unreleased]: https://github.com/AllesSuper/math-treasure-quest/compare/v1.1.0...HEAD
[1.1.0]: https://github.com/AllesSuper/math-treasure-quest/compare/v1.0.0...v1.1.0
[1.0.0]: https://github.com/AllesSuper/math-treasure-quest/releases/tag/v1.0.0
