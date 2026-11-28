// Lullock tuning: every number and colour in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to the
// window, so no rule below depends on the screen size. Everything here is slow
// on purpose: this is a wind-down, not a race.

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** The ring of moon tiles: eight phases, one full turn of the moon. */
export const TILES = 8;
/** How close a tile must be to the moonbeam, in degrees, to count as aligned. */
export const ALIGN_DEGREES = 6;
/** How long the ring must rest with the right tile under the beam before it settles. */
export const DWELL_SECONDS = 0.9;
/** The ring's gentlest top speed, degrees per second, by keys or by dragging. */
export const TURN_SPEED = 26;
/** How quickly the ring gathers and loses speed (per second): no sudden starts. */
export const TURN_EASE = 2.2;
/** How fast the room's darkness catches up with the settled moons (per second). */
export const DIM_EASE = 0.25;

/** One slow breath: seconds breathing in, seconds breathing out, breaths to close. */
export const BREATH = { inSeconds: 4, outSeconds: 6, count: 3 };

/** The moon phases, in the order they are settled, new moon to full. */
export const PHASES = [
  'new moon',
  'crescent moon',
  'half moon',
  'gibbous moon',
  'full moon',
  'waning moon',
  'last quarter',
  'old moon',
];

/** The room's palette, dusk to deep night. Low contrast, soft, readable as it darkens. */
export const PALETTE = {
  skyTop: '#2e3a5c',
  skyBottom: '#7d8aa8',
  nightTop: '#0d1226',
  nightBottom: '#232c4a',
  moonFace: '#f4e9c8',
  moonShade: '#d9c48f',
  tileGlow: '#ffe9a8',
  tileRest: '#8d97b5',
  tileSettled: '#ffd97a',
  beam: '#fff3c4',
  text: '#f2ead6',
  muted: '#c3c9dd',
  ring: '#4a5578',
  ringSettled: '#8a7a4d',
};

export const FONT = 'Georgia, "Times New Roman", serif';
export const SANS = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Logical canvas size. */
export const FIELD = { width: 1280, height: 720 };
/** The ring's centre and radius, in logical pixels. */
export const RING = { x: 640, y: 350, radius: 218 };
