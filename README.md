# Lullock — a bedtime puzzle that dims you to sleep

[![make.fun](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95.svg)](https://make.fun)
[![rank](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/Revaaa28/makefun-lullock/rank.svg)](https://make.fun)
[![reward](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/Revaaa28/makefun-lullock/reward.svg)](https://make.fun)

An entry for [Lullock: the bedtime puzzle that dims you to sleep](https://make.fun) on make.fun.

One slow rotating puzzle, one session: turn the ring of eight moon-phase
tiles until each moon the beam asks for rests under it. Every settled moon
dims the room a little and quiets the lullaby a little. When all eight have
settled, the session closes on three slow breaths — and then goodnight.

No score. No timer. No fail state. No fast action.

## Play

Serve `game/` with any static server and open `index.html` in desktop Chrome:

```
node serve.ts
```

then open http://localhost:8080.

- **← →** or **A / D** turn the ring slowly; or **drag** the ring with the mouse.
- Rest the glowing moon under the beam and hold it there a moment to settle it.
- **M** mutes. **R** begins a new session after goodnight.

Everything runs offline: no network requests, no build step, sounds made with
WebAudio in code.
