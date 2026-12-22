# NEON ARCADE

A one-file pixel arcade game. It runs offline in any modern browser. No install, no libraries, no external files.

**Play now:** https://chaoscodify.github.io/neon-arcade/

**First build (NEON ARCADE V4):** https://chaoscodify.github.io/neon-arcade/origin/

## The story

This was my first real game idea to code with AI. It started as a small prototype: one arena shooter, a gacha, and an idle job. It came a long way. Now it is a full pixel arcade with 9 games, twists on every game, a coin economy and a collection to fill.

The first build is still here, unchanged, in [`origin/`](origin/). You can play it from the link above. You can also open it in the main game from the small line at the bottom of the game select screen.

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
- Touch: tap and drag where the game supports it, or use the on-screen buttons.

## Rewards

- Win quarters in every game and pull the gacha for skins, trails, auras, paddles, titles and frames.
- The Trash Banner is free and holds junk items and legendary trash.

## Notes

- Progress is saved in your browser with `localStorage`.
- Code was written with the help of AI tools, then directed, tested and edited by the author.

## Run locally

Download `index.html` and open it in a browser. Or serve this folder:

```
python -m http.server 8000
```
