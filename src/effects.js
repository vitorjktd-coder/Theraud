import { W, H, rand, pick, clamp, drawText, drawStar, rect } from './core.js';

export class Effects {
  constructor() {
    this.particles = [];
    this.popups = [];
    this.rings = [];
    this.confetti = [];
    this.flash = 0;
    this.flashColor = '#fff';
    this.hitStop = 0;
    this.kind = 'neutral';
  }

  clear() {
    this.particles.length = 0;
    this.popups.length = 0;
    this.rings.length = 0;
    this.confetti.length = 0;
    this.flash = 0;
    this.hitStop = 0;
  }

  burst(x, y, color, amount = 10, power = 1) {
    for (let i = 0; i < amount; i++) {
      const a = rand(-Math.PI, Math.PI);
      const sp = rand(35, 135) * power;
      this.particles.push({
        x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - rand(10, 45),
        gravity: 270, drag: 0.93, life: rand(0.18, 0.48), maxLife: 0.5,
        size: rand(1, 3.2), color: Math.random() < 0.48 ? color : pick(['#fff7dc', '#ffd166', color]),
        kind: 'spark', trail: Math.random() < 0.45,
      });
    }
    this.rings.push({ x, y, r: 3, max: rand(18, 31) * power, life: 0.24, maxLife: 0.24, color });
  }

  blockBurst(x, y, color) {
    for (let i = 0; i < 7; i++) {
      this.particles.push({
        x, y, vx: rand(-75, 75), vy: rand(-65, 20),
        gravity: 180, drag: 0.92, life: rand(0.12, 0.3), maxLife: 0.3,
        size: rand(1, 2.2), color: i % 2 ? color : '#e9ffff', kind: 'spark',
      });
    }
    this.rings.push({ x, y, r: 2, max: 18, life: 0.18, maxLife: 0.18, color: '#baffff' });
  }

  sweat(x, y) {
    this.particles.push({
      x, y, vx: rand(-30, 30), vy: rand(-55, -20), gravity: 220, drag: 1,
      life: rand(0.25, 0.55), maxLife: 0.55, size: rand(1, 2), color: '#c9f7ff', kind: 'drop',
    });
  }

  hearts(x, y, color) {
    for (let i = 0; i < 3; i++) {
      this.particles.push({
        x: x + rand(-10, 10), y, vx: rand(-15, 15), vy: rand(-42, -25),
        gravity: 0, drag: 0.99, life: rand(0.55, 0.9), maxLife: 0.9,
        size: rand(1, 2), color, kind: 'heart', phase: rand(0, 6),
      });
    }
  }

  flashScreen(color = '#fff', strength = 0.35) {
    this.flash = Math.max(this.flash, strength);
    this.flashColor = color;
  }

  pop(text, x, y, color = '#fff3dc', scale = 2) {
    this.popups.push({ text, x, y, vy: -25, life: 0.8, maxLife: 0.8, color, scale, rot: rand(-0.07, 0.07) });
  }

  addConfetti(n = 90) {
    const colors = ['#ff4f94', '#42e8e0', '#ffd166', '#fff3dc', '#a66bff', '#ff8a5c'];
    for (let i = 0; i < n; i++) {
      this.confetti.push({
        x: rand(0, W), y: rand(-28, -2), vx: rand(-15, 15), vy: rand(25, 80),
        w: rand(1, 4), h: rand(2, 6), color: pick(colors),
        phase: rand(0, 6), rot: rand(0, 6), spin: rand(-4, 4),
      });
    }
  }

  update(dt) {
    this.flash = Math.max(0, this.flash - dt * 2.8);
    this.hitStop = Math.max(0, this.hitStop - dt);
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) { this.particles.splice(i, 1); continue; }
      p.vy += p.gravity * dt;
      p.vx *= p.drag;
      p.vy *= p.drag;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.kind === 'heart') p.x += Math.sin(p.life * 11 + p.phase) * 12 * dt;
    }
    for (let i = this.rings.length - 1; i >= 0; i--) {
      const r = this.rings[i];
      r.life -= dt;
      r.r += (r.max - r.r) * Math.min(1, dt * 12);
      if (r.life <= 0) this.rings.splice(i, 1);
    }
    for (let i = this.popups.length - 1; i >= 0; i--) {
      const p = this.popups[i];
      p.life -= dt;
      p.y += p.vy * dt;
      p.vy *= 0.94;
      if (p.life <= 0) this.popups.splice(i, 1);
    }
    for (const p of this.confetti) {
      p.x += p.vx * dt + Math.sin(p.y * 0.03 + p.phase) * 6 * dt;
      p.y += p.vy * dt;
      p.rot += p.spin * dt;
      if (p.y > H + 10) {
        p.y = -8;
        p.x = rand(0, W);
      }
    }
  }

  draw(c) {
    // expanding impact rings
    for (const r of this.rings) {
      const a = clamp(r.life / r.maxLife, 0, 1);
      c.globalAlpha = a * 0.7;
      c.strokeStyle = r.color;
      c.lineWidth = 1 + a * 1.5;
      c.beginPath();
      c.arc(r.x, r.y, r.r, 0, Math.PI * 2);
      c.stroke();
    }
    c.globalAlpha = 1;

    for (const p of this.particles) {
      const a = clamp(p.life / p.maxLife, 0, 1);
      c.globalAlpha = a;
      if (p.kind === 'spark') {
        c.fillStyle = p.color;
        if (p.trail) {
          c.fillRect(Math.round(p.x), Math.round(p.y), Math.max(1, p.size), Math.max(1, p.size * 0.8));
          c.globalAlpha = a * 0.4;
          c.fillRect(Math.round(p.x - p.vx * 0.025), Math.round(p.y - p.vy * 0.025), 1, 1);
        } else {
          c.fillRect(Math.round(p.x), Math.round(p.y), Math.max(1, Math.round(p.size)), Math.max(1, Math.round(p.size)));
        }
      } else if (p.kind === 'drop') {
        c.fillStyle = p.color;
        c.fillRect(Math.round(p.x), Math.round(p.y), Math.max(1, p.size), Math.max(1, p.size + 1));
      } else if (p.kind === 'heart') {
        c.fillStyle = p.color;
        c.fillRect(Math.round(p.x), Math.round(p.y), 2, 1);
        c.fillRect(Math.round(p.x) - 1, Math.round(p.y) + 1, 4, 1);
        c.fillRect(Math.round(p.x), Math.round(p.y) + 2, 2, 1);
      }
    }
    c.globalAlpha = 1;

    for (const p of this.popups) {
      const life = clamp(p.life / p.maxLife, 0, 1);
      const a = life > 0.86 ? (1 - life) / 0.14 : Math.min(1, life / 0.2);
      c.save();
      c.globalAlpha = clamp(a, 0, 1);
      c.translate(p.x, p.y);
      c.rotate(p.rot);
      drawText(c, p.text, 0, 0, p.scale, p.color, {
        align: 'center', outline: '#2a051b', outlineSize: Math.max(1, p.scale / 2), shadow: '#69082f', shadowY: Math.max(1, p.scale),
      });
      c.restore();
    }
    c.globalAlpha = 1;
  }

  drawFlash(c) {
    if (this.flash > 0) {
      c.globalAlpha = this.flash;
      c.fillStyle = this.flashColor;
      c.fillRect(0, 0, W, H);
      c.globalAlpha = 1;
    }
  }
}
