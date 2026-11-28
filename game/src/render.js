// Lullock's look: one canvas, painted fresh every frame. A dusk room with a
// sleepy moon, a ring of moon-phase tiles, and a moonbeam from above; as the
// moons settle, the sky deepens toward night and more stars come out. The
// closing breathing cue is a single halo that swells and shrinks with slow
// breaths. Low contrast, soft edges, nothing flashes.

import { BREATH, FIELD, FONT, PALETTE, RING, SANS } from './config.js';
import { breathProgress, nextTile, tileAngle, tileDistance } from './puzzle.js';

/** How many stars hang in the sky, and how bright they may get. */
const STAR_COUNT = 110;
const BEAM_WIDTH = 150;

/** Blend two hex colours by `amount` (0 is `from`, 1 is `to`). */
export function mixColour(from, to, amount) {
  const fromParts = [1, 3, 5].map((index) => Number.parseInt(from.slice(index, index + 2), 16));
  const toParts = [1, 3, 5].map((index) => Number.parseInt(to.slice(index, index + 2), 16));
  const mixed = fromParts.map((value, index) => Math.round(value + (toParts[index] - value) * amount));
  return `rgb(${mixed[0]}, ${mixed[1]}, ${mixed[2]})`;
}

/** Ease a 0..1 value in and out, for the breathing halo. */
function smooth(value) {
  return value * value * (3 - 2 * value);
}

/**
 * Make the renderer. `random` seeds the stars, so the same seed always paints
 * the same sky. `draw(state, screen)` paints one frame; `screen` is one of
 * 'title', 'play', 'breathing', 'goodnight'.
 */
export function createRenderer(canvas, random) {
  const context = canvas.getContext('2d');
  const stars = [];
  for (let index = 0; index < STAR_COUNT; index += 1) {
    stars.push({
      x: random() * FIELD.width,
      y: random() * FIELD.height * 0.62,
      size: 0.8 + random() * 1.8,
      phase: random() * Math.PI * 2,
    });
  }

  /** Fit the 1280x720 room into the window, letterboxed, and return the scale. */
  function fit() {
    const width = canvas.clientWidth || FIELD.width;
    const height = canvas.clientHeight || FIELD.height;
    const scale = Math.min(width / FIELD.width, height / FIELD.height);
    const offsetX = (width - FIELD.width * scale) / 2;
    const offsetY = (height - FIELD.height * scale) / 2;
    canvas.width = Math.round(width * window.devicePixelRatio);
    canvas.height = Math.round(height * window.devicePixelRatio);
    context.setTransform(window.devicePixelRatio * scale, 0, 0, window.devicePixelRatio * scale, window.devicePixelRatio * offsetX, window.devicePixelRatio * offsetY);
    return scale;
  }

  function drawSky(dim, time) {
    const gradient = context.createLinearGradient(0, 0, 0, FIELD.height);
    gradient.addColorStop(0, mixColour(PALETTE.skyTop, PALETTE.nightTop, dim));
    gradient.addColorStop(1, mixColour(PALETTE.skyBottom, PALETTE.nightBottom, dim));
    context.fillStyle = gradient;
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    // Stars come out as the room darkens, twinkling almost too slowly to see.
    for (const star of stars) {
      const twinkle = 0.75 + 0.25 * Math.sin(time / 2400 + star.phase);
      context.globalAlpha = (0.2 + 0.8 * dim) * twinkle;
      context.fillStyle = '#f6ecd2';
      context.beginPath();
      context.arc(star.x, star.y, star.size, 0, Math.PI * 2);
      context.fill();
    }
    context.globalAlpha = 1;
  }

  function drawMoon(dim) {
    const glow = context.createRadialGradient(RING.x, RING.y, 40, RING.x, RING.y, 190);
    glow.addColorStop(0, `rgba(244, 233, 200, ${0.5 - dim * 0.22})`);
    glow.addColorStop(1, 'rgba(244, 233, 200, 0)');
    context.fillStyle = glow;
    context.beginPath();
    context.arc(RING.x, RING.y, 190, 0, Math.PI * 2);
    context.fill();
    // The sleepy moon herself: her eyelids lower as the room darkens.
    context.fillStyle = mixColour(PALETTE.moonFace, PALETTE.moonShade, dim * 0.5);
    context.beginPath();
    context.arc(RING.x, RING.y, 92, 0, Math.PI * 2);
    context.fill();
    context.strokeStyle = 'rgba(90, 70, 40, 0.35)';
    context.lineWidth = 2;
    context.beginPath();
    context.arc(RING.x, RING.y, 92, 0, Math.PI * 2);
    context.stroke();
    const lid = 2 + dim * 7;
    context.strokeStyle = '#5a4a30';
    context.lineWidth = 3;
    context.lineCap = 'round';
    for (const side of [-1, 1]) {
      const eyeX = RING.x + side * 34;
      context.beginPath();
      context.moveTo(eyeX - 13, RING.y - 12);
      context.quadraticCurveTo(eyeX, RING.y - 12 + lid, eyeX + 13, RING.y - 12);
      context.stroke();
    }
    context.beginPath();
    context.moveTo(RING.x - 6, RING.y + 22);
    context.quadraticCurveTo(RING.x, RING.y + 28, RING.x + 6, RING.y + 22);
    context.stroke();
  }

  /** A moon-phase disc: the lit part grows from new moon to full and back. */
  function drawPhaseDisc(x, y, radius, phase, glow) {
    context.save();
    context.beginPath();
    context.arc(x, y, radius, 0, Math.PI * 2);
    context.clip();
    context.fillStyle = PALETTE.tileRest;
    context.fillRect(x - radius, y - radius, radius * 2, radius * 2);
    // Lit share: 0 at new moon, 1 at full moon, back toward 0 after.
    const lit = phase <= 4 ? phase / 4 : (8 - phase) / 4;
    const litWidth = radius * 2 * lit;
    const litGradient = context.createLinearGradient(x - radius, 0, x + radius, 0);
    litGradient.addColorStop(0, PALETTE.tileGlow);
    litGradient.addColorStop(1, '#fff6d8');
    context.fillStyle = glow ? litGradient : PALETTE.tileGlow;
    context.globalAlpha = glow ? 1 : 0.55;
    context.fillRect(x - radius, y - radius, litWidth, radius * 2);
    context.restore();
    context.globalAlpha = 1;
  }

  function drawBeam(dim) {
    const top = 0;
    const bottom = RING.y - RING.radius - 8;
    const gradient = context.createLinearGradient(0, top, 0, bottom);
    gradient.addColorStop(0, `rgba(255, 243, 196, ${0.34 - dim * 0.1})`);
    gradient.addColorStop(1, 'rgba(255, 243, 196, 0.02)');
    context.fillStyle = gradient;
    context.beginPath();
    context.moveTo(RING.x - 26, top);
    context.lineTo(RING.x + 26, top);
    context.lineTo(RING.x + BEAM_WIDTH / 2, bottom);
    context.lineTo(RING.x - BEAM_WIDTH / 2, bottom);
    context.closePath();
    context.fill();
  }

  function drawRing(puzzle, time) {
    context.strokeStyle = mixColour(PALETTE.ring, PALETTE.ringSettled, puzzle.dim * 0.5);
    context.lineWidth = 10;
    context.beginPath();
    context.arc(RING.x, RING.y, RING.radius, 0, Math.PI * 2);
    context.stroke();
    const target = nextTile(puzzle);
    for (const tile of puzzle.tiles) {
      const angle = (tileAngle(puzzle, tile) * Math.PI) / 180;
      const x = RING.x + Math.cos(angle) * RING.radius;
      const y = RING.y + Math.sin(angle) * RING.radius;
      const isTarget = target !== null && tile.phase === target.phase;
      const radius = isTarget ? 34 : 30;
      if (tile.settled) {
        const halo = context.createRadialGradient(x, y, 4, x, y, radius + 22);
        halo.addColorStop(0, 'rgba(255, 217, 122, 0.5)');
        halo.addColorStop(1, 'rgba(255, 217, 122, 0)');
        context.fillStyle = halo;
        context.beginPath();
        context.arc(x, y, radius + 22, 0, Math.PI * 2);
        context.fill();
      }
      context.fillStyle = tile.settled ? '#3d3a28' : '#2c3350';
      context.beginPath();
      context.arc(x, y, radius, 0, Math.PI * 2);
      context.fill();
      context.strokeStyle = tile.settled ? PALETTE.tileSettled : isTarget ? PALETTE.tileGlow : 'rgba(195, 201, 221, 0.5)';
      context.lineWidth = tile.settled || isTarget ? 3 : 1.5;
      context.beginPath();
      context.arc(x, y, radius, 0, Math.PI * 2);
      context.stroke();
      drawPhaseDisc(x, y, radius - 9, tile.phase, tile.settled || isTarget);
      // A small star marks the moon the beam is asking for next.
      if (isTarget && puzzle.phase === 'play') {
        const starY = y - radius - 16 + Math.sin(time / 700) * 3;
        context.fillStyle = PALETTE.tileGlow;
        context.beginPath();
        context.arc(x, starY, 4, 0, Math.PI * 2);
        context.fill();
      }
    }
    // The dwell halo: a soft arc under the beam that fills while the right
    // moon rests there, so the player can see the settle coming.
    if (puzzle.phase === 'play' && target !== null && puzzle.dwell > 0) {
      const fraction = puzzle.dwell / 0.9;
      const start = -Math.PI / 2 - Math.PI * 0.28;
      context.strokeStyle = `rgba(255, 233, 168, ${0.35 + fraction * 0.55})`;
      context.lineWidth = 6;
      context.lineCap = 'round';
      context.beginPath();
      context.arc(RING.x, RING.y, RING.radius + 26, start, start + Math.PI * 0.56 * fraction);
      context.stroke();
    }
  }

  function centreText(text, y, font, colour) {
    context.font = font;
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    context.fillStyle = colour;
    context.fillText(text, FIELD.width / 2, y);
  }

  function drawCaptions(puzzle, screen) {
    const settled = puzzle.settledCount;
    if (screen === 'title') {
      centreText('Lullock', 86, `600 56px ${FONT}`, PALETTE.text);
      centreText('a bedtime puzzle — turn the ring, settle the moons, drift to sleep', 198, `26px ${SANS}`, PALETTE.muted);
      centreText('← → or drag the ring · rest the glowing moon under the beam · M mutes', 668, `22px ${SANS}`, PALETTE.muted);
      return;
    }
    if (screen === 'breathing') {
      const breathNumber = Math.min(puzzle.breath + 1, 3);
      centreText(puzzle.breathIn ? 'breathe in…' : 'breathe out…', 108, `600 54px ${FONT}`, PALETTE.text);
      centreText(`slow breath ${breathNumber} of 3 — let the room go dark`, 640, `25px ${SANS}`, PALETTE.muted);
      return;
    }
    if (screen === 'goodnight') {
      centreText('goodnight', 108, `600 58px ${FONT}`, PALETTE.text);
      centreText('sleep well — the moons are settled and the room is dark', 158, `25px ${SANS}`, PALETTE.muted);
      centreText('press R or tap to begin again', 668, `22px ${SANS}`, PALETTE.muted);
      return;
    }
    // Play captions: what to do, and how far the wind-down has come.
    const target = nextTile(puzzle);
    const distance = target === null ? 0 : tileDistance(puzzle, target);
    const names = ['new moon', 'crescent moon', 'half moon', 'gibbous moon', 'full moon', 'waning moon', 'last quarter', 'old moon'];
    let line;
    if (settled === 0) {
      line = 'find the new moon — turn the ring slowly until it rests under the beam';
    } else if (settled < 8) {
      const nextName = target === null ? '' : names[target.phase];
      line = `${settled} of 8 moons settled — the room grows darker · find the ${nextName}`;
    } else {
      line = '';
    }
    centreText('Lullock', 56, `600 34px ${FONT}`, PALETTE.text);
    if (line) centreText(line, 668, `24px ${SANS}`, PALETTE.muted);
    if (target !== null && distance <= 6 && puzzle.dwell > 0) {
      centreText('hold it there…', 620, `italic 24px ${SANS}`, PALETTE.tileGlow);
    }
  }

  function drawBreathing(puzzle) {
    const progress = breathProgress(puzzle);
    const eased = smooth(progress);
    const radius = puzzle.breathIn ? 110 + eased * 110 : 220 - eased * 110;
    const halo = context.createRadialGradient(RING.x, RING.y, 10, RING.x, RING.y, radius + 60);
    halo.addColorStop(0, 'rgba(255, 233, 168, 0.35)');
    halo.addColorStop(1, 'rgba(255, 233, 168, 0)');
    context.fillStyle = halo;
    context.beginPath();
    context.arc(RING.x, RING.y, radius + 60, 0, Math.PI * 2);
    context.fill();
    context.strokeStyle = 'rgba(255, 233, 168, 0.8)';
    context.lineWidth = 3;
    context.beginPath();
    context.arc(RING.x, RING.y, radius, 0, Math.PI * 2);
    context.stroke();
    // The moon herself, deep asleep now: eyes closed, a small smile.
    context.fillStyle = mixColour(PALETTE.moonFace, PALETTE.moonShade, 0.4);
    context.beginPath();
    context.arc(RING.x, RING.y, 52, 0, Math.PI * 2);
    context.fill();
    context.strokeStyle = '#5a4a30';
    context.lineWidth = 2.5;
    context.lineCap = 'round';
    for (const side of [-1, 1]) {
      const eyeX = RING.x + side * 19;
      context.beginPath();
      context.moveTo(eyeX - 8, RING.y - 7);
      context.quadraticCurveTo(eyeX, RING.y + 2, eyeX + 8, RING.y - 7);
      context.stroke();
    }
    context.beginPath();
    context.moveTo(RING.x - 4, RING.y + 13);
    context.quadraticCurveTo(RING.x, RING.y + 17, RING.x + 4, RING.y + 13);
    context.stroke();
  }

  /** Paint one frame of `puzzle` on `screen` at `time` (milliseconds). */
  function draw(puzzle, screen, time) {
    fit();
    const dim = puzzle.dim;
    drawSky(dim, time);
    if (screen === 'breathing' || screen === 'goodnight') {
      // The room is at its darkest for the closing cue: a soft veil over all,
      // the breathing halo in the middle, and the ring fading out of the way
      // over the first breath so nothing crowds the cue.
      context.fillStyle = `rgba(6, 8, 20, ${0.35 + dim * 0.25})`;
      context.fillRect(0, 0, FIELD.width, FIELD.height);
      drawBreathing(puzzle);
      const fade = Math.max(0, 1 - (puzzle.breath * BREATH.inSeconds + puzzle.breathTime) / 3);
      if (fade > 0) {
        context.save();
        context.globalAlpha = fade * 0.6;
        drawRing(puzzle, time);
        context.restore();
      }
    } else {
      drawBeam(dim);
      drawMoon(dim);
      drawRing(puzzle, time);
    }
    drawCaptions(puzzle, screen);
    // The quiet footer: the promise of the game, on every screen.
    context.font = `18px ${SANS}`;
    context.textAlign = 'right';
    context.textBaseline = 'middle';
    context.fillStyle = 'rgba(195, 201, 221, 0.75)';
    context.fillText('no score · no timer · no hurry', FIELD.width - 28, FIELD.height - 24);
  }

  return { draw };
}
