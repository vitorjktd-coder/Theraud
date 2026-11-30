// Procedural audio — no external assets. Everything is synthesized at runtime.
export class AudioEngine {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.musicBus = null;
    this.enabled = true;
    this.started = false;
    this.heartTimer = 0;
    this.ambientNodes = [];
    this.noiseBuffer = null;
    this.lastStep = 0;
  }

  init() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    this.ctx = new Ctx();
    const comp = this.ctx.createDynamicsCompressor();
    comp.threshold.value = -18;
    comp.knee.value = 18;
    comp.ratio.value = 5;
    comp.attack.value = 0.004;
    comp.release.value = 0.2;
    this.master = this.ctx.createGain();
    this.master.gain.value = this.enabled ? 0.62 : 0;
    this.master.connect(comp);
    comp.connect(this.ctx.destination);
    this.musicBus = this.ctx.createGain();
    this.musicBus.gain.value = 0.55;
    this.musicBus.connect(this.master);
    this.noiseBuffer = this.makeNoise(2.5);
    this.startAmbience();
    this.started = true;
  }

  makeNoise(seconds = 1) {
    const len = Math.floor(this.ctx.sampleRate * seconds);
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.02 * white) / 1.02;
      data[i] = last * 3.2;
    }
    return buffer;
  }

  startAmbience() {
    const ctx = this.ctx;
    // Deep building hum
    const humGain = ctx.createGain();
    humGain.gain.value = 0.055;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 180;
    humGain.connect(lp).connect(this.musicBus);
    [41, 55, 82.5].forEach((freq, i) => {
      const o = ctx.createOscillator();
      o.type = i === 2 ? 'triangle' : 'sine';
      o.frequency.value = freq;
      const g = ctx.createGain();
      g.gain.value = i === 2 ? 0.12 : 0.32;
      o.connect(g).connect(humGain);
      o.start();
      this.ambientNodes.push(o);
    });

    // Flickering fluorescent buzz, modulated by a slow irregular LFO
    const buzzGain = ctx.createGain();
    buzzGain.gain.value = 0.011;
    const buzzFilter = ctx.createBiquadFilter();
    buzzFilter.type = 'bandpass';
    buzzFilter.frequency.value = 2300;
    buzzFilter.Q.value = 1.5;
    const buzz = ctx.createOscillator();
    buzz.type = 'sawtooth';
    buzz.frequency.value = 120;
    buzz.connect(buzzFilter).connect(buzzGain).connect(this.musicBus);
    buzz.start();
    const lfo = ctx.createOscillator();
    lfo.type = 'square';
    lfo.frequency.value = 0.17;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 0.006;
    lfo.connect(lfoGain).connect(buzzGain.gain);
    lfo.start();
    this.ambientNodes.push(buzz, lfo);

    // Air / distant city wash
    const air = ctx.createBufferSource();
    air.buffer = this.noiseBuffer;
    air.loop = true;
    const airFilter = ctx.createBiquadFilter();
    airFilter.type = 'lowpass';
    airFilter.frequency.value = 480;
    const airGain = ctx.createGain();
    airGain.gain.value = 0.03;
    air.connect(airFilter).connect(airGain).connect(this.musicBus);
    air.start();
    this.ambientNodes.push(air);

    // Occasional distant metallic creaks
    const creak = () => {
      if (!this.enabled) return;
      this.creak();
      this.ambientNodes.push(setTimeout(creak, 13000 + Math.random() * 18000));
    };
    this.ambientNodes.push(setTimeout(creak, 6000));
  }

  creak() {
    if (!this.ctx) return;
    const ctx = this.ctx;
    const t = ctx.currentTime;
    const o = ctx.createOscillator();
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(70 + Math.random() * 50, t);
    o.frequency.linearRampToValueAtTime(110 + Math.random() * 80, t + 0.8);
    const f = ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.value = 420;
    f.Q.value = 8;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.018, t + 0.2);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 1.4);
    o.connect(f).connect(g).connect(this.musicBus);
    o.start(t);
    o.stop(t + 1.5);
  }

  tone(freq, dur, type = 'sine', gain = 0.1, slide = 0, delay = 0) {
    if (!this.ctx || !this.enabled) return;
    const ctx = this.ctx;
    const t = ctx.currentTime + delay;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, freq * slide), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(gain, t + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(this.master);
    o.start(t);
    o.stop(t + dur + 0.02);
  }

  noise(dur = 0.1, gain = 0.1, filterFreq = 1000, type = 'bandpass', q = 0.8, delay = 0) {
    if (!this.ctx || !this.enabled) return;
    const ctx = this.ctx;
    const t = ctx.currentTime + delay;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    src.playbackRate.value = 0.8 + Math.random() * 0.5;
    const f = ctx.createBiquadFilter();
    f.type = type;
    f.frequency.setValueAtTime(filterFreq, t);
    f.frequency.exponentialRampToValueAtTime(Math.max(80, filterFreq * 0.4), t + dur);
    f.Q.value = q;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(gain, t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f).connect(g).connect(this.master);
    src.start(t);
    src.stop(t + dur + 0.02);
  }

  whoosh(heavy = false) {
    this.noise(heavy ? 0.2 : 0.1, heavy ? 0.16 : 0.09, heavy ? 680 : 1500, 'bandpass', 0.7);
    this.tone(heavy ? 130 : 220, heavy ? 0.13 : 0.08, 'sine', heavy ? 0.045 : 0.025, 0.5);
  }

  impact(heavy = false, critical = false) {
    if (!this.ctx || !this.enabled) return;
    const ctx = this.ctx;
    const t = ctx.currentTime;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(heavy ? 92 : 145, t);
    o.frequency.exponentialRampToValueAtTime(heavy ? 32 : 55, t + (heavy ? 0.22 : 0.12));
    g.gain.setValueAtTime(heavy ? 0.36 : 0.24, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + (heavy ? 0.28 : 0.16));
    o.connect(g).connect(this.master);
    o.start(t); o.stop(t + 0.3);
    this.noise(heavy ? 0.16 : 0.08, heavy ? 0.22 : 0.14, heavy ? 700 : 1600, 'bandpass', 0.7);
    if (critical) {
      this.tone(1600, 0.12, 'triangle', 0.07, 0.5, 0.01);
      this.tone(2400, 0.08, 'sine', 0.05, 0.7, 0.02);
    }
  }

  block() {
    this.tone(620, 0.14, 'square', 0.08, 0.72);
    this.tone(980, 0.2, 'triangle', 0.06, 0.6, 0.01);
    this.noise(0.1, 0.1, 3200, 'highpass', 1.2);
  }

  parry() {
    this.tone(1320, 0.35, 'triangle', 0.11, 0.42);
    this.tone(1980, 0.3, 'sine', 0.06, 0.5, 0.02);
    this.noise(0.18, 0.08, 5200, 'highpass', 2);
  }

  hurt() {
    this.noise(0.18, 0.14, 420, 'lowpass', 0.8);
    this.tone(110, 0.18, 'sawtooth', 0.055, 0.65);
  }

  machete() {
    this.noise(0.22, 0.12, 4200, 'highpass', 2.2);
    this.tone(1800, 0.12, 'sine', 0.035, 0.45);
  }

  step() {
    const now = performance.now();
    if (now - this.lastStep < 210) return;
    this.lastStep = now;
    this.noise(0.055, 0.035, 260, 'lowpass', 0.7);
  }

  ui() {
    this.tone(540, 0.06, 'triangle', 0.04, 0.9);
    this.tone(810, 0.08, 'sine', 0.025, 0.8, 0.03);
  }

  focus() {
    this.tone(220, 0.7, 'sine', 0.08, 1.9);
    this.tone(330, 0.9, 'triangle', 0.05, 1.7, 0.05);
    this.tone(110, 0.8, 'sine', 0.08, 1.5, 0.02);
    this.noise(0.5, 0.04, 500, 'lowpass', 0.5);
  }

  wave() {
    this.tone(72, 1.1, 'sawtooth', 0.09, 0.7);
    this.tone(108, 1.3, 'sine', 0.06, 0.8, 0.1);
    this.noise(0.7, 0.05, 280, 'lowpass', 0.5);
  }

  kill() {
    this.tone(90, 0.4, 'sine', 0.2, 0.4);
    this.noise(0.24, 0.18, 900, 'bandpass', 0.7);
    this.tone(1400, 0.25, 'triangle', 0.035, 0.35, 0.03);
  }

  heartbeat() {
    if (!this.ctx || !this.enabled) return;
    this.tone(55, 0.16, 'sine', 0.16, 0.65);
    this.tone(48, 0.2, 'sine', 0.11, 0.6, 0.17);
  }

  toggle() {
    this.enabled = !this.enabled;
    if (this.master) {
      const t = this.ctx.currentTime;
      this.master.gain.cancelScheduledValues(t);
      this.master.gain.linearRampToValueAtTime(this.enabled ? 0.62 : 0, t + 0.12);
    }
    return this.enabled;
  }
}
