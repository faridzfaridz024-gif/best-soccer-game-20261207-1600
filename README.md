# Senja Cup — Sunset Street Soccer

[![make.fun](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/c/best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/faridzfaridz024-gif/best-soccer-game-20261207-1600/rank.svg)](https://make.fun/c/best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/faridzfaridz024-gif/best-soccer-game-20261207-1600/reward.svg)](https://make.fun/c/best-soccer-game-20261207-1600)

A 5v5 arcade soccer game played under a sunset sky. **Senja FC** (orange) takes on
**Fajar FC** (blue) in a two-minute match: pass, press, sprint, shoot, and beat the
keeper before the clock runs out.

## Play

Open `game/index.html` in a desktop browser (serve the `game/` folder over HTTP,
for example `python3 -m http.server` inside `game/`, then visit
http://localhost:8000). No network needed — everything is local.

| Control | Action |
| --- | --- |
| WASD / arrow keys | Move the highlighted player |
| Space (hold, release) | Shoot — hold to charge power |
| Shift | Sprint (drains stamina, refills when you ease off) |
| Click / X | Pass toward the click, or to the best teammate ahead |
| R | Play again after full time |

## What's in the game

- **A complete match**: kick-off, a two-minute clock, goals, and a full-time result.
- **Two teams of five**: a goalkeeper, two defenders and two forwards each, in
  readable orange and blue kits with role letters.
- **Depth**: passing to space, pressing tackles that steal the ball, charged shots,
  sprint stamina, a goalkeeper who tracks the ball and deflects hard shots.
- **Feel**: the ball rides at the carrier's feet, shots rise toward goal, the crowd
  jumps and the stadium cheers on every goal, and a `GOOOL!` banner fills the screen.
- **Look**: a striped pitch with marked boxes and a centre circle, two netted goals,
  sunset stands full of supporters, and a live scoreboard with clock.

## Shots

![Kick-off](screenshots/1-start.jpg)
![Attacking the Fajar goal](screenshots/2-play.jpg)
![GOOOL!](screenshots/3-goal.jpg)
![Full time](screenshots/4-end.jpg)

## Layout

- `game/` — the playable game (static files, `index.html` at the root).
  - `game/src/config.js` — pitch, teams, speeds and match rules.
  - `game/src/world.js` — match state: players, ball, score, clock, phases.
  - `game/src/input.js` — keyboard and mouse input.
  - `game/src/ai.js` — teammate and opponent AI, goalkeeping.
  - `game/src/physics.js` — dribble, friction, walls, goals, tackles, shots, passes.
  - `game/src/render.js` — stands, crowd, pitch, players, ball, scoreboard.
  - `game/src/audio.js` — WebAudio kicks, whistles and crowd cheers.
  - `game/src/main.js` — game loop, player control, match flow, screenshot scenes.
- `screenshots/` — four renders of the game (kick-off, play, goal, full time).
- `main.ts` — entrypoint: copies `game/` and `screenshots/` to the output
  directory and writes `dossier.json` with `buildDossier`.
- `vendor/makefun-game.ts` — make.fun's browser game library, unchanged.
- `shots.json` — the four screenshot scenes (`?shot=start|play|goal|end`).

## Entry

Built for the [best soccer game bounty](https://make.fun/c/best-soccer-game-20261207-1600)
on make.fun. Run `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts` to produce
the hand-in (`out/dossier.json`, `out/game/`, `out/screenshots/`).

## License

MIT — see [LICENSE](LICENSE).
