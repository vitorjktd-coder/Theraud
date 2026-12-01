import {
  W, H, FLOOR, clamp, lerp, rand, pick, easeOut, pulse,
  drawText, drawStar, drawHeart, rect, poly, line, glow, mulberry32,
} from './core.js';

/* ------------------------------------------------------------------ */
/* Seeded crowd                                                       */
/* ------------------------------------------------------------------ */
const crowdRng = mulberry32(0xC0FFEE);
const CROWD = [];
const crowdColors = ['#2b1338', '#34143e', '#241334', '#3c163d', '#1c1233', '#451638', '#2d173f'];
const accentColors = ['#ff4f94', '#48e6de', '#ffd166', '#a66bff', '#ff8a5c'];
for (let row = 0; row < 5; row++) {
  for (let i = 0; i < 34; i++) {
    const x = -8 + i * 15 + crowdRng() * 9 + (row % 2) * 7;
    CROWD.push({
      x,
      row,
      baseY: 100 + row * 18,
      scale: 0.72 + row * 0.09 + crowdRng() * 0.16,
      color: pick(crowdColors),
      accent: crowdRng() < 0.22 ? pick(accentColors) : null,
      phone: crowdRng() < 0.13,
      raise: crowdRng() < 0.09 ? (crowdRng() < 0.5 ? -1 : 1) : 0,
      phase: crowdRng() * Math.PI * 2,
      bob: 0.4 + crowdRng() * 0.9,
      flash: crowdRng() * 9,
    });
  }
}

export function drawArenaBack(c, t, mood = 1) {
  const bg = c.createLinearGradient(0, 55, 0, 220);
  bg.addColorStop(0, '#0b0617');
  bg.addColorStop(0.5, '#17081f');
  bg.addColorStop(1, '#390b32');
  c.fillStyle = bg;
  c.fillRect(0, 0, W, H);

  // star flecks and hanging bulbs
  for (let i = 0; i < 34; i++) {
    const x = (i * 83 + 17) % W;
    const y = 58 + ((i * 37) % 80);
    const a = 0.08 + 0.09 * (0.5 + 0.5 * Math.sin(t * 1.3 + i));
    rect(c, x, y, 1, 1, `rgba(255,210,240,${a})`);
  }

  // side trusses / scaffold
  rect(c, 0, 55, 16, 210, '#09050f');
  rect(c, W - 16, 55, 16, 210, '#09050f');
  for (let y = 62; y < 230; y += 13) {
    rect(c, 2, y, 12, 2, '#28102f');
    rect(c, W - 14, y, 12, 2, '#28102f');
  }
  rect(c, 13, 55, 2, 210, '#ff3d85');
  rect(c, W - 15, 55, 2, 210, '#42e8e0');
  c.globalAlpha = 0.14;
  glow(c, 14, 150, 40, '#ff3d85', 0.8);
  glow(c, W - 14, 150, 40, '#42e8e0', 0.8);
  c.globalAlpha = 1;

  // overhead lighting bar
  rect(c, 0, 55, W, 8, '#08040d');
  rect(c, 0, 55, W, 1, '#3b1845');
  for (let x = 28; x < W; x += 48) {
    rect(c, x, 58, 8, 3, '#1c0d25');
    rect(c, x + 1, 61, 6, 1, '#ffcc77');
    glow(c, x + 4, 64, 14, 'rgba(255,180,90,.5)', 0.3);
  }

  // neon sweep beams
  c.save();
  c.globalCompositeOperation = 'lighter';
  const sway = Math.sin(t * 0.45) * 24;
  const sway2 = Math.sin(t * 0.37 + 2.1) * 30;
  const beams = [
    [24, 61, 108 + sway, 248, 'rgba(255,45,133,.105)'],
    [W - 24, 61, 372 + sway2, 248, 'rgba(55,230,230,.09)'],
    [W / 2, 61, W / 2 + Math.sin(t * 0.52) * 18, 260, 'rgba(255,210,128,.045)'],
  ];
  for (const [x1, y1, x2, y2, color] of beams) {
    c.fillStyle = color;
    c.beginPath();
    c.moveTo(x1 - 4, y1); c.lineTo(x1 + 4, y1);
    c.lineTo(x2 + 54, y2); c.lineTo(x2 - 54, y2);
    c.closePath(); c.fill();
  }
  c.restore();

  // marquee sign
  if (mood > 0) drawSign(c, t, mood);

  // crowd
  drawCrowd(c, t);

  // ringside barrier
  rect(c, 0, 194, W, 14, '#0a0511');
  rect(c, 0, 194, W, 1, '#4a1850');
  rect(c, 0, 207, W, 3, '#210b2b');
  for (let x = 4; x < W; x += 58) {
    const colors = ['#681349', '#0d5962', '#6a4712', '#3d1666'];
    rect(c, x, 197, 50, 8, colors[(x / 58) % colors.length | 0]);
    drawText(c, ['BELLE','BRAWL','GIRLS','FIGHT'][(x / 58) % 4 | 0], x + 25, 198, 1, '#ffd7ea', { align: 'center', alpha: 0.7 });
    rect(c, x + 3, 197, 44, 1, 'rgba(255,255,255,.15)');
  }

  // ring apron and mat
  poly(c, [[38, 206], [442, 206], [W, H], [0, H]], '#2e092b');
  poly(c, [[46, 216], [434, 216], [470, 292], [10, 292]], '#3a0b33');
  const mat = c.createLinearGradient(0, 216, 0, 300);
  mat.addColorStop(0, '#4d103e');
  mat.addColorStop(0.6, '#2c072e');
  mat.addColorStop(1, '#16051f');
  c.globalAlpha = 0.72;
  c.fillStyle = mat;
  c.fillRect(0, 216, W, 84);
  c.globalAlpha = 1;

  // perspective mat lines
  for (let i = 0; i < 6; i++) {
    const y = 225 + i * i * 2.5;
    rect(c, 30 - i * 6, y, 420 + i * 12, 1, 'rgba(255,115,185,.11)');
  }
  c.strokeStyle = 'rgba(255,140,200,.11)';
  c.lineWidth = 1;
  for (let x = 80; x < 460; x += 40) {
    c.beginPath(); c.moveTo(240 + (x - 240) * 0.55, 214); c.lineTo(x * 1.05 - 12, 298); c.stroke();
  }

  // center canvas emblem
  c.globalAlpha = 0.55;
  c.strokeStyle = '#ff5b9d'; c.lineWidth = 1;
  c.beginPath(); c.ellipse(240, 260, 46, 14, 0, 0, Math.PI * 2); c.stroke();
  c.strokeStyle = 'rgba(255,209,102,.55)';
  c.beginPath(); c.ellipse(240, 260, 30, 9, 0, 0, Math.PI * 2); c.stroke();
  if (mood > 0) drawText(c, 'BELLE BRAWL', 240, 257, 2, '#ff88b7', { align: 'center', alpha: 0.24 });
  c.globalAlpha = 1;

  // back posts and ropes
  drawRingRopes(c, t, false);

  // atmospheric dust
  c.save();
  c.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 18; i++) {
    const x = (i * 61 + t * (5 + i % 4)) % W;
    const y = 84 + ((i * 41 + t * 3) % 130);
    rect(c, x, y, 1, 1, `rgba(255,220,180,${0.08 + 0.08 * Math.sin(t * 2 + i)})`);
  }
  c.restore();
}

function drawSign(c, t, mood) {
  const x = 171, y = 64, w = 138, h = 20;
  rect(c, x - 3, y - 3, w + 6, h + 6, '#08030e');
  rect(c, x, y, w, h, '#1b0920');
  rect(c, x, y, w, 1, '#7a2b73');
  rect(c, x, y + h - 1, w, 1, '#7a2b73');
  // bulbs
  for (let i = 0; i < 8; i++) {
    const blink = pulse(t * 2.2 + i * 0.7) > 0.18;
    rect(c, x + 5 + i * 17, y - 3, 2, 2, blink ? '#ffe28c' : '#4b2a34');
  }
  c.save();
  c.globalCompositeOperation = 'lighter';
  glow(c, 240, y + 10, 70, 'rgba(255,70,145,.25)', 0.55);
  c.restore();
  drawText(c, 'BELLE BRAWL', 240, y + 4, 2, '#ffd6e9', {
    align: 'center', tracking: 0, shadow: '#6b0c3d', shadowY: 2,
  });
  drawStar(c, x + 6, y + 9, 3, '#ffd166');
  drawStar(c, x + w - 6, y + 9, 3, '#ffd166');
}

function drawCrowd(c, t) {
  for (const p of CROWD) {
    const bob = Math.sin(t * 1.7 * p.bob + p.phase);
    const y = p.baseY + Math.round(bob * 1.2);
    const s = p.scale;
    const hw = 5 * s;
    const hh = 4 * s;
    const skin = ['#3a1c3e', '#47203e', '#2a183c'][p.row % 3];
    // shoulders
    poly(c, [[p.x - hw * 2.1, y], [p.x - hw * 1.4, y - hh * 1.1], [p.x + hw * 1.4, y - hh * 1.1], [p.x + hw * 2.1, y]], p.color);
    // head
    c.fillStyle = p.row > 2 ? '#532445' : skin;
    c.fillRect(Math.round(p.x - hh), Math.round(y - hh * 2.5), Math.round(hh * 2), Math.round(hh * 2.1));
    c.fillRect(Math.round(p.x - hh + 1), Math.round(y - hh * 2.9), Math.round(hh * 2 - 2), Math.round(hh * 0.7));
    // face hint
    if (p.row >= 2) {
      rect(c, p.x + 2 * s, y - hh * 1.65, 1, 1, 'rgba(255,210,206,.55)');
      rect(c, p.x + 2 * s, y - hh * 1.65 + 2, 1, 1, 'rgba(255,210,206,.3)');
    }
    if (p.accent) {
      rect(c, p.x - hw * 1.15, y - hh * 1.0, Math.max(2, hw * 0.8), 2, p.accent);
    }
    if (p.raise) {
      line(c, p.x + p.raise * hw * 1.1, y - hh, p.x + p.raise * hw * 1.8, y - hh * 3.4, 2, p.color);
      rect(c, p.x + p.raise * hw * 1.8 - 1, y - hh * 3.8, 2, 3, p.row > 2 ? '#8b5b5a' : skin);
    }
    if (p.phone && pulse(t * 0.8 + p.phase) > 0.75) {
      rect(c, p.x + hw * 1.6, y - hh * 2.5, 2, 3, '#f4fbff');
      glow(c, p.x + hw * 1.6 + 1, y - hh * 2, 8, 'rgba(180,235,255,.4)', 0.28);
    }
    if ((t + p.flash) % 11 < 0.07) {
      rect(c, p.x + hw * 1.2, y - hh * 2.2, 4, 3, '#fff7e2');
      glow(c, p.x + hw * 1.2 + 2, y - hh * 2, 15, 'rgba(255,245,220,.4)', 0.35);
    }
  }
}

function drawRingRopes(c, t, front) {
  const colors = front ? ['#ff4c92', '#f7dfc5', '#36d9d4'] : ['#d32b74', '#c9a995', '#1d9da3'];
  const ys = front ? [258, 271, 284] : [199, 215, 231];
  // posts
  if (!front) {
    for (const x of [34, 446]) {
      rect(c, x - 3, 185, 6, 65, '#1a0a22');
      rect(c, x - 2, 188, 4, 58, '#3b174d');
      for (let y = 191; y < 242; y += 12) rect(c, x - 3, y, 6, 2, '#6d2575');
      rect(c, x - 6, 205, 12, 28, '#1b0a24');
      rect(c, x - 5, 206, 10, 25, '#b42a6e');
      rect(c, x - 4, 208, 2, 21, '#ff76ae');
      rect(c, x - 5, 188, 10, 5, '#ffd166');
    }
  }
  c.globalAlpha = 0.95;
  for (let i = 0; i < ys.length; i++) {
    const y = ys[i];
    rect(c, 34, y, 412, 2, '#1c0a23');
    rect(c, 36, y + 0.5, 408, 1, colors[i]);
    if (front) {
      rect(c, 36, y, 408, 1, 'rgba(255,255,255,.38)');
    } else {
      for (let x = 45; x < 440; x += 36) rect(c, x, y, 8, 1, 'rgba(255,255,255,.11)');
    }
  }
  c.globalAlpha = 1;
}

export function drawArenaFront(c, t) {
  // near ropes, foreground apron
  drawRingRopes(c, t, true);
  rect(c, 0, 291, W, 9, '#09030e');
  rect(c, 0, 291, W, 1, '#471551');
  for (let x = 6; x < W; x += 52) {
    rect(c, x, 293, 38, 1, 'rgba(255,119,177,.16)');
  }
}

/* ------------------------------------------------------------------ */
/* Fighters                                                            */
/* ------------------------------------------------------------------ */
const OUTLINE = '#211026';

function limb(c, x1, y1, x2, y2, width, color, shade) {
  line(c, x1, y1, x2, y2, width + 2.5, OUTLINE);
  line(c, x1, y1, x2, y2, width, color);
  if (shade) line(c, x1 - 0.7, y1 + 0.5, x2 - 0.7, y2 + 0.5, Math.max(1, width * 0.26), shade);
}

function drawGlove(c, x, y, s, pal, bright = 1) {
  c.save();
  c.translate(Math.round(x), Math.round(y));
  c.scale(s, s);
  const body = bright > 1 ? pal.gloveLight : pal.glove;
  // cuff
  rect(c, -9, -2, 7, 10, OUTLINE);
  rect(c, -8, -1, 6, 8, pal.gloveDark);
  rect(c, -7, 0, 2, 5, pal.trim);
  // rounded mitt
  poly(c, [[-5, -7], [0, -10], [6, -9], [9, -5], [9, 2], [6, 6], [0, 7], [-5, 4]], OUTLINE);
  poly(c, [[-4, -6], [0, -8], [5, -7.5], [7.6, -4], [7.6, 1], [5, 4.6], [0, 5.6], [-3.8, 3]], body);
  rect(c, 0, -6, 4, 2, pal.gloveLight);
  rect(c, 4, -5, 2, 1, pal.gloveLight);
  rect(c, 5, 2, 2, 2, pal.gloveDark);
  rect(c, -1, -1, 4, 3, pal.gloveDark);
  c.restore();
}

function leg(c, hipX, hipY, kneeX, kneeY, ankleX, ankleY, pal, back = false) {
  const skin = back ? pal.skinDark : pal.skin;
  const boot = back ? pal.bootDark : pal.boot;
  const bootHi = back ? pal.gloveDark : pal.boot;
  // thigh
  limb(c, hipX, hipY, kneeX, kneeY, back ? 7 : 8, skin, back ? pal.skinDeep : pal.skinLight);
  // boot from knee to ankle
  limb(c, kneeX, kneeY, ankleX, ankleY, back ? 6 : 7, boot, null);
  // boot top trim
  line(c, kneeX - 3, kneeY, kneeX + 3, kneeY - 1, 2, pal.trim);
  // foot
  line(c, ankleX, ankleY, ankleX + 7, ankleY + 3, 5, OUTLINE);
  line(c, ankleX, ankleY, ankleX + 6, ankleY + 3, 4, boot);
  rect(c, ankleX + 4, ankleY + 4, 5, 2, OUTLINE);
  rect(c, ankleX + 4, ankleY + 3, 5, 2, pal.sole);
  // laces
  rect(c, ankleX - 1, ankleY - 7, 2, 1, bootHi);
  rect(c, ankleX, ankleY - 4, 2, 1, bootHi);
  // thigh highlight / fishnet hint
  if (!back) {
    rect(c, Math.round(lerp(hipX, kneeX, 0.55)), Math.round(lerp(hipY, kneeY, 0.55)), 2, 1, 'rgba(255,255,255,.16)');
    line(c, hipX + 2, hipY + 4, kneeX + 3, kneeY - 2, 0.5, 'rgba(43,20,37,.42)');
    line(c, hipX - 1, hipY + 6, kneeX - 2, kneeY - 1, 0.5, 'rgba(43,20,37,.32)');
  }
}

function drawHairBack(c, pal, t, f) {
  const float = Math.sin(t * 2.1 + f.x) * 0.8;
  if (pal.style === 'ponytail') {
    poly(c, [[-8, -116], [-15, -113], [-18, -105], [-19, -96 + float], [-15, -88], [-10, -94], [-6, -103]], OUTLINE);
    poly(c, [[-8, -114], [-13, -110], [-15, -101], [-15, -94 + float], [-11, -91], [-8, -98], [-5, -105]], pal.hair);
    poly(c, [[-9, -112], [-13, -108], [-14, -102]], pal.hairLight);
  } else if (pal.style === 'long') {
    poly(c, [[-8, -116], [-16, -113], [-18, -98], [-20, -77], [-17, -60], [-11, -64], [-9, -82], [-6, -95], [-3, -104]], OUTLINE);
    poly(c, [[-8, -114], [-14, -110], [-15, -96], [-16, -76], [-14, -66], [-11, -68], [-10, -84], [-6, -100]], pal.hair);
    poly(c, [[-9, -111], [-12, -106], [-13, -92]], pal.hairLight);
  } else if (pal.style === 'buns') {
    for (const [bx, by, br] of [[-9, -119, 5], [12, -116, 4]]) {
      c.fillStyle = OUTLINE;
      c.fillRect(bx - br, by - br, br * 2, br * 2);
      c.fillStyle = pal.hair;
      c.fillRect(bx - br + 1, by - br + 1, br * 2 - 2, br * 2 - 2);
      c.fillStyle = pal.hairLight;
      c.fillRect(bx - 1, by - br + 2, 2, 1);
    }
    poly(c, [[-9, -116], [-13, -110], [-13, -100], [-8, -97], [-5, -106]], pal.hairDark);
  } else {
    poly(c, [[-9, -117], [-14, -112], [-13, -99], [-6, -97], [-4, -107]], OUTLINE);
    poly(c, [[-8, -115], [-12, -110], [-11, -101], [-6, -100], [-5, -108]], pal.hair);
  }
}

function drawHead(c, pal, t, hurt, ko) {
  const hy = -107;
  // neck
  limb(c, 2, -97, 4, -91, 5, pal.skin);
  rect(c, 1, -96, 5, 2, pal.skinDark);
  // choker
  rect(c, 0, -97, 6, 2, OUTLINE);
  rect(c, 1, -96, 4, 1, pal.trim);
  // head silhouette
  poly(c, [
    [-5, hy - 8], [1, hy - 11], [7, hy - 10], [10, hy - 7], [11, hy - 3],
    [13, hy], [10, hy + 2], [10, hy + 4], [6, hy + 7], [0, hy + 7],
    [-5, hy + 4], [-7, hy - 1], [-7, hy - 5],
  ], OUTLINE);
  poly(c, [
    [-4, hy - 7], [1, hy - 9.5], [6, hy - 8.8], [8.8, hy - 6], [9.6, hy - 3],
    [11.2, hy], [8.6, hy + 1.5], [8.6, hy + 3.5], [5, hy + 5.8], [0, hy + 5.8],
    [-4, hy + 3], [-5.6, hy - 1], [-5.6, hy - 4],
  ], pal.skin);
  // shading
  rect(c, -4, hy - 4, 2, 8, pal.skinDark);
  rect(c, -5, hy + 4, 3, 1, pal.skinDark);
  rect(c, 1, hy + 5, 4, 1, pal.skinDark);
  // nose + cheek
  rect(c, 9, hy - 1, 2, 3, pal.skin);
  rect(c, 10, hy, 1, 1, pal.skinLight);
  rect(c, 5, hy + 2, 3, 1, 'rgba(228,86,120,.28)');
  // eye
  rect(c, 5, hy - 3, 3, 2, pal.eye);
  rect(c, 6, hy - 3, 1, 1, '#fff5e6');
  rect(c, 8, hy - 3, 1, 1, pal.eye);
  // brow, lashes
  rect(c, 4, hy - 6, 5, 1, pal.hairDark);
  rect(c, 8, hy - 5, 1, 1, pal.hairDark);
  // lips
  rect(c, 7, hy + 3, 3, 1, pal.lip);
  rect(c, 8, hy + 4, 2, 1, pal.lip);
  // ear + earring
  rect(c, -3, hy, 2, 3, pal.skinDark);
  rect(c, -2, hy + 4, 1, 1, pal.trim);
  if (ko || hurt) {
    rect(c, 5, hy - 3, 3, 1, pal.eye);
    rect(c, 6, hy - 2, 1, 1, pal.eye);
  }
}

function drawHairFront(c, pal, t) {
  // bangs over the forehead
  poly(c, [[-6, -116], [-1, -118], [6, -117], [10, -113], [9, -109], [6, -112], [2, -110], [-2, -112], [-5, -107], [-7, -111]], OUTLINE);
  poly(c, [[-5, -114.5], [-1, -116.5], [5, -115.5], [8.5, -112.5], [7.8, -110], [5, -111.5], [1.8, -109.5], [-2, -111], [-4.6, -107.5]], pal.hair);
  poly(c, [[0, -115.5], [5, -114.8], [7.5, -112.5]], pal.hairLight);
  // side sweep
  poly(c, [[-6, -117], [-9, -113], [-8, -105], [-6, -104], [-4, -110]], pal.hairDark);
}

function drawTorso(c, pal, lean) {
  c.save();
  c.translate(0, 0);
  c.rotate(lean);
  // waist / midriff
  poly(c, [[-8, -78], [-7, -62], [-5, -53], [5, -53], [8, -62], [8, -80]], OUTLINE);
  poly(c, [[-6.5, -77], [-5.8, -63], [-4, -55.5], [4, -55.5], [6.5, -63], [6.5, -79]], pal.skin);
  // abs shading
  rect(c, -2, -69, 4, 1, 'rgba(91,43,42,.25)');
  rect(c, -1, -64, 2, 1, 'rgba(91,43,42,.3)');
  rect(c, -5, -60, 2, 5, pal.skinDark);
  // sports bra
  poly(c, [[-9, -93], [-8, -81], [-4, -78], [4, -78], [10, -81], [11, -87], [9.5, -92], [5, -97], [-5, -97]], OUTLINE);
  poly(c, [[-7.5, -91], [-6.7, -82], [-3.5, -80], [3.5, -80], [8.4, -82], [9.4, -87], [8.3, -91], [4, -94.5], [-4, -94.5]], pal.outfit);
  rect(c, -6, -90, 11, 1, pal.outfitLight);
  rect(c, -6, -88, 4, 1, 'rgba(255,255,255,.22)');
  rect(c, 5, -88, 3, 1, 'rgba(255,255,255,.16)');
  rect(c, -6, -82, 12, 1, pal.outfitDark);
  rect(c, 6, -86, 1, 5, pal.outfitDark);
  // neckline + straps
  rect(c, 1, -96, 2, 10, pal.trim);
  poly(c, [[-7, -93], [-10, -97], [-8, -99], [-4, -95]], pal.outfitDark);
  poly(c, [[7, -92], [10, -96], [8.6, -98], [5.5, -95]], pal.outfitLight);
  // side trim
  rect(c, 6, -92, 1, 10, pal.trim);
  // high-waist shorts
  poly(c, [[-9, -60], [-8, -46], [-3, -42], [5, -42], [9, -47], [8, -61]], OUTLINE);
  poly(c, [[-7.5, -59], [-6.5, -47.5], [-2.5, -44.5], [4, -44.5], [7.3, -48], [6.7, -59.5]], pal.outfit);
  rect(c, -7, -59, 13, 2, pal.trim);
  rect(c, -7, -56, 2, 9, pal.outfitDark);
  rect(c, 5, -56, 2, 8, pal.outfitLight);
  rect(c, 1, -53, 2, 5, pal.outfitDark);
  // hip/belt star
  drawStar(c, -1, -57, 1.4, pal.trim, 4);
  c.restore();
}

function armPose(f) {
  // local coords, facing right. Returns [elbow, glove, backElbow, backGlove]
  const base = {
    elbow: [12, -79], glove: [18, -92],
    backElbow: [-6, -77], backGlove: [2, -88],
  };
  if (f.ko) {
    return {
      elbow: [8, -74], glove: [14, -86], backElbow: [-8, -76], backGlove: [-12, -90],
    };
  }
  if (f.victory) {
    return {
      elbow: [10, -100], glove: [8, -121], backElbow: [-8, -99], backGlove: [-10, -119],
    };
  }
  if (f.blocking) {
    return {
      elbow: [10, -86], glove: [13, -103], backElbow: [1, -86], backGlove: [7, -102],
    };
  }
  if (f.action) {
    const a = f.action;
    const p = clamp(a.t / a.hitAt, 0, 1);
    const ext = a.t < a.hitAt ? easeOut(p) : 1 - easeOut((a.t - a.hitAt) / Math.max(0.05, a.dur - a.hitAt));
    if (a.type === 'jab') {
      return {
        elbow: [12 + 10 * ext, -80], glove: [18 + 27 * ext, -88 + 1 * ext],
        backElbow: [-6, -77], backGlove: [2, -88],
      };
    }
    if (a.type === 'hook') {
      return {
        elbow: [12 + 10 * ext, -79 - 2 * ext], glove: [18 + 23 * ext, -92 + 9 * ext],
        backElbow: [-7, -76], backGlove: [0, -88],
      };
    }
    if (a.type === 'upper') {
      return {
        elbow: [12 + 9 * ext, -73 + 4 * ext], glove: [18 + 17 * ext, -91 - 11 * ext],
        backElbow: [-6, -76], backGlove: [2, -88],
      };
    }
    if (a.type === 'super') {
      const wob = Math.sin(a.t * 52) * 5;
      return {
        elbow: [12 + 11 * ext, -80 + wob * ext], glove: [18 + 27 * ext, -88 + wob * ext],
        backElbow: [-5 + 14 * ext, -77 + wob * ext], backGlove: [0 + 27 * ext, -88 + wob * ext],
      };
    }
  }
  return base;
}

function drawArm(c, f, pal, elbow, glove, back) {
  const sx = back ? -2 : 3;
  const sy = -89;
  limb(c, sx, sy, elbow[0], elbow[1], back ? 4.5 : 5, back ? pal.skinDark : pal.skin, back ? pal.skinDeep : pal.skinLight);
  drawGlove(c, glove[0], glove[1], back ? 0.85 : 1, pal, back ? 0.8 : 1);
}

export function drawFighter(c, f, t, opts = {}) {
  const pal = f.cfg;
  const walking = f.walking && !f.blocking && !f.action && !f.ko;
  const bob = f.ko ? 0 : Math.sin(t * (walking ? 9 : 2.6) + (f.x * 0.13)) * (walking ? 1.4 : 0.7);
  const crouch = f.blocking ? 2.5 : 0;
  const hurtLean = f.hitstun > 0 ? -0.08 : 0;
  const lean = hurtLean + (f.action && f.action.type === 'hook' ? Math.sin(clamp(f.action.t / f.action.dur, 0, 1) * Math.PI) * 0.08 : 0);
  const koT = f.ko ? clamp(f.koT / 0.85, 0, 1) : 0;
  const scale = opts.scale || 1;

  // shadow
  if (!f.ko) {
    c.globalAlpha = 0.38;
    c.fillStyle = '#0a020d';
    c.beginPath();
    c.ellipse(f.x, FLOOR + 3, 27 * scale, 6 * scale, 0, 0, Math.PI * 2);
    c.fill();
    c.globalAlpha = 1;
  }

  c.save();
  c.translate(Math.round(f.x), FLOOR + Math.round(bob + crouch));
  c.scale(f.facing * scale, scale);
  if (f.ko) {
    c.translate(0, -2);
    c.rotate(-1.32 * easeOut(koT));
    c.translate(-4, 0);
  } else {
    c.rotate(lean);
  }

  const pose = armPose(f);
  const phase = f.walkPhase || 0;

  // back leg
  const stride = walking ? Math.sin(phase) * 4.5 : 0;
  leg(c, -4, -54, -9 - stride * 0.55, -30, -10 - stride, -7, pal, true);
  // back arm
  drawArm(c, f, pal, pose.backElbow, pose.backGlove, true);

  drawHairBack(c, pal, t, f);

  // torso and shorts
  drawTorso(c, pal, f.hitstun > 0 ? -0.03 : 0);

  // front leg
  leg(c, 2, -54, 8 + stride * 0.5, -29, 10 + stride, -7, pal, false);

  // tiny outfit details that read at 1x
  if (pal.id === 'roxy') {
    const gx = lerp(2, 8 + stride * 0.5, 0.58);
    const gy = lerp(-54, -29, 0.58);
    line(c, gx - 3.5, gy, gx + 3.5, gy - 1, 1.4, '#281027');
    rect(c, gx + 1, gy - 2, 2, 2, pal.trim);
  } else if (pal.id === 'velvet') {
    const gx = lerp(2, 8 + stride * 0.5, 0.5);
    const gy = lerp(-54, -29, 0.5);
    line(c, gx - 4, gy - 5, gx + 5, gy + 1, 0.5, 'rgba(35,12,42,.65)');
    line(c, gx - 3, gy + 1, gx + 4, gy - 6, 0.5, 'rgba(35,12,42,.55)');
  }

  // head
  drawHead(c, pal, t, f.hitstun > 0, f.ko);
  drawHairFront(c, pal, t);

  // front arm / glove (large silhouette)
  drawArm(c, f, pal, pose.elbow, pose.glove, false);

  // glove shine and wrist tape
  rect(c, 9, -94, 5, 2, pal.trim);
  rect(c, 8, -96, 3, 1, 'rgba(255,255,255,.4)');

  // super aura
  if (f.action && f.action.type === 'super') {
    c.globalAlpha = 0.6;
    for (let i = 0; i < 8; i++) {
      const a = t * 8 + i * Math.PI / 4;
      const rr = 18 + Math.sin(t * 12 + i) * 4;
      rect(c, Math.cos(a) * rr, -72 + Math.sin(a) * rr * 1.15, 2, 2, i % 2 ? '#ffe27a' : '#fff');
    }
    c.globalAlpha = 1;
  }
  c.restore();

  // status FX (world coordinates, not mirrored)
  if (f.blocking) {
    c.globalAlpha = 0.32;
    c.strokeStyle = f.cfg.trim;
    c.lineWidth = 1;
    c.beginPath();
    c.arc(f.x + f.facing * 8, FLOOR - 93, 26 + Math.sin(t * 10) * 1.5, -1.1, 1.1);
    c.stroke();
    c.globalAlpha = 1;
  }
}

export function drawPortrait(c, x, y, w, h, pal, mirror, t, damage = 0) {
  c.save();
  c.beginPath();
  c.rect(x, y, w, h);
  c.clip();
  rect(c, x, y, w, h, '#100719');
  const g = c.createLinearGradient(x, y, x, y + h);
  g.addColorStop(0, mirror ? '#231044' : '#42112e');
  g.addColorStop(1, '#0d0513');
  c.fillStyle = g;
  c.fillRect(x, y, w, h);
  c.translate(x + w / 2, y + h + 12);
  c.scale((mirror ? -1 : 1) * 0.92, 0.92);
  // shoulders
  poly(c, [[-14, -7], [-10, -16], [10, -16], [18, -6], [18, 4], [-16, 4]], pal.outfitDark);
  poly(c, [[-8, -6], [-5, -13], [7, -13], [11, -5]], pal.skin);
  // neck + head
  rect(c, -3, -23, 7, 9, pal.skinDark);
  poly(c, [[-9, -35], [-5, -41], [5, -42], [11, -37], [13, -30], [10, -25], [4, -23], [-4, -25], [-9, -31]], OUTLINE);
  poly(c, [[-8, -34], [-4, -39], [5, -40], [9.5, -36], [11, -30], [8, -26], [4, -24.5], [-3, -26], [-7.5, -31]], pal.skin);
  // hair silhouette
  poly(c, [[-11, -31], [-12, -41], [-6, -47], [5, -48], [12, -42], [14, -34], [10, -39], [6, -41], [1, -38], [-5, -40], [-9, -36]], pal.hairDark);
  poly(c, [[-9, -33], [-10, -42], [-4, -46], [5, -46], [10, -41], [11, -36], [8, -40], [4, -42], [0, -40], [-4, -37], [-7, -34]], pal.hair);
  rect(c, -4, -43, 7, 1, pal.hairLight);
  // face details
  if (mirror) {
    rect(c, -6, -33, 4, 2, pal.eye);
    rect(c, -5, -33, 1, 1, '#fff');
    rect(c, -7, -36, 4, 1, pal.hairDark);
    rect(c, -8, -29, 3, 1, pal.lip);
  } else {
    rect(c, 1, -33, 4, 2, pal.eye);
    rect(c, 2, -33, 1, 1, '#fff');
    rect(c, 2, -36, 4, 1, pal.hairDark);
    rect(c, 5, -29, 3, 1, pal.lip);
  }
  // portrait grime / damage
  if (damage > 0.28) {
    rect(c, 7, -30, 3, 1, 'rgba(205,52,75,.55)');
    rect(c, 5, -28, 1, 3, 'rgba(205,52,75,.45)');
  }
  if (damage > 0.6) {
    rect(c, -4, -39, 3, 1, 'rgba(205,52,75,.55)');
    rect(c, 9, -20, 1, 3, 'rgba(255,120,130,.4)');
  }
  c.restore();
  // frame
  c.strokeStyle = pal.outfit;
  c.lineWidth = 1;
  c.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
  rect(c, x + 2, y + 2, w - 4, 1, 'rgba(255,255,255,.16)');
}

export function drawSuperAura(c, f, t) {
  if (f.super < 100) return;
  c.save();
  c.globalAlpha = 0.28 + Math.sin(t * 8) * 0.08;
  glow(c, f.x, FLOOR - 55, 38, f.cfg.outfitLight, 0.8);
  c.restore();
}

export function drawTitleLogo(c, t) {
  const flicker = Math.sin(t * 27) > 0.96 ? 0.62 : 1;
  c.save();
  c.globalAlpha = flicker;
  c.save();
  c.globalCompositeOperation = 'lighter';
  drawText(c, 'BELLES', 240, 60, 10, 'rgba(255,37,128,.14)', { align: 'center', tracking: 1, outline: 'rgba(255,37,128,.1)', outlineSize: 16 });
  c.restore();
  c.save();
  c.translate(0, Math.sin(t * 1.7));
  drawText(c, 'RING', 240, 20, 5, '#ffd166', {
    align: 'center', tracking: 2, outline: '#2a071a', outlineSize: 2, shadow: '#7f143f', shadowY: 3,
  });
  drawText(c, 'BELLES', 240, 54, 10, '#ff4b93', {
    align: 'center', tracking: 1, outline: '#24061a', outlineSize: 2, shadow: '#7e0c42', shadowY: 4,
  });
  // highlight bars in the lettering
  c.globalAlpha = 0.7;
  for (const [x, y, w] of [[96, 62, 34], [144, 62, 16], [286, 62, 55], [352, 62, 22]]) {
    rect(c, x, y, w, 2, '#ffd0e1');
  }
  c.globalAlpha = flicker;
  drawText(c, 'PIXEL PRIZE FIGHT', 240, 119, 2, '#f8e4d0', {
    align: 'center', tracking: 2, shadow: '#5c0f39', shadowY: 2,
  });
  c.restore();
  c.restore();
  // side flourishes
  for (const side of [-1, 1]) {
    const x = 240 + side * 178;
    for (let i = 0; i < 5; i++) {
      const a = 0.3 + (i % 2) * 0.28;
      rect(c, x + side * i * 4, 48 + i * 8, 2, 2, `rgba(255,209,102,${a})`);
    }
    drawStar(c, x, 42, 4, '#ffd166');
  }
}

export function drawConfetti(c, pieces, t) {
  for (const p of pieces) {
    c.save();
    c.translate(p.x + Math.sin(t * 1.5 + p.phase) * 4, p.y);
    c.rotate(p.rot + t * p.spin);
    rect(c, 0, 0, p.w, p.h, p.color);
    c.restore();
  }
}

export function drawCup(c, x, y, t) {
  const bob = Math.sin(t * 2.5) * 2;
  y += bob;
  c.save();
  c.translate(x, y);
  // handles
  c.strokeStyle = '#b67914'; c.lineWidth = 3;
  c.beginPath(); c.arc(-13, 0, 9, Math.PI * 0.5, Math.PI * 1.5); c.stroke();
  c.beginPath(); c.arc(13, 0, 9, Math.PI * 1.5, Math.PI * 0.5); c.stroke();
  // cup
  poly(c, [[-15, -12], [15, -12], [11, 10], [6, 18], [-6, 18], [-11, 10]], '#2b0c19');
  poly(c, [[-13, -10], [13, -10], [10, 8], [5, 16], [-5, 16], [-10, 8]], '#ffd166');
  poly(c, [[-13, -10], [13, -10], [12, -4], [-12, -4]], '#fff0a8');
  rect(c, -3, 16, 6, 5, '#a8680e');
  rect(c, -9, 21, 18, 4, '#ffd166');
  rect(c, -7, 25, 14, 2, '#8a4c07');
  drawStar(c, 0, 2, 5, '#fff4c8');
  c.restore();
}

export function drawMiniGlove(c, x, y, pal) {
  drawGlove(c, x, y, 0.55, pal, 1);
}

export function drawVignetteText(c, text, x, y, scale, fill, outline = '#220819') {
  drawText(c, text, x, y, scale, fill, {
    align: 'center', outline, outlineSize: Math.max(1, Math.round(scale / 3)), shadow: '#4c061f', shadowY: scale,
  });
}
