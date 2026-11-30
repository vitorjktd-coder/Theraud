import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { makeShadowTexture } from './textures.js';
import { STYLES, ENEMY_ATTACKS } from './moves.js';

const TAU = Math.PI * 2;
const tmpV = new THREE.Vector3();
const tmpQ = new THREE.Quaternion();
const tmpM = new THREE.Matrix4();
const tmpS = new THREE.Vector3();

function mat(color, roughness = 0.8, metalness = 0.05, extra = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });
}

const materialCache = new Map();
function cachedMat(color, roughness = 0.8, metalness = 0.05, extra = {}) {
  const key = `${color}|${roughness}|${metalness}|${extra.emissive || ''}|${extra.emissiveIntensity || ''}`;
  if (!materialCache.has(key)) materialCache.set(key, mat(color, roughness, metalness, extra));
  return materialCache.get(key);
}

function part(geo, p = [0, 0, 0], r = [0, 0, 0], s = [1, 1, 1]) {
  const g = geo.clone();
  tmpQ.setFromEuler(new THREE.Euler(r[0], r[1], r[2]));
  tmpM.compose(new THREE.Vector3(...p), tmpQ, new THREE.Vector3(...s));
  g.applyMatrix4(tmpM);
  return g;
}

function merge(parts) {
  const clean = parts.filter(Boolean);
  const merged = mergeGeometries(clean, false);
  clean.forEach(g => g.dispose());
  merged.computeBoundingSphere();
  return merged;
}

let G = null;
function geometries() {
  if (G) return G;
  const sphere = new THREE.SphereGeometry(1, 8, 6);
  const sphereLow = new THREE.SphereGeometry(1, 7, 5);
  const cyl = (rt, rb, h, seg = 8) => new THREE.CylinderGeometry(rt, rb, h, seg, 1);
  const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);

  // limbs (pivot at top, extend down)
  const upperArm = merge([
    part(sphereLow, [0, 0, 0], [0, 0, 0], [0.062, 0.064, 0.062]),
    part(cyl(0.062, 0.047, 0.29), [0, -0.145, 0]),
  ]);
  const forearm = merge([
    part(sphereLow, [0, 0, 0], [0, 0, 0], [0.05, 0.052, 0.05]),
    part(cyl(0.049, 0.037, 0.27), [0, -0.135, 0]),
  ]);
  const handR = merge([
    part(box(0.072, 0.085, 0.044), [0, -0.045, -0.006], [0.12, 0, 0]),
    part(sphereLow, [0, -0.09, -0.01], [0, 0, 0], [0.038, 0.022, 0.027]),
    part(box(0.024, 0.055, 0.028), [-0.041, -0.044, -0.025], [0.15, 0, -0.3]),
  ]);
  const handL = merge([
    part(box(0.072, 0.085, 0.044), [0, -0.045, -0.006], [0.12, 0, 0]),
    part(sphereLow, [0, -0.09, -0.01], [0, 0, 0], [0.038, 0.022, 0.027]),
    part(box(0.024, 0.055, 0.028), [0.041, -0.044, -0.025], [0.15, 0, 0.3]),
  ]);
  const thigh = merge([
    part(sphereLow, [0, 0, 0], [0, 0, 0], [0.088, 0.09, 0.086]),
    part(cyl(0.085, 0.062, 0.43), [0, -0.215, 0]),
  ]);
  const shin = merge([
    part(sphereLow, [0, 0, 0], [0, 0, 0], [0.064, 0.066, 0.062]),
    part(cyl(0.061, 0.043, 0.42), [0, -0.21, 0]),
  ]);
  const foot = merge([
    part(box(0.105, 0.062, 0.19), [0, -0.035, -0.045]),
    part(sphereLow, [0, -0.036, -0.135], [0, 0, 0], [0.052, 0.031, 0.07]),
    part(box(0.085, 0.05, 0.05), [0, -0.036, 0.055]),
  ]);
  const neck = merge([part(cyl(0.052, 0.06, 0.13), [0, 0.02, 0])]);

  const head = merge([
    part(new THREE.SphereGeometry(1, 12, 9), [0, 0, 0], [0, 0, 0], [0.105, 0.132, 0.11]),
    part(sphereLow, [0, -0.068, -0.012], [0, 0, 0], [0.078, 0.06, 0.084]),
    part(new THREE.ConeGeometry(0.024, 0.062, 4), [0, -0.008, -0.112], [-Math.PI / 2, 0, Math.PI / 4]),
    part(sphereLow, [0.104, 0.0, 0.005], [0, 0, 0], [0.02, 0.038, 0.026]),
    part(sphereLow, [-0.104, 0.0, 0.005], [0, 0, 0], [0.02, 0.038, 0.026]),
    part(sphereLow, [0, 0.096, -0.02], [0, 0, 0], [0.09, 0.05, 0.085]),
  ]);

  const eyeWhite = merge([
    part(sphereLow, [0.039, 0.028, -0.1], [0, 0, 0], [0.021, 0.012, 0.009]),
    part(sphereLow, [-0.039, 0.028, -0.1], [0, 0, 0], [0.021, 0.012, 0.009]),
  ]);
  const faceDark = merge([
    part(sphereLow, [0.039, 0.028, -0.108], [0, 0, 0], [0.009, 0.01, 0.005]),
    part(sphereLow, [-0.039, 0.028, -0.108], [0, 0, 0], [0.009, 0.01, 0.005]),
    part(box(0.043, 0.008, 0.008), [0.04, 0.052, -0.1], [0, 0, -0.13]),
    part(box(0.043, 0.008, 0.008), [-0.04, 0.052, -0.1], [0, 0, 0.13]),
    part(box(0.038, 0.006, 0.006), [0, -0.07, -0.103], [0, 0, 0]),
  ]);

  const lowerTorso = merge([
    part(new THREE.LatheGeometry([
      new THREE.Vector2(0.145, 0), new THREE.Vector2(0.153, 0.07), new THREE.Vector2(0.163, 0.14),
      new THREE.Vector2(0.177, 0.22), new THREE.Vector2(0.19, 0.29),
    ], 10), [0, 0, 0], [0, 0, 0], [1, 1, 0.64]),
  ]);
  const upperTorso = merge([
    part(new THREE.LatheGeometry([
      new THREE.Vector2(0.188, 0), new THREE.Vector2(0.205, 0.06), new THREE.Vector2(0.226, 0.14),
      new THREE.Vector2(0.228, 0.2), new THREE.Vector2(0.2, 0.255), new THREE.Vector2(0.14, 0.285),
    ], 10), [0, 0, 0], [0, 0, 0], [1, 1, 0.6]),
  ]);
  const pelvis = merge([part(sphereLow, [0, 0, 0], [0, 0, 0], [0.168, 0.12, 0.115])]);
  const belt = merge([part(cyl(0.183, 0.185, 0.085, 10), [0, 0, 0], [0, 0, 0], [1, 1, 0.68])]);
  const sleeve = merge([part(cyl(0.074, 0.069, 0.145), [0, -0.072, 0])]);
  const wrap = merge([part(cyl(0.054, 0.044, 0.14, 7), [0, -0.155, 0])]);
  const strap = merge([
    part(box(0.04, 0.34, 0.022), [0.1, 0.11, -0.125], [0.08, 0, -0.22]),
    part(box(0.04, 0.34, 0.022), [-0.1, 0.11, -0.125], [0.08, 0, 0.22]),
  ]);
  const lapel = merge([
    part(box(0.055, 0.33, 0.018), [0.075, 0.11, -0.128], [0.06, 0, -0.3]),
    part(box(0.055, 0.33, 0.018), [-0.075, 0.11, -0.128], [0.06, 0, 0.3]),
  ]);
  const sashTail = merge([part(box(0.065, 0.33, 0.018), [0.12, -0.17, 0.03], [0.1, 0, 0.15])]);
  const hairCap = merge([
    part(new THREE.SphereGeometry(1, 10, 7, 0, TAU, 0, Math.PI * 0.56), [0, 0.018, 0.006], [0, 0, 0], [0.11, 0.133, 0.114]),
  ]);
  const hairLin = merge([
    part(new THREE.SphereGeometry(1, 10, 7, 0, TAU, 0, Math.PI * 0.62), [0, 0.018, 0.006], [0, 0, 0], [0.11, 0.133, 0.114]),
    part(sphereLow, [0, 0.005, 0.062], [0, 0, 0], [0.09, 0.1, 0.07]),
    part(cyl(0.028, 0.022, 0.24, 6), [0, -0.1, 0.09], [0.18, 0, 0]),
    part(sphereLow, [0, -0.215, 0.112], [0, 0, 0], [0.035, 0.045, 0.03]),
  ]);
  const hairKai = merge([
    part(new THREE.SphereGeometry(1, 10, 6, 0, TAU, 0, Math.PI * 0.48), [0, 0.028, 0.008], [0, 0, 0], [0.108, 0.13, 0.112]),
    part(sphereLow, [0.088, 0.018, -0.015], [0, 0, 0], [0.026, 0.065, 0.045]),
    part(sphereLow, [-0.088, 0.018, -0.015], [0, 0, 0], [0.026, 0.065, 0.045]),
  ]);
  const headband = merge([
    part(cyl(0.113, 0.113, 0.027, 12), [0, 0.062, 0], [0, 0, 0], [1, 1, 1.02]),
    part(box(0.035, 0.14, 0.012), [0, 0.0, 0.112], [0.25, 0, 0.2]),
  ]);
  const bandanaMask = merge([
    part(cyl(0.106, 0.1, 0.075, 10), [0, -0.045, 0], [0, 0, 0], [1, 1, 1.04]),
    part(box(0.04, 0.16, 0.012), [0, -0.03, 0.112], [-0.25, 0, 0.35]),
  ]);
  const chain = merge([
    part(new THREE.TorusGeometry(0.075, 0.007, 4, 10), [0, -0.12, -0.02], [Math.PI / 2, 0, 0]),
  ]);

  // machete
  const shape = new THREE.Shape();
  shape.moveTo(-0.012, 0.0);
  shape.lineTo(0.045, 0.03);
  shape.lineTo(0.052, 0.44);
  shape.lineTo(0.025, 0.64);
  shape.lineTo(-0.005, 0.45);
  shape.lineTo(-0.018, 0.04);
  shape.lineTo(-0.012, 0.0);
  const bladeGeo = new THREE.ExtrudeGeometry(shape, { depth: 0.008, bevelEnabled: false, curveSegments: 1 });
  bladeGeo.translate(0, 0.1, -0.004);
  const handleGeo = new THREE.CylinderGeometry(0.019, 0.021, 0.14, 6);
  handleGeo.translate(0, 0.02, 0);
  const guardGeo = new THREE.BoxGeometry(0.085, 0.018, 0.028);
  guardGeo.translate(0, 0.1, 0);

  G = {
    upperArm, forearm, handR, handL, thigh, shin, foot, neck, head, eyeWhite, faceDark,
    lowerTorso, upperTorso, pelvis, belt, sleeve, wrap, strap, lapel, sashTail,
    hairCap, hairLin, hairKai, headband, bandanaMask, chain,
    bladeGeo, handleGeo, guardGeo,
  };
  return G;
}

function ease(t) { return t * t * (3 - 2 * t); }
function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

function baseGuard(styleId, enemy) {
  if (enemy) {
    return {
      hips: [0.02, 0.04, 0], hipsY: 0, spine: [-0.02, 0.03, 0], chest: [-0.02, -0.02, 0], head: [0.02, 0, 0],
      shoulderR: [0.78, -0.1, -0.42], elbowR: [-1.25, 0, 0.05], wristR: [0.05, 0, 0],
      shoulderL: [0.9, 0.1, 0.4], elbowL: [-1.45, 0, -0.05], wristL: [0.05, 0, 0],
      thighR: [-0.15, 0.09, 0.05], kneeR: [0.34, 0, 0], footR: [-0.19, 0, 0],
      thighL: [0.17, -0.09, -0.05], kneeL: [0.27, 0, 0], footL: [-0.44, 0, 0],
      rootY: 0, spin: 0, rootTilt: 0, rootRoll: 0, hipsX: 0, hipsZ: 0,
    };
  }
  if (styleId === 'kai') {
    return {
      hips: [0.02, 0.06, 0], hipsY: 0, spine: [-0.02, 0.04, 0], chest: [-0.02, -0.04, 0], head: [0.03, 0.01, 0],
      shoulderR: [0.95, -0.1, -0.4], elbowR: [-1.66, 0, 0.05], wristR: [0.12, 0, 0],
      shoulderL: [1.04, 0.1, 0.38], elbowL: [-1.74, 0, -0.05], wristL: [0.12, 0, 0],
      thighR: [-0.16, 0.12, 0.09], kneeR: [0.34, 0, 0], footR: [-0.18, 0, -0.04],
      thighL: [0.18, -0.12, -0.09], kneeL: [0.27, 0, 0], footL: [-0.45, 0, 0.04],
      rootY: 0, spin: 0, rootTilt: 0, rootRoll: 0, hipsX: 0, hipsZ: 0,
    };
  }
  return {
    hips: [0.02, 0.1, 0], hipsY: 0, spine: [-0.03, 0.06, 0], chest: [-0.03, -0.06, 0], head: [0.03, 0.02, 0],
    shoulderR: [0.86, -0.1, -0.34], elbowR: [-1.56, 0, 0.06], wristR: [0.12, 0, 0],
    shoulderL: [1.0, 0.1, 0.32], elbowL: [-1.68, 0, -0.06], wristL: [0.12, 0, 0],
    thighR: [-0.17, 0.07, -0.04], kneeR: [0.33, 0, 0], footR: [-0.16, 0, 0.03],
    thighL: [0.19, -0.07, 0.04], kneeL: [0.26, 0, 0], footL: [-0.45, 0, -0.03],
    rootY: 0, spin: 0, rootTilt: 0, rootRoll: 0, hipsX: 0, hipsZ: 0,
  };
}

const ARRAY_KEYS = ['hips', 'spine', 'chest', 'head', 'shoulderR', 'elbowR', 'wristR', 'shoulderL', 'elbowL', 'wristL', 'thighR', 'kneeR', 'footR', 'thighL', 'kneeL', 'footL'];
const SCALAR_KEYS = ['hipsY', 'rootY', 'spin', 'rootTilt', 'rootRoll', 'hipsX', 'hipsZ'];

export class Character {
  constructor({ scene, style = 'lin', enemy = false, variant = 0, weapon = null, scale = 1, menu = false }) {
    this.scene = scene;
    this.styleId = style;
    this.enemy = enemy;
    this.variant = variant;
    this.weapon = weapon;
    this.isPlayer = !enemy;
    this.scale = scale;
    this.menu = menu;
    this.alive = true;
    this.dead = false;
    this.deathT = 0;
    this.time = Math.random() * 10;
    this.walkPhase = Math.random() * TAU;
    this.yaw = enemy ? Math.PI : 0;
    this.facingYaw = this.yaw;
    this.smoothSpeed = 9;
    this.action = null;
    this.hitTimer = 0;
    this.hitDir = 1;
    this.dodgeDir = 0;
    this.blocking = false;
    this.focusMode = false;
    this.afterimage = 0;
    this.moveSpeed = 0;

    this.base = baseGuard(style, enemy);
    this.pose = this.clonePose(this.base);
    this.target = this.clonePose(this.base);
    this.build(weapon);
  }

  clonePose(p) {
    const o = {};
    for (const k of ARRAY_KEYS) o[k] = [...p[k]];
    for (const k of SCALAR_KEYS) o[k] = p[k];
    return o;
  }

  build(weapon) {
    const g = geometries();
    const s = this.styleId;
    const enemy = this.enemy;
    const v = this.variant;

    let palette;
    if (enemy) {
      const variants = [
        { skin: 0x8d5b40, shirt: 0xb4ab96, pants: 0x2b2f2b, shoe: 0x151716, hair: 0x0b0c0b, band: 0x75251d, shirtless: false, boot: true },
        { skin: 0xa46c4c, shirt: 0x171c1c, pants: 0x25282c, shoe: 0x0c0d0d, hair: 0x080909, band: 0xa32a20, shirtless: false, boot: false, hood: true },
        { skin: 0x7c4b34, shirt: 0x7c4b34, pants: 0x342e28, shoe: 0x151310, hair: 0x0a0908, band: 0x7d2c22, shirtless: true, boot: true },
        { skin: 0xb07a58, shirt: 0x2f3e3a, pants: 0x2f3e3a, shoe: 0x121514, hair: 0x0a0a09, band: 0x5a1e18, shirtless: false, boot: true, jumpsuit: true },
        { skin: 0x966145, shirt: 0x3b3128, pants: 0x242522, shoe: 0x111211, hair: 0x0a0b0a, band: 0x8f2b20, shirtless: false, boot: true },
      ];
      palette = variants[v % variants.length];
    } else if (s === 'kai') {
      palette = {
        skin: 0xc78c68, shirt: 0xd5cfbd, pants: 0xc6c0b0, shoe: 0xc78c68, hair: 0x0c0c0b,
        band: 0x9d241c, trim: 0x171818, barefoot: true,
      };
    } else {
      palette = {
        skin: 0xb87b5f, shirt: 0x111414, pants: 0x252a28, shoe: 0x0b0d0c, hair: 0x0a0b0b,
        band: 0x9c1f1a, trim: 0xa91e18, sash: true, wraps: true,
      };
    }

    this.palette = palette;
    const skinMat = cachedMat(palette.skin, 0.62, 0.02);
    const shirtMat = cachedMat(palette.shirt, 0.9, 0.02);
    const pantsMat = cachedMat(palette.pants, 0.92, 0.02);
    const shoeMat = cachedMat(palette.shoe, 0.62, 0.08);
    const hairMat = cachedMat(palette.hair, 0.72, 0.02);
    const bandMat = cachedMat(palette.band, 0.8, 0.02);
    const beltMat = cachedMat(s === 'kai' ? 0x141414 : palette.trim, 0.72, 0.04);
    const whiteMat = cachedMat(0xd2c8b2, 0.86, 0.02);
    const darkMat = cachedMat(0x0c0d0c, 0.5, 0.02);
    const metalMat = cachedMat(0xb7bcc0, 0.24, 0.92);
    const woodMat = cachedMat(0x4b2f1f, 0.78, 0.05);

    this.materials = { skinMat, shirtMat, pantsMat, shoeMat, hairMat, bandMat, beltMat, whiteMat, darkMat, metalMat, woodMat };

    const root = new THREE.Group();
    root.name = `character-${s}-${v}`;
    root.scale.setScalar(this.scale);
    this.scene.add(root);
    this.root = root;

    const hips = new THREE.Group();
    hips.position.y = 0.9;
    root.add(hips);
    this.hips = hips;

    const pelvis = new THREE.Mesh(g.pelvis, pantsMat);
    hips.add(pelvis);
    this.pelvis = pelvis;
    const belt = new THREE.Mesh(g.belt, beltMat);
    belt.position.y = 0.055;
    hips.add(belt);
    this.belt = belt;

    if (palette.sash) {
      const tail = new THREE.Mesh(g.sashTail, bandMat);
      tail.position.set(0, 0.02, 0);
      hips.add(tail);
    }

    const spine = new THREE.Group();
    spine.position.y = 0.04;
    hips.add(spine);
    this.spine = spine;
    const lower = new THREE.Mesh(g.lowerTorso, shirtMat);
    spine.add(lower);
    this.lowerTorso = lower;

    const chest = new THREE.Group();
    chest.position.y = 0.25;
    spine.add(chest);
    this.chest = chest;
    const upper = new THREE.Mesh(g.upperTorso, shirtMat);
    chest.add(upper);
    this.upperTorso = upper;

    if (!enemy && s === 'lin') {
      const straps = new THREE.Mesh(g.strap, darkMat);
      chest.add(straps);
    }
    if (!enemy && s === 'kai') {
      const lapels = new THREE.Mesh(g.lapel, darkMat);
      chest.add(lapels);
    }
    if (enemy && palette.jumpsuit) {
      // simple chest zipper
      const zipper = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.27, 0.01), darkMat);
      zipper.position.set(0, 0.13, -0.142);
      chest.add(zipper);
    }

    // neck + head
    const neck = new THREE.Mesh(g.neck, skinMat);
    neck.position.y = 0.28;
    chest.add(neck);
    const headPivot = new THREE.Group();
    headPivot.position.y = 0.315;
    chest.add(headPivot);
    this.headPivot = headPivot;
    const head = new THREE.Mesh(g.head, skinMat);
    head.position.y = 0.132;
    headPivot.add(head);
    this.head = head;
    const eyes = new THREE.Mesh(g.eyeWhite, cachedMat(0xd7d0c3, 0.45, 0));
    eyes.position.y = 0.132;
    headPivot.add(eyes);
    const faceDark = new THREE.Mesh(g.faceDark, cachedMat(0x17110e, 0.8, 0));
    faceDark.position.y = 0.132;
    headPivot.add(faceDark);

    // hair / headwear
    let hairGeo = g.hairCap;
    if (enemy) {
      if (v === 0) hairGeo = null;
      else if (v === 1) hairGeo = g.hairCap;
      else if (v === 2) hairGeo = null;
      else if (v === 3) hairGeo = g.hairCap;
      else hairGeo = g.hairCap;
    } else if (s === 'lin') hairGeo = g.hairLin;
    else hairGeo = g.hairKai;
    if (hairGeo) {
      const hair = new THREE.Mesh(hairGeo, hairMat);
      hair.position.y = 0.132;
      headPivot.add(hair);
    }
    if (!enemy && s === 'kai') {
      const band = new THREE.Mesh(g.headband, bandMat);
      band.position.y = 0.132;
      headPivot.add(band);
    }
    if (enemy && v === 1) {
      const mask = new THREE.Mesh(g.bandanaMask, bandMat);
      mask.position.y = 0.132;
      headPivot.add(mask);
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.116, 0.116, 0.035, 10), bandMat);
      band.position.y = 0.17;
      headPivot.add(band);
    }
    if (enemy && v === 2) {
      const chain = new THREE.Mesh(g.chain, cachedMat(0x9a864f, 0.35, 0.75));
      chain.position.set(0, 0.0, 0);
      chest.add(chain);
    }

    // arms
    const armParts = {};
    for (const side of ['R', 'L']) {
      const sx = side === 'R' ? 0.232 : -0.232;
      const shoulder = new THREE.Group();
      shoulder.position.set(sx, 0.205, 0);
      chest.add(shoulder);
      const upperArmMat = (!enemy && s === 'kai') ? shirtMat : (enemy && !palette.shirtless && !palette.jumpsuit) ? shirtMat : skinMat;
      const upper = new THREE.Mesh(g.upperArm, upperArmMat);
      shoulder.add(upper);
      const elbow = new THREE.Group();
      elbow.position.y = -0.29;
      shoulder.add(elbow);
      const fore = new THREE.Mesh(g.forearm, skinMat);
      elbow.add(fore);
      if ((!enemy && s === 'lin') || (enemy && v === 2)) {
        const wrap = new THREE.Mesh(g.wrap, whiteMat);
        wrap.position.y = -0.015;
        elbow.add(wrap);
      }
      const hand = new THREE.Group();
      hand.position.y = -0.272;
      elbow.add(hand);
      const handMesh = new THREE.Mesh(side === 'R' ? g.handR : g.handL, skinMat);
      hand.add(handMesh);
      armParts[side] = { shoulder, elbow, hand };
    }
    this.shoulderR = armParts.R.shoulder;
    this.elbowR = armParts.R.elbow;
    this.handR = armParts.R.hand;
    this.shoulderL = armParts.L.shoulder;
    this.elbowL = armParts.L.elbow;
    this.handL = armParts.L.hand;

    // legs
    const legParts = {};
    for (const side of ['R', 'L']) {
      const sx = side === 'R' ? 0.105 : -0.105;
      const thighGroup = new THREE.Group();
      thighGroup.position.set(sx, -0.02, 0);
      hips.add(thighGroup);
      const thigh = new THREE.Mesh(g.thigh, pantsMat);
      thighGroup.add(thigh);
      const knee = new THREE.Group();
      knee.position.y = -0.43;
      thighGroup.add(knee);
      const shin = new THREE.Mesh(g.shin, palette.barefoot ? skinMat : pantsMat);
      knee.add(shin);
      const foot = new THREE.Group();
      foot.position.y = -0.42;
      knee.add(foot);
      const footMesh = new THREE.Mesh(g.foot, palette.barefoot ? skinMat : shoeMat);
      foot.add(footMesh);
      legParts[side] = { thigh: thighGroup, knee, foot };
    }
    this.thighR = legParts.R.thigh;
    this.kneeR = legParts.R.knee;
    this.footR = legParts.R.foot;
    this.thighL = legParts.L.thigh;
    this.kneeL = legParts.L.knee;
    this.footL = legParts.L.foot;

    // weapon
    this.machete = null;
    this.weaponTip = null;
    if (weapon === 'machete') {
      const group = new THREE.Group();
      const blade = new THREE.Mesh(g.bladeGeo, metalMat);
      blade.castShadow = false;
      group.add(blade);
      const handle = new THREE.Mesh(g.handleGeo, woodMat);
      group.add(handle);
      const guard = new THREE.Mesh(g.guardGeo, cachedMat(0x303231, 0.4, 0.8));
      group.add(guard);
      const glint = new THREE.Sprite(new THREE.SpriteMaterial({
        map: makeGlowSpriteTexture(), color: 0xbfd6d3, transparent: true, opacity: 0.18,
        blending: THREE.AdditiveBlending, depthWrite: false,
      }));
      glint.scale.set(0.18, 0.5, 1);
      glint.position.set(0.02, 0.58, 0);
      group.add(glint);
      group.position.set(0.01, -0.055, 0.0);
      group.rotation.x = -1.22;
      this.handR.add(group);
      this.machete = group;
      this.weaponTip = new THREE.Object3D();
      this.weaponTip.position.set(0.02, 0.66, 0);
      group.add(this.weaponTip);
    }

    // fake contact shadow
    const shadowMat = new THREE.MeshBasicMaterial({
      map: getShadowTexture(), transparent: true, opacity: 0.7, depthWrite: false, color: 0x000000,
    });
    this.shadow = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 1.15), shadowMat);
    this.shadow.rotation.x = -Math.PI / 2;
    this.shadow.position.y = 0.012;
    this.shadow.renderOrder = 2;
    this.scene.add(this.shadow);

    this.root.position.set(0, 0, 0);
  }

  setFacing(yaw) { this.facingYaw = yaw; }

  setBlocking(v) {
    if (this.blocking !== v) {
      this.blocking = v;
      if (v) this.smoothSpeed = 16;
    }
  }

  playAction(type, data) {
    this.action = { type, data, t: 0, done: false, duration: data.duration, hitDone: false };
    this.smoothSpeed = type === 'hit' ? 26 : type === 'dodge' ? 20 : 25;
    if (data && data.keys) {
      this.moveKeys = data.keys.map(([t, o]) => {
        const full = this.clonePose(this.base);
        for (const k of ARRAY_KEYS) if (o[k]) full[k] = o[k].slice();
        for (const k of SCALAR_KEYS) if (o[k] !== undefined) full[k] = o[k];
        return { t, pose: full };
      });
    }
  }

  clearAction() {
    this.action = null;
    this.moveKeys = null;
    this.smoothSpeed = 11;
  }

  hurt(dir = 1) {
    this.hitTimer = 0.36;
    this.hitDir = dir;
    this.smoothSpeed = 28;
  }

  dodge(dir = 0) {
    this.dodgeDir = dir;
    this.playAction('dodge', { duration: 0.42 });
  }

  die(dir = 1) {
    if (this.dead) return;
    this.dead = true;
    this.alive = false;
    this.deathT = 0;
    this.deathDir = dir;
    this.action = null;
    this.blocking = false;
    this.smoothSpeed = 15;
    this.root.rotation.z = 0;
  }

  sampleKeys(keys, t) {
    if (t <= keys[0].t) return keys[0].pose;
    if (t >= keys[keys.length - 1].t) return keys[keys.length - 1].pose;
    for (let i = 0; i < keys.length - 1; i++) {
      const a = keys[i], b = keys[i + 1];
      if (t >= a.t && t <= b.t) {
        const u = ease((t - a.t) / Math.max(0.0001, b.t - a.t));
        const p = {};
        for (const k of ARRAY_KEYS) p[k] = [
          a.pose[k][0] + (b.pose[k][0] - a.pose[k][0]) * u,
          a.pose[k][1] + (b.pose[k][1] - a.pose[k][1]) * u,
          a.pose[k][2] + (b.pose[k][2] - a.pose[k][2]) * u,
        ];
        for (const k of SCALAR_KEYS) p[k] = a.pose[k] + (b.pose[k] - a.pose[k]) * u;
        return p;
      }
    }
    return keys[keys.length - 1].pose;
  }

  computeTarget(dt) {
    const base = this.base;
    let target = this.clonePose(base);
    const time = this.time;
    const action = this.action;

    if (this.dead) {
      this.deathT += dt;
      const p = Math.min(1, this.deathT * 2.6);
      target = this.clonePose(base);
      target.hipsY = -0.12 - p * 0.08;
      target.spine = [0.15 * p, 0.1 * p, 0.2 * p];
      target.chest = [0.2 * p, 0.2 * p, 0.25 * p];
      target.head = [0.25 * p, 0.3 * p, 0.2 * p];
      target.shoulderR = [0.5 - p * 0.4, 0.2, -0.9];
      target.elbowR = [-0.6, 0, 0];
      target.shoulderL = [0.4 - p * 0.3, -0.2, 0.8];
      target.elbowL = [-0.5, 0, 0];
      target.thighR = [-0.1, 0.2, 0.2];
      target.kneeR = [0.7, 0, 0];
      target.thighL = [0.1, -0.2, -0.15];
      target.kneeL = [0.5, 0, 0];
      target.rootTilt = p * 1.48;
      target.rootRoll = (this.deathDir || 1) * p * 0.14;
      target.rootY = 0.02;
      return target;
    }

    if (action) {
      action.t += dt;
      if (action.t >= action.duration) action.done = true;
      if (action.type === 'dodge') {
        const p = clamp(action.t / action.duration, 0, 1);
        const crouch = Math.sin(Math.min(1, p * 1.4) * Math.PI) * 0.12;
        target.hipsY = -0.16 - crouch;
        target.spine = [0.1 + Math.sin(p * Math.PI) * 0.18, 0.1 * this.dodgeDir, 0.28 * this.dodgeDir];
        target.chest = [0.05, 0.15 * this.dodgeDir, 0.2 * this.dodgeDir];
        target.head = [-0.1, 0.2 * this.dodgeDir, 0.1 * this.dodgeDir];
        target.shoulderR = [1.35, -0.1, -0.55];
        target.elbowR = [-2.2, 0, 0];
        target.shoulderL = [1.4, 0.1, 0.5];
        target.elbowL = [-2.25, 0, 0];
        target.thighR = [-0.2 + 0.25 * p, 0.1, 0.08];
        target.kneeR = [0.65, 0, 0];
        target.thighL = [0.2 - 0.1 * p, -0.1, -0.08];
        target.kneeL = [0.7, 0, 0];
        return target;
      }
      if (action.type === 'hit') {
        const p = Math.sin(clamp(action.t / action.duration, 0, 1) * Math.PI);
        target.hipsY = -0.04;
        target.spine = [0.24 * p * this.hitDir, 0.12 * p * this.hitDir, 0.12 * p * this.hitDir];
        target.chest = [0.25 * p, 0.22 * p, 0.15 * p];
        target.head = [0.3 * p, 0.25 * p, 0.1 * p];
        target.shoulderR = [0.7 - p * 0.3, -0.1, -0.7];
        target.elbowR = [-1.1, 0, 0];
        target.shoulderL = [0.8 - p * 0.2, 0.1, 0.6];
        target.elbowL = [-1.2, 0, 0];
        return target;
      }
      if (action.type === 'block') {
        target.hipsY = -0.08;
        target.spine = [0.08, 0.02, 0];
        target.chest = [0.1, 0, 0];
        target.head = [0.1, 0, 0];
        target.shoulderR = [1.42, -0.12, -0.6];
        target.elbowR = [-2.15, 0, 0.1];
        target.wristR = [0.3, 0, 0];
        target.shoulderL = [1.5, 0.12, 0.56];
        target.elbowL = [-2.2, 0, -0.1];
        target.wristL = [0.3, 0, 0];
        target.thighR = [-0.12, 0.08, 0.06];
        target.kneeR = [0.42, 0, 0];
        target.thighL = [0.2, -0.08, -0.06];
        target.kneeL = [0.34, 0, 0];
        return target;
      }
      if (action.type === 'attack' || action.type === 'finisher') {
        if (this.moveKeys) {
          const p = this.sampleKeys(this.moveKeys, action.t);
          return p;
        }
      }
      if (action.type === 'windup' || action.type === 'enemyAttack') {
        if (this.moveKeys) return this.sampleKeys(this.moveKeys, action.t);
      }
    }

    if (this.hitTimer > 0) {
      this.hitTimer -= dt;
      const p = clamp(this.hitTimer / 0.36, 0, 1);
      target.spine = [0.2 * p * this.hitDir, 0.08 * p, 0.1 * p];
      target.chest = [0.2 * p, 0.14 * p, 0.1 * p];
      target.head = [0.24 * p, 0.2 * p, 0.06 * p];
      target.shoulderR = [0.9 - p * 0.2, -0.1, -0.5];
      target.elbowR = [-1.3, 0, 0];
      target.shoulderL = [1.0 - p * 0.1, 0.1, 0.5];
      target.elbowL = [-1.45, 0, 0];
      return target;
    }

    if (this.blocking) {
      target.hipsY = -0.07;
      target.spine = [0.06, 0.01, 0];
      target.chest = [0.08, 0, 0];
      target.head = [0.06, 0, 0];
      target.shoulderR = [1.38, -0.12, -0.58];
      target.elbowR = [-2.08, 0, 0.1];
      target.wristR = [0.25, 0, 0];
      target.shoulderL = [1.46, 0.12, 0.54];
      target.elbowL = [-2.12, 0, -0.1];
      target.wristL = [0.25, 0, 0];
      target.thighR = [-0.12, 0.08, 0.06];
      target.kneeR = [0.42, 0, 0];
      target.thighL = [0.2, -0.08, -0.06];
      target.kneeL = [0.34, 0, 0];
      return target;
    }

    if (this.moveSpeed > 0.15) {
      this.walkPhase += dt * (4.3 + this.moveSpeed * 1.65);
      const ph = this.walkPhase;
      const stride = Math.sin(ph);
      const bob = Math.abs(Math.sin(ph * 2)) * 0.022;
      target.hipsY = -0.03 - bob;
      target.hips = [base.hips[0], base.hips[1] + stride * 0.07, base.hips[2]];
      target.spine = [base.spine[0] - 0.035, base.spine[1] - stride * 0.05, base.spine[2] + Math.sin(ph) * 0.02];
      target.chest = [base.chest[0], base.chest[1] - stride * 0.08, base.chest[2] + Math.sin(ph * 2) * 0.018];
      target.head = [base.head[0] + Math.sin(ph * 2) * 0.01, base.head[1] + stride * 0.03, base.head[2]];
      target.thighR = [base.thighR[0] + stride * 0.5, base.thighR[1], base.thighR[2]];
      target.thighL = [base.thighL[0] - stride * 0.5, base.thighL[1], base.thighL[2]];
      target.kneeR = [base.kneeR[0] + Math.max(0, -stride) * 0.72, 0, 0];
      target.kneeL = [base.kneeL[0] + Math.max(0, stride) * 0.72, 0, 0];
      target.footR = [base.footR[0] - stride * 0.3, 0, base.footR[2]];
      target.footL = [base.footL[0] + stride * 0.3, 0, base.footL[2]];
      target.shoulderR = [base.shoulderR[0] - stride * 0.08, base.shoulderR[1], base.shoulderR[2]];
      target.shoulderL = [base.shoulderL[0] + stride * 0.08, base.shoulderL[1], base.shoulderL[2]];
      return target;
    }

    // idle breathing and micro-sway
    const breathe = Math.sin(time * 1.8);
    const sway = Math.sin(time * 0.8);
    target.hipsY = base.hipsY + breathe * 0.006;
    target.spine = [base.spine[0] + breathe * 0.008, base.spine[1] + sway * 0.015, base.spine[2]];
    target.chest = [base.chest[0] + breathe * 0.01, base.chest[1] - sway * 0.018, base.chest[2]];
    target.head = [base.head[0] + breathe * 0.008, base.head[1] + sway * 0.02, base.head[2]];
    target.shoulderR = [base.shoulderR[0] + breathe * 0.014, base.shoulderR[1], base.shoulderR[2]];
    target.shoulderL = [base.shoulderL[0] - breathe * 0.012, base.shoulderL[1], base.shoulderL[2]];
    return target;
  }

  update(dt) {
    this.time += dt;
    const target = this.computeTarget(dt);
    const k = 1 - Math.exp(-dt * this.smoothSpeed);
    for (const key of ARRAY_KEYS) {
      const cur = this.pose[key], tar = target[key];
      cur[0] += (tar[0] - cur[0]) * k;
      cur[1] += (tar[1] - cur[1]) * k;
      cur[2] += (tar[2] - cur[2]) * k;
    }
    for (const key of SCALAR_KEYS) {
      this.pose[key] += (target[key] - this.pose[key]) * k;
    }
    if (this.dead) this.pose.rootTilt = target.rootTilt;
    this.applyPose();
  }

  applyPose() {
    const p = this.pose;
    this.hips.position.y = 0.9 + p.hipsY;
    this.hips.position.x = p.hipsX;
    this.hips.position.z = p.hipsZ;
    this.hips.rotation.set(p.hips[0], p.hips[1], p.hips[2]);
    this.spine.rotation.set(p.spine[0], p.spine[1], p.spine[2]);
    this.chest.rotation.set(p.chest[0], p.chest[1], p.chest[2]);
    this.headPivot.rotation.set(p.head[0], p.head[1], p.head[2]);
    this.shoulderR.rotation.set(p.shoulderR[0], p.shoulderR[1], p.shoulderR[2]);
    this.elbowR.rotation.set(p.elbowR[0], p.elbowR[1], p.elbowR[2]);
    this.shoulderL.rotation.set(p.shoulderL[0], p.shoulderL[1], p.shoulderL[2]);
    this.elbowL.rotation.set(p.elbowL[0], p.elbowL[1], p.elbowL[2]);
    this.handR.rotation.set(p.wristR[0], p.wristR[1], p.wristR[2]);
    this.handL.rotation.set(p.wristL[0], p.wristL[1], p.wristL[2]);
    this.thighR.rotation.set(p.thighR[0], p.thighR[1], p.thighR[2]);
    this.kneeR.rotation.set(p.kneeR[0], p.kneeR[1], p.kneeR[2]);
    this.footR.rotation.set(p.footR[0], p.footR[1], p.footR[2]);
    this.thighL.rotation.set(p.thighL[0], p.thighL[1], p.thighL[2]);
    this.kneeL.rotation.set(p.kneeL[0], p.kneeL[1], p.kneeL[2]);
    this.footL.rotation.set(p.footL[0], p.footL[1], p.footL[2]);
    this.root.rotation.set(p.rootTilt, this.facingYaw + p.spin * TAU, p.rootRoll);
    this.root.position.y = p.rootY;
    this.shadow.position.set(this.root.position.x, 0.014, this.root.position.z);
    const deadFade = this.dead ? Math.max(0, 1 - this.deathT / 3.8) : 1;
    this.shadow.material.opacity = 0.65 * deadFade * Math.max(0.3, 1 - p.rootY * 2);
    const sh = 1 + Math.max(0, p.rootY) * 0.5;
    this.shadow.scale.set(sh, sh, sh);
    if (this.dead) {
      this.root.position.y = p.rootY + 0.02;
      this.shadow.position.y = 0.014;
    }
  }

  getWeaponTip(out = new THREE.Vector3()) {
    if (!this.weaponTip) return out.copy(this.root.position).setY(1.2);
    this.weaponTip.getWorldPosition(out);
    return out;
  }

  setOpacity(o) {
    this.root.traverse((m) => {
      if (m.isMesh && m.material) {
        if (!m.material.userData._transparent) {
          m.material.userData._transparent = true;
          m.material.transparent = true;
          m.material.depthWrite = o > 0.6;
        }
        m.material.opacity = o;
      }
    });
    this.shadow.material.opacity = o * 0.6;
  }

  dispose() {
    this.scene.remove(this.root);
    this.scene.remove(this.shadow);
    this.shadow.geometry.dispose();
    this.shadow.material.dispose();
  }
}

let shadowTex = null;
function getShadowTexture() {
  if (!shadowTex) shadowTex = makeShadowTexture();
  return shadowTex;
}
let glowSpriteTex = null;
function makeGlowSpriteTexture() {
  if (glowSpriteTex) return glowSpriteTex;
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.3, 'rgba(200,230,230,.45)');
  g.addColorStop(1, 'rgba(150,200,200,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  glowSpriteTex = new THREE.CanvasTexture(c);
  glowSpriteTex.colorSpace = THREE.SRGBColorSpace;
  return glowSpriteTex;
}

export function createEnemyAttackData(kind) {
  return ENEMY_ATTACKS[kind] || ENEMY_ATTACKS.hook;
}

export { STYLES };
