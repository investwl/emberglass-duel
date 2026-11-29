// Sound, synthesised at runtime: no files, no network. Each move gets a voice built from
// oscillators and a shared noise buffer, so a lance thrust, a gauntlet hook and a guarded
// hit all sound like different objects without shipping a single byte of audio.

export class Audio {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.noise = null;
    this.muted = false;
    this.started = false;
  }

  unlock() {
    if (this.started) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.5;
    this.master.connect(this.ctx.destination);
    const len = this.ctx.sampleRate * 1.2;
    this.noise = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = this.noise.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i += 1) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.02 * white) / 1.02;
      data[i] = last * 3.2;
    }
    this.started = true;
    this.bed();
  }

  setMuted(muted) {
    this.muted = muted;
    if (this.master) this.master.gain.value = muted ? 0 : 0.5;
  }

  bed() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const gain = this.ctx.createGain();
    gain.gain.value = 0.0001;
    gain.gain.linearRampToValueAtTime(0.05, t + 4);
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 320;
    gain.connect(filter).connect(this.master);
    for (const [freq, detune] of [[55, -6], [82.5, 5], [110, 2]]) {
      const osc = this.ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.value = freq;
      osc.detune.value = detune;
      const g = this.ctx.createGain();
      g.gain.value = 0.12;
      osc.connect(g).connect(gain);
      osc.start();
    }
  }

  noiseBurst({ at = 0, dur = 0.18, freq = 900, q = 0.8, gain = 0.3, type = 'bandpass', sweep = 0 }) {
    const ctx = this.ctx;
    const t = ctx.currentTime + at;
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    const filter = ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.setValueAtTime(freq, t);
    if (sweep) filter.frequency.exponentialRampToValueAtTime(Math.max(60, freq + sweep), t + dur);
    filter.Q.value = q;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(filter).connect(g).connect(this.master);
    src.start(t);
    src.stop(t + dur + 0.02);
  }

  tone({ at = 0, dur = 0.2, from = 220, to = 80, gain = 0.25, type = 'sine' }) {
    const ctx = this.ctx;
    const t = ctx.currentTime + at;
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(from, t);
    osc.frequency.exponentialRampToValueAtTime(Math.max(30, to), t + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g).connect(this.master);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  play(name, opts = {}) {
    if (!this.ctx || this.muted) return;
    switch (name) {
      case 'swing':
        this.noiseBurst({ dur: 0.14, freq: 1500, sweep: -900, gain: 0.10, q: 1.2 });
        break;
      case 'swingHeavy':
        this.noiseBurst({ dur: 0.24, freq: 900, sweep: -600, gain: 0.16, q: 0.9 });
        this.tone({ dur: 0.2, from: 140, to: 70, gain: 0.08, type: 'triangle' });
        break;
      case 'swingSpecial':
        this.noiseBurst({ dur: 0.4, freq: 2200, sweep: -1800, gain: 0.18, q: 1.6 });
        this.tone({ dur: 0.35, from: 420, to: 160, gain: 0.10, type: 'sawtooth' });
        break;
      case 'hit':
        this.tone({ dur: 0.18, from: 190, to: 52, gain: 0.34, type: 'sine' });
        this.noiseBurst({ dur: 0.12, freq: 700, gain: 0.22, q: 0.7 });
        break;
      case 'hitHeavy':
        this.tone({ dur: 0.3, from: 150, to: 40, gain: 0.42, type: 'sine' });
        this.noiseBurst({ dur: 0.2, freq: 480, gain: 0.3, q: 0.6 });
        this.noiseBurst({ at: 0.02, dur: 0.1, freq: 2600, gain: 0.14, q: 2 });
        break;
      case 'block':
        this.noiseBurst({ dur: 0.1, freq: 3200, gain: 0.2, q: 3.2 });
        this.tone({ dur: 0.12, from: 900, to: 700, gain: 0.12, type: 'square' });
        break;
      case 'guardbreak':
        this.tone({ dur: 0.45, from: 260, to: 40, gain: 0.36, type: 'sawtooth' });
        this.noiseBurst({ dur: 0.35, freq: 1800, sweep: -1400, gain: 0.26, q: 1.4 });
        break;
      case 'ko':
        this.tone({ dur: 1.1, from: 110, to: 28, gain: 0.5, type: 'sine' });
        this.noiseBurst({ dur: 0.8, freq: 900, sweep: -800, gain: 0.3, q: 0.5 });
        this.tone({ at: 0.05, dur: 0.6, from: 220, to: 90, gain: 0.16, type: 'triangle' });
        break;
      case 'dash':
        this.noiseBurst({ dur: 0.12, freq: 2400, sweep: -1600, gain: 0.1, q: 1.8 });
        break;
      case 'bell':
        this.tone({ dur: 0.9, from: 660, to: 640, gain: 0.16, type: 'sine' });
        this.tone({ at: 0.12, dur: 0.9, from: 990, to: 960, gain: 0.1, type: 'sine' });
        break;
      case 'round':
        this.tone({ dur: 0.5, from: 330, to: 320, gain: 0.14, type: 'triangle' });
        this.tone({ at: 0.18, dur: 0.6, from: 495, to: 480, gain: 0.1, type: 'triangle' });
        break;
      case 'ui':
        this.tone({ dur: 0.09, from: 520, to: 700, gain: 0.1, type: 'square' });
        break;
      default:
        break;
    }
  }
}
