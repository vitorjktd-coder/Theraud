import * as THREE from 'three';
import { Character } from './character.js';
import { STYLES, ENEMY_ATTACKS } from './moves.js';
import { makeGlowTexture } from './textures.js';

const WAVES = [
  { name: 'THE LOCALS', sub: '3 HOSTILES · UNARMED', count: 3, max: 3, weapons: 0 },
  { name: 'BLADE RUNNERS', sub: '5 HOSTILES · STEEL INBOUND', count: 5, max: 4, weapons: 0.45 },
  { name: 'THE ENFORCERS', sub: '7 HOSTILES · NO WITNESSES', count: 7, max: 5, weapons: 0.68 },
  { name: 'TENEMENT 9', sub: '10 HOSTILES · NO MERCY', count: 10, max: 6, weapons: 0.55 },
];

const ENEMY_NAMES = ['LOCAL', 'RUNNER', 'ENFORCER', 'WATCHER', 'BUTCHER'];
const RANKS = [
  { min: 20, rank: 'S', style: 'UNTOUCHABLE' },
  { min: 13, rank: 'A', style: 'RELENTLESS' },
  { min: 8, rank: 'B', style: 'BRUTAL' },
  { min: 4, rank: 'C', style: 'CLEAN' },
  { min: 0, rank: 'D', style: 'MESSY' },
];

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const damp = (a, b, lambda, dt) => a + (b - a) * (1 - Math.exp(-lambda * dt));
const dampAngle = (a, b, lambda, dt) => {
  let d = ((b - a + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (d < -Math.PI) d += Math.PI * 2;
  return a + d * (1 - Math.exp(-lambda * dt));
};
const lerpAngle = (a, b, t) => {
  let d = ((b - a + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (d < -Math.PI) d += Math.PI * 2;
  return a + d * t;
};
const fmt = (n) => String(Math.max(0, Math.round(n))).padStart(6, '0');

let glowRed = null;
function getGlowRed() {
  if (!glowRed) glowRed = makeGlowTexture('255,45,28');
  return glowRed;
}

class Enemy {
  constructor(game, opts) {
    this.game = game;
    this.scene = game.scene;
    this.variant = opts.variant;
    this.weapon = opts.weapon;
    this.wave = opts.wave;
    this.name = ENEMY_NAMES[opts.variant % ENEMY_NAMES.length];
    this.label = this.weapon === 'machete' ? 'MACHETE' : 'UNARMED';
    this.maxHealth = opts.health;
    this.health = opts.health;
    this.speed = opts.speed;
    this.damage = opts.damage;
    this.scale = opts.scale;
    this.state = 'chase';
    this.cooldown = 0.3 + Math.random() * 1.2;
    this.staggerTimer = 0;
    this.blockTimer = 0;
    this.blockHealth = 2;
    this.hasToken = false;
    this.dead = false;
    this.attackKind = this.weapon === 'machete' ? 'machete' : (Math.random() < 0.2 ? 'heavy' : 'hook');
    this.attackData = { ...(ENEMY_ATTACKS[this.attackKind] || ENEMY_ATTACKS.hook) };
    this.attackData.damage = this.damage;
    this.attackData.range = this.weapon === 'machete' ? 2.05 : 1.62;
    this.attackApplied = false;
    this.phase = Math.random() * 10;
    this.removeTimer = 0;
    this.hitFlash = 0;
    this.char = new Character({
      scene: this.scene, enemy: true, variant: opts.variant, weapon: this.weapon,
      scale: this.scale,
    });
    this.char.root.position.set(opts.x, 0, opts.z);
    this.char.setFacing(Math.PI);
    this.char.yaw = Math.PI;
    this.bar = this.makeBar();
    this.telegraph = new THREE.Sprite(new THREE.SpriteMaterial({
      map: getGlowRed(), color: 0xff3a22, transparent: true, opacity: 0,
      blending: THREE.AdditiveBlending, depthWrite: false,
    }));
    this.telegraph.scale.set(0.8, 0.8, 1);
    this.scene.add(this.telegraph);
  }

  makeBar() {
    const group = new THREE.Group();
    const bg = new THREE.Mesh(
      new THREE.PlaneGeometry(0.74, 0.062),
      new THREE.MeshBasicMaterial({ color: 0x050707, transparent: true, opacity: 0.7, depthTest: false, depthWrite: false }),
    );
    bg.renderOrder = 21;
    const fillMat = new THREE.MeshBasicMaterial({ color: 0xe44733, transparent: true, opacity: 0.95, depthTest: false, depthWrite: false });
    const fill = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.038), fillMat);
    fill.position.z = 0.001;
    fill.renderOrder = 22;
    group.add(bg, fill);
    group.visible = false;
    this.scene.add(group);
    return { group, fill, fillMat, bg };
  }

  releaseToken() {
    if (this.hasToken) {
      this.hasToken = false;
      this.game.attackTokens = Math.max(0, this.game.attackTokens - 1);
    }
  }

  stagger(duration = 0.35) {
    if (this.dead) return;
    this.releaseToken();
    this.state = 'stagger';
    this.staggerTimer = duration;
    this.char.clearAction();
    this.char.setBlocking(false);
  }

  die(dir = 1) {
    if (this.dead) return;
    this.dead = true;
    this.state = 'dead';
    this.releaseToken();
    this.char.die(dir);
    this.char.setBlocking(false);
    this.bar.group.visible = false;
    this.telegraph.material.opacity = 0;
    this.removeTimer = 4.2;
  }

  dispose() {
    this.char.dispose();
    this.scene.remove(this.bar.group);
    this.scene.remove(this.telegraph);
    this.bar.bg.geometry.dispose();
    this.bar.bg.material.dispose();
    this.bar.fill.geometry.dispose();
    this.bar.fillMat.dispose();
    this.telegraph.material.dispose();
  }
}

export class Game {
  constructor({ scene, camera, renderer, world, effects, audio }) {
    this.scene = scene;
    this.camera = camera;
    this.renderer = renderer;
    this.world = world;
    this.effects = effects;
    this.audio = audio;
    this.mode = 'menu';
    this.modeBeforePause = 'menu';
    this.selectedStyle = 'lin';
    this.elapsed = 0;
    this.gameTime = 0;
    this.timeScale = 1;
    this.hitstop = 0;
    this.paused = false;
    this.keys = new Set();
    this.stick = new THREE.Vector2();
    this.stickPointer = null;
    this.touch = matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints > 0 || innerWidth < 760;
    if (this.touch) document.getElementById('app').classList.add('touch');

    this.menuChars = {};
    this.playerChar = null;
    this.enemies = [];
    this.deadEnemies = [];
    this.attackTokens = 0;
    this.target = null;
    this.waveIndex = -1;
    this.wave = null;
    this.waveTotal = 0;
    this.waveSpawned = 0;
    this.waveRemaining = 0;
    this.waveKilled = 0;
    this.spawnTimer = 0;
    this.waveClearing = false;
    this.waveClearTimer = 0;
    this.finisher = null;
    this.finisherTarget = null;
    this.transition = 0;

    this.player = {
      health: 100, maxHealth: 100, focus: 0, focusActive: false, focusDrain: 0,
      score: 0, kills: 0, combo: 0, maxCombo: 0, comboTimer: 0, comboStep: 0,
      invuln: 0, dodgeTimer: 0, dodgeRemaining: 0, dodgeVec: new THREE.Vector2(),
      blockAge: 99, blocking: false, moveDistance: 0, attackBuffer: null, bufferTimer: 0,
      lungeRemaining: 0, lungeDir: new THREE.Vector2(), lungeTimer: 0, hitStop: 0,
      lastMove: null, damageBoost: 1,
    };

    this.camBase = new THREE.Vector3();
    this.camLook = new THREE.Vector3();
    this.menuLook = new THREE.Vector3();
    this.menuCamPos = new THREE.Vector3();
    this.cameraRoll = 0;
    this.cameraFov = 54;
    this.shake = new THREE.Vector3();
    this.startTime = 0;
    this.waveStartTime = 0;
    this.tutorialShown = false;
    this.targetRing = this.makeTargetRing();
    this.cacheUI();
    this.bindInput();
    this.createMenuCharacters();
    this.camera.position.set(0.8, 2.08, 9.1);
    this.camera.lookAt(0.2, 1.15, 4.4);
    this.setMenuLighting(true);
    this.showMenu();
  }

  cacheUI() {
    const $ = (id) => document.getElementById(id);
    this.ui = {
      app: $('app'), menu: $('menu'), hud: $('hud'), score: $('score'), waveNumber: $('wave-number'),
      enemyCount: $('enemy-count'), healthFill: $('health-fill'), healthGhost: $('health-ghost'),
      focusFill: $('focus-fill'), focusLabel: $('focus-label'), fighterName: $('fighter-name'),
      fighterStyle: $('fighter-style'), portrait: $('portrait'), targetTag: $('target-tag'),
      targetName: $('target-name'), targetWeapon: $('target-weapon'), comboPanel: $('combo-panel'),
      comboCount: $('combo-count'), comboRank: $('combo-rank'), comboStyle: $('combo-style'),
      moveCallout: $('move-callout'), moveStyle: $('move-style'), moveName: $('move-name'),
      finishPrompt: $('finish-prompt'), finishBtn: document.querySelector('.act-finish'),
      waveBanner: $('wave-banner'), wbKicker: $('wb-kicker'), wbTitle: $('wb-title'), wbSub: $('wb-sub'),
      tutorial: $('tutorial'), pause: $('pause'), end: $('end-screen'), endKicker: $('end-kicker'),
      endTitle: $('end-title'), endCopy: $('end-copy'), endScore: $('end-score'), endCombo: $('end-combo'),
      endTime: $('end-time'), endKills: $('end-kills'), playButton: $('play-button'),
      stickZone: $('stick-zone'), stickKnob: $('stick-knob'), focusUi: $('focus-ui'),
    };
    this.calloutTimer = 0;
    this.bannerTimer = 0;
    this.endShown = false;
    this.heartTimer = 0;
    this.lastHud = {};
  }

  bindInput() {
    const app = this.ui.app;
    addEventListener('keydown', (e) => {
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab'].includes(e.code)) e.preventDefault();
      if (e.repeat) return;
      this.audio.init();
      if (this.mode === 'menu') {
        if (e.code === 'Enter' || e.code === 'Space') { this.startGame(); return; }
        if (e.code === 'ArrowLeft' || e.code === 'KeyA') { this.selectStyle('lin'); return; }
        if (e.code === 'ArrowRight' || e.code === 'KeyD') { this.selectStyle('kai'); return; }
      }
      if (e.code === 'Escape') {
        if (this.mode === 'paused') this.resume();
        else if (this.mode === 'playing' || this.mode === 'finisher') this.pause();
        return;
      }
      if (this.mode === 'end') {
        if (e.code === 'KeyR') this.startGame();
        return;
      }
      if (this.mode !== 'playing') return;
      this.keys.add(e.code);
      if (e.code === 'KeyJ' || e.code === 'KeyZ') this.requestAttack('light');
      if (e.code === 'KeyK' || e.code === 'KeyX') this.requestAttack('heavy');
      if (e.code === 'Space') this.dodge();
      if (e.code === 'KeyQ') this.toggleFocus();
      if (e.code === 'KeyF') this.tryFinisher();
      if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') this.setBlocking(true);
      if (e.code === 'Tab') this.cycleTarget();
    });
    addEventListener('keyup', (e) => {
      this.keys.delete(e.code);
      if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') this.setBlocking(false);
    });
    addEventListener('blur', () => {
      this.keys.clear();
      this.setBlocking(false);
      this.stick.set(0, 0);
      if (this.mode === 'playing') this.pause();
    });
    this.renderer.domElement.addEventListener('pointerdown', (e) => {
      if (this.mode !== 'playing' || this.touch) return;
      if (e.button === 0) this.requestAttack('light');
      if (e.button === 2) this.requestAttack('heavy');
    });
    this.renderer.domElement.addEventListener('contextmenu', e => e.preventDefault());

    // touch joystick
    const zone = this.ui.stickZone;
    const knob = this.ui.stickKnob;
    const setStick = (e) => {
      const r = zone.getBoundingClientRect();
      const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
      let dx = (e.clientX - cx) / (r.width * 0.36);
      let dy = (e.clientY - cy) / (r.height * 0.36);
      const len = Math.hypot(dx, dy);
      if (len > 1) { dx /= len; dy /= len; }
      this.stick.set(dx, dy);
      knob.style.transform = `translate(${dx * 38}px, ${dy * 38}px)`;
    };
    zone.addEventListener('pointerdown', (e) => {
      e.preventDefault(); e.stopPropagation();
      this.stickPointer = e.pointerId;
      zone.setPointerCapture(e.pointerId);
      setStick(e);
      this.audio.init();
    });
    zone.addEventListener('pointermove', (e) => {
      if (this.stickPointer !== e.pointerId) return;
      e.preventDefault();
      setStick(e);
    });
    const releaseStick = (e) => {
      if (this.stickPointer !== e.pointerId) return;
      this.stickPointer = null;
      this.stick.set(0, 0);
      knob.style.transform = 'translate(0,0)';
    };
    zone.addEventListener('pointerup', releaseStick);
    zone.addEventListener('pointercancel', releaseStick);

    document.querySelectorAll('.act').forEach((btn) => {
      const action = btn.dataset.action;
      btn.addEventListener('pointerdown', (e) => {
        e.preventDefault(); e.stopPropagation();
        this.audio.init();
        if (action === 'light') this.requestAttack('light');
        if (action === 'heavy') this.requestAttack('heavy');
        if (action === 'dodge') this.dodge();
        if (action === 'focus') this.toggleFocus();
        if (action === 'finish') this.tryFinisher();
        if (action === 'block') { this.setBlocking(true); btn.classList.add('down'); }
      });
      btn.addEventListener('pointerup', (e) => {
        if (action === 'block') { this.setBlocking(false); btn.classList.remove('down'); }
      });
      btn.addEventListener('pointerleave', () => {
        if (action === 'block') { this.setBlocking(false); btn.classList.remove('down'); }
      });
    });

    this.ui.playButton.addEventListener('click', () => { this.audio.init(); this.audio.ui(); this.startGame(); });
    this.ui.pause.addEventListener('click', () => this.pause());
    document.getElementById('pause-button').addEventListener('click', () => this.pause());
    document.getElementById('resume-button').addEventListener('click', () => this.resume());
    document.getElementById('quit-button').addEventListener('click', () => this.returnToMenu());
    document.getElementById('retry-button').addEventListener('click', () => { this.ui.end.classList.remove('open'); this.startGame(); });
    document.getElementById('menu-button').addEventListener('click', () => { this.ui.end.classList.remove('open'); this.returnToMenu(); });
    const soundBtn = document.getElementById('sound-toggle');
    soundBtn.addEventListener('click', () => {
      this.audio.init();
      const on = this.audio.toggle();
      soundBtn.innerHTML = `SOUND <b>${on ? 'ON' : 'OFF'}</b>`;
      this.audio.ui();
    });
    document.querySelectorAll('.fighter-select').forEach((el) => {
      el.addEventListener('click', () => { this.audio.init(); this.audio.ui(); this.selectStyle(el.dataset.char); });
      el.addEventListener('keydown', (e) => {
        if (e.code === 'Enter' || e.code === 'Space') { e.preventDefault(); this.selectStyle(el.dataset.char); }
      });
    });
    addEventListener('resize', () => this.layoutMenu());
  }

  makeTargetRing() {
    const g = new THREE.Group();
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.42, 0.47, 28),
      new THREE.MeshBasicMaterial({ color: 0xff3b2a, transparent: true, opacity: 0.8, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false }),
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.02;
    g.add(ring);
    const inner = new THREE.Mesh(
      new THREE.RingGeometry(0.16, 0.18, 20),
      new THREE.MeshBasicMaterial({ color: 0xff8a63, transparent: true, opacity: 0.55, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false }),
    );
    inner.rotation.x = -Math.PI / 2;
    inner.position.y = 0.021;
    g.add(inner);
    g.visible = false;
    this.scene.add(g);
    return g;
  }

  createMenuCharacters() {
    this.disposeMenuCharacters();
    const wide = innerWidth > 760 && innerHeight > 500;
    this.menuGroupX = wide ? 0.78 : 0;
    const spacing = wide ? 0.56 : 0.58;
    const y = 0;
    for (const id of ['lin', 'kai']) {
      const char = new Character({ scene: this.scene, style: id, enemy: false, scale: 1, menu: true });
      const sign = id === 'lin' ? -1 : 1;
      char.root.position.set(this.menuGroupX + sign * spacing, y, id === this.selectedStyle ? 4.38 : 4.72);
      char.setFacing(Math.PI);
      char.yaw = Math.PI;
      char.facingYaw = Math.PI;
      char.moveSpeed = 0;
      this.menuChars[id] = char;
    }
    this.layoutMenu();
  }

  disposeMenuCharacters() {
    for (const c of Object.values(this.menuChars || {})) c.dispose();
    this.menuChars = {};
  }

  layoutMenu() {
    const wide = innerWidth > 760 && innerHeight > 500;
    this.menuGroupX = wide ? 0.78 : 0;
    const spacing = wide ? 0.56 : 0.58;
    for (const id of ['lin', 'kai']) {
      const c = this.menuChars[id];
      if (!c) continue;
      const sign = id === 'lin' ? -1 : 1;
      c.menuTargetX = this.menuGroupX + sign * spacing;
      c.menuTargetZ = id === this.selectedStyle ? 4.38 : 4.72;
    }
  }

  setMenuLighting(active) {
    this.world.setMenuLighting(active);
    if (active) {
      const s = STYLES[this.selectedStyle];
      this.world.menuRim.color.set(s.color);
    }
  }

  selectStyle(id) {
    if (!STYLES[id] || this.mode !== 'menu') return;
    this.selectedStyle = id;
    document.querySelectorAll('.fighter-select').forEach(el => {
      const active = el.dataset.char === id;
      el.classList.toggle('is-active', active);
      el.setAttribute('aria-checked', active ? 'true' : 'false');
    });
    this.setMenuLighting(true);
    this.layoutMenu();
  }

  showMenu() {
    this.mode = 'menu';
    this.ui.app.classList.add('is-menu');
    this.ui.app.classList.remove('is-playing', 'is-paused', 'cinematic', 'focus-mode', 'low-health');
    this.ui.menu.style.pointerEvents = '';
    this.ui.hud.style.opacity = '';
    this.ui.end.classList.remove('open');
    this.ui.pause.classList.remove('open');
    this.ui.finishPrompt.classList.remove('visible');
    this.ui.comboPanel.classList.remove('visible');
    this.ui.targetTag.classList.remove('visible');
    this.targetRing.visible = false;
    this.setMenuLighting(true);
    this.audio.musicBus && (this.audio.musicBus.gain.value = 0.55);
    this.clearEnemies();
    if (!this.menuChars.lin) this.createMenuCharacters();
    for (const c of Object.values(this.menuChars)) {
      c.root.visible = true;
      c.shadow.visible = true;
      c.alive = true;
      c.dead = false;
      c.action = null;
      c.setFacing(Math.PI);
      c.facingYaw = Math.PI;
      c.yaw = Math.PI;
    }
    this.layoutMenu();
    this.camera.position.set(0.8, 2.08, 9.1);
    this.camera.lookAt(0.2, 1.15, 4.4);
    this.camera.fov = this.baseFov();
    this.camera.updateProjectionMatrix();
    this.camBase.copy(this.camera.position);
    this.camLook.set(0.2, 1.15, 4.4);
    this.updateMenuHud();
  }

  baseFov() {
    const portrait = innerWidth / innerHeight < 0.85;
    return portrait ? 66 : 54;
  }

  updateMenuHud() {
    this.ui.waveNumber.textContent = '01';
    this.ui.enemyCount.textContent = '3 LEFT';
    this.ui.score.textContent = '000000';
    this.ui.healthFill.style.transform = 'scaleX(1)';
    this.ui.healthGhost.style.transform = 'scaleX(1)';
    this.ui.focusFill.style.transform = 'scaleX(0)';
    this.ui.comboPanel.classList.remove('visible');
    this.ui.moveCallout.classList.remove('visible');
    this.ui.tutorial.classList.remove('visible');
  }

  startGame() {
    this.audio.init();
    this.disposeMenuCharacters();
    this.clearEnemies();
    this.mode = 'playing';
    this.ui.app.classList.remove('is-menu');
    this.ui.app.classList.add('is-playing');
    this.ui.menu.style.pointerEvents = 'none';
    this.ui.end.classList.remove('open');
    this.ui.pause.classList.remove('open');
    this.ui.app.classList.remove('is-paused', 'cinematic', 'low-health', 'focus-mode');
    this.setMenuLighting(false);
    this.selectedStyle = this.selectedStyle || 'lin';
    const style = STYLES[this.selectedStyle];
    this.playerChar = new Character({ scene: this.scene, style: this.selectedStyle, enemy: false, scale: 1 });
    this.playerChar.root.position.set(0, 0, 6.3);
    this.playerChar.setFacing(0);
    this.playerChar.yaw = 0;
    this.playerChar.facingYaw = 0;
    this.playerChar.moveSpeed = 0;
    this.playerChar.alive = true;
    this.playerChar.dead = false;
    this.player = {
      health: style.maxHealth, maxHealth: style.maxHealth, focus: 0, focusActive: false, focusDrain: 0,
      score: 0, kills: 0, combo: 0, maxCombo: 0, comboTimer: 0, comboStep: 0,
      invuln: 0, dodgeTimer: 0, dodgeRemaining: 0, dodgeVec: new THREE.Vector2(),
      blockAge: 99, blocking: false, moveDistance: 0, attackBuffer: null, bufferTimer: 0,
      lungeRemaining: 0, lungeDir: new THREE.Vector2(), lungeTimer: 0, hitStop: 0,
      lastMove: null, damageBoost: 1,
    };
    this.enemies = [];
    this.deadEnemies = [];
    this.attackTokens = 0;
    this.target = null;
    this.waveIndex = -1;
    this.wave = null;
    this.waveClearing = false;
    this.waveClearTimer = 0;
    this.finisher = null;
    this.finisherTarget = null;
    this.hitstop = 0;
    this.timeScale = 1;
    this.gameTime = 0;
    this.startTime = performance.now();
    this.tutorialShown = false;
    this.endShown = false;
    this.ui.end.classList.remove('open', 'defeat');
    this.ui.endKicker.textContent = 'FLOOR CLEARED';
    this.ui.endTitle.innerHTML = 'THE CORRIDOR<br>IS CLEAR';
    this.ui.fighterName.textContent = style.name;
    this.ui.fighterStyle.textContent = style.style;
    this.ui.portrait.innerHTML = `<span>${style.glyph}</span>`;
    this.ui.portrait.style.borderBottomColor = style.color;
    this.ui.healthFill.style.background = `linear-gradient(90deg, #8c120c, ${style.color} 48%, #ff7259)`;
    this.ui.focusFill.style.background = `linear-gradient(90deg, #1f7774, ${style.focus}, #d8fffa)`;
    this.ui.focusLabel.textContent = 'FOCUS';
    this.ui.app.classList.remove('low-health');
    this.ui.app.classList.remove('focus-mode');
    this.ui.finishBtn.classList.remove('visible');
    this.ui.hud.style.opacity = '';
    this.ui.moveCallout.classList.remove('visible');
    this.ui.comboPanel.classList.remove('visible');
    this.ui.targetTag.classList.remove('visible');
    this.targetRing.visible = false;
    this.ui.tutorial.classList.remove('visible');
    this.camBase.copy(this.camera.position);
    this.camLook.set(0.2, 1.15, 4.4);
    this.transition = 1;
    this.cameraFov = this.baseFov();
    this.ui.enemyCount.textContent = '—';
    this.ui.waveNumber.textContent = '01';
    this.ui.score.textContent = '000000';
    this.updateHud();
    setTimeout(() => {
      if (this.mode === 'playing' && this.waveIndex === -1) this.startWave(0);
    }, 900);
  }

  returnToMenu() {
    this.mode = 'menu';
    this.ui.end.classList.remove('open');
    this.ui.pause.classList.remove('open');
    this.ui.app.classList.remove('is-playing', 'is-paused', 'cinematic', 'focus-mode', 'low-health');
    this.ui.app.classList.add('is-menu');
    this.ui.menu.style.pointerEvents = '';
    if (this.playerChar) {
      this.playerChar.dispose();
      this.playerChar = null;
    }
    this.clearEnemies();
    this.enemies = [];
    this.deadEnemies = [];
    this.attackTokens = 0;
    this.target = null;
    this.finisher = null;
    this.finisherTarget = null;
    this.hitstop = 0;
    this.timeScale = 1;
    this.ui.hud.style.opacity = '';
    this.ui.finishPrompt.classList.remove('visible');
    this.ui.finishBtn.classList.remove('visible');
    this.ui.comboPanel.classList.remove('visible');
    this.ui.moveCallout.classList.remove('visible');
    this.ui.targetTag.classList.remove('visible');
    this.ui.tutorial.classList.remove('visible');
    this.targetRing.visible = false;
    this.createMenuCharacters();
    this.setMenuLighting(true);
    this.cameraFov = this.baseFov();
    this.ui.end.classList.remove('defeat');
    this.updateMenuHud();
  }

  clearEnemies() {
    for (const e of this.enemies) e.dispose();
    for (const e of this.deadEnemies) e.dispose();
    this.enemies = [];
    this.deadEnemies = [];
    this.attackTokens = 0;
  }

  requestAttack(kind) {
    if (this.mode !== 'playing' || this.paused || !this.playerChar) return;
    const a = this.playerChar.action;
    if (a && a.type === 'attack') {
      if (a.t > a.duration * 0.28) {
        this.player.attackBuffer = kind;
        this.player.bufferTimer = 0.42;
      }
      return;
    }
    if (a) return;
    this.startAttack(kind);
  }

  startAttack(kind) {
    if (!this.playerChar || this.mode !== 'playing') return;
    const style = STYLES[this.selectedStyle];
    let move;
    if (kind === 'heavy') {
      move = style.moves.heavy;
      this.player.comboStep = 0;
    } else {
      const list = style.moves.light;
      move = list[this.player.comboStep % list.length];
      this.player.comboStep = (this.player.comboStep + 1) % list.length;
    }
    const target = this.target && !this.target.dead ? this.target : this.findTarget();
    if (target) {
      const dx = target.char.root.position.x - this.playerChar.root.position.x;
      const dz = target.char.root.position.z - this.playerChar.root.position.z;
      this.playerYaw = Math.atan2(-dx, -dz);
      this.playerChar.setFacing(this.playerYaw);
      this.playerChar.facingYaw = this.playerYaw;
      this.playerChar.yaw = this.playerYaw;
    }
    this.playerChar.playAction('attack', move);
    this.player.lastMove = move;
    this.player.attackBuffer = null;
    this.player.bufferTimer = 0;
    const forward = this.playerForward();
    this.player.lungeDir.set(forward.x, forward.z);
    this.player.lungeRemaining = move.lunge;
    this.player.lungeTimer = 0;
    this.showCallout(STYLES[this.selectedStyle].style, move.label);
    const c = move.camera;
    this.effects.addFov(c.fov * 0.2);
    this.effects.addTrauma(c.shake * 0.16);
    this.effects.addRoll(c.roll * 0.35);
    const p = this.playerChar.root.position.clone().add(new THREE.Vector3(forward.x * 0.8, 1.25, forward.z * 0.8));
    this.effects.speedPulse(p, false, this.selectedStyle === 'kai' ? 0xffd18b : 0xffb079);
    this.audio.whoosh(move.heavy);
    this.tryEnemyGuard(move);
  }

  tryEnemyGuard(move) {
    if (this.mode !== 'playing') return;
    const p = this.playerChar.root.position;
    const forward = this.playerForward();
    for (const e of this.enemies) {
      if (e.dead || e.state === 'attack' || e.state === 'stagger') continue;
      const dx = e.char.root.position.x - p.x, dz = e.char.root.position.z - p.z;
      const d = Math.hypot(dx, dz);
      if (d > 2.7) continue;
      const dot = (dx * forward.x + dz * forward.z) / Math.max(0.001, d);
      if (dot < 0.2) continue;
      const chance = move.heavy ? 0.1 : 0.19;
      if (Math.random() < chance) {
        e.state = 'block';
        e.blockTimer = 0.55;
        e.char.setBlocking(true);
        e.cooldown = Math.max(e.cooldown, 0.7);
      }
    }
  }

  setBlocking(v) {
    if (!this.playerChar || this.mode !== 'playing') { v = false; }
    if (v && !this.player.blocking) {
      this.player.blockAge = 0;
      this.player.comboTimer = Math.max(this.player.comboTimer, 0.2);
    }
    this.player.blocking = v;
    if (this.playerChar) this.playerChar.setBlocking(v);
  }

  dodge() {
    if (this.mode !== 'playing' || !this.playerChar) return;
    const p = this.player;
    if (p.dodgeTimer > 0) return;
    if (this.playerChar.action && this.playerChar.action.type !== 'attack') return;
    if (this.playerChar.action && this.playerChar.action.t < this.playerChar.action.duration * 0.55) return;
    if (this.playerChar.action) this.playerChar.clearAction();
    const input = this.moveInput();
    let dx = input.x, dz = input.y;
    if (Math.hypot(dx, dz) < 0.2) {
      const yaw = this.playerChar.facingYaw;
      dx = Math.sin(yaw); dz = Math.cos(yaw);
    }
    const len = Math.hypot(dx, dz) || 1;
    p.dodgeVec.set(dx / len, dz / len);
    p.dodgeTimer = 0.38;
    p.dodgeRemaining = 2.9;
    p.invuln = Math.max(p.invuln, 0.34);
    this.playerChar.dodge(dx > 0.25 ? 1 : dx < -0.25 ? -1 : 0);
    this.audio.whoosh(true);
    this.effects.addTrauma(0.12);
    this.effects.addFov(1.5);
    const feet = this.playerChar.root.position;
    this.effects.groundImpact(feet.x, feet.z, false);
    this.effects.speedPulse(feet.clone().setY(1), false, 0xbba78c);
    this.setBlocking(false);
  }

  toggleFocus() {
    if (this.mode !== 'playing') return;
    const p = this.player;
    if (p.focusActive) {
      p.focusActive = false;
      this.timeScale = 1;
      this.ui.app.classList.remove('focus-mode');
      this.audio.ui();
      return;
    }
    if (p.focus < 50) {
      this.showCallout('FOCUS', 'NOT ENOUGH CHI');
      this.audio.ui();
      return;
    }
    p.focusActive = true;
    p.focusDrain = 0;
    this.timeScale = 0.45;
    this.ui.app.classList.add('focus-mode');
    this.audio.focus();
    this.effects.addFov(-3.5);
    this.effects.addTrauma(0.18);
    this.showCallout('FOCUS', 'THE WORLD SLOWS');
  }

  cycleTarget() {
    const alive = this.aliveEnemies();
    if (!alive.length) return;
    const idx = alive.indexOf(this.target);
    this.target = alive[(idx + 1) % alive.length];
  }

  moveInput() {
    let x = 0, y = 0;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) x -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) x += 1;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) y -= 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) y += 1;
    x += this.stick.x;
    y += this.stick.y;
    const len = Math.hypot(x, y);
    if (len > 1) { x /= len; y /= len; }
    return { x, y };
  }

  playerForward() {
    const yaw = this.playerChar ? this.playerChar.facingYaw : 0;
    return { x: -Math.sin(yaw), z: -Math.cos(yaw) };
  }

  findTarget() {
    const alive = this.aliveEnemies();
    if (!alive.length) { this.target = null; return null; }
    const p = this.playerChar.root.position;
    let best = null, bestScore = Infinity;
    for (const e of alive) {
      const dx = e.char.root.position.x - p.x;
      const dz = e.char.root.position.z - p.z;
      const d = Math.hypot(dx, dz);
      let score = d;
      if (dz > 0.8) score += 4.5;
      score += Math.abs(dx) * 0.08;
      if (e === this.target) score -= 0.55;
      if (e.health < e.maxHealth * 0.35) score -= 0.4;
      if (score < bestScore) { bestScore = score; best = e; }
    }
    this.target = best;
    return best;
  }

  aliveEnemies() {
    return this.enemies.filter(e => !e.dead);
  }

  updateHud() {
    if (!this.player) return;
    const p = this.player;
    const hr = clamp(p.health / p.maxHealth, 0, 1);
    const fr = clamp(p.focus / 100, 0, 1);
    this.ui.healthFill.style.transform = `scaleX(${hr})`;
    this.ui.healthGhost.style.transform = `scaleX(${hr})`;
    this.ui.focusFill.style.transform = `scaleX(${fr})`;
    this.ui.score.textContent = fmt(p.score);
    this.ui.waveNumber.textContent = String(Math.max(1, this.waveIndex + 1)).padStart(2, '0');
    const left = this.waveRemaining + this.aliveEnemies().length;
    this.ui.enemyCount.textContent = this.waveClearing ? 'CLEAR' : `${left} LEFT`;
    this.ui.app.classList.toggle('low-health', hr < 0.3 && this.mode === 'playing');
    const rank = this.rank();
    this.ui.comboPanel.classList.toggle('visible', p.combo >= 2 && p.comboTimer > 0 && this.mode === 'playing');
    this.ui.comboCount.textContent = p.combo;
    this.ui.comboRank.textContent = rank.rank;
    this.ui.comboStyle.textContent = rank.style;
    if (this.calloutTimer > 0) {
      this.calloutTimer -= 1 / 60;
    } else {
      this.ui.moveCallout.classList.remove('visible');
    }
    if (this.target && !this.target.dead) {
      this.ui.targetTag.classList.add('visible');
      this.ui.targetName.textContent = this.target.name;
      this.ui.targetWeapon.textContent = this.target.label;
    } else {
      this.ui.targetTag.classList.remove('visible');
    }
    const fin = this.findFinisherTarget();
    this.finisherTarget = fin;
    this.ui.finishPrompt.classList.toggle('visible', !!fin && this.mode === 'playing' && !this.playerChar.action);
    this.ui.finishBtn.classList.toggle('visible', !!fin && this.mode === 'playing' && !this.playerChar.action);
    if (p.focus >= 50) {
      this.ui.focusLabel.textContent = p.focusActive ? 'FOCUS ACTIVE' : 'FOCUS READY · Q';
    } else {
      this.ui.focusLabel.textContent = `FOCUS ${Math.floor(p.focus)}%`;
    }
    this.ui.focusLabel.style.color = p.focusActive ? 'var(--cyan)' : '';
    this.ui.focusUi.querySelectorAll('i').forEach((el, i) => {
      el.style.opacity = i < Math.ceil(fr * 8) ? 1 : 0.25;
    });
  }

  rank() {
    const c = this.player.combo;
    return RANKS.find(r => c >= r.min) || RANKS[RANKS.length - 1];
  }

  showCallout(style, name) {
    this.ui.moveStyle.textContent = style;
    this.ui.moveName.textContent = name;
    this.ui.moveCallout.classList.add('visible');
    this.calloutTimer = 1.15;
  }

  findFinisherTarget() {
    if (!this.playerChar || this.mode !== 'playing') return null;
    const p = this.playerChar.root.position;
    let best = null, bd = 2.75;
    for (const e of this.aliveEnemies()) {
      if (e.health > e.maxHealth * 0.34) continue;
      if (e.state === 'grabbed') continue;
      const d = Math.hypot(e.char.root.position.x - p.x, e.char.root.position.z - p.z);
      if (d < bd) { bd = d; best = e; }
    }
    return best;
  }

  applyPlayerHit(move) {
    if (!this.playerChar) return;
    const p = this.playerChar.root.position;
    const forward = this.playerForward();
    const alive = this.aliveEnemies();
    const hits = [];
    for (const e of alive) {
      const dx = e.char.root.position.x - p.x;
      const dz = e.char.root.position.z - p.z;
      const d = Math.hypot(dx, dz);
      if (d > move.range + 0.36) continue;
      const dot = (dx * forward.x + dz * forward.z) / Math.max(0.001, d);
      if (dot < Math.cos(move.arc * 0.5)) continue;
      hits.push({ e, d, dx, dz });
    }
    hits.sort((a, b) => a.d - b.d);
    const maxHits = move.heavy ? 3 : 2;
    const dmgBase = move.damage * (this.player.focusActive ? 1.24 : 1);
    let connected = 0;
    for (let i = 0; i < Math.min(maxHits, hits.length); i++) {
      const { e, d, dx, dz } = hits[i];
      if (e.dead) continue;
      connected++;
      const nx = dx / Math.max(0.001, d), nz = dz / Math.max(0.001, d);
      const normal = new THREE.Vector3(nx, 0.2, nz).normalize();
      const hitPoint = new THREE.Vector3(
        e.char.root.position.x - nx * 0.2,
        e.char.root.position.y + (move.heavy ? 1.15 : 1.35),
        e.char.root.position.z - nz * 0.2,
      );
      const blocked = e.char.blocking && e.state === 'block';
      let damage = dmgBase * (0.94 + Math.random() * 0.12);
      if (blocked) damage *= 0.18;
      if (move.heavy) damage *= 1.08;
      if (e.state === 'stagger') damage *= 1.12;
      e.health -= damage;
      this.player.combo += 1;
      this.player.maxCombo = Math.max(this.player.maxCombo, this.player.combo);
      this.player.comboTimer = 1.65;
      this.player.focus = Math.min(100, this.player.focus + (blocked ? 1.2 : 3.4));
      const rank = this.rank();
      const mult = rank.rank === 'S' ? 2.6 : rank.rank === 'A' ? 2.1 : rank.rank === 'B' ? 1.7 : rank.rank === 'C' ? 1.35 : 1;
      this.player.score += Math.round(damage * 14 * mult);
      this.effects.damageNumber(hitPoint, Math.round(damage), move.heavy ? 'crit' : 'normal');
      if (blocked) {
        this.effects.blockImpact(hitPoint, normal);
        this.audio.block();
        e.blockHealth -= move.heavy ? 2 : 1;
        if (e.blockHealth <= 0 || move.heavy) {
          e.char.setBlocking(false);
          e.state = 'stagger';
          e.staggerTimer = 0.75;
          e.releaseToken();
          this.effects.addTrauma(0.3);
          this.player.focus = Math.min(100, this.player.focus + 4);
          this.showCallout('GUARD BROKEN', 'OPENING');
        }
      } else {
        this.effects.impact(hitPoint, normal, move.heavy, this.selectedStyle);
        this.audio.impact(move.heavy, this.player.combo > 10);
        e.char.hurt(1);
        e.state = 'stagger';
        e.staggerTimer = move.heavy ? 0.85 : 0.34 + Math.random() * 0.12;
        e.releaseToken();
        e.char.setBlocking(false);
        e.blockHealth = 2;
        if (move.heavy) {
          const kb = move.knockback * 0.11;
          e.char.root.position.x = clamp(e.char.root.position.x + nx * kb, -2.28, 2.28);
          e.char.root.position.z = clamp(e.char.root.position.z + nz * kb, -18.3, 9.2);
          if (Math.abs(e.char.root.position.x) > 2.16) {
            e.health -= 4;
            this.effects.impact(new THREE.Vector3(e.char.root.position.x, 1.2, e.char.root.position.z), new THREE.Vector3(-nx, 0.3, -nz), true, this.selectedStyle);
            this.effects.bloodDecal(e.char.root.position.x, e.char.root.position.z, 0.7);
            this.effects.addTrauma(0.25);
          }
        }
        if (Math.random() < (move.heavy ? 0.55 : 0.18)) {
          this.effects.bloodDecal(e.char.root.position.x + (Math.random() - 0.5) * 0.5, e.char.root.position.z + (Math.random() - 0.5) * 0.5, 0.45 + Math.random() * 0.5);
        }
        if (e.health <= 0) this.killEnemy(e, 1, move.heavy);
      }
      const c = move.camera;
      this.effects.addFov(c.fov);
      this.effects.addTrauma(c.shake);
      this.effects.addRoll(c.roll * (i % 2 ? -1 : 1));
      if (move.heavy) {
        this.effects.flash('hit');
      }
      this.hitstop = Math.max(this.hitstop, move.heavy ? 0.075 : 0.038);
    }
    if (connected === 0) {
      this.effects.speedPulse(new THREE.Vector3(p.x + forward.x * 1.3, 1.2, p.z + forward.z * 1.3), false, 0xffca9c);
    }
  }

  killEnemy(enemy, dir = 1, heavy = false, finisher = false) {
    if (!enemy || enemy.dead) return;
    enemy.die(dir);
    this.player.kills += 1;
    this.waveKilled += 1;
    const rank = this.rank();
    const mult = rank.rank === 'S' ? 3 : rank.rank === 'A' ? 2.3 : rank.rank === 'B' ? 1.8 : 1.2;
    this.player.score += Math.round((finisher ? 2500 : 520) * mult);
    this.player.focus = Math.min(100, this.player.focus + (finisher ? 30 : 9));
    if (this.player.health < this.player.maxHealth) this.player.health = Math.min(this.player.maxHealth, this.player.health + (finisher ? 8 : 2));
    const pos = enemy.char.root.position;
    this.effects.bloodDecal(pos.x, pos.z, 0.9 + Math.random() * 0.6, Math.random() * 6);
    this.effects.groundImpact(pos.x, pos.z, heavy);
    this.audio.kill();
    this.effects.addTrauma(heavy ? 0.55 : 0.25);
    if (this.target === enemy) this.target = null;
    if (!finisher) this.showCallout('TAKEDOWN', heavy ? 'BROKEN' : 'DOWN');
  }

  damagePlayer(enemy, amount, dir = 1) {
    if (this.mode !== 'playing' || this.player.invuln > 0 || this.playerChar.dead) return;
    const p = this.player;
    const forward = this.playerForward();
    const dx = enemy.char.root.position.x - this.playerChar.root.position.x;
    const dz = enemy.char.root.position.z - this.playerChar.root.position.z;
    const d = Math.hypot(dx, dz) || 1;
    const facing = (dx * forward.x + dz * forward.z) / d > 0.05;
    const block = p.blocking && facing;
    const hitPoint = new THREE.Vector3(this.playerChar.root.position.x, 1.25, this.playerChar.root.position.z);
    const normal = new THREE.Vector3(-dx / d, 0.2, -dz / d).normalize();
    if (block) {
      if (p.blockAge < 0.23) {
        // perfect parry
        enemy.stagger(1.05);
        this.effects.parry(hitPoint, normal);
        this.audio.parry();
        p.focus = Math.min(100, p.focus + 18);
        p.score += 300;
        this.effects.flash('white');
        this.effects.addFov(-4.5);
        this.effects.addTrauma(0.42);
        this.effects.addRoll((Math.random() - 0.5) * 0.05);
        this.hitstop = Math.max(this.hitstop, 0.075);
        this.showCallout('PERFECT PARRY', 'TURNED ASIDE');
        this.audio.block();
        return;
      }
      const dmg = Math.max(1, amount * 0.16);
      p.health -= dmg;
      p.focus = Math.max(0, p.focus - 2);
      this.effects.blockImpact(hitPoint, normal);
      this.audio.block();
      this.effects.addTrauma(0.18);
      this.effects.addFov(-0.8);
      this.effects.flash('hit');
      if (p.health <= 0) this.defeat();
      return;
    }
    p.health -= amount;
    p.combo = 0;
    p.comboTimer = 0;
    p.focus = Math.max(0, p.focus - 7);
    p.invuln = 0.48;
    this.playerChar.hurt(dir);
    this.effects.impact(hitPoint, normal, true, 'enemy');
    this.effects.flash('red');
    this.effects.addTrauma(0.8);
    this.effects.addFov(-7);
    this.effects.addRoll((Math.random() - 0.5) * 0.07);
    this.audio.hurt();
    this.effects.damageNumber(hitPoint.clone().setY(1.7), Math.round(amount), 'hurt');
    this.hitstop = Math.max(this.hitstop, 0.06);
    const back = 0.35;
    this.playerChar.root.position.x = clamp(this.playerChar.root.position.x - (dx / d) * back, -2.3, 2.3);
    this.playerChar.root.position.z = clamp(this.playerChar.root.position.z - (dz / d) * back, -18, 9.3);
    if (p.health <= 0) this.defeat();
  }

  startWave(index) {
    if (this.mode !== 'playing' && this.mode !== 'finisher') return;
    this.waveIndex = index;
    this.wave = WAVES[index];
    this.waveTotal = this.wave.count;
    this.waveSpawned = 0;
    this.waveRemaining = this.wave.count;
    this.waveKilled = 0;
    this.spawnTimer = 0.55;
    this.waveClearing = false;
    this.waveClearTimer = 0;
    this.target = null;
    this.ui.waveNumber.textContent = String(index + 1).padStart(2, '0');
    this.showBanner(`WAVE ${String(index + 1).padStart(2, '0')}`, this.wave.name, this.wave.sub);
    this.audio.wave();
    if (index === 0 && !this.tutorialShown) {
      this.tutorialShown = true;
      setTimeout(() => { if (this.mode === 'playing') this.ui.tutorial.classList.add('visible'); }, 900);
      setTimeout(() => this.ui.tutorial.classList.remove('visible'), 9000);
    }
    if (index === 3) {
      this.effects.addTrauma(0.3);
    }
  }

  showBanner(kicker, title, sub) {
    this.ui.wbKicker.textContent = kicker;
    this.ui.wbTitle.textContent = title;
    this.ui.wbSub.textContent = sub;
    const el = this.ui.waveBanner;
    el.classList.remove('active');
    void el.offsetWidth;
    el.classList.add('active');
  }

  spawnEnemy() {
    const wave = this.wave;
    if (!wave) return;
    const weapon = Math.random() < wave.weapons ? 'machete' : null;
    const variant = Math.floor(Math.random() * 5);
    const mobile = this.touch || innerWidth < 760;
    const hpBase = 40 + this.waveIndex * 8 + (weapon ? 8 : 0) + Math.random() * 12;
    const scale = 0.93 + Math.random() * 0.12;
    const p = this.playerChar.root.position;
    let x = (Math.random() - 0.5) * 3.6;
    let z = p.z - (6.2 + Math.random() * 3.2);
    z = clamp(z, -17.8, p.z - 4.2);
    if (Math.random() < 0.14 && this.waveIndex > 0) {
      x = Math.random() < 0.5 ? -2.15 : 2.15;
      z = clamp(-13 + Math.random() * 4, -17.5, p.z - 5);
    }
    const enemy = new Enemy(this, {
      variant, weapon, wave: this.waveIndex, x, z, scale,
      health: hpBase * (mobile ? 0.94 : 1),
      speed: (weapon ? 1.58 : 1.82) + Math.random() * 0.34 + this.waveIndex * 0.04,
      damage: (weapon ? 13.5 : 8.5) + this.waveIndex * 1.4 + Math.random() * 2,
    });
    enemy.char.setFacing(Math.atan2(-(p.x - x), -(p.z - z)));
    enemy.char.facingYaw = enemy.char.yaw = enemy.char.facingYaw;
    this.enemies.push(enemy);
    this.waveSpawned++;
    this.waveRemaining--;
    this.effects.groundImpact(x, z, false);
    this.effects.addTrauma(0.06);
  }

  updateWave(dt) {
    if (this.mode !== 'playing' || !this.wave) return;
    if (this.waveClearing) {
      this.waveClearTimer -= dt;
      if (this.waveClearTimer <= 0) {
        if (this.waveIndex >= WAVES.length - 1) {
          this.victory();
        } else {
          this.startWave(this.waveIndex + 1);
        }
      }
      return;
    }
    const alive = this.aliveEnemies().length;
    this.spawnTimer -= dt;
    const maxActive = (this.touch || innerWidth < 760) ? Math.max(3, this.wave.max - 1) : this.wave.max;
    if (this.waveRemaining > 0 && alive < maxActive && this.spawnTimer <= 0) {
      this.spawnEnemy();
      this.spawnTimer = 0.72 + Math.random() * 0.55;
    }
    if (this.waveRemaining <= 0 && alive === 0 && this.waveKilled >= this.waveTotal) {
      this.waveClearing = true;
      this.waveClearTimer = 3.0;
      this.showBanner('WAVE CLEARED', 'BREATHE', this.waveIndex === WAVES.length - 1 ? 'THE STAIRWELL IS OPEN' : 'THEY WILL SEND MORE');
      this.audio.wave();
      this.player.health = Math.min(this.player.maxHealth, this.player.health + 16);
      this.player.focus = Math.min(100, this.player.focus + 18);
      this.effects.addFov(-2);
      this.ui.tutorial.classList.remove('visible');
    }
  }

  updateEnemies(dt) {
    if (!this.playerChar) return;
    const p = this.playerChar.root.position;
    const frozen = this.mode === 'finisher';
    const maxAttackers = this.waveIndex >= 3 ? 3 : 2;
    for (let i = 0; i < this.enemies.length; i++) {
      const e = this.enemies[i];
      if (e.dead) {
        e.char.update(dt);
        e.removeTimer -= dt;
        if (e.removeTimer <= 0) {
          e.dispose();
          this.enemies.splice(i, 1);
          i--;
        }
        continue;
      }
      if (frozen) {
        e.char.moveSpeed = 0;
        e.char.update(dt);
        e.telegraph.material.opacity = 0;
        continue;
      }
      const dx = p.x - e.char.root.position.x;
      const dz = p.z - e.char.root.position.z;
      const dist = Math.hypot(dx, dz) || 0.001;
      const yaw = Math.atan2(-(dx), -(dz));
      e.char.setFacing(dampAngle(e.char.facingYaw, yaw, 9, dt));

      // state machine
      if (e.state === 'stagger') {
        e.staggerTimer -= dt;
        e.char.moveSpeed = 0;
        e.char.setBlocking(false);
        if (e.staggerTimer <= 0) e.state = 'chase';
      } else if (e.state === 'block') {
        e.blockTimer -= dt;
        e.char.moveSpeed = 0;
        if (e.blockTimer <= 0) {
          e.char.setBlocking(false);
          e.state = 'chase';
        }
      } else if (e.state === 'attack') {
        const a = e.char.action;
        if (a) {
          if (!e.attackApplied && a.t >= e.attackData.hitAt) {
            e.attackApplied = true;
            this.enemyStrike(e);
          }
          if (a.done) {
            e.char.clearAction();
            e.state = 'recover';
            e.recoverTimer = 0.45 + Math.random() * 0.55;
            e.cooldown = (e.weapon ? 1.7 : 1.2) + Math.random() * 1.5;
            e.releaseToken();
          }
        } else {
          e.state = 'recover';
          e.recoverTimer = 0.4;
          e.releaseToken();
        }
        e.char.moveSpeed = 0;
        const a2 = e.char.action;
        const windup = a2 && a2.t < (e.attackData.windup || 0.35);
        e.telegraph.material.opacity = windup ? 0.35 + Math.sin(this.elapsed * 18) * 0.22 : 0;
        e.telegraph.scale.setScalar(windup ? 0.6 + Math.sin(this.elapsed * 18) * 0.1 : 0.4);
      } else if (e.state === 'recover') {
        e.recoverTimer -= dt;
        e.char.moveSpeed = 0;
        if (e.recoverTimer <= 0) e.state = 'chase';
      } else {
        // chase / circle
        e.cooldown -= dt;
        const desired = e.weapon ? 1.7 : 1.5;
        let mx = 0, mz = 0;
        if (dist > desired + 0.2) {
          mx = (dx / dist);
          mz = (dz / dist);
        } else if (dist < desired - 0.28) {
          mx = -(dx / dist) * 0.65;
          mz = -(dz / dist) * 0.65;
        } else {
          const side = Math.sin(this.elapsed * 1.2 + e.phase) > 0 ? 1 : -1;
          mx = (-dz / dist) * 0.5 * side;
          mz = (dx / dist) * 0.5 * side;
        }
        // keep in front of the player for the fixed corridor camera
        if (e.char.root.position.z > p.z - 0.85) mz -= 0.65;
        // separation
        for (const o of this.enemies) {
          if (o === e || o.dead) continue;
          const ox = e.char.root.position.x - o.char.root.position.x;
          const oz = e.char.root.position.z - o.char.root.position.z;
          const od = Math.hypot(ox, oz);
          if (od < 0.98 && od > 0.001) {
            mx += (ox / od) * (0.98 - od) * 2.2;
            mz += (oz / od) * (0.98 - od) * 2.2;
          }
        }
        const ml = Math.hypot(mx, mz);
        if (ml > 0.01) {
          mx /= ml; mz /= ml;
          const speed = e.speed * (dist > 3 ? 1.15 : 0.75);
          e.char.root.position.x = clamp(e.char.root.position.x + mx * speed * dt, -2.26, 2.26);
          e.char.root.position.z = clamp(e.char.root.position.z + mz * speed * dt, -18.3, p.z - 0.72);
          e.char.moveSpeed = speed;
        } else {
          e.char.moveSpeed = 0;
        }
        if (dist < e.attackData.range + 0.22 && e.cooldown <= 0 && this.attackTokens < maxAttackers) {
          this.startEnemyAttack(e);
        }
      }
      e.char.update(dt);
      // bar
      const bar = e.bar;
      bar.group.visible = e.health < e.maxHealth || e === this.target;
      bar.group.position.set(e.char.root.position.x, e.char.root.position.y + 2.05 * e.scale, e.char.root.position.z);
      bar.group.quaternion.copy(this.camera.quaternion);
      const hr = clamp(e.health / e.maxHealth, 0, 1);
      bar.fill.scale.x = Math.max(0.001, hr);
      bar.fill.position.x = -(1 - hr) * 0.35;
      bar.fillMat.color.set(e === this.target ? 0xff3a24 : 0xe1b15e);
      e.telegraph.position.set(e.char.root.position.x, e.char.root.position.y + 2.3 * e.scale, e.char.root.position.z);
      e.telegraph.quaternion.copy(this.camera.quaternion);
    }
  }

  startEnemyAttack(e) {
    e.state = 'attack';
    e.attackApplied = false;
    e.hasToken = true;
    this.attackTokens++;
    e.attackData = { ...(ENEMY_ATTACKS[e.weapon === 'machete' ? 'machete' : (Math.random() < 0.22 ? 'heavy' : 'hook')]) };
    e.attackData.damage = e.damage;
    e.attackData.range = e.weapon === 'machete' ? 2.05 : 1.62;
    e.char.playAction('attack', e.attackData);
    if (e.weapon === 'machete') this.audio.machete(); else this.audio.whoosh(false);
  }

  enemyStrike(e) {
    if (!this.playerChar || this.mode !== 'playing') return;
    const p = this.playerChar.root.position;
    const dx = p.x - e.char.root.position.x;
    const dz = p.z - e.char.root.position.z;
    const dist = Math.hypot(dx, dz);
    if (e.weapon === 'machete') {
      const pos = new THREE.Vector3(e.char.root.position.x, 1.35, e.char.root.position.z);
      const fwd = e.char.facingYaw;
      pos.x += -Math.sin(fwd) * 0.75;
      pos.z += -Math.cos(fwd) * 0.75;
      this.effects.slashArc(pos, 0xffe3bd, 1.25, (Math.random() - 0.5) * 1.4, Math.random() < 0.5 ? 1 : -1);
      this.effects.addTrauma(0.12);
    }
    if (dist > e.attackData.range + 0.3) return;
    if (this.player.invuln > 0) {
      this.effects.speedPulse(p.clone().setY(1.1), false, 0x99c8c4);
      return;
    }
    this.damagePlayer(e, e.attackData.damage, 1);
  }

  updatePlayer(dt) {
    const p = this.player;
    const ch = this.playerChar;
    if (!ch) return;
    if (p.invuln > 0) p.invuln = Math.max(0, p.invuln - dt);
    if (p.comboTimer > 0) {
      p.comboTimer = Math.max(0, p.comboTimer - dt);
      if (p.comboTimer <= 0) { p.combo = 0; p.comboStep = 0; }
    }
    if (p.blockAge < 99) p.blockAge += dt;
    if (p.bufferTimer > 0) p.bufferTimer = Math.max(0, p.bufferTimer - dt);
    if (p.focusActive) {
      p.focus = Math.max(0, p.focus - 15 * dt);
      if (p.focus <= 0) {
        p.focusActive = false;
        this.timeScale = 1;
        this.ui.app.classList.remove('focus-mode');
      }
    }

    const input = this.moveInput();
    const hasInput = Math.hypot(input.x, input.y) > 0.08;
    const action = ch.action;

    // lunge during the front of an attack
    if (p.lungeRemaining > 0 && action && action.type === 'attack') {
      const step = Math.min(p.lungeRemaining, 2.7 * dt);
      const nx = ch.root.position.x + p.lungeDir.x * step;
      const nz = ch.root.position.z + p.lungeDir.y * step;
      ch.root.position.x = clamp(nx, -2.3, 2.3);
      ch.root.position.z = clamp(nz, -18, 9.3);
      p.lungeRemaining -= step;
    }

    if (p.dodgeTimer > 0) {
      p.dodgeTimer -= dt;
      const step = Math.min(p.dodgeRemaining, 7.2 * dt);
      ch.root.position.x = clamp(ch.root.position.x + p.dodgeVec.x * step, -2.3, 2.3);
      ch.root.position.z = clamp(ch.root.position.z + p.dodgeVec.y * step, -18, 9.3);
      p.dodgeRemaining -= step;
      if (Math.random() < 0.3) this.effects.spawn(this.effects.sparks, ch.root.position.x, 0.08, ch.root.position.z, (Math.random() - 0.5) * 0.5, 0.3, (Math.random() - 0.5) * 0.5, 0.3, 0.9, 0xb9aa8d, -1, 1);
    } else if (!action || action.type === 'dodge') {
      if (hasInput && (!action || action.done)) {
        const blocking = p.blocking;
        const speed = STYLES[this.selectedStyle].speed * (blocking ? 0.36 : 1) * (p.focusActive ? 1.14 : 1);
        const nx = ch.root.position.x + input.x * speed * dt;
        const nz = ch.root.position.z + input.y * speed * dt;
        ch.root.position.x = clamp(nx, -2.3, 2.3);
        ch.root.position.z = clamp(nz, -18, 9.3);
        ch.moveSpeed = speed * (blocking ? 0.6 : 1);
        p.moveDistance += speed * dt;
        if (p.moveDistance > 1.25) { p.moveDistance = 0; this.audio.step(); }
      } else {
        ch.moveSpeed = 0;
      }
    } else {
      ch.moveSpeed = 0;
    }

    // soft body separation from enemies
    for (const e of this.enemies) {
      if (e.dead) continue;
      const dx = ch.root.position.x - e.char.root.position.x;
      const dz = ch.root.position.z - e.char.root.position.z;
      const d = Math.hypot(dx, dz);
      if (d < 0.62 && d > 0.001) {
        ch.root.position.x = clamp(ch.root.position.x + (dx / d) * (0.62 - d) * 0.55, -2.3, 2.3);
        ch.root.position.z = clamp(ch.root.position.z + (dz / d) * (0.62 - d) * 0.55, -18, 9.3);
      }
    }

    // facing
    let desiredYaw = ch.facingYaw;
    if (action && (action.type === 'attack' || action.type === 'finisher')) {
      if (this.target && !this.target.dead) {
        const dx = this.target.char.root.position.x - ch.root.position.x;
        const dz = this.target.char.root.position.z - ch.root.position.z;
        desiredYaw = Math.atan2(-dx, -dz);
      }
    } else if (p.blocking && this.target && !this.target.dead) {
      const dx = this.target.char.root.position.x - ch.root.position.x;
      const dz = this.target.char.root.position.z - ch.root.position.z;
      desiredYaw = Math.atan2(-dx, -dz);
    } else if (hasInput) {
      desiredYaw = Math.atan2(-input.x, -input.y);
    } else if (this.target && !this.target.dead) {
      const dx = this.target.char.root.position.x - ch.root.position.x;
      const dz = this.target.char.root.position.z - ch.root.position.z;
      desiredYaw = Math.atan2(-dx, -dz);
    }
    ch.setFacing(dampAngle(ch.facingYaw, desiredYaw, action ? 16 : 10, dt));

    // update animation and hit window
    ch.update(dt);
    const a = ch.action;
    if (a && a.type === 'attack' && !a.hitDone && a.t >= a.data.hitAt) {
      a.hitDone = true;
      this.applyPlayerHit(a.data);
    }
    if (a && a.type === 'attack' && a.done) {
      const buffered = p.attackBuffer && p.bufferTimer > 0 ? p.attackBuffer : null;
      ch.clearAction();
      if (buffered) {
        this.startAttack(buffered);
      }
    }

    // target selection
    if (!this.target || this.target.dead) this.findTarget();
  }

  tryFinisher() {
    if (this.mode !== 'playing' || !this.playerChar || this.playerChar.action) return;
    const target = this.finisherTarget || this.findFinisherTarget();
    if (!target) return;
    this.startFinisher(target);
  }

  startFinisher(target) {
    this.mode = 'finisher';
    this.finisher = { target, t: 0, hit: false };
    this.finisherTarget = null;
    this.ui.app.classList.add('cinematic');
    this.ui.finishPrompt.classList.remove('visible');
    this.ui.finishBtn.classList.remove('visible');
    this.ui.comboPanel.classList.remove('visible');
    target.state = 'grabbed';
    target.releaseToken();
    target.char.clearAction();
    target.char.setBlocking(false);
    const p = this.playerChar.root.position;
    const t = target.char.root.position;
    let dx = p.x - t.x, dz = p.z - t.z;
    const d = Math.hypot(dx, dz) || 1;
    dx /= d; dz /= d;
    this.playerChar.root.position.set(clamp(t.x + dx * 1.12, -2.2, 2.2), 0, clamp(t.z + dz * 1.12, -17.8, 9));
    this.playerChar.setFacing(Math.atan2(-(t.x - this.playerChar.root.position.x), -(t.z - this.playerChar.root.position.z)));
    this.playerChar.facingYaw = Math.atan2(-(t.x - this.playerChar.root.position.x), -(t.z - this.playerChar.root.position.z));
    this.playerChar.yaw = this.playerChar.facingYaw;
    this.playerChar.playAction('finisher', STYLES[this.selectedStyle].moves.finisher);
    target.char.setFacing(Math.atan2(-(this.playerChar.root.position.x - t.x), -(this.playerChar.root.position.z - t.z)));
    target.char.facingYaw = Math.atan2(-(this.playerChar.root.position.x - t.x), -(this.playerChar.root.position.z - t.z));
    target.char.yaw = target.char.facingYaw;
    this.timeScale = 0.42;
    this.audio.focus();
    this.effects.addFov(-6);
    this.effects.addTrauma(0.2);
    this.showCallout(STYLES[this.selectedStyle].style, 'FINISH');
    this.hitstop = 0.04;
  }

  updateFinisher(dt) {
    if (!this.finisher) return;
    const f = this.finisher;
    const a = this.playerChar.action;
    f.t += dt;
    if (!a) { this.endFinisher(); return; }
    if (a.t > 0.32 && !f.hurt1) {
      f.hurt1 = true;
      f.target.char.hurt(1);
      this.effects.impact(new THREE.Vector3(f.target.char.root.position.x, 1.25, f.target.char.root.position.z), new THREE.Vector3(0, 0.2, 1), false, this.selectedStyle);
      this.audio.impact(false);
      this.effects.addTrauma(0.25);
    }
    if (a.t > 0.66 && !f.hurt2) {
      f.hurt2 = true;
      f.target.char.hurt(1);
      this.effects.impact(new THREE.Vector3(f.target.char.root.position.x, 1.0, f.target.char.root.position.z), new THREE.Vector3(0, 0.2, 1), true, this.selectedStyle);
      this.audio.impact(true);
      this.effects.addTrauma(0.35);
    }
    if (a.t >= a.data.hitAt && !f.hit) {
      f.hit = true;
      const pos = f.target.char.root.position;
      this.effects.impact(new THREE.Vector3(pos.x, 1.2, pos.z), new THREE.Vector3(0, 0.2, 1), true, this.selectedStyle);
      this.effects.flash('white');
      this.effects.addTrauma(1);
      this.effects.addFov(-10);
      this.effects.addRoll((Math.random() - 0.5) * 0.12);
      this.effects.bloodDecal(pos.x, pos.z, 1.8, Math.random() * 6);
      this.hitstop = 0.13;
      this.killEnemy(f.target, 1, true, true);
      this.player.score += 2500;
      this.audio.kill();
      this.ui.app.classList.add('low-health');
    }
    if (a.done) {
      this.endFinisher();
    }
  }

  endFinisher() {
    if (!this.finisher) return;
    this.finisher = null;
    this.mode = 'playing';
    this.timeScale = this.player.focusActive ? 0.45 : 1;
    this.ui.app.classList.remove('cinematic');
    if (this.playerChar) this.playerChar.clearAction();
    this.player.health = Math.min(this.player.maxHealth, this.player.health + 8);
    this.player.focus = Math.min(100, this.player.focus + 20);
    this.showCallout('EXECUTED', 'THE HALLWAY REMEMBERS');
    this.effects.addFov(-2);
    this.updateHud();
  }

  pause() {
    if (this.mode !== 'playing' && this.mode !== 'finisher') return;
    this.modeBeforePause = this.mode;
    this.mode = 'paused';
    this.paused = true;
    this.ui.app.classList.add('is-paused');
    this.ui.pause.classList.add('open');
    this.audio.ui();
    this.keys.clear();
    this.setBlocking(false);
    this.stick.set(0, 0);
  }

  resume() {
    if (this.mode !== 'paused') return;
    this.mode = this.modeBeforePause || 'playing';
    this.paused = false;
    this.ui.app.classList.remove('is-paused');
    this.ui.pause.classList.remove('open');
    this.audio.ui();
  }

  defeat() {
    if (this.mode === 'defeat' || this.mode === 'victory') return;
    this.mode = 'defeat';
    this.timeScale = 0.35;
    this.player.health = 0;
    if (this.playerChar) this.playerChar.die(1);
    this.audio.hurt();
    this.effects.flash('red');
    this.effects.addTrauma(1);
    this.setBlocking(false);
    this.ui.finishPrompt.classList.remove('visible');
    this.ui.finishBtn.classList.remove('visible');
    setTimeout(() => this.showEnd(false), 1200);
  }

  victory() {
    if (this.mode === 'defeat' || this.mode === 'victory') return;
    this.mode = 'victory';
    this.timeScale = 1;
    this.player.score += 5000;
    this.ui.finishPrompt.classList.remove('visible');
    this.ui.finishBtn.classList.remove('visible');
    this.ui.comboPanel.classList.remove('visible');
    this.audio.wave();
    this.effects.addFov(-3);
    setTimeout(() => this.showEnd(true), 700);
  }

  showEnd(victory) {
    if (this.endShown) return;
    this.endShown = true;
    this.ui.end.classList.add('open');
    this.ui.end.classList.toggle('defeat', !victory);
    this.ui.endKicker.textContent = victory ? 'FLOOR CLEARED' : 'YOU DIED ON THE FLOOR';
    this.ui.endTitle.innerHTML = victory ? 'THE CORRIDOR<br>IS CLEAR' : 'THE HALLWAY<br>KEEPS YOU';
    this.ui.endCopy.textContent = victory
      ? 'Four waves. Ten men. One way out. The building goes quiet behind you.'
      : 'Your discipline was not enough. The ninth floor does not forgive hesitation.';
    this.ui.endScore.textContent = fmt(this.player.score);
    this.ui.endCombo.textContent = String(this.player.maxCombo);
    this.ui.endKills.textContent = String(this.player.kills);
    const seconds = Math.max(0, Math.floor((performance.now() - this.startTime) / 1000));
    this.ui.endTime.textContent = `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;
    if (victory) this.audio.wave();
  }

  updateCamera(rawDt) {
    if (!this.playerChar && this.mode !== 'menu') return;
    let desiredPos = new THREE.Vector3();
    let look = new THREE.Vector3();
    let targetFov = this.baseFov();
    let lambda = 5.5;

    if (this.mode === 'menu' || this.mode === 'paused' && this.modeBeforePause === 'menu') {
      const wide = innerWidth > 760 && innerHeight > 500;
      const mx = wide ? 0.8 : 0;
      const t = this.elapsed;
      desiredPos.set(mx + Math.sin(t * 0.31) * 0.035, 2.08 + Math.sin(t * 0.62) * 0.025, 9.05 + Math.cos(t * 0.24) * 0.03);
      look.set(wide ? 0.05 : 0, 1.16 + Math.sin(t * 0.5) * 0.012, 4.35);
      targetFov = this.baseFov();
      lambda = 3;
    } else if (this.mode === 'finisher' && this.finisher) {
      const mid = new THREE.Vector3().addVectors(this.playerChar.root.position, this.finisher.target.char.root.position).multiplyScalar(0.5);
      const side = mid.x > 0 ? -1 : 1;
      desiredPos.set(clamp(mid.x + side * 2.25, -2.7, 2.7), 1.55, mid.z + 1.75);
      look.set(mid.x, 1.02, mid.z);
      targetFov = 42;
      lambda = 5;
    } else if (this.mode === 'defeat' || this.mode === 'victory' || this.mode === 'end') {
      const p = this.playerChar ? this.playerChar.root.position : new THREE.Vector3();
      desiredPos.set(clamp(p.x * 0.4 + 0.8, -1.6, 1.6), 1.7, p.z + 3.2);
      look.set(p.x, 0.65, p.z - 1.5);
      targetFov = 48;
      lambda = 3;
    } else {
      const p = this.playerChar.root.position;
      const t = this.target && !this.target.dead ? this.target : null;
      const tx = t ? t.char.root.position.x : p.x;
      const tz = t ? t.char.root.position.z : p.z - 4;
      const portrait = innerWidth / innerHeight < 0.85;
      const camZ = portrait ? 4.75 : 4.05;
      const camY = portrait ? 2.35 : 2.12;
      desiredPos.set(
        clamp(p.x * 0.52 + (tx - p.x) * 0.11, -1.5, 1.5),
        camY,
        p.z + camZ,
      );
      look.set(
        clamp(p.x * 0.7 + (tx - p.x) * 0.14, -2.2, 2.2),
        1.02,
        p.z - (portrait ? 3.6 : 3.15) + (tz - p.z) * 0.08,
      );
      targetFov = this.baseFov() + (this.player.focusActive ? -2.2 : 0);
      lambda = 5.8;
    }

    if (this.mode !== 'menu') {
      const k = 1 - Math.exp(-rawDt * lambda);
      this.camBase.lerp(desiredPos, k);
      this.camLook.lerp(look, k);
    } else {
      this.camBase.lerp(desiredPos, 1 - Math.exp(-rawDt * lambda));
      this.camLook.lerp(look, 1 - Math.exp(-rawDt * lambda));
    }
    this.menuCamPos.copy(this.camBase);
    this.menuLook.copy(this.camLook);

    const fovTarget = targetFov + this.effects.fovKick;
    this.cameraFov = damp(this.cameraFov, fovTarget, 10, rawDt);
    this.camera.fov = this.cameraFov;
    this.camera.updateProjectionMatrix();

    const shake = this.effects.shakeOffset;
    this.camera.position.set(
      this.camBase.x + shake.x,
      this.camBase.y + shake.y,
      this.camBase.z + shake.z,
    );
    this.camera.lookAt(this.camLook);
    const roll = this.effects.rollKick + (this.mode === 'finisher' ? Math.sin(this.elapsed * 0.9) * 0.012 : 0);
    this.camera.rotateZ(roll);

    this.updateTargetRing();
  }

  updateTargetRing() {
    if (!this.target || this.target.dead || this.mode !== 'playing') {
      this.targetRing.visible = false;
      return;
    }
    this.targetRing.visible = true;
    const p = this.target.char.root.position;
    this.targetRing.position.set(p.x, 0.015, p.z);
    const pulse = 1 + Math.sin(this.elapsed * 4.2) * 0.06;
    this.targetRing.scale.setScalar(pulse);
    this.targetRing.rotation.y = this.elapsed * 0.45;
    this.targetRing.children[0].material.opacity = 0.55 + Math.sin(this.elapsed * 4.2) * 0.18;
  }

  updateMenu(dt) {
    for (const id of ['lin', 'kai']) {
      const c = this.menuChars[id];
      if (!c) continue;
      const tx = c.menuTargetX ?? c.root.position.x;
      const tz = c.menuTargetZ ?? c.root.position.z;
      c.root.position.x = damp(c.root.position.x, tx, 5, dt);
      c.root.position.z = damp(c.root.position.z, tz, 5, dt);
      c.root.position.y = 0;
      c.moveSpeed = 0;
      c.update(dt);
      c.shadow.position.set(c.root.position.x, 0.014, c.root.position.z);
    }
    if (this.targetRing) this.targetRing.visible = false;
  }

  update(dt) {
    this.elapsed += dt;
    if (this.mode === 'paused') {
      this.updateCamera(dt);
      return;
    }
    if (this.mode === 'menu') {
      this.updateMenu(dt);
      this.updateCamera(dt);
      return;
    }
    if (!this.playerChar) { this.updateCamera(dt); return; }

    if (this.hitstop > 0) {
      this.hitstop = Math.max(0, this.hitstop - dt);
    }
    const scaled = dt * this.timeScale * (this.hitstop > 0 ? 0.06 : 1);
    this.gameTime += scaled;

    if (this.mode === 'finisher') {
      this.updatePlayer(scaled);
      this.updateFinisher(scaled);
      this.updateEnemies(scaled);
      this.updateHud();
      this.updateCamera(dt);
      return;
    }

    if (this.mode === 'playing') {
      this.updatePlayer(scaled);
      this.updateEnemies(scaled);
      this.updateWave(scaled);
      this.updateHud();
      this.updateCamera(dt);
      this.checkHeartbeat(dt);
    } else if (this.mode === 'defeat') {
      this.timeScale = damp(this.timeScale, 0.2, 3, dt);
      this.playerChar.update(scaled);
      this.updateEnemies(scaled);
      this.updateCamera(dt);
    } else if (this.mode === 'victory') {
      this.playerChar.update(scaled);
      this.updateEnemies(scaled);
      this.updateCamera(dt);
    }
  }

  checkHeartbeat(dt) {
    if (this.player.health / this.player.maxHealth < 0.3) {
      this.heartTimer -= dt;
      if (this.heartTimer <= 0) {
        this.heartTimer = 1.1;
        this.audio.heartbeat();
      }
    }
  }
}
