// Sunset Pier — all sound is synthesised with WebAudio. No audio files,
// no network requests. Created lazily on the first user gesture so the
// page never tries to autoplay.

export class SoundFX {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  ensure() {
    if (!this.ctx) {
      try { this.ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { /* no audio */ }
    }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
    return this.ctx;
  }

  toggleMute() { this.muted = !this.muted; return this.muted; }

  _tone(freq, dur, type, vol, slideTo) {
    if (this.muted) return;
    const ctx = this.ensure();
    if (!ctx) return;
    const t0 = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  _noise(dur, vol, lowpass) {
    if (this.muted) return;
    const ctx = this.ensure();
    if (!ctx) return;
    const t0 = ctx.currentTime;
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowpass;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter).connect(gain).connect(ctx.destination);
    src.start(t0);
  }

  cast() { this._noise(0.25, 0.12, 1800); this._tone(520, 0.18, 'sine', 0.05, 900); }
  plip() { this._tone(880, 0.12, 'sine', 0.10, 320); this._noise(0.12, 0.10, 2400); }
  bite() { this._tone(660, 0.1, 'square', 0.08, 990); this._tone(990, 0.14, 'square', 0.08, 1320); }
  reelTick() { this._tone(1400 + Math.random() * 300, 0.03, 'square', 0.03); }
  splash() { this._noise(0.35, 0.18, 1200); }
  snap() { this._tone(220, 0.25, 'sawtooth', 0.12, 60); this._noise(0.15, 0.15, 900); }
  catchChime() {
    [523, 659, 784, 1047].forEach((f, i) => {
      setTimeout(() => this._tone(f, 0.22, 'triangle', 0.10), i * 90);
    });
  }
  coin() { this._tone(1319, 0.09, 'sine', 0.09); setTimeout(() => this._tone(1760, 0.14, 'sine', 0.09), 70); }
  buy() { this._tone(784, 0.1, 'triangle', 0.09); setTimeout(() => this._tone(1047, 0.16, 'triangle', 0.09), 80); }
  denied() { this._tone(180, 0.18, 'square', 0.07, 120); }
}
