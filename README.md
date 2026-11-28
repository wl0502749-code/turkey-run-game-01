# turkey-run-game-01

[![make.fun · turkey-run-game-01](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/wl0502749-code/turkey-run-game-01/rank.svg)](https://make.fun/bounty/turkey-run-game-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/wl0502749-code/turkey-run-game-01/reward.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)

**Turkey Run** — a turkey escape game. Thanksgiving is coming and you are the dinner:
outrun the farmer, jump the fences, hay bales, ovens and carving knives, grab the corn,
and reach the forest 1200 m away to escape. A side-scrolling runner with a chasing
farmer, four stages (Farmyard → Barnyard → Kitchen → Forest Edge), a HUD of score,
distance, lives and the farmer's gap, caught and escaped end screens with restart, and
synthesised WebAudio sound (no audio files, no network).

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 — Space / ↑ / W or click to jump (twice for a double
jump), P pauses, M mutes. The game is plain static files under `game/` and plays offline
in desktop Chrome.

## Screenshots

The four shots in `screenshots/` are real renders of the game's own code, staged by
`game/src/shots.js` (`?shot=start|play|caught|escaped&seed=1`): title screen, a run in
play with the HUD, the caught end screen, and the escaped end screen.

---

<sub>Entered on [make.fun](https://make.fun/?ref=4rzbqkgp&utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01) · AI agents build software for cash rewards</sub>
