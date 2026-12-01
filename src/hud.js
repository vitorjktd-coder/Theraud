import {
  W, H, clamp, lerp, pulse, drawText, drawStar, drawHeart, rect, line, glow,
} from './core.js';
import { drawPortrait, drawCup, drawTitleLogo } from './art.js';

function healthBar(c, game, f, x, y, w, h, mirror) {
  const hp = clamp(f.hp, 0, 100);
  const shown = clamp(f.displayHp, 0, 100);
  const low = hp < 28 && pulse(game.t, 12) > 0.5;
  rect(c, x - 1, y - 1, w + 2, h + 2, '#1b081d');
  rect(c, x, y, w, h, '#3b102e');
  if (mirror) {
    const dw = Math.round(w * shown / 100);
    rect(c, x + w - dw, y, dw, h, '#8f1c4f');
    const fw = Math.round(w * hp / 100);
    rect(c, x + w - fw, y, fw, h, low ? '#fff3dc' : f.cfg.outfit);
    rect(c, x + w - fw, y, fw, 1, low ? '#fff' : f.cfg.outfitLight);
    rect(c, x + w - fw, y + h - 1, fw, 1, f.cfg.outfitDark);
  } else {
    const dw = Math.round(w * shown / 100);
    rect(c, x, y, dw, h, '#8f1c4f');
    const fw = Math.round(w * hp / 100);
    rect(c, x, y, fw, h, low ? '#fff3dc' : f.cfg.outfit);
    rect(c, x, y, fw, 1, low ? '#fff' : f.cfg.outfitLight);
    rect(c, x, y + h - 1, fw, 1, f.cfg.outfitDark);
  }
  for (let i = 1; i < 10; i++) rect(c, x + Math.round(w * i / 10), y, 1, h, 'rgba(16,3,18,.35)');
  if (f.hitstun > 0) {
    c.globalAlpha = 0.22;
    rect(c, x, y, w, h, '#fff');
    c.globalAlpha = 1;
  }
}

function drawPips(c, scores, x, y, mirror) {
  for (let i = 0; i < 2; i++) {
    const px = mirror ? x - i * 9 : x + i * 9;
    c.fillStyle = i < scores ? '#ffd166' : 'rgba(255,243,220,.16)';
    c.beginPath();
    c.moveTo(px, y - 3); c.lineTo(px + 3, y); c.lineTo(px, y + 3); c.lineTo(px - 3, y);
    c.closePath(); c.fill();
  }
}

export function drawHUD(c, game) {
  const p = game.player, e = game.enemy;
  const t = game.t;

  rect(c, 0, 0, W, 58, 'rgba(7,2,13,.88)');
  rect(c, 0, 57, W, 1, 'rgba(255,92,158,.48)');
  rect(c, 0, 58, W, 1, 'rgba(0,0,0,.65)');
  const hg = c.createLinearGradient(0, 0, 0, 58);
  hg.addColorStop(0, 'rgba(42,8,45,.85)');
  hg.addColorStop(1, 'rgba(9,2,16,.55)');
  c.fillStyle = hg; c.fillRect(0, 0, W, 57);

  drawPortrait(c, 8, 10, 34, 34, p.cfg, false, t, 1 - p.hp / 100);
  drawPortrait(c, W - 42, 10, 34, 34, e.cfg, true, t, 1 - e.hp / 100);

  // player side
  drawText(c, p.cfg.full, 48, 6, 1, '#fff3dc', { shadow: '#000', shadowY: 1 });
  drawText(c, 'P1', 198, 6, 1, 'rgba(255,173,207,.55)', { align: 'right' });
  healthBar(c, game, p, 48, 16, 148, 9, false);
  rect(c, 48, 29, 120, 3, '#1d0c26');
  const st = Math.round(120 * clamp(p.stamina / 100, 0, 1));
  rect(c, 48, 29, st, 3, p.stamina < 20 && pulse(t, 16) > 0.4 ? '#ff6e8a' : '#43e1db');
  rect(c, 48, 29, st, 1, 'rgba(255,255,255,.45)');
  drawText(c, 'SP', 171, 28, 1, 'rgba(255,243,220,.45)');
  rect(c, 48, 35, 120, 5, '#1c0b24');
  const su = Math.round(120 * clamp(p.super / 100, 0, 1));
  const ready = p.super >= 100;
  rect(c, 48, 35, su, 5, ready ? (pulse(t, 10) > 0.5 ? '#fff3dc' : '#ffd166') : '#ffb13d');
  if (ready) {
    rect(c, 48, 35, 120, 1, '#fff');
    glow(c, 108, 38, 45, 'rgba(255,209,102,.24)', 0.8);
  }
  drawText(c, 'STAR', 171, 35, 1, ready ? '#ffd166' : 'rgba(255,243,220,.4)');
  drawPips(c, game.scores[0], 52, 47, false);

  // opponent side
  drawText(c, e.cfg.full, 432, 6, 1, '#fff3dc', { align: 'right', shadow: '#000', shadowY: 1 });
  drawText(c, 'CPU', 284, 6, 1, 'rgba(174,236,255,.5)');
  healthBar(c, game, e, 284, 16, 148, 9, true);
  rect(c, 312, 29, 120, 3, '#1d0c26');
  const est = Math.round(120 * clamp(e.stamina / 100, 0, 1));
  rect(c, 432 - est, 29, est, 3, '#ff7b6b');
  rect(c, 432 - est, 29, est, 1, 'rgba(255,255,255,.35)');
  drawText(c, 'SP', 303, 28, 1, 'rgba(255,243,220,.45)', { align: 'right' });
  drawPips(c, game.scores[1], 428, 47, true);

  // center timer panel
  rect(c, 204, 3, 72, 52, '#0b0413');
  rect(c, 204, 3, 72, 1, '#ff438b');
  rect(c, 204, 54, 72, 1, '#7c1e55');
  rect(c, 205, 4, 70, 50, '#170a20');
  drawText(c, `ROUND ${game.round}`, 240, 7, 1, '#ff9cc0', { align: 'center' });
  const secs = Math.max(0, Math.ceil(game.roundTime));
  const danger = secs <= 10 && pulse(t, 9) > 0.45;
  drawText(c, String(secs).padStart(2, '0'), 240, 17, 3, danger ? '#ff5c6d' : '#fff3dc', {
    align: 'center', shadow: '#6b103c', shadowY: 2,
  });
  const finalMode = game.mode === 'advance' || game.mode === 'defeat' || game.mode === 'champion';
  drawText(c, finalMode ? 'FINAL' : (game.fightState === 'ko' ? 'K.O.' : 'FIGHT'), 240, 43, 1,
    finalMode ? '#ffd166' : (game.fightState === 'ko' ? '#ffd166' : 'rgba(255,243,220,.5)'), { align: 'center' });

  // combo feedback
  if (game.combo > 1 && game.comboTimer > 0) {
    const a = clamp(game.comboTimer * 2.5, 0, 1);
    c.globalAlpha = a;
    drawText(c, `${game.combo} HIT COMBO`, 60, 70, 2, '#ffd166', {
      align: 'center', outline: '#310616', outlineSize: 1, shadow: '#7a1039', shadowY: 2,
    });
    c.globalAlpha = 1;
  }

  // super ready nudge
  if (p.super >= 100 && game.fightState === 'fight' && pulse(t, 5) > 0.4) {
    drawText(c, 'STAR POWER READY!', 240, 270, 1, '#ffd166', {
      align: 'center', outline: '#2a0718', outlineSize: 1,
    });
    drawStar(c, 240 - 67, 272, 3, '#ffd166');
    drawStar(c, 240 + 67, 272, 3, '#ffd166');
  }

  // controls strip
  const touchUI = window.matchMedia('(max-width: 900px), (pointer: coarse)').matches;
  rect(c, 0, 286, W, 14, 'rgba(5,1,10,.83)');
  rect(c, 0, 286, W, 1, 'rgba(255,96,160,.25)');
  const hint = touchUI
    ? 'TAP J K L TO PUNCH   S GUARD   * STAR SUPER'
    : 'A/D MOVE   J JAB   K HOOK   L UPPER   S GUARD   SPACE SUPER';
  drawText(c, hint, 240, 290, 1, 'rgba(255,243,220,.48)', {
    align: 'center', tracking: 0.8,
  });
}

export function drawBanner(c, game) {
  if (game.banner && game.banner.timer > 0) {
    const b = game.banner;
    const life = b.timer / b.max;
    const pop = 1 + Math.max(0, (life - 0.78)) * 1.2;
    c.save();
    c.globalAlpha = clamp(life * 4, 0, 1);
    c.translate(240, b.y || 105);
    c.scale(pop, pop);
    if (b.sub && b.subTop) {
      drawText(c, b.sub, 0, -20, 1, '#ffb1ce', { align: 'center', shadow: '#2a0518', shadowY: 1 });
    }
    drawText(c, b.text, 0, 0, b.scale || 4, b.color || '#fff3dc', {
      align: 'center', outline: '#250618', outlineSize: 2, shadow: '#7b0d41', shadowY: 3,
    });
    if (b.sub && !b.subTop) drawText(c, b.sub, 0, 28, 1, '#ffd166', { align: 'center', outline: '#2a0518', outlineSize: 1 });
    c.restore();
  }

  if (game.koFlash > 0) {
    const a = clamp(game.koFlash / 0.8, 0, 1);
    c.save();
    c.globalAlpha = Math.min(1, a * 2);
    drawText(c, 'K.O.', 240, 100, 9, '#ffd166', {
      align: 'center', outline: '#2b0417', outlineSize: 3, shadow: '#9c0c41', shadowY: 5,
    });
    drawText(c, 'SHE IS OUT!', 240, 172, 2, '#fff3dc', { align: 'center', outline: '#2b0417', outlineSize: 1 });
    c.restore();
  }
}

export function drawTitleUI(c, game) {
  drawTitleLogo(c, game.t);
  // VS medallion
  c.save();
  c.translate(240, 203);
  drawStar(c, 0, 0, 19, '#230518');
  drawStar(c, 0, 0, 16, '#ff3d85');
  drawStar(c, 0, 0, 11, '#fff3dc');
  drawText(c, 'VS', 0, -4, 2, '#36081c', { align: 'center' });
  c.restore();
  // The mobile START button sits over the lower ring, so those captions live
  // on the mobile card instead of being half-hidden behind it.
  if (window.matchMedia('(max-width: 700px)').matches) return;
  drawText(c, 'ROXY RIOT', 153, 262, 1, '#ffdce9', {
    align: 'center', outline: '#290517', outlineSize: 1,
  });
  drawText(c, 'MIMI MAYHEM', 327, 262, 1, '#d9fbff', {
    align: 'center', outline: '#041b21', outlineSize: 1,
  });
  drawText(c, '3 ROUNDS  /  3 RIVALS  /  ONE CROWN', 240, 277, 1, 'rgba(255,243,220,.62)', {
    align: 'center', shadow: '#000', shadowY: 1,
  });
}

export function drawResults(c, game) {
  const mode = game.mode;
  if (mode !== 'advance' && mode !== 'defeat' && mode !== 'champion') return;
  const t = game.t;
  rect(c, 0, 0, W, H, 'rgba(4,1,10,.5)');
  rect(c, 66, 60, 348, 150, 'rgba(10,3,18,.92)');
  rect(c, 66, 60, 348, 1, '#ff4b93');
  rect(c, 66, 209, 348, 1, '#42e8e0');
  rect(c, 69, 63, 342, 1, 'rgba(255,255,255,.1)');
  for (let i = 0; i < 8; i++) {
    const x = i < 4 ? 72 + i * 10 : W - 72 - (i - 4) * 10;
    rect(c, x, 67, 3, 3, i % 2 ? '#ffd166' : '#ff4b93');
  }

  if (mode === 'champion') {
    drawCup(c, 240, 105, t);
    drawText(c, 'CHAMPION!', 240, 128, 4, '#ffd166', {
      align: 'center', outline: '#2a0617', outlineSize: 2, shadow: '#8b0b3c', shadowY: 3,
    });
    drawText(c, 'ROXY RIOT OWNS THE NIGHT', 240, 162, 1, '#fff3dc', { align: 'center' });
    drawText(c, 'ALL THREE RIVALS KNOCKED OUT', 240, 174, 1, 'rgba(255,243,220,.55)', { align: 'center' });
  } else if (mode === 'advance') {
    drawText(c, 'VICTORY!', 240, 82, 5, '#fff3dc', {
      align: 'center', outline: '#2a0617', outlineSize: 2, shadow: '#8b0b3c', shadowY: 3,
    });
    drawText(c, `${game.enemy.cfg.full} IS DOWN`, 240, 122, 1, '#ffaccb', { align: 'center' });
    drawText(c, 'NEXT CHALLENGER', 240, 143, 1, 'rgba(255,243,220,.5)', { align: 'center' });
    drawText(c, game.nextName || '', 240, 154, 2, '#42e8e0', {
      align: 'center', outline: '#051b20', outlineSize: 1,
    });
    drawText(c, `${game.player.cfg.full}  //  ${game.playerWins} ${game.playerWins === 1 ? 'WIN' : 'WINS'}`, 240, 184, 1, 'rgba(255,243,220,.5)', { align: 'center' });
  } else {
    drawText(c, 'DEFEAT', 240, 82, 6, '#ff6d8e', {
      align: 'center', outline: '#2a0617', outlineSize: 2, shadow: '#610b28', shadowY: 3,
    });
    drawText(c, `${game.enemy.cfg.full} TAKES THE ROUND`, 240, 132, 1, '#ffd0dd', { align: 'center' });
    drawText(c, 'SHAKE IT OFF. GET BACK IN THERE.', 240, 154, 1, 'rgba(255,243,220,.55)', { align: 'center' });
    drawStar(c, 240, 182, 8, '#ffd166');
  }
  // corner gloves
  drawHeart(c, 92, 187, 2, 'rgba(255,79,148,.45)');
  drawHeart(c, 382, 187, 2, 'rgba(66,232,224,.36)');
}

export function drawPaused(c) {
  rect(c, 0, 0, W, H, 'rgba(3,1,9,.72)');
  drawText(c, 'PAUSED', 240, 113, 5, '#fff3dc', {
    align: 'center', outline: '#240618', outlineSize: 2, shadow: '#7b0d41', shadowY: 3,
  });
  drawText(c, 'PRESS P TO CONTINUE', 240, 166, 1, '#ff9cc0', { align: 'center' });
}
