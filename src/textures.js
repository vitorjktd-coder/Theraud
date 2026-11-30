import * as THREE from 'three';

function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function canvasTexture(w, h, draw, { repeat = [1, 1], srgb = true, filter = THREE.LinearFilter } = {}) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const ctx = c.getContext('2d');
  draw(ctx, w, h);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeat[0], repeat[1]);
  tex.anisotropy = 4;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = filter;
  if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function grime(ctx, w, h, rnd, count = 90, alpha = 0.16) {
  for (let i = 0; i < count; i++) {
    const x = rnd() * w, y = rnd() * h;
    const r = 8 + rnd() * 80;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    const dark = rnd() > 0.35;
    g.addColorStop(0, dark ? `rgba(12,16,12,${alpha * (0.4 + rnd())})` : `rgba(170,158,124,${alpha * 0.4})`);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
}

function scratches(ctx, w, h, rnd, n = 30) {
  ctx.lineWidth = 1;
  for (let i = 0; i < n; i++) {
    ctx.strokeStyle = `rgba(20,22,17,${0.04 + rnd() * 0.1})`;
    ctx.beginPath();
    const x = rnd() * w, y = rnd() * h;
    ctx.moveTo(x, y);
    ctx.lineTo(x + (rnd() - 0.5) * 40, y + rnd() * 18);
    ctx.stroke();
  }
}

export function makeWallTexture(seed = 1) {
  const rnd = mulberry32(seed);
  return canvasTexture(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#5b5c4d';
    ctx.fillRect(0, 0, w, h);
    // uneven plaster patches
    for (let i = 0; i < 38; i++) {
      const x = rnd() * w, y = rnd() * h, rw = 20 + rnd() * 110, rh = 8 + rnd() * 45;
      ctx.fillStyle = `rgba(${72 + rnd() * 26 | 0},${74 + rnd() * 22 | 0},${58 + rnd() * 18 | 0},${0.12 + rnd() * 0.22})`;
      ctx.fillRect(x, y, rw, rh);
    }
    // damp patches and drips
    for (let i = 0; i < 11; i++) {
      const x = rnd() * w, y = rnd() * h * 0.6;
      const g = ctx.createLinearGradient(x, y, x, y + 130 + rnd() * 160);
      g.addColorStop(0, `rgba(24,28,20,${0.12 + rnd() * 0.15})`);
      g.addColorStop(1, 'rgba(24,28,20,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(x, y, 5 + rnd() * 17, 70 + rnd() * 100, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // cracks
    ctx.strokeStyle = 'rgba(20,20,16,.4)';
    for (let i = 0; i < 7; i++) {
      let x = rnd() * w, y = rnd() * h;
      ctx.lineWidth = 0.6 + rnd() * 1.2;
      ctx.beginPath(); ctx.moveTo(x, y);
      for (let j = 0; j < 8; j++) { x += (rnd() - 0.5) * 30; y += 10 + rnd() * 25; ctx.lineTo(x, y); }
      ctx.stroke();
    }
    grime(ctx, w, h, rnd, 60, 0.15);
    scratches(ctx, w, h, rnd, 45);
    // water line near bottom
    ctx.fillStyle = 'rgba(18,22,17,.18)';
    ctx.fillRect(0, h * 0.82, w, h * 0.18);
  }, { repeat: [2, 1] });
}

export function makeFloorTexture(seed = 2) {
  const rnd = mulberry32(seed);
  return canvasTexture(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#2f342e';
    ctx.fillRect(0, 0, w, h);
    const tw = 128, th = 128;
    for (let y = 0; y < 4; y++) {
      for (let x = 0; x < 4; x++) {
        const even = (x + y) % 2 === 0;
        const base = even ? 53 : 42;
        ctx.fillStyle = `rgb(${base + rnd() * 9 | 0},${base + 7 + rnd() * 8 | 0},${base - 2 + rnd() * 6 | 0})`;
        ctx.fillRect(x * tw + 2, y * th + 2, tw - 4, th - 4);
        // worn tile bevel
        ctx.fillStyle = 'rgba(180,180,152,.035)';
        ctx.fillRect(x * tw + 3, y * th + 3, tw - 6, 2);
        ctx.fillStyle = 'rgba(0,0,0,.14)';
        ctx.fillRect(x * tw + 3, y * th + th - 7, tw - 6, 3);
      }
    }
    // grout
    ctx.strokeStyle = 'rgba(14,16,13,.8)';
    ctx.lineWidth = 4;
    for (let i = 0; i <= 4; i++) {
      ctx.beginPath(); ctx.moveTo(i * tw, 0); ctx.lineTo(i * tw, h); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, i * th); ctx.lineTo(w, i * th); ctx.stroke();
    }
    grime(ctx, w, h, rnd, 70, 0.2);
    scratches(ctx, w, h, rnd, 70);
    // scuff marks
    for (let i = 0; i < 24; i++) {
      ctx.fillStyle = `rgba(15,18,15,${0.05 + rnd() * 0.1})`;
      ctx.save();
      ctx.translate(rnd() * w, rnd() * h); ctx.rotate(rnd() * 3);
      ctx.fillRect(0, 0, 2 + rnd() * 35, 1 + rnd() * 4);
      ctx.restore();
    }
  }, { repeat: [1.6, 9] });
}

export function makeCeilingTexture(seed = 3) {
  const rnd = mulberry32(seed);
  return canvasTexture(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#43443b';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 5; i++) {
      ctx.fillStyle = 'rgba(20,22,18,.35)';
      ctx.fillRect(0, i * 102, w, 3);
    }
    grime(ctx, w, h, rnd, 90, 0.2);
    for (let i = 0; i < 20; i++) {
      ctx.fillStyle = `rgba(25,24,18,${0.05 + rnd() * 0.14})`;
      ctx.beginPath(); ctx.ellipse(rnd() * w, rnd() * h, 8 + rnd() * 50, 4 + rnd() * 25, rnd() * 3, 0, Math.PI * 2); ctx.fill();
    }
  }, { repeat: [1, 6] });
}

export function makeDoorTexture(number = '9' + (Math.floor(Math.random() * 8) + 1), tone = 0) {
  const palettes = [
    ['#37453b', '#27332b', '#566356'],
    ['#4b3c2b', '#34291d', '#6a573f'],
    ['#3b3b44', '#29292f', '#555560'],
  ];
  const p = palettes[tone % palettes.length];
  return canvasTexture(256, 512, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, w, 0);
    g.addColorStop(0, p[1]); g.addColorStop(0.5, p[0]); g.addColorStop(1, p[1]);
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    // panels
    const panel = (x, y, pw, ph) => {
      ctx.fillStyle = p[1]; ctx.fillRect(x, y, pw, ph);
      ctx.strokeStyle = 'rgba(8,9,7,.45)'; ctx.lineWidth = 3; ctx.strokeRect(x + 1, y + 1, pw - 2, ph - 2);
      ctx.strokeStyle = 'rgba(200,195,170,.1)'; ctx.lineWidth = 1; ctx.strokeRect(x + 4, y + 4, pw - 8, ph - 8);
    };
    panel(38, 54, 78, 170);
    panel(140, 54, 78, 170);
    panel(38, 265, 180, 150);
    // number plaque
    ctx.fillStyle = '#171a16'; ctx.fillRect(98, 12, 60, 30);
    ctx.strokeStyle = 'rgba(190,180,150,.3)'; ctx.strokeRect(100, 14, 56, 26);
    ctx.fillStyle = '#b5ad91'; ctx.font = 'bold 18px monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(number, 128, 28);
    // handle
    ctx.fillStyle = '#a89b73'; ctx.beginPath(); ctx.arc(224, 278, 7, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,.4)'; ctx.beginPath(); ctx.arc(224, 278, 10, 0, Math.PI * 2); ctx.stroke();
    // grime
    const rnd = mulberry32(42 + number.length);
    grime(ctx, w, h, rnd, 30, 0.18);
    ctx.fillStyle = 'rgba(10,12,9,.3)'; ctx.fillRect(0, h - 25, w, 25);
  });
}

export function makeBloodDecal(seed = 9) {
  const rnd = mulberry32(seed);
  return canvasTexture(256, 256, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    const cx = w / 2, cy = h / 2;
    for (let i = 0; i < 18; i++) {
      const a = rnd() * Math.PI * 2, d = rnd() * 90;
      const r = 5 + rnd() * 32;
      ctx.fillStyle = `rgba(${70 + rnd() * 25 | 0},${4 + rnd() * 8 | 0},${4 + rnd() * 6 | 0},${0.45 + rnd() * 0.45})`;
      ctx.beginPath(); ctx.ellipse(cx + Math.cos(a) * d, cy + Math.sin(a) * d, r, r * (0.4 + rnd() * 0.7), a, 0, Math.PI * 2); ctx.fill();
    }
    for (let i = 0; i < 26; i++) {
      const a = rnd() * Math.PI * 2, d = 30 + rnd() * 105;
      ctx.fillStyle = `rgba(80,7,5,${0.4 + rnd() * 0.4})`;
      ctx.beginPath(); ctx.arc(cx + Math.cos(a) * d, cy + Math.sin(a) * d, 1 + rnd() * 5, 0, Math.PI * 2); ctx.fill();
    }
  });
}

export function makeGraffiti(text, color = '#b6382c', vertical = false) {
  return canvasTexture(512, 512, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.save();
    ctx.translate(w / 2, h / 2);
    if (vertical) ctx.rotate(-Math.PI / 2);
    ctx.font = '900 160px "Noto Sans CJK SC", "Arial Black", sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.globalAlpha = 0.42;
    ctx.fillStyle = color;
    ctx.fillText(text, 0, 0);
    ctx.globalAlpha = 0.14;
    ctx.fillStyle = '#d9cbb1';
    ctx.fillText(text, 3, 2);
    // spray drips
    ctx.globalAlpha = 0.3;
    for (let i = 0; i < 14; i++) {
      ctx.fillRect(-210 + Math.random() * 420, 60 + Math.random() * 30, 2, 20 + Math.random() * 70);
    }
    ctx.restore();
  }, { srgb: true });
}

export function makeSignTexture(text, sub = '', color = '#d6c9a7') {
  return canvasTexture(256, 128, (ctx, w, h) => {
    ctx.fillStyle = '#11130f'; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(200,190,160,.3)'; ctx.lineWidth = 3; ctx.strokeRect(5, 5, w - 10, h - 10);
    ctx.fillStyle = color; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = 'bold 38px Arial Narrow, sans-serif';
    ctx.fillText(text, w / 2, h / 2 - (sub ? 8 : 0));
    if (sub) { ctx.font = 'bold 12px monospace'; ctx.globalAlpha = 0.6; ctx.fillText(sub, w / 2, h / 2 + 28); }
    ctx.globalAlpha = 1;
    ctx.fillStyle = 'rgba(0,0,0,.3)';
    for (let i = 0; i < 7; i++) ctx.fillRect(Math.random() * w, Math.random() * h, 2 + Math.random() * 12, 1 + Math.random() * 3);
  });
}

export function makeGlowTexture(color = '255,255,240') {
  return canvasTexture(128, 128, (ctx, w, h) => {
    const g = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    g.addColorStop(0, `rgba(${color},1)`);
    g.addColorStop(0.18, `rgba(${color},.7)`);
    g.addColorStop(0.5, `rgba(${color},.16)`);
    g.addColorStop(1, `rgba(${color},0)`);
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  });
}

export function makeShadowTexture() {
  return canvasTexture(128, 128, (ctx, w, h) => {
    const g = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    g.addColorStop(0, 'rgba(0,0,0,.7)');
    g.addColorStop(0.5, 'rgba(0,0,0,.32)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  });
}

export function makePosterTexture() {
  return canvasTexture(256, 384, (ctx, w, h) => {
    ctx.fillStyle = '#241a14'; ctx.fillRect(0, 0, w, h);
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#8b2119'); g.addColorStop(0.55, '#3a0d09'); g.addColorStop(1, '#0e0907');
    ctx.fillStyle = g; ctx.fillRect(8, 8, w - 16, h - 16);
    ctx.fillStyle = '#e4d4b0'; ctx.font = '900 30px Arial Narrow'; ctx.textAlign = 'center';
    ctx.fillText('NO', w / 2, 64); ctx.fillText('EXIT', w / 2, 96);
    ctx.strokeStyle = 'rgba(228,212,176,.45)'; ctx.lineWidth = 2; ctx.strokeRect(28, 118, w - 56, 110);
    ctx.beginPath(); ctx.arc(w / 2, 172, 25, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(w / 2 - 25, 172); ctx.lineTo(w / 2 + 25, 172); ctx.stroke();
    ctx.font = 'bold 11px monospace'; ctx.fillStyle = 'rgba(228,212,176,.5)';
    ctx.fillText('THE BUILDING KEEPS', w / 2, 264); ctx.fillText('WHAT IT TAKES', w / 2, 280);
    // tears
    ctx.fillStyle = 'rgba(10,7,5,.55)';
    for (let i = 0; i < 5; i++) ctx.fillRect(Math.random() * w, 0, 3 + Math.random() * 14, h * (0.3 + Math.random() * 0.7));
  });
}

export function makeTapeTexture() {
  return canvasTexture(64, 64, (ctx, w, h) => {
    ctx.fillStyle = '#b8a46b'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(40,34,20,.2)';
    for (let i = 0; i < 4; i++) ctx.fillRect(0, i * 16 + 3, w, 2);
    ctx.fillStyle = 'rgba(255,255,255,.08)'; ctx.fillRect(0, 0, w, 3);
  });
}
