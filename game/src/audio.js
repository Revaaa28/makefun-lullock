// Lullock's sound: everything is made here with WebAudio, no audio files.
// A soft two-note pad hums underneath, a quiet chime rings when a moon
// settles, and the whole of it fades as the room darkens. Nothing is loud,
// nothing starts before the player first touches the game (browsers ask for
// a gesture first), and nothing ever jumps in volume.

/** The pad's starting loudness; the dim level fades it down from here. */
const PAD_LEVEL = 0.055;
/** How loud a settle chime is, at its peak, before it decays away. */
const CHIME_LEVEL = 0.16;
/** The notes the chimes climb, one per settled moon, low to high. */
const CHIME_NOTES = [392.0, 440.0, 493.88, 523.25, 587.33, 659.25, 698.46, 783.99];

/**
 * Make the soundbox. It stays silent until `start()` runs on a player gesture,
 * and `setDim`/`settle` only ever move its volume slowly.
 */
export function createSoundbox() {
  let context = null;
  let master = null;
  let padOscA = null;
  let padOscB = null;
  let muted = false;
  let started = false;

  /** Build the audio graph and start the pad humming, very quietly. */
  function start() {
    if (started) return;
    started = true;
    try {
      const AudioContext = window.AudioContext ?? window.webkitAudioContext;
      if (!AudioContext) return;
      context = new AudioContext();
      master = context.createGain();
      master.gain.value = 0;
      master.connect(context.destination);
      // Two slow sines a fifth apart, breathing against each other, through a
      // lowpass so nothing has an edge: the whole pad is one soft chord.
      const filter = context.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 620;
      filter.connect(master);
      padOscA = context.createOscillator();
      padOscA.type = 'sine';
      padOscA.frequency.value = 130.81;
      padOscB = context.createOscillator();
      padOscB.type = 'sine';
      padOscB.frequency.value = 196.0;
      const tremolo = context.createOscillator();
      tremolo.type = 'sine';
      tremolo.frequency.value = 0.08;
      const tremoloGain = context.createGain();
      tremoloGain.gain.value = 0.012;
      tremolo.connect(tremoloGain);
      tremoloGain.connect(master);
      padOscA.connect(filter);
      padOscB.connect(filter);
      padOscA.start();
      padOscB.start();
      tremolo.start();
      // Fade in over four slow seconds: no sudden sound, ever.
      master.gain.linearRampToValueAtTime(muted ? 0 : PAD_LEVEL, context.currentTime + 4);
    } catch {
      context = null;
    }
  }

  /**
   * Ease the pad toward the level the room's darkness asks for. Called every
   * frame; the ramp is always seconds long, so the quieting is a slope.
   */
  function setDim(dim) {
    if (!context || !master) return;
    const level = muted ? 0 : PAD_LEVEL * (1 - 0.8 * dim);
    master.gain.setTargetAtTime(level, context.currentTime, 1.5);
  }

  /** One soft chime for a settled moon, then a long quiet decay. */
  function settle(index) {
    if (!context || !master) return;
    const note = CHIME_NOTES[Math.min(index, CHIME_NOTES.length - 1)];
    const when = context.currentTime;
    const gain = context.createGain();
    gain.gain.setValueAtTime(0, when);
    gain.gain.linearRampToValueAtTime(muted ? 0 : CHIME_LEVEL, when + 0.05);
    gain.gain.exponentialRampToValueAtTime(0.0001, when + 3.5);
    gain.connect(master);
    const tone = context.createOscillator();
    tone.type = 'sine';
    tone.frequency.value = note;
    tone.connect(gain);
    tone.start(when);
    tone.stop(when + 3.6);
    const fifth = context.createOscillator();
    fifth.type = 'sine';
    fifth.frequency.value = note * 1.5;
    const fifthGain = context.createGain();
    fifthGain.gain.setValueAtTime(0, when);
    fifthGain.gain.linearRampToValueAtTime(muted ? 0 : CHIME_LEVEL * 0.35, when + 0.05);
    fifthGain.gain.exponentialRampToValueAtTime(0.0001, when + 2.5);
    fifth.connect(fifthGain);
    fifthGain.connect(master);
    fifth.start(when);
    fifth.stop(when + 2.6);
  }

  /** Mute or unmute the whole soundbox, gently. */
  function toggleMute() {
    muted = !muted;
    if (context && master) master.gain.setTargetAtTime(muted ? 0 : PAD_LEVEL, context.currentTime, 0.8);
    return muted;
  }

  return { start, setDim, settle, toggleMute };
}
