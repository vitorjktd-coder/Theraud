import './style.css';
import * as THREE from 'three';
import { buildWorld } from './world.js';
import { Effects } from './effects.js';
import { AudioEngine } from './audio.js';
import { Game } from './game.js';

const canvas = document.getElementById('scene');
const app = document.getElementById('app');
const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  powerPreference: 'high-performance',
  alpha: false,
  stencil: false,
  depth: true,
});
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;
renderer.setClearColor(0x050808, 1);
const isTouch = matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints > 0;
let targetDpr = Math.min(window.devicePixelRatio || 1, isTouch ? 1.45 : 1.75);
renderer.setPixelRatio(targetDpr);
renderer.setSize(innerWidth, innerHeight, false);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(54, innerWidth / innerHeight, 0.08, 70);
camera.position.set(0.8, 2.08, 9.1);
camera.lookAt(0.2, 1.15, 4.4);

const world = buildWorld(scene, renderer);
const effects = new Effects(scene, camera, renderer);
const audio = new AudioEngine();
const game = new Game({ scene, camera, renderer, world, effects, audio });
window.__corridor = { game, scene, camera, renderer, effects, world, audio };

let last = performance.now();
let frameCount = 0;
let fpsTime = 0;
let lowFps = 0;
let loaded = false;

function resize() {
  const w = innerWidth, h = innerHeight;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(targetDpr);
  renderer.setSize(w, h, false);
  effects.resize();
  if (game.mode === 'menu') {
    game.layoutMenu();
    game.camera.fov = game.baseFov();
    game.camera.updateProjectionMatrix();
  }
}

addEventListener('resize', resize);
addEventListener('orientationchange', () => setTimeout(resize, 180));

function loop(now) {
  const raw = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
  last = now;

  if (!document.hidden) {
    world.update(raw, now / 1000);
    game.update(raw);
    effects.update(raw);
  }
  renderer.render(scene, camera);

  frameCount++;
  fpsTime += raw;
  if (fpsTime > 2.5) {
    const fps = frameCount / fpsTime;
    if (fps < 42 && targetDpr > 0.85) {
      lowFps++;
      if (lowFps >= 2) {
        targetDpr = Math.max(0.8, targetDpr - 0.18);
        renderer.setPixelRatio(targetDpr);
        renderer.setSize(innerWidth, innerHeight, false);
        effects.resize();
        lowFps = 0;
      }
    } else {
      lowFps = 0;
    }
    frameCount = 0;
    fpsTime = 0;
  }

  if (!loaded) {
    loaded = true;
    setTimeout(() => {
      document.getElementById('loading').classList.add('hidden');
      app.classList.add('ready');
    }, 260);
  }
  requestAnimationFrame(loop);
}

document.addEventListener('visibilitychange', () => {
  if (document.hidden && (game.mode === 'playing' || game.mode === 'finisher')) game.pause();
  last = performance.now();
});

// Warm up shaders before the menu appears.
try { renderer.compile(scene, camera); } catch { /* noop */ }
requestAnimationFrame((t) => { last = t; loop(t); });
