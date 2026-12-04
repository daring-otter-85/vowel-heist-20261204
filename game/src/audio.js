// Vowel Heist — all sound is synthesized live with the Web Audio API.
// No audio files are shipped; every effect below is a few oscillators.

export class SoundBank {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  // Browsers only allow audio after a user gesture, so the context is built
  // lazily on the first interaction and resumed whenever it was suspended.
  ensure() {
    try {
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        this.ctx = new AC();
      }
      if (this.ctx.state === 'suspended') void this.ctx.resume();
    } catch (_e) {
      this.ctx = null;
    }
  }

  tone(freq, dur, type, gain, delay = 0) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const amp = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    amp.gain.setValueAtTime(0.0001, t0);
    amp.gain.exponentialRampToValueAtTime(gain, t0 + 0.012);
    amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(amp);
    amp.connect(this.ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  // A soft tick as a vowel lands in a slot.
  key() {
    this.tone(660, 0.06, 'triangle', 0.05);
  }

  // A right vowel locks in: a rising two-note chime.
  correct() {
    this.tone(523.25, 0.12, 'sine', 0.11);
    this.tone(783.99, 0.16, 'sine', 0.11, 0.07);
  }

  // A wrong vowel: a low dull buzz.
  wrong() {
    this.tone(155, 0.16, 'sawtooth', 0.07);
    this.tone(110, 0.2, 'sawtooth', 0.07, 0.05);
  }

  // A word solved: a quick major arpeggio.
  wordDone() {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
      this.tone(f, 0.14, 'triangle', 0.1, i * 0.06);
    });
  }

  // A word slips away when its timer runs out.
  timeout() {
    [392, 311.13, 233.08].forEach((f, i) => {
      this.tone(f, 0.18, 'triangle', 0.09, i * 0.09);
    });
  }

  // The last three seconds of a word's timer.
  tick() {
    this.tone(880, 0.045, 'square', 0.035);
  }

  // A new best score: a little fanfare.
  fanfare() {
    [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => {
      this.tone(f, 0.22, 'triangle', 0.11, i * 0.09);
    });
  }

  // The heist ends with the vault slamming shut.
  gameOver() {
    [330, 262, 196, 131].forEach((f, i) => {
      this.tone(f, 0.25, 'triangle', 0.1, i * 0.12);
    });
  }
}
