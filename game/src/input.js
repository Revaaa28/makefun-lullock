// Lullock's input: arrow keys (or A/D) turn the ring slowly, and dragging
// the ring with the mouse turns it too, never faster than the gentle top
// speed. Space or a click wakes the sound on the first touch. R begins a new
// session once the goodnight has come, M mutes. Nothing here is fast.

import { RING, TURN_SPEED } from './config.js';
import { wrapDegrees } from './puzzle.js';

/** The actions the loop reads each frame: a turn direction and one-off taps. */
export function createInput(canvas, onFirstTouch) {
  let left = false;
  let right = false;
  let dragging = false;
  let dragAngle = 0;
  let dragVelocity = 0;
  let lastPointerAngle = 0;
  let lastPointerTime = 0;
  let confirm = false;
  let restart = false;
  let mute = false;
  let touched = false;

  function wake() {
    if (!touched) {
      touched = true;
      onFirstTouch();
    }
  }

  function pointerAngle(event) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = 1280 / rect.width;
    const scaleY = 720 / rect.height;
    const x = (event.clientX - rect.left) * scaleX;
    const y = (event.clientY - rect.top) * scaleY;
    return Math.atan2(y - RING.y, x - RING.x) * (180 / Math.PI);
  }

  function onKeyDown(event) {
    wake();
    if (event.key === 'ArrowLeft' || event.key === 'a' || event.key === 'A') {
      left = true;
      event.preventDefault();
    } else if (event.key === 'ArrowRight' || event.key === 'd' || event.key === 'D') {
      right = true;
      event.preventDefault();
    } else if (event.key === ' ' || event.key === 'Enter') {
      confirm = true;
      event.preventDefault();
    } else if (event.key === 'r' || event.key === 'R') {
      restart = true;
    } else if (event.key === 'm' || event.key === 'M') {
      mute = true;
    }
  }

  function onKeyUp(event) {
    if (event.key === 'ArrowLeft' || event.key === 'a' || event.key === 'A') left = false;
    else if (event.key === 'ArrowRight' || event.key === 'd' || event.key === 'D') right = false;
  }

  function onPointerDown(event) {
    wake();
    dragging = true;
    lastPointerAngle = pointerAngle(event);
    lastPointerTime = performance.now();
    dragAngle = lastPointerAngle;
    dragVelocity = 0;
    canvas.setPointerCapture(event.pointerId);
  }

  function onPointerMove(event) {
    if (!dragging) return;
    const now = performance.now();
    const angle = pointerAngle(event);
    const delta = wrapDegrees(angle - lastPointerAngle);
    const seconds = Math.max(0.001, (now - lastPointerTime) / 1000);
    // The ring follows the hand, but never faster than its gentle top speed:
    // a fast flick still turns it slowly, so nothing ever snaps.
    dragVelocity = Math.max(-TURN_SPEED, Math.min(TURN_SPEED, delta / seconds));
    dragAngle = angle;
    lastPointerAngle = angle;
    lastPointerTime = now;
  }

  function onPointerUp() {
    dragging = false;
    dragVelocity = 0;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('pointerdown', onPointerDown);
  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('pointerup', onPointerUp);
  canvas.addEventListener('pointercancel', onPointerUp);

  return {
    /** The turn speed the ring is asked for this frame, degrees per second. */
    turnVelocity() {
      if (dragging) return dragVelocity;
      if (left && !right) return -TURN_SPEED;
      if (right && !left) return TURN_SPEED;
      return 0;
    },
    /** Whether the ring is being dragged right now. */
    isDragging() {
      return dragging;
    },
    /** Take (and clear) the one-off taps since the last read. */
    takeTaps() {
      const taps = { confirm, restart, mute };
      confirm = false;
      restart = false;
      mute = false;
      return taps;
    },
  };
}
