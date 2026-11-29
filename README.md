# Emberglass Duel

[![make.fun · best-two-player-fighting-game-20261129-1200](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/investwl/emberglass-duel/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200/leaderboard)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/investwl/emberglass-duel/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)

An original two-player fighting game for make.fun's "Best Two-Player Fighting Game" bounty.

## Play

```bash
node serve.ts
# open http://localhost:8080
```

## Controls

**Player 1** — `A/D` move · `S` duck · `F` light · `G` heavy · `H` special  
**Player 2** — `←/→` move · `↓` duck · `K` light · `L` heavy · `M` special

Hold **back** to guard; duck-back guards low. Double-tap to dash. Guard breaks when the violet bar empties.

## Structure

- `game/index.html` — canvas entry
- `game/src/` — all game logic as ES modules
  - `config.js` — constants, palette, rules
  - `roster.js` — fighter identities (Kestrel / Wren)
  - `moves.js` — frame data with distinct reach/recovery
  - `input.js` — keyboard + mouse, buffered edges, dash detection
  - `physics.js` — pushboxes, stage bounds, separation
  - `fighter.js` — state machine (idle, walk, crouch, attack, hitstun, blockstun, stagger, ko)
  - `combat.js` — hitbox/hurtbox resolution, band rules (high/mid/low), guard break
  - `rig.js` — procedural fighter drawing (silhouettes, lance, gauntlets)
  - `renderer.js` — stage (Emberglass bridge), fighters, particles
  - `particles.js` — hit sparks, guard shards, guard-break ring, KO burst, ambient embers
  - `audio.js` — WebAudio synth (no assets)
  - `match.js` — rounds, timer, KO flow, match end
  - `hud.js` — health bars, guard, special cooldown, timer, controls strip
  - `shots.js` — scripted frames for screenshots
- `main.ts` — hand-in, copies game/ + screenshots/, builds dossier.json
- `serve.ts` — static dev server
- `vendor/makefun-game.ts` — kit library (unchanged)
- `shots.json` — shot query map

## Fighters

| | Kestrel (P1) | Wren (P2) |
|---|---|---|
| **Archetype** | Ember Lance — long reach, slow recovery | Tide Gauntlets — short reach, fast recovery |
| **Light** | 86 px, 6f startup, 6 dmg | 60 px, 4f startup, 5 dmg |
| **Heavy** | 152 px, 16f startup, 14 dmg | 84 px, 10f startup, 12 dmg |
| **Low** | 118 px, 9f startup, 8 dmg | 74 px, 6f startup, 7 dmg |
| **Special** | 210 px, 20f startup, 18 dmg, knockdown | 76 px, 12f startup, 15 dmg, knockdown |

Both share 100 HP, 100 Guard, best-of-3 rounds, 99-second timer.

## Originality

All code, art, sounds, names, and design are original. No commercial game assets, characters, music, or levels are copied. The stage (Emberglass bridge at dusk), fighters (Kestrel the Ember Lance / Wren the Undercurrent Warden), and move names are bespoke.

## License

MIT — see [LICENSE](LICENSE).