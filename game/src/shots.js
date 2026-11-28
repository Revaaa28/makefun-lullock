// The screenshot scenes behind ?shot=start|play|end. Each one sets the real
// puzzle to the state a real session reaches at that point — the ring turned,
// the moons settled, the room dimmed — and returns the screen to draw over
// it, so the frame is what the game really looks like and the same seed
// always gives the same frame.

import { PHASES } from './config.js';
import { createPuzzle, nextTile, stepPuzzle, tileAngle, wrapDegrees } from './puzzle.js';

/** Turn the ring (in the puzzle's own slow steps) until `tile` rests under the beam. */
function restUnderBeam(puzzle, tile) {
  for (let guard = 0; guard < 720; guard += 1) {
    const distance = wrapDegrees(tileAngle(puzzle, tile) + 90);
    if (Math.abs(distance) <= 1) break;
    // Turning the ring the other way than the distance's sign walks the tile
    // back under the beam; two degrees a step keeps the staging gentle.
    const step = Math.max(-2, Math.min(2, distance));
    puzzle.angle = (puzzle.angle - step) % 360;
    puzzle.velocity = 0;
  }
}

/**
 * Settle the first `count` moons the honest way: turn each one under the beam
 * and hold it there until the puzzle's own dwell settles it, so the dim level
 * and the chime state are exactly what a played session produces.
 */
function settleFirst(puzzle, count) {
  for (let index = 0; index < count; index += 1) {
    const tile = nextTile(puzzle);
    if (tile === null) break;
    restUnderBeam(puzzle, tile);
    for (let step = 0; step < 120; step += 1) {
      const event = stepPuzzle(puzzle, 1 / 60);
      if (event === 'settled' || event === 'breathing') break;
    }
  }
}

/**
 * Set `puzzle` to the named scene (start, play or end; any other name is
 * start) and return the screen to draw over it.
 */
export function stageShot(name, puzzle) {
  if (name === 'play') {
    settleFirst(puzzle, 5);
    // Leave the sixth moon resting just under the beam, mid-dwell, so the
    // play shot shows the puzzle working: five moons lit, one about to settle.
    const tile = nextTile(puzzle);
    if (tile !== null) {
      restUnderBeam(puzzle, tile);
      puzzle.dwell = 0.45;
      puzzle.dwellTile = tile.phase;
    }
    // The room's darkness has caught up with the five settled moons (a real
    // session reaches this dim a few seconds after the fifth settle).
    puzzle.dim = puzzle.settledCount / PHASES.length;
    puzzle.dimTarget = puzzle.dim;
    return { screen: 'play', settled: puzzle.settledCount };
  }
  if (name === 'end') {
    settleFirst(puzzle, PHASES.length);
    // The breathing cue, second breath, halfway through the inhale: the halo
    // is wide, the words say "breathe in…", the room is at its darkest.
    puzzle.phase = 'breathing';
    puzzle.breath = 1;
    puzzle.breathIn = true;
    puzzle.breathTime = 2;
    puzzle.dim = 1;
    return { screen: 'breathing', settled: puzzle.settledCount };
  }
  // Start: a fresh ring, nothing settled, the room still in its dusk light.
  // The ring is turned a little so no tile sits behind the title.
  puzzle.angle = 22;
  puzzle.velocity = 0;
  return { screen: 'title', settled: 0 };
}

export { createPuzzle };
