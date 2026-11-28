// Lullock's boot and one loop: input is read every frame, the puzzle advances
// in fixed 1/60 s steps (several in a slow frame, none in a fast one), and the
// renderer paints what is there. The session moves through four screens:
// title, play, breathing and goodnight.
//
// ?seed=N fixes the order the moons are asked for. ?shot=start|play|end
// (with &seed=N) stages that scene instead of running the loop, paints it
// twice and sets window.__shotReady for a screenshot.

import { STEP } from './config.js';
import { createRandom, shuffle } from './random.js';
import { createPuzzle, nextTile, resetPuzzle, stepPuzzle, tileAngle, turnRing, wrapDegrees } from './puzzle.js';
import { createSoundbox } from './audio.js';
import { createInput } from './input.js';
import { createRenderer } from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall is dropped, not replayed. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const random = createRandom(seed);
// The beam asks for the eight phases in a shuffled order each session.
const order = shuffle([0, 1, 2, 3, 4, 5, 6, 7], random);
const puzzle = createPuzzle(order);
const renderer = createRenderer(canvas, random);
const soundbox = createSoundbox();

/** Say the session's state aloud for screen readers. */
function announce(message) {
  status.textContent = message;
}

function runShot(name) {
  const scene = stageShot(name, puzzle);
  let painted = 0;
  function paint() {
    renderer.draw(puzzle, scene.screen, performance.now());
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas, () => soundbox.start());
  let screen = 'title';
  let accumulator = 0;
  let last = performance.now();

  function beginSession() {
    resetPuzzle(puzzle);
    accumulator = 0;
    screen = 'play';
    announce('Lullock. Turn the ring slowly and settle the moons.');
  }

  function handleTaps() {
    const taps = input.takeTaps();
    if (taps.mute) {
      const muted = soundbox.toggleMute();
      announce(muted ? 'Sound off.' : 'Sound on.');
    }
    if (taps.restart && screen === 'goodnight') beginSession();
    else if (taps.confirm && (screen === 'title' || screen === 'goodnight')) beginSession();
  }

  function step() {
    if (screen === 'title') return;
    let velocity = input.turnVelocity();
    // Settle assist: when the moon the beam is asking for is close to the
    // beam and the player's hands are off the ring, the ring drifts the last
    // few degrees itself, so stopping never overshoots. A held key or a drag
    // always wins over the assist.
    if (velocity === 0 && !input.isDragging()) {
      const target = nextTile(puzzle);
      if (target !== null) {
        const signed = wrapDegrees(tileAngle(puzzle, target) + 90);
        if (Math.abs(signed) <= 14 && Math.abs(puzzle.velocity) < 8) {
          velocity = Math.max(-6, Math.min(6, -signed * 0.8));
        }
      }
    }
    turnRing(puzzle, velocity, STEP);
    const event = stepPuzzle(puzzle, STEP);
    soundbox.setDim(puzzle.dim);
    if (event === 'settled') {
      soundbox.settle(puzzle.settledCount - 1);
      announce(`${puzzle.settledCount} of 8 moons settled. The room grows darker.`);
    } else if (event === 'breathing') {
      screen = 'breathing';
      announce('All eight moons settled. Three slow breaths, then sleep.');
    } else if (event === 'done') {
      screen = 'goodnight';
      announce('Goodnight. Sleep well.');
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleTaps();
    if (screen === 'title') {
      // The title screen idles on the fresh ring: stars drift, nothing plays.
      renderer.draw(puzzle, screen, now);
      return;
    }
    while (accumulator >= STEP) {
      step();
      accumulator -= STEP;
      if (screen === 'title') break;
    }
    if (puzzle.phase === 'breathing') screen = 'breathing';
    if (puzzle.phase === 'goodnight') screen = 'goodnight';
    renderer.draw(puzzle, screen, now);
  }

  // Leaving the tab pauses the ring's turn rather than letting it drift unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) puzzle.velocity = 0;
  });

  announce('Lullock. Press Space or click to begin.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
