# NEON ARCADE

A one-file pixel arcade game. It runs offline in any modern browser. No install, no libraries, no external files.

**Site:** https://chaoscodify.github.io/neon-arcade/

**Play now:** https://chaoscodify.github.io/neon-arcade/play/

**The Vault (old builds):** https://chaoscodify.github.io/neon-arcade/origin/

## The story

This was my first real game idea to code with AI. It started as a small prototype: one arena shooter, a gacha, and an idle job. It came a long way. Now it is a full pixel arcade with 9 games, twists on every game, a coin economy and a collection to fill.

Every old build is kept as it was in [`origin/`](origin/):

- **V1** (Jun 30) — NEON QUARTERS. Endless twin-stick survivor shooter, gacha, idle lab.
- **V2** (Jul 1) — NEON QUARTERS with more sprites and data.
- **V3** (Jul 1) — renamed NEON ARCADE. Multi-file build with SURGE, gacha, idle job and collection.
- **V4** (Jul 5) — NEON ARCADE V4, single file. This build grew into the current game.

Side builds from the same folder, in `origin/pull-the-game/`:

- **NEON ARCADE** (Jul 1) — one file. A character card gacha with S and SS pity, mini games (NEON SHOOTER, ANGLE BREAKER, GRID ASSEMBLER, DAY JOB SIMULATOR) and a customize tab. Uses web fonts from Google.
- **NEON QUARTERS** (Jul 1) — first pass at that branch. Left half done; its gacha script has a syntax error. Kept as it was.

You can play any of them from the Vault link above, or from the small line at the bottom of the game select screen.

## Games

Free classic games, each with a twist:

- **SURGE** — top-down arena shooter. Kill streaks charge OVERDRIVE.
- **BREAKER** — brick breaker. Special bricks change the ball.
- **SNAKE** — classic snake with a twist.
- **SURGE PONG** — paddle duel to 7. Five clean returns start OVERDRIVE.
- **LAVA HOP** — cross traffic lanes while the lava rises. Five crossings win.

Premium games, unlocked with quarters from the gacha:

- **TURBO RUNNER** — side-scrolling runner with OVERDRIVE.
- **NEON MINES** — minesweeper with hidden core gems and RADAR flags.
- **NEON BLOCKS** — falling blocks. Lava pieces stay liquid for one turn, cool pieces harden them.
- **HYPER LAP** — top-down race. A wreck keeps your car. Rivals do not wait for you.

## Controls

- Menu and buttons: click or tap.
- Keyboard: arrows or WASD to move, SPACE or ENTER to confirm or fire, ESC to pause or go back.
- Gamepad (standard mapping): stick or D-pad to move, A to confirm / fire / jump, B for the second action, Start to pause. Choose cards in the menu with left and right.
- Snapshot: press C, or use SNAPSHOT in the pause menu, to save the game screen as a PNG.

## Rewards

- Win quarters in every game and pull the gacha for skins, trails, auras, paddles, titles and frames.
- The Trash Banner is free and holds junk items and legendary trash.

## Notes

- Progress is saved in your browser with `localStorage`.
- Code was written with the help of AI tools, then directed, tested and edited by the author.

## Desktop app (Windows)

The Windows build is a small Electron wrapper around the same `index.html`. Source is in [`desktop/`](desktop/): `main.js` opens `index.html` in a window with no menu bar, and sends web links to your normal browser.

## Run locally

The game file is `play/index.html`. Download it and open it in a browser. Or serve the repo folder:

```
python -m http.server 8000
```
