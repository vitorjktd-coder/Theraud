import {
  W, H, FLOOR, clamp, lerp, rand, pick, pulse, drawText, drawStar, drawHeart,
  rect, line, glow, PLAYER_BASE, ROSTER,
} from './core.js';
import {
  drawArenaBack, drawArenaFront, drawFighter, drawSuperAura,
  drawTitleLogo, drawConfetti,
} from './art.js';
import {
  drawHUD, drawBanner, drawTitleUI, drawResults, drawPaused,
} from './hud.js';
import { Effects } from './effects.js';
import { SFX } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d', { alpha: false });
ctx.imageSmoothingEnabled = false;
const actionBtn = document.getElementById('actionBtn');
const buttonHint = document.getElementById('buttonHint');
const overlay = document.getElementById('overlay');
const touch = document.getElementById('touch');

const ATTACKS = {
  jab:   { dur: 0.26, hitAt: 0.10, range: 60, damage: 7,  stamina: 6,  stun: 0.16, kb: 6,  gain: 8,  heavy: false },
  hook:  { dur: 0.42, hitAt: 0.19, range: 63, damage: 13, stamina: 15, stun: 0.30, kb: 13, gain: 12, heavy: true },
  upper: { dur: 0.56, hitAt: 0.27, range: 56, damage: 18, stamina: 24, stun: 0.43, kb: 11, gain: 16, heavy: true },
  super: { dur: 1.08, hitAt: 0.52, range: 68, damage: 34, stamina: 0,  stun: 0.9,  kb: 34, gain: 0,  heavy: true },
};

const keys = {};
const effects = new Effects();
const sfx = new SFX();

function makeFighter(cfg, x, facing, isAI = false) {
  return {
    cfg, x, y: FLOOR, facing, isAI,
    hp: 100, displayHp: 100, stamina: 100, super: 0,
    action: null, hitstun: 0, blocking: false, blockFlash: 0,
    moveDir: 0, walking: false, walkPhase: 0,
    ko: false, koT: 0, victory: false,
    think: 0.12, aiMove: 0, aiMoveTimer: 0, blockTimer: 0,
  };
}

const game = {
  mode: 'title',
  t: 0,
  paused: false,
  player: makeFighter(PLAYER_BASE, 153, 1),
  enemy: makeFighter(ROSTER[0], 327, -1, true),
  opponentIndex: 0,
  playerWins: 0,
  round: 1,
  roundTime: 60,
  scores: [0, 0],
  fightState: 'fight',
  introTimer: 0,
  koTimer: 0,
  koFlash: 0,
  roundEndTimer: 0,
  combo: 0,
  comboTimer: 0,
  shake: 0,
  banner: null,
  nextName: '',
  titleFx: 0,
  flashTint: 0,
};

/* ------------------------------------------------------------------ */
/* UI/button plumbing                                                  */
/* ------------------------------------------------------------------ */
function setButton(label, hint = 'PRESS ENTER') {
  actionBtn.textContent = label;
  buttonHint.textContent = hint;
  overlay.classList.remove('hidden');
}
function hideButton() {
  overlay.classList.add('hidden');
}
function setTouchVisible(v) {
  const compact = window.matchMedia('(max-width: 900px), (pointer: coarse)').matches;
  touch.classList.toggle('visible', Boolean(v && compact));
}
window.addEventListener('resize', () => {
  setTouchVisible(game.mode === 'fight' && !game.paused);
});

function showOverlayForMode() {
  if (game.mode === 'advance') {
    setButton('NEXT FIGHT');
    setTouchVisible(false);
  } else if (game.mode === 'defeat') {
    setButton('RETRY');
    setTouchVisible(false);
  } else if (game.mode === 'champion') {
    setButton('PLAY AGAIN');
    setTouchVisible(false);
  } else if (game.mode === 'title') {
    setButton('START');
    setTouchVisible(false);
  } else {
    hideButton();
    setTouchVisible(game.mode === 'fight' && !game.paused);
  }
}

function titleSetup() {
  game.mode = 'title';
  game.player = makeFighter(PLAYER_BASE, 153, 1, false);
  game.enemy = makeFighter(ROSTER[0], 327, -1, true);
  game.scores = [0, 0];
  game.round = 1;
  game.roundTime = 60;
  game.introTimer = 0;
  game.koTimer = 0;
  game.koFlash = 0;
  game.combo = 0;
  game.comboTimer = 0;
  game.banner = null;
  game.playerWins = 0;
  effects.clear();
  showOverlayForMode();
}

function beginTournament() {
  sfx.init();
  game.opponentIndex = 0;
  game.playerWins = 0;
  startMatch();
}

function startMatch() {
  const cfg = ROSTER[game.opponentIndex];
  game.player = makeFighter(PLAYER_BASE, 196, 1, false);
  game.enemy = makeFighter(cfg, 284, -1, true);
  game.mode = 'fight';
  game.paused = false;
  game.round = 1;
  game.scores = [0, 0];
  game.roundTime = 60;
  game.fightState = 'fight';
  game.introTimer = 0.46;
  game.koTimer = 0;
  game.koFlash = 0;
  game.combo = 0;
  game.comboTimer = 0;
  game.shake = 0;
  game.nextName = '';
  effects.clear();
  hideButton();
  setTouchVisible(true);
  cueBanner('ROUND 1', '', 0.72, '#fff3dc', 4, 94);
  sfx.bell();
}

function cueBanner(text, sub, time, color = '#fff3dc', scale = 4, y = 112) {
  game.banner = { text, sub, timer: time, max: time, color, scale, y, subTop: false };
}

function resetRound(sudden = false) {
  const p = game.player, e = game.enemy;
  p.hp = 100; p.displayHp = 100; p.stamina = 100;
  e.hp = 100; e.displayHp = 100; e.stamina = 100;
  p.x = 196; e.x = 284;
  p.facing = 1; e.facing = -1;
  p.action = null; e.action = null;
  p.hitstun = 0; e.hitstun = 0;
  p.blocking = false; e.blocking = false;
  p.ko = false; e.ko = false;
  p.koT = 0; e.koT = 0;
  p.victory = false; e.victory = false;
  p.think = 0.12; e.think = 0.12;
  e.aiMove = 0; e.aiMoveTimer = 0; e.blockTimer = 0;
  game.roundTime = 60;
  game.fightState = 'fight';
  game.introTimer = 0.46;
  game.koTimer = 0; game.koFlash = 0; game.roundEndTimer = 0;
  game.combo = 0; game.comboTimer = 0;
  cueBanner(sudden ? 'SUDDEN DEATH' : `ROUND ${game.round}`, '', 0.7, sudden ? '#ffd166' : '#fff3dc', sudden ? 3 : 4, 94);
  sfx.bell();
}

/* ------------------------------------------------------------------ */
/* Input                                                               */
/* ------------------------------------------------------------------ */
function canAct(f) {
  return game.mode === 'fight' && game.fightState === 'fight' && !game.paused &&
    game.introTimer <= 0 && !f.ko && !f.action && f.hitstun <= 0;
}

function tryAttack(f, type) {
  if (!canAct(f)) return false;
  const a = ATTACKS[type];
  if (!a) return false;
  if (type === 'super' && f.super < 100) return false;
  if (f.stamina < a.stamina) return false;
  if (type === 'super') {
    f.super = 0;
    sfx.special();
    effects.flashScreen('#ffd166', 0.16);
    effects.hearts(f.x, FLOOR - 105, f.cfg.outfitLight);
  } else {
    f.stamina -= a.stamina;
    sfx.whoosh(a.heavy);
  }
  f.action = { type, t: 0, dur: a.dur, hitAt: a.hitAt, didHit: false };
  f.moveDir = 0;
  f.blocking = false;
  return true;
}

window.addEventListener('keydown', (ev) => {
  if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(ev.code)) ev.preventDefault();
  const wasDown = keys[ev.code];
  keys[ev.code] = true;
  if (ev.repeat || wasDown) return;
  sfx.init();
  if (ev.code === 'KeyP' && game.mode === 'fight') {
    togglePause();
    return;
  }
  if (game.paused) return;
  if (ev.code === 'Enter' && !overlay.classList.contains('hidden')) {
    actionBtn.click();
    return;
  }
  if (game.mode !== 'fight') return;
  if (ev.code === 'KeyJ') tryAttack(game.player, 'jab');
  else if (ev.code === 'KeyK') tryAttack(game.player, 'hook');
  else if (ev.code === 'KeyL') tryAttack(game.player, 'upper');
  else if (ev.code === 'Space') tryAttack(game.player, 'super');
});

window.addEventListener('keyup', (ev) => { keys[ev.code] = false; });

window.addEventListener('blur', () => {
  for (const k in keys) keys[k] = false;
});

function togglePause() {
  if (game.mode !== 'fight') return;
  game.paused = !game.paused;
  setTouchVisible(!game.paused);
  if (game.paused) hideButton(); else hideButton();
}

actionBtn.addEventListener('click', () => {
  sfx.init();
  sfx.click();
  if (game.mode === 'title') {
    beginTournament();
  } else if (game.mode === 'advance') {
    game.opponentIndex++;
    startMatch();
  } else if (game.mode === 'defeat') {
    startMatch();
  } else if (game.mode === 'champion') {
    beginTournament();
  }
});

/* touch controls */
for (const btn of touch.querySelectorAll('[data-key]')) {
  const code = btn.dataset.key;
  const press = (ev) => {
    ev.preventDefault();
    sfx.init();
    keys[code] = true;
    btn.classList.add('active');
    if (code === 'KeyJ') tryAttack(game.player, 'jab');
    else if (code === 'KeyK') tryAttack(game.player, 'hook');
    else if (code === 'KeyL') tryAttack(game.player, 'upper');
    else if (code === 'Space') tryAttack(game.player, 'super');
  };
  const release = (ev) => {
    ev.preventDefault();
    keys[code] = false;
    btn.classList.remove('active');
  };
  btn.addEventListener('pointerdown', press);
  btn.addEventListener('pointerup', release);
  btn.addEventListener('pointercancel', release);
  btn.addEventListener('pointerleave', release);
}

/* ------------------------------------------------------------------ */
/* Fight simulation                                                    */
/* ------------------------------------------------------------------ */
function activateAttack(f, target) {
  const a = f.action;
  const spec = ATTACKS[a.type];
  a.didHit = true;
  const dx = target.x - f.x;
  const inFront = dx * f.facing > -8;
  const inRange = Math.abs(dx) <= spec.range + (target.action ? 0 : 2);
  if (!inFront || !inRange || target.ko) return;

  const attackPower = f.isAI ? f.cfg.damage : 1;
  let dmg = spec.damage * attackPower * rand(0.92, 1.08);
  const targetGuarding = target.blocking && !target.action && target.hitstun <= 0 && target.stamina > 0;
  const contactX = target.x + target.facing * 9;
  const contactY = a.type === 'upper' ? FLOOR - 102 : FLOOR - (a.type === 'hook' ? 88 : 92);

  if (targetGuarding) {
    dmg *= 0.16;
    target.hp -= dmg;
    target.stamina = Math.max(0, target.stamina - spec.damage * 0.8);
    target.x += f.facing * 2.5;
    target.blockFlash = 0.16;
    target.hitstun = Math.max(target.hitstun, 0.05);
    effects.blockBurst(contactX - f.facing * 2, contactY, '#bafcff');
    effects.shake = 0;
    game.shake = Math.max(game.shake, 2);
    effects.hitStop = 0.025;
    sfx.block();
    if (a.type === 'super') {
      target.stamina = 0;
      target.hp -= 5 * attackPower;
      game.shake = 7;
      effects.flashScreen('#c8ffff', 0.22);
      effects.pop('GUARD BREAK', target.x, contactY - 20, '#8fffff', 1);
    }
  } else {
    target.hp -= dmg;
    target.action = null;
    target.blocking = false;
    target.hitstun = spec.stun;
    target.x += f.facing * spec.kb;
    target.koT = 0;
    f.super = clamp(f.super + spec.gain, 0, 100);
    target.super = clamp(target.super + 4, 0, 100);
    if (f === game.player) {
      game.combo = game.comboTimer > 0 ? game.combo + 1 : 1;
      game.comboTimer = 0.85;
    } else {
      game.combo = 0;
      game.comboTimer = 0;
    }
    const contactY2 = contactY + rand(-5, 4);
    effects.burst(contactX, contactY2, a.type === 'super' ? '#ffd166' : f.cfg.outfitLight, a.type === 'super' ? 28 : (a.heavy ? 15 : 9), a.heavy ? 1.25 : 0.9);
    if (a.heavy) {
      for (let i = 0; i < 6; i++) effects.sweat(target.x + rand(-8, 8), FLOOR - 98 + rand(-8, 8));
    }
    game.shake = Math.max(game.shake, a.type === 'super' ? 11 : (a.heavy ? 6 : 3));
    effects.hitStop = a.type === 'super' ? 0.08 : (a.heavy ? 0.045 : 0.025);
    effects.flashScreen(a.type === 'super' ? '#fff3dc' : f.cfg.outfitLight, a.type === 'super' ? 0.5 : (a.heavy ? 0.14 : 0.06));
    sfx.punch(a.heavy ? 1.1 : 0.7);
    if (a.type === 'super') {
      sfx.superHit();
      effects.pop('KAPOW!', contactX, contactY2 - 58, '#ffd166', 4);
      game.flashTint = 0.35;
    } else if (a.type === 'hook') {
      effects.pop(pick(['WHAM!', 'THWACK!', 'BOOM!']), contactX, contactY2 - 45, f.cfg.outfitLight, 2);
    } else if (a.type === 'upper') {
      effects.pop(pick(['POW!', 'BAM!', 'KRAK!']), contactX, contactY2 - 50, '#ffd166', 3);
    }
    if (target.hp <= 0) {
      target.hp = 0;
      knockOut(target, f);
    }
  }
  if (target.hp <= 0 && !target.ko) {
    target.hp = 0;
    knockOut(target, f);
  }
}

function knockOut(loser, winner) {
  if (game.fightState === 'ko') return;
  loser.hp = 0;
  loser.ko = true;
  loser.koT = 0;
  loser.action = null;
  loser.hitstun = 0;
  loser.blocking = false;
  game.fightState = 'ko';
  game.koFlash = 2.6;
  game.koTimer = 2.7;
  game.koWinner = winner;
  game.koLoser = loser;
  game.banner = null;
  game.shake = 14;
  effects.hitStop = 0.1;
  effects.flashScreen('#fff3dc', 0.55);
  effects.pop('K.O.', loser.x, FLOOR - 112, '#ffd166', 4);
  sfx.ko();
}

function finishMatch(playerWon) {
  sfx.cheer(1.4);
  game.fightState = 'done';
  game.koFlash = 0;
  game.banner = null;
  if (playerWon) {
    game.playerWins++;
    game.player.victory = true;
    game.enemy.victory = false;
    game.player.x = 104;
    if (game.opponentIndex >= ROSTER.length - 1) {
      game.mode = 'champion';
      game.enemy.x = 376;
      effects.addConfetti(110);
    } else {
      game.mode = 'advance';
      game.nextName = ROSTER[game.opponentIndex + 1].full;
      effects.addConfetti(70);
    }
  } else {
    game.mode = 'defeat';
    game.enemy.victory = true;
    game.player.victory = false;
    game.enemy.x = 104;
  }
  game.paused = false;
  setTouchVisible(false);
  showOverlayForMode();
}

function finishRoundByTime() {
  if (game.fightState !== 'fight') return;
  let winner = null;
  if (game.player.hp > game.enemy.hp + 0.5) winner = 'p';
  else if (game.enemy.hp > game.player.hp + 0.5) winner = 'e';
  if (winner === 'p') game.scores[0]++;
  else if (winner === 'e') game.scores[1]++;
  game.player.action = null;
  game.enemy.action = null;
  game.player.blocking = false;
  game.enemy.blocking = false;
  game.fightState = 'roundbreak';
  game.roundEndTimer = 2.5;
  sfx.bell();
  if (winner === 'p') {
    cueBanner('TIME!', `${game.player.cfg.name} TAKES THE ROUND`, 2.2, '#ffd166', 4, 104);
  } else if (winner === 'e') {
    cueBanner('TIME!', `${game.enemy.cfg.name} TAKES THE ROUND`, 2.2, '#ff8ca8', 4, 104);
  } else {
    cueBanner('TIME!', 'DEAD EVEN', 2.2, '#fff3dc', 4, 104);
  }
}

function resolveRoundBreak() {
  const [pw, ew] = game.scores;
  const matchOver = pw >= 2 || ew >= 2 || game.round >= 3;
  if (matchOver) {
    if (pw === ew) {
      game.round++;
      game.fightState = 'fight';
      game.roundEndTimer = 0;
      resetRound(true);
      return;
    }
    finishMatch(pw > ew);
    return;
  }
  game.round++;
  resetRound();
}

function updateFighter(f, target, dt) {
  f.hitstun = Math.max(0, f.hitstun - dt);
  f.blockFlash = Math.max(0, f.blockFlash - dt);
  f.displayHp = lerp(f.displayHp, f.hp, Math.min(1, dt * 4.2));

  if (f.ko) {
    f.koT += dt;
    f.action = null;
    f.blocking = false;
    f.walking = false;
    return;
  }

  if (f.victory) {
    f.action = null;
    f.blocking = false;
    f.walking = false;
    f.stamina = Math.min(100, f.stamina + dt * 20);
    return;
  }

  if (f.action) {
    f.action.t += dt;
    if (!f.action.didHit && f.action.t >= f.action.hitAt) activateAttack(f, target);
    if (f.action.t >= f.action.dur) f.action = null;
    f.walking = false;
    f.moveDir = 0;
    return;
  }

  const wantsGuard = !f.isAI
    ? (keys['KeyS'] || keys['ArrowDown'])
    : f.blockTimer > 0;
  f.blocking = !!wantsGuard && f.hitstun <= 0 && f.stamina > 0;

  if (f.blocking) {
    f.stamina = Math.max(0, f.stamina - dt * 5.5);
    f.walking = false;
    f.moveDir = 0;
  } else if (f.hitstun <= 0) {
    let dir = 0;
    if (!f.isAI) {
      if (keys['KeyA'] || keys['ArrowLeft']) dir -= 1;
      if (keys['KeyD'] || keys['ArrowRight']) dir += 1;
    } else {
      dir = f.aiMoveTimer > 0 ? f.aiMove : 0;
      if (f.aiMoveTimer > 0) f.aiMoveTimer -= dt;
    }
    if (dir) {
      const speed = f.isAI ? f.cfg.speed : 84;
      f.x += dir * speed * dt;
      f.walkPhase += dt * 9.5;
      f.walking = true;
    } else {
      f.walking = false;
    }
  }

  if (!f.blocking && f.stamina < 100) f.stamina = Math.min(100, f.stamina + dt * 21);
  f.x = clamp(f.x, 74, 406);
}

function updateAI(e, p, dt) {
  if (e.ko || e.hitstun > 0 || e.action) return;
  e.think -= dt;
  if (e.blockTimer > 0) e.blockTimer = Math.max(0, e.blockTimer - dt);
  if (e.think > 0) return;
  e.think = rand(0.12, 0.28) / (0.8 + e.cfg.aggression * 0.55);
  const dx = p.x - e.x;
  const dist = Math.abs(dx);
  const toward = Math.sign(dx) || 1;
  const diff = game.opponentIndex;
  const guardChance = e.cfg.guard + diff * 0.045;

  if (p.action && dist < 78 && p.action.t < 0.17 && Math.random() < guardChance) {
    e.blockTimer = rand(0.22, 0.42);
    e.aiMove = 0;
    e.aiMoveTimer = 0;
    return;
  }

  if (dist > 76) {
    e.aiMove = toward;
    e.aiMoveTimer = rand(0.12, 0.3);
    if (dist < 105 && Math.random() < 0.18 + e.cfg.aggression * 0.12) {
      tryAttack(e, 'jab');
    }
    return;
  }
  if (dist < 31) {
    e.aiMove = -toward;
    e.aiMoveTimer = 0.2;
    return;
  }

  const attackUrge = e.cfg.aggression + diff * 0.035;
  const r = Math.random();
  if (r < attackUrge) {
    if (dist < 52) {
      tryAttack(e, Math.random() < 0.42 ? 'jab' : Math.random() < 0.55 ? 'upper' : 'hook');
    } else {
      tryAttack(e, Math.random() < 0.68 ? 'jab' : 'hook');
    }
  } else if (r < attackUrge + 0.2) {
    e.blockTimer = rand(0.18, 0.38);
    e.aiMove = 0;
    e.aiMoveTimer = 0;
  } else {
    e.aiMove = Math.random() < 0.55 ? -toward : toward;
    e.aiMoveTimer = rand(0.12, 0.27);
  }
}

function separate(p, e) {
  const gap = p.x - e.x;
  const min = 46;
  if (Math.abs(gap) < min) {
    const push = (min - Math.abs(gap)) / 2;
    const sign = gap >= 0 ? 1 : -1;
    p.x += sign * push;
    e.x -= sign * push;
  }
  p.x = clamp(p.x, 74, 406);
  e.x = clamp(e.x, 74, 406);
}

function updateFight(dt) {
  if (game.paused) return;
  if (game.banner) {
    game.banner.timer -= dt;
    if (game.banner.timer <= 0) game.banner = null;
  }
  if (game.koFlash > 0) game.koFlash = Math.max(0, game.koFlash - dt);
  if (game.comboTimer > 0) {
    game.comboTimer -= dt;
    if (game.comboTimer <= 0) game.combo = 0;
  }
  game.shake = Math.max(0, game.shake - dt * 28);

  if (effects.hitStop > 0) {
    effects.update(dt);
    return;
  }

  if (game.fightState === 'ko') {
    game.koTimer -= dt;
    updateFighter(game.player, game.enemy, dt);
    updateFighter(game.enemy, game.player, dt);
    effects.update(dt);
    if (game.koTimer <= 0) {
      game.koTimer = 0;
      finishMatch(game.koWinner === game.player);
    }
    return;
  }

  if (game.fightState === 'roundbreak') {
    game.roundEndTimer -= dt;
    updateFighter(game.player, game.enemy, dt);
    updateFighter(game.enemy, game.player, dt);
    effects.update(dt);
    if (game.roundEndTimer <= 0) resolveRoundBreak();
    return;
  }

  if (game.introTimer > 0) {
    game.introTimer -= dt;
    if (game.introTimer <= 0) {
      game.introTimer = 0;
      cueBanner('FIGHT!', '', 0.62, '#ffd166', 5, 100);
    }
    effects.update(dt);
    return;
  }

  game.roundTime -= dt;
  if (game.roundTime <= 0) {
    game.roundTime = 0;
    finishRoundByTime();
    effects.update(dt);
    return;
  }

  updateAI(game.enemy, game.player, dt);
  updateFighter(game.player, game.enemy, dt);
  updateFighter(game.enemy, game.player, dt);
  separate(game.player, game.enemy);

  const dx = game.enemy.x - game.player.x;
  if (Math.abs(dx) > 5) {
    game.player.facing = dx > 0 ? 1 : -1;
    game.enemy.facing = dx > 0 ? -1 : 1;
  }

  if (game.player.hp <= 0 && !game.player.ko) knockOut(game.player, game.enemy);
  else if (game.enemy.hp <= 0 && !game.enemy.ko) knockOut(game.enemy, game.player);

  effects.update(dt);
}

/* ------------------------------------------------------------------ */
/* Mode updates / draw                                                 */
/* ------------------------------------------------------------------ */
function updateIdleScene(dt) {
  game.player.displayHp = lerp(game.player.displayHp, game.player.hp, Math.min(1, dt * 4));
  game.enemy.displayHp = lerp(game.enemy.displayHp, game.enemy.hp, Math.min(1, dt * 4));
  if (game.player.ko) game.player.koT += dt;
  if (game.enemy.ko) game.enemy.koT += dt;
  if (game.banner) {
    game.banner.timer -= dt;
    if (game.banner.timer <= 0) game.banner = null;
  }
  effects.update(dt);
}

function update(dt) {
  game.flashTint = Math.max(0, game.flashTint - dt * 2.2);
  if (game.mode === 'title') {
    game.titleFx -= dt;
    if (game.titleFx <= 0) {
      game.titleFx = rand(0.8, 1.8);
      effects.hearts(rand(120, 360), rand(150, 200), pick(['#ff9abd', '#ffd166', '#8ff7ff']));
    }
    updateIdleScene(dt);
  } else if (game.mode === 'fight') {
    updateFight(dt);
  } else {
    updateIdleScene(dt);
  }
}

function drawWorld() {
  const sx = game.shake > 0 ? Math.round(rand(-game.shake, game.shake)) : 0;
  const sy = game.shake > 0 ? Math.round(rand(-game.shake, game.shake) * 0.8) : 0;
  ctx.save();
  ctx.translate(sx, sy);
  drawArenaBack(ctx, game.t, game.mode === 'title' ? 0 : 1);

  const p = game.player, e = game.enemy;
  if (game.mode === 'title') {
    drawSuperAura(ctx, e, game.t);
    drawSuperAura(ctx, p, game.t);
    drawFighter(ctx, e, game.t);
    drawFighter(ctx, p, game.t);
  } else {
    drawSuperAura(ctx, e, game.t);
    drawSuperAura(ctx, p, game.t);
    if (p.x < e.x) {
      drawFighter(ctx, e, game.t);
      drawFighter(ctx, p, game.t);
    } else {
      drawFighter(ctx, p, game.t);
      drawFighter(ctx, e, game.t);
    }
  }

  effects.draw(ctx);
  drawArenaFront(ctx, game.t);
  ctx.restore();
}

function draw() {
  ctx.clearRect(0, 0, W, H);
  drawWorld();

  if (game.mode === 'title') {
    drawTitleUI(ctx, game);
  } else {
    drawHUD(ctx, game);
    drawBanner(ctx, game);
    drawResults(ctx, game);
    // Let the winner stand in front of the results card instead of being
    // hidden behind it.
    if (game.mode === 'champion' || game.mode === 'advance') {
      drawFighter(ctx, game.player, game.t);
    } else if (game.mode === 'defeat') {
      drawFighter(ctx, game.enemy, game.t);
    }
    if (game.mode === 'advance' || game.mode === 'champion') {
      drawConfetti(ctx, effects.confetti, game.t);
    }
    if (game.paused) drawPaused(ctx);
  }
  effects.drawFlash(ctx);
  if (game.flashTint > 0) {
    ctx.globalAlpha = game.flashTint * 0.25;
    ctx.fillStyle = '#ffd166';
    ctx.fillRect(0, 0, W, H);
    ctx.globalAlpha = 1;
  }
}

/* ------------------------------------------------------------------ */
/* Boot                                                               */
/* ------------------------------------------------------------------ */
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.034, Math.max(0, (now - last) / 1000));
  last = now;
  game.t += dt;
  update(dt);
  draw();
  requestAnimationFrame(frame);
}

titleSetup();
requestAnimationFrame(frame);

/* Keep the hidden button from being focus-trapped after a fight starts. */
window.__ringBelles = game;
document.addEventListener('visibilitychange', () => {
  if (document.hidden && game.mode === 'fight' && !game.paused) togglePause();
});
