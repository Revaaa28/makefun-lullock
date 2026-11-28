// Lullock's puzzle: one slow ring of eight moon-phase tiles around a sleepy
// moon. A moonbeam shines down from the top of the room. The player turns the
// ring, gently, until the moon the beam is asking for rests under it; held
// there a moment, it settles with a soft chime, the room dims a little and
// the lullaby quiets a little. When all eight have settled, the session closes
// on three slow breaths. No score, no timer, no fail state, no fast action.

import { ALIGN_DEGREES, BREATH, DIM_EASE, DWELL_SECONDS, PHASES, TILES, TURN_EASE, TURN_SPEED } from './config.js';

/** The beam's fixed angle, straight up from the ring's centre, in degrees. */
const BEAM_ANGLE = -90;

/** The phases in the order the beam asks for them. */
export const PHASE_COUNT = TILES;

/** Wrap an angle in degrees into the range -180..180. */
export function wrapDegrees(angle) {
  let value = angle % 360;
  if (value > 180) value -= 360;
  if (value < -180) value += 360;
  return value;
}

/**
 * Make a fresh puzzle. `order` is the order the phases are asked for (a
 * shuffled 0..7 from the session's seed); the tiles themselves sit evenly
 * around the ring, so the player must hunt for the right one each time.
 */
export function createPuzzle(order) {
  const tiles = [];
  for (let index = 0; index < TILES; index += 1) {
    tiles.push({ baseAngle: (index * 360) / TILES, phase: index, settled: false });
  }
  return {
    angle: 0,
    velocity: 0,
    tiles,
    order: order.slice(),
    next: 0,
    dwell: 0,
    dwellTile: -1,
    settledCount: 0,
    dim: 0,
    dimTarget: 0,
    phase: 'play',
    breath: 0,
    breathTime: 0,
    breathIn: true,
    finished: false,
    rested: false,
  };
}

/** The tile the beam is asking for now, or null once all eight have settled. */
export function nextTile(puzzle) {
  if (puzzle.next >= TILES) return null;
  const phase = puzzle.order[puzzle.next];
  return puzzle.tiles[phase];
}

/** The phase name the beam is asking for now, or '' when the puzzle is done. */
export function nextPhaseName(puzzle) {
  const tile = nextTile(puzzle);
  return tile === null ? '' : PHASES[tile.phase];
}

/** A tile's angle in the room, in degrees, given the ring's turn. */
export function tileAngle(puzzle, tile) {
  return wrapDegrees(puzzle.angle + tile.baseAngle);
}

/** How far a tile sits from the beam, in degrees (0 is directly under it). */
export function tileDistance(puzzle, tile) {
  return Math.abs(wrapDegrees(tileAngle(puzzle, tile) - BEAM_ANGLE));
}

/**
 * Turn the ring toward `targetVelocity` degrees per second, easing in and out
 * so the ring never starts or stops suddenly. `targetVelocity` is clamped to
 * the puzzle's gentle top speed.
 */
export function turnRing(puzzle, targetVelocity, seconds) {
  const clamped = Math.max(-TURN_SPEED, Math.min(TURN_SPEED, targetVelocity));
  const blend = 1 - Math.exp(-TURN_EASE * seconds);
  puzzle.velocity += (clamped - puzzle.velocity) * blend;
  puzzle.angle = (puzzle.angle + puzzle.velocity * seconds) % 360;
}

/**
 * Advance the puzzle one fixed step. Returns 'settled' when a moon settles
 * this step, 'breathing' when the last one settles and the breathing cue
 * begins, 'done' when the final breath ends, and '' otherwise.
 */
export function stepPuzzle(puzzle, seconds) {
  // The room's darkness drifts toward where the settled moons put it.
  puzzle.dimTarget = puzzle.settledCount / TILES;
  const blend = 1 - Math.exp(-DIM_EASE * seconds);
  puzzle.dim += (puzzle.dimTarget - puzzle.dim) * blend;

  if (puzzle.phase === 'breathing') return stepBreath(puzzle, seconds);
  if (puzzle.phase !== 'play') return '';

  const tile = nextTile(puzzle);
  if (tile === null) return '';
  const distance = tileDistance(puzzle, tile);
  const still = Math.abs(puzzle.velocity) < 3;
  if (distance <= ALIGN_DEGREES && still) {
    if (puzzle.dwellTile !== tile.phase) {
      puzzle.dwellTile = tile.phase;
      puzzle.dwell = 0;
    }
    puzzle.dwell += seconds;
    if (puzzle.dwell >= DWELL_SECONDS) {
      tile.settled = true;
      puzzle.settledCount += 1;
      puzzle.dwell = 0;
      puzzle.dwellTile = -1;
      puzzle.next += 1;
      if (puzzle.settledCount >= TILES) {
        puzzle.phase = 'breathing';
        puzzle.breath = 0;
        puzzle.breathTime = 0;
        puzzle.breathIn = true;
        return 'breathing';
      }
      return 'settled';
    }
  } else {
    puzzle.dwell = 0;
    puzzle.dwellTile = -1;
  }
  return '';
}

/** Advance the closing breathing cue: three slow breaths, then the goodnight. */
export function stepBreath(puzzle, seconds) {
  puzzle.breathTime += seconds;
  const span = puzzle.breathIn ? BREATH.inSeconds : BREATH.outSeconds;
  if (puzzle.breathTime >= span) {
    puzzle.breathTime = 0;
    if (puzzle.breathIn) {
      puzzle.breathIn = false;
    } else {
      puzzle.breath += 1;
      puzzle.breathIn = true;
      if (puzzle.breath >= BREATH.count) {
        puzzle.phase = 'goodnight';
        puzzle.finished = true;
        return 'done';
      }
    }
  }
  return '';
}

/** How far through the current breath the cue is, 0 at its start, 1 at its end. */
export function breathProgress(puzzle) {
  const span = puzzle.breathIn ? BREATH.inSeconds : BREATH.outSeconds;
  return Math.min(1, puzzle.breathTime / span);
}

/** Reset the puzzle for a new session, keeping the same asked-for order. */
export function resetPuzzle(puzzle) {
  for (const tile of puzzle.tiles) tile.settled = false;
  puzzle.angle = 0;
  puzzle.velocity = 0;
  puzzle.next = 0;
  puzzle.dwell = 0;
  puzzle.dwellTile = -1;
  puzzle.settledCount = 0;
  puzzle.dimTarget = 0;
  puzzle.phase = 'play';
  puzzle.breath = 0;
  puzzle.breathTime = 0;
  puzzle.breathIn = true;
  puzzle.finished = false;
  puzzle.rested = false;
}

/** A plain snapshot of the session for the status line and the screenshots. */
export function describeSession(puzzle) {
  return {
    settled: puzzle.settledCount,
    of: TILES,
    dim: puzzle.dim,
    phase: puzzle.phase,
    nextPhase: nextPhaseName(puzzle),
    breath: puzzle.breath,
    breaths: BREATH.count,
    breathIn: puzzle.breathIn,
  };
}