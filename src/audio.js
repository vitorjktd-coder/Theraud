/* Tiny synthesized arena sound kit. Everything is generated at runtime. */
export class SFX {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.noiseBuf = null;
    this.enabled = true;
  }

  init() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) { this.enabled = false; return; }
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.24;
    this.master.connect(this.ctx.destination);
    const len = this.ctx.sampleRate * 1.2;
    this.noiseBuf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = this.noiseBuf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
  }

  tone(freq, dur, type = 'sine', vol = 0.2, slide = 0, delay = 0) {
    if (!this.ctx || !this.enabled) return;
    const now = this.ctx.currentTime + delay;
    const o = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, now);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, freq + slide), now + dur);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(vol, now + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    o.connect(g); g.connect(this.master);
    o.start(now); o.stop(now + dur + 0.03);
  }

  noise(dur, vol = 0.2, cutoff = 1600, delay = 0, type = 'lowpass') {
    if (!this.ctx || !this.enabled) return;
    const now = this.ctx.currentTime + delay;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    const f = this.ctx.createBiquadFilter();
    f.type = type;
    f.frequency.setValueAtTime(cutoff, now);
    f.frequency.exponentialRampToValueAtTime(Math.max(120, cutoff * 0.35), now + dur);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(vol, now + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    src.connect(f); f.connect(g); g.connect(this.master);
    src.start(now); src.stop(now + dur + 0.03);
  }

  click() {
    this.tone(540, 0.06, 'square', 0.08, 120);
  }

  bell() {
    this.tone(880, 0.5, 'sine', 0.18, -8);
    this.tone(1320, 0.42, 'sine', 0.09, -5);
    this.tone(1760, 0.3, 'triangle', 0.045, -4);
  }

  whoosh(heavy = false) {
    this.noise(heavy ? 0.16 : 0.1, 0.09, heavy ? 900 : 1400, 0, 'bandpass');
  }

  punch(power = 1) {
    this.noise(0.12, 0.32 * power, 1200);
    this.tone(110, 0.13, 'sine', 0.3 * power, -70);
    this.tone(240, 0.05, 'square', 0.06, -80);
    this.noise(0.08, 0.1, 3200, 0.02, 'highpass');
  }

  block() {
    this.noise(0.07, 0.16, 2900, 0, 'bandpass');
    this.tone(420, 0.06, 'square', 0.08, -120);
  }

  superHit() {
    this.noise(0.5, 0.42, 900);
    this.tone(70, 0.55, 'sine', 0.4, -35);
    this.tone(880, 0.24, 'sawtooth', 0.05, -660);
    this.tone(1320, 0.3, 'triangle', 0.06, -1000, 0.05);
  }

  ko() {
    this.tone(180, 1.2, 'sawtooth', 0.12, -120);
    this.noise(1.0, 0.24, 700, 0.1);
    this.cheer(1.2);
  }

  cheer(dur = 0.8) {
    if (!this.ctx || !this.enabled) return;
    // A soft crowd swell from filtered noise.
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuf;
    src.loop = true;
    const f = this.ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.setValueAtTime(650, now);
    f.Q.value = 0.4;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.12, now + 0.12);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    src.connect(f); f.connect(g); g.connect(this.master);
    src.start(now); src.stop(now + dur + 0.1);
  }

  special() {
    this.tone(220, 0.5, 'sawtooth', 0.05, 660);
    this.tone(440, 0.7, 'triangle', 0.06, 880);
    this.noise(0.5, 0.12, 2400, 0, 'highpass');
  }
}
