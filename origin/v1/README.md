# NEON QUARTERS

An endless twin-stick survivor arcade game. Auto-fire, dodge waves of enemies,
level up mid-run to pick from random powerups, and bank "quarters" to spend
in a gacha machine for permanent relics and cosmetic skins. A separate Idle
Lab drips bonus quarters even while you're not playing.

## Run it instantly (no install)
Just open `index.html` in any browser — it's fully self-contained
(canvas-drawn pixel sprites, no image assets, localStorage for saves).

## Run as a desktop app (Electron)
```
npm install
npm start
```

## Files
- `index.html` — layout, HUD, overlays, arcade-cabinet CSS theme
- `sprites-and-data.js` — save system, relic/skin/powerup definitions, pixel-sprite drawing
- `run.js` — the actual game loop (movement, combat, waves, leveling, game over)
- `gacha.js` — gacha pulls, pity system, drop rates
- `idle.js` — idle lab: passive generator with its own upgrade tree, offline progress
- `collection.js` — view/equip owned skins and relics
- `main.js` / `package.json` — Electron wrapper

## How it plays
- **WASD / arrows** to move. Firing is automatic at the nearest enemy.
- **Esc** to pause.
- Kill enemies for XP gems and quarter drops. Level up → pick 1 of 3 random
  powerups (these reset every run — that's your roguelike layer).
- Quarters earned per run carry over permanently. Spend them in the **GACHA**
  tab for relics (permanent stat boosts, stack across all future runs) and
  skins (cosmetic, just for player color/glow).
- **IDLE LAB** tab runs independently — its own currency-rate upgrades, ticks
  even while you're in a different tab or the app is closed (offline progress
  is calculated on next launch).
- **COLLECTION** tab shows everything you've unlocked and lets you equip skins.

## Notes for further tuning
- Difficulty curve lives in `enemyStatsFor()` and `spawnRateFor()` in `run.js`.
- Add new relics/skins/powerups by adding entries to the `RELIC_DEFS`,
  `SKIN_DEFS`, or `POWERUP_DEFS` objects in `sprites-and-data.js` — the UI
  and gacha pool pick these up automatically.
- Gacha rates are in `rollRarity()` (sprites-and-data.js) and pity logic is
  in `gacha.js`.
