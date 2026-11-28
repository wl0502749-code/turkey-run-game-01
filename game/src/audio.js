// All sound is synthesised with WebAudio: short oscillator blips, no audio files and no
// network. The context is created on the first user gesture (browsers block sound before
// one), and M toggles it off entirely.

export function createAudio() {
  let context = null;
  let muted = false;

  function ensure() {
    if (context !== null) return context;
    try {
      const AudioContext = window.AudioContext ?? window.webkitAudioContext;
      if (!AudioContext) return null;
      context = new AudioContext();
    } catch {
      context = null;
    }
    return context;
  }

  /** One blip: a sine or square tone sliding from `from` Hz to `to` Hz. */
  function blip(from, to, seconds, type, volume, when = 0) {
    const ctx = ensure();
    if (ctx === null || muted) return;
    try {
      if (ctx.state === 'suspended') void ctx.resume();
      const start = ctx.currentTime + when;
      const oscillator = ctx.createOscillator();
      const gain = ctx.createGain();
      oscillator.type = type;
      oscillator.frequency.setValueAtTime(Math.max(30, from), start);
      oscillator.frequency.exponentialRampToValueAtTime(Math.max(30, to), start + seconds);
      gain.gain.setValueAtTime(volume, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + seconds);
      oscillator.connect(gain).connect(ctx.destination);
      oscillator.start(start);
      oscillator.stop(start + seconds + 0.02);
    } catch {
      // Sound is garnish: a failure here must never break the game.
    }
  }

  return {
    unlock() {
      ensure();
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    isMuted() {
      return muted;
    },
    jump() {
      blip(320, 620, 0.14, 'sine', 0.12);
    },
    doubleJump() {
      blip(420, 840, 0.12, 'sine', 0.1);
    },
    corn() {
      blip(880, 1320, 0.09, 'triangle', 0.12);
    },
    dodge() {
      blip(520, 700, 0.07, 'triangle', 0.06);
    },
    hit() {
      blip(180, 60, 0.25, 'square', 0.16);
    },
    gobble() {
      // A turkey's gobble: four quick descending clucks.
      for (let i = 0; i < 4; i += 1) blip(300 - i * 30, 170 - i * 15, 0.09, 'square', 0.09, i * 0.11);
    },
    caught() {
      blip(392, 392, 0.18, 'triangle', 0.14);
      blip(311, 311, 0.18, 'triangle', 0.14, 0.2);
      blip(233, 180, 0.4, 'triangle', 0.14, 0.4);
    },
    escaped() {
      // A little escape fanfare: C E G C, rising.
      const notes = [523, 659, 784, 1047];
      for (let i = 0; i < notes.length; i += 1) blip(notes[i], notes[i], 0.16, 'triangle', 0.13, i * 0.13);
    },
  };
}
