/* RING BELLES — shared constants, pixel typeface and tiny drawing helpers. */

export const W = 480;
export const H = 300;
export const FLOOR = 253;

export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const rand = (a, b) => a + Math.random() * (b - a);
export const pick = (arr) => arr[(Math.random() * arr.length) | 0];
export const easeOut = (t) => 1 - Math.pow(1 - clamp(t, 0, 1), 3);
export const easeIn = (t) => Math.pow(clamp(t, 0, 1), 2.2);
export const pulse = (t, speed = 1) => (Math.sin(t * speed) + 1) * 0.5;

export function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* 5x7 pixel typeface. Every line is one row, every column is one pixel. */
export const FONT = {
  A: ['01110','10001','10001','11111','10001','10001','10001'],
  B: ['11110','10001','10001','11110','10001','10001','11110'],
  C: ['01111','10000','10000','10000','10000','10000','01111'],
  D: ['11110','10001','10001','10001','10001','10001','11110'],
  E: ['11111','10000','10000','11110','10000','10000','11111'],
  F: ['11111','10000','10000','11110','10000','10000','10000'],
  G: ['01111','10000','10000','10111','10001','10001','01111'],
  H: ['10001','10001','10001','11111','10001','10001','10001'],
  I: ['11111','00100','00100','00100','00100','00100','11111'],
  J: ['00111','00010','00010','00010','10010','10010','01100'],
  K: ['10001','10010','10100','11000','10100','10010','10001'],
  L: ['10000','10000','10000','10000','10000','10000','11111'],
  M: ['10001','11011','10101','10101','10001','10001','10001'],
  N: ['10001','11001','10101','10011','10001','10001','10001'],
  O: ['01110','10001','10001','10001','10001','10001','01110'],
  P: ['11110','10001','10001','11110','10000','10000','10000'],
  Q: ['01110','10001','10001','10001','10101','10010','01101'],
  R: ['11110','10001','10001','11110','10010','10001','10001'],
  S: ['01111','10000','10000','01110','00001','00001','11110'],
  T: ['11111','00100','00100','00100','00100','00100','00100'],
  U: ['10001','10001','10001','10001','10001','10001','01110'],
  V: ['10001','10001','10001','10001','10001','01010','00100'],
  W: ['10001','10001','10001','10101','10101','11011','10001'],
  X: ['10001','10001','01010','00100','01010','10001','10001'],
  Y: ['10001','10001','01010','00100','00100','00100','00100'],
  Z: ['11111','00001','00010','00100','01000','10000','11111'],
  '0': ['01110','10001','10011','10101','11001','10001','01110'],
  '1': ['00100','01100','00100','00100','00100','00100','01110'],
  '2': ['01110','10001','00001','00010','00100','01000','11111'],
  '3': ['11110','00001','00001','01110','00001','00001','11110'],
  '4': ['00010','00110','01010','10010','11111','00010','00010'],
  '5': ['11111','10000','10000','11110','00001','00001','11110'],
  '6': ['01110','10000','10000','11110','10001','10001','01110'],
  '7': ['11111','00001','00010','00100','01000','01000','01000'],
  '8': ['01110','10001','10001','01110','10001','10001','01110'],
  '9': ['01110','10001','10001','01111','00001','00001','01110'],
  ' ': ['00000','00000','00000','00000','00000','00000','00000'],
  '!': ['00100','00100','00100','00100','00100','00000','00100'],
  '?': ['01110','10001','00001','00010','00100','00000','00100'],
  ':': ['00000','00100','00000','00000','00100','00000','00000'],
  '.': ['00000','00000','00000','00000','00000','00000','00100'],
  ',': ['00000','00000','00000','00000','00100','00100','01000'],
  '-': ['00000','00000','00000','11111','00000','00000','00000'],
  '+': ['00000','00100','00100','11111','00100','00100','00000'],
  '/': ['00001','00010','00010','00100','01000','01000','10000'],
  "'": ['00100','00100','00000','00000','00000','00000','00000'],
  '"': ['01010','01010','00000','00000','00000','00000','00000'],
  '%': ['11001','11010','00100','01000','10110','00110','00000'],
  '<': ['00010','00100','01000','10000','01000','00100','00010'],
  '>': ['01000','00100','00010','00001','00010','00100','01000'],
  '=': ['00000','11111','00000','11111','00000','00000','00000'],
  '*': ['00000','10101','01110','11111','01110','10101','00000'],
  '◆': ['00100','01110','11111','11111','11111','01110','00100'],
  '★': ['00100','00100','11111','01110','01010','10001','00000'],
  '×': ['00000','10001','01010','00100','01010','10001','00000'],
};

export function textWidth(str, s = 1, tracking = 1) {
  return str.length ? (str.length * (5 + tracking) - tracking) * s : 0;
}

export function drawText(c, str, x, y, s = 1, color = '#fff', opts = {}) {
  str = String(str).toUpperCase();
  const tracking = opts.tracking ?? 1;
  const w = textWidth(str, s, tracking);
  if (opts.align === 'center') x -= Math.floor(w / 2);
  else if (opts.align === 'right') x -= w;
  x = Math.round(x); y = Math.round(y);
  if (opts.alpha != null) c.globalAlpha = opts.alpha;
  const draw = (ox, oy, col) => {
    c.fillStyle = col;
    let cx = x + ox;
    for (const ch of str) {
      const glyph = FONT[ch] || FONT['?'];
      for (let ry = 0; ry < 7; ry++) {
        const row = glyph[ry];
        for (let rx = 0; rx < 5; rx++) {
          if (row[rx] === '1') c.fillRect(cx + rx * s, y + oy + ry * s, s, s);
        }
      }
      cx += (5 + tracking) * s;
    }
  };
  if (opts.outline) {
    const o = opts.outlineSize ?? s;
    for (let oy = -1; oy <= 1; oy++) for (let ox = -1; ox <= 1; ox++) {
      if (ox || oy) draw(ox * o, oy * o, opts.outline);
    }
  }
  if (opts.shadow) draw(0, opts.shadowY ?? s, opts.shadow);
  draw(0, 0, color);
  c.globalAlpha = 1;
  return w;
}

export function drawStar(c, x, y, r, color, points = 5, inner = 0.43) {
  c.fillStyle = color;
  c.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const a = -Math.PI / 2 + i * Math.PI / points;
    const rr = i % 2 ? r * inner : r;
    const px = x + Math.cos(a) * rr;
    const py = y + Math.sin(a) * rr;
    if (i === 0) c.moveTo(px, py); else c.lineTo(px, py);
  }
  c.closePath();
  c.fill();
}

export function drawHeart(c, x, y, s, color) {
  c.fillStyle = color;
  const p = [
    [1,0],[2,0],[4,0],[5,0],
    [0,1],[1,1],[2,1],[3,1],[4,1],[5,1],[6,1],
    [0,2],[1,2],[2,2],[3,2],[4,2],[5,2],[6,2],
    [1,3],[2,3],[3,3],[4,3],[5,3],
    [1,4],[2,4],[3,4],[4,4],[5,4],
    [2,5],[3,5],[4,5],
    [3,6],
  ];
  for (const [px, py] of p) c.fillRect(x + px * s, y + py * s, s, s);
}

export function rect(c, x, y, w, h, color) {
  c.fillStyle = color;
  c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

export function poly(c, pts, color) {
  c.fillStyle = color;
  c.beginPath();
  c.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]);
  c.closePath();
  c.fill();
}

export function line(c, x1, y1, x2, y2, width, color) {
  c.strokeStyle = color;
  c.lineWidth = width;
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(x1, y1);
  c.lineTo(x2, y2);
  c.stroke();
}

export function glow(c, x, y, r, color, alpha = 0.3) {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  c.globalAlpha = alpha;
  c.fillStyle = g;
  c.fillRect(x - r, y - r, r * 2, r * 2);
  c.globalAlpha = 1;
}

/* ------------------------------------------------------------------ */
/* Palettes                                                           */
/* ------------------------------------------------------------------ */

export const PLAYER_BASE = {
  id: 'roxy',
  name: 'ROXY',
  full: 'ROXY RIOT',
  title: 'THE PINK COMET',
  skin: '#d78a61', skinLight: '#f2b58b', skinDark: '#965641', skinDeep: '#64372f',
  hair: '#ff6b53', hairDark: '#a72f42', hairLight: '#ffb35e',
  outfit: '#ff3d85', outfitDark: '#941442', outfitLight: '#ff9abd',
  trim: '#ffe37d', glove: '#ff4f94', gloveDark: '#a91e56', gloveLight: '#ffa8c8',
  boot: '#fff2df', bootDark: '#b9a7be', sole: '#2c1a35',
  eye: '#2a102c', lip: '#c72c65', style: 'ponytail', power: 1,
};

export const ROSTER = [
  {
    id: 'mimi', name: 'MIMI', full: 'MIMI MAYHEM', title: 'THE BLUE BOMB',
    skin: '#91583f', skinLight: '#bf805c', skinDark: '#5e332c', skinDeep: '#3a2024',
    hair: '#38d9ff', hairDark: '#17669e', hairLight: '#a8f7ff',
    outfit: '#14c9df', outfitDark: '#08647f', outfitLight: '#8df6ff',
    trim: '#ffe16a', glove: '#32dbe8', gloveDark: '#0d7c98', gloveLight: '#b6fcff',
    boot: '#eefaff', bootDark: '#8daebd', sole: '#22283d',
    eye: '#1f3040', lip: '#b8396c', style: 'buns', power: 0.88,
    speed: 60, aggression: 0.60, guard: 0.25, damage: 0.80,
  },
  {
    id: 'velvet', name: 'VELVET', full: 'VELVET VEX', title: 'THE NIGHT QUEEN',
    skin: '#efb189', skinLight: '#ffd1ae', skinDark: '#ad6d5c', skinDeep: '#74403c',
    hair: '#a66bff', hairDark: '#4e279a', hairLight: '#ddb9ff',
    outfit: '#8b4cff', outfitDark: '#3f1b87', outfitLight: '#cbb0ff',
    trim: '#ff7ac7', glove: '#a56bff', gloveDark: '#5e2daf', gloveLight: '#d9bcff',
    boot: '#2d1744', bootDark: '#170b26', sole: '#f9c7ff',
    eye: '#29113c', lip: '#e04d91', style: 'long', power: 1.05,
    speed: 63, aggression: 0.72, guard: 0.34, damage: 0.94,
  },
  {
    id: 'bianca', name: 'BIANCA', full: 'BIANCA BLITZ', title: 'THE GOLDEN GLOVE',
    skin: '#b9754e', skinLight: '#e3a477', skinDark: '#7e4638', skinDeep: '#4c2a2c',
    hair: '#f6e7cb', hairDark: '#b29b78', hairLight: '#fffdf0',
    outfit: '#ffb52e', outfitDark: '#a75b08', outfitLight: '#ffe497',
    trim: '#fff3d0', glove: '#ffc83d', gloveDark: '#a96608', gloveLight: '#fff1a8',
    boot: '#f4dfb6', bootDark: '#a78652', sole: '#3d261d',
    eye: '#3c2116', lip: '#c73d52', style: 'slick', power: 1.18,
    speed: 57, aggression: 0.84, guard: 0.4, damage: 1.08,
  },
];
