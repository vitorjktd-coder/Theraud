import * as THREE from 'three';
import { makeBloodDecal } from './textures.js';

const MAX_SPARKS = 720;
const MAX_BLOOD = 380;

function makeParticles(scene, max, additive) {
  const geo = new THREE.BufferGeometry();
  const pos = new Float32Array(max * 3);
  const col = new Float32Array(max * 3);
  const alpha = new Float32Array(max);
  const size = new Float32Array(max);
  pos.fill(0);
  for (let i = 0; i < max; i++) pos[i * 3 + 1] = -100;
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('aColor', new THREE.BufferAttribute(col, 3));
  geo.setAttribute('aAlpha', new THREE.BufferAttribute(alpha, 1));
  geo.setAttribute('aSize', new THREE.BufferAttribute(size, 1));
  const material = new THREE.ShaderMaterial({
    uniforms: { uPixelRatio: { value: Math.min(devicePixelRatio, 2) } },
    vertexShader: `
      attribute float aAlpha; attribute float aSize; attribute vec3 aColor;
      varying vec3 vColor; varying float vAlpha;
      uniform float uPixelRatio;
      void main() {
        vColor = aColor; vAlpha = aAlpha;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = aSize * uPixelRatio * (21.0 / max(0.5, -mv.z));
      }
    `,
    fragmentShader: `
      varying vec3 vColor; varying float vAlpha;
      void main() {
        float d = length(gl_PointCoord - 0.5);
        if (d > 0.5) discard;
        float a = smoothstep(0.5, 0.06, d) * vAlpha;
        gl_FragColor = vec4(vColor, a);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
  });
  const points = new THREE.Points(geo, material);
  points.frustumCulled = false;
  points.renderOrder = additive ? 5 : 4;
  scene.add(points);
  const particles = [];
  for (let i = 0; i < max; i++) {
    particles.push({ alive: false, life: 0, maxLife: 1, vx: 0, vy: 0, vz: 0, gravity: 0, drag: 0, size: 1, color: new THREE.Color(), alpha: 1 });
  }
  return { points, geo, particles, max, cursor: 0, attrPos: geo.attributes.position, attrCol: geo.attributes.aColor, attrA: geo.attributes.aAlpha, attrS: geo.attributes.aSize, pos, col, alpha, size };
}

export class Effects {
  constructor(scene, camera, renderer) {
    this.scene = scene;
    this.camera = camera;
    this.renderer = renderer;
    this.sparks = makeParticles(scene, MAX_SPARKS, true);
    this.blood = makeParticles(scene, MAX_BLOOD, false);
    this.rings = [];
    this.slashes = [];
    this.lights = [];
    this.decals = [];
    this.speedLines = [];
    this.hitPulses = [];
    this.time = 0;
    this.trauma = 0;
    this.fovKick = 0;
    this.rollKick = 0;
    this.shakeOffset = new THREE.Vector3();
    this.flashEl = document.getElementById('flash');
    this.fxCanvas = document.getElementById('fx-canvas');
    this.fx = this.fxCanvas.getContext('2d');
    this.damageLayer = document.createElement('div');
    this.damageLayer.className = 'damage-layer';
    document.getElementById('app').appendChild(this.damageLayer);
    this.damageNumbers = [];
    this.resize();
    this.initPools();
    this.bloodTexture = makeBloodDecal(31);
    this.bloodTexture2 = makeBloodDecal(44);
  }

  initPools() {
    const ringGeo = new THREE.RingGeometry(0.9, 1, 40);
    for (let i = 0; i < 14; i++) {
      const m = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({
        color: 0xffb27d, transparent: true, opacity: 0, blending: THREE.AdditiveBlending,
        depthWrite: false, side: THREE.DoubleSide,
      }));
      m.visible = false;
      m.renderOrder = 6;
      this.scene.add(m);
      this.rings.push({ mesh: m, life: 0, maxLife: 1, from: 0.2, to: 2, spin: 0 });
    }
    const slashGeo = new THREE.RingGeometry(0.34, 0.95, 26, 1, 0, 2.1);
    for (let i = 0; i < 8; i++) {
      const m = new THREE.Mesh(slashGeo, new THREE.MeshBasicMaterial({
        color: 0xffd7b0, transparent: true, opacity: 0, blending: THREE.AdditiveBlending,
        depthWrite: false, side: THREE.DoubleSide,
      }));
      m.visible = false;
      m.renderOrder = 7;
      this.scene.add(m);
      this.slashes.push({ mesh: m, life: 0, maxLife: 0.25, rot: 0 });
    }
    for (let i = 0; i < 4; i++) {
      const light = new THREE.PointLight(0xffb070, 0, 5.5, 2);
      light.visible = false;
      this.scene.add(light);
      this.lights.push({ light, life: 0, maxLife: 0.16, power: 0 });
    }
  }

  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    this.dpr = dpr;
    this.fxCanvas.width = Math.floor(innerWidth * dpr);
    this.fxCanvas.height = Math.floor(innerHeight * dpr);
    this.fx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.w = innerWidth;
    this.h = innerHeight;
  }

  spawn(pool, x, y, z, vx, vy, vz, life, size, color, gravity = 0, drag = 0) {
    const p = pool.particles[pool.cursor];
    pool.cursor = (pool.cursor + 1) % pool.max;
    p.alive = true;
    p.life = life;
    p.maxLife = life;
    p.vx = vx; p.vy = vy; p.vz = vz;
    p.gravity = gravity;
    p.drag = drag;
    p.size = size;
    p.color.set(color);
    p.alpha = 1;
    p.x = x; p.y = y; p.z = z;
    p.spin = Math.random() * Math.PI * 2;
    return p;
  }

  impact(point, normal = new THREE.Vector3(0, 0, 1), heavy = false, style = 'lin') {
    const color = style === 'kai' ? 0xffd18b : 0xffb079;
    const count = heavy ? 26 : 15;
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const b = (Math.random() - 0.5) * Math.PI;
      const speed = (heavy ? 2.6 : 1.7) * (0.4 + Math.random());
      const nx = Math.cos(a) * Math.cos(b), ny = Math.sin(b), nz = Math.sin(a) * Math.cos(b);
      this.spawn(this.sparks, point.x, point.y, point.z,
        nx * speed + normal.x * 0.8, ny * speed + 0.8, nz * speed + normal.z * 0.8,
        (heavy ? 0.32 : 0.22) + Math.random() * 0.2, (heavy ? 2.4 : 1.7) + Math.random() * 1.8,
        i % 4 === 0 ? 0xffffff : color, -5.5, 1.7);
    }
    // blood
    const bcount = heavy ? 16 : 8;
    for (let i = 0; i < bcount; i++) {
      const a = Math.random() * Math.PI * 2;
      const speed = 0.7 + Math.random() * (heavy ? 2.2 : 1.4);
      this.spawn(this.blood, point.x, point.y, point.z,
        Math.cos(a) * speed + normal.x * 0.4, Math.random() * 1.8, Math.sin(a) * speed + normal.z * 0.4,
        0.5 + Math.random() * 0.4, 1.5 + Math.random() * 2.4,
        Math.random() < 0.5 ? 0x6e0b06 : 0x8d130b, -9.5, 1.2);
    }
    this.shockwave(point, normal, color, heavy ? 1.35 : 0.85, heavy);
    this.impactLight(point, color, heavy ? 24 : 13);
    this.addTrauma(heavy ? 0.55 : 0.28);
    this.fovKick += heavy ? -3.5 : -1.4;
    this.speedPulse(point, heavy, color);
  }

  blockImpact(point, normal) {
    for (let i = 0; i < 12; i++) {
      const a = Math.random() * Math.PI * 2;
      this.spawn(this.sparks, point.x, point.y, point.z,
        Math.cos(a) * 2.2, Math.random() * 2.2, Math.sin(a) * 2.2,
        0.2 + Math.random() * 0.2, 1.4 + Math.random() * 1.2, i % 3 ? 0xbde6e3 : 0xffffff, -6, 1.5);
    }
    this.shockwave(point, normal, 0xbde6e3, 0.55, false);
    this.impactLight(point, 0xa8e7e2, 9);
    this.addTrauma(0.15);
    this.fovKick += -0.6;
  }

  parry(point, normal) {
    this.blockImpact(point, normal);
    for (let i = 0; i < 20; i++) {
      const a = Math.random() * Math.PI * 2;
      this.spawn(this.sparks, point.x, point.y, point.z,
        Math.cos(a) * 3.2, Math.random() * 2.5, Math.sin(a) * 3.2,
        0.3 + Math.random() * 0.25, 1.8 + Math.random() * 1.4, 0xd8fffa, -4, 2.2);
    }
    this.shockwave(point, normal, 0xd8fffa, 1.0, true);
    this.addTrauma(0.4);
    this.fovKick -= 2;
  }

  groundImpact(x, z, heavy = false) {
    const p = new THREE.Vector3(x, 0.03, z);
    this.shockwave(p, new THREE.Vector3(0, 1, 0), 0xc6b38d, heavy ? 1.6 : 0.9, heavy, true);
    for (let i = 0; i < (heavy ? 18 : 8); i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 0.8 + Math.random() * 1.8;
      this.spawn(this.sparks, x, 0.04, z, Math.cos(a) * sp, 0.4 + Math.random() * 1.2, Math.sin(a) * sp,
        0.35 + Math.random() * 0.3, 1.2 + Math.random() * 1.8, 0x9c917c, -2.5, 1.4);
    }
  }

  shockwave(point, normal, color, size = 1, heavy = false, ground = false) {
    const r = this.rings.find(o => o.life <= 0);
    if (!r) return;
    r.mesh.visible = true;
    r.mesh.position.copy(point);
    if (ground) {
      r.mesh.quaternion.setFromEuler(new THREE.Euler(-Math.PI / 2, 0, Math.random() * 6));
    } else {
      r.mesh.lookAt(this.camera.position);
    }
    r.mesh.material.color.set(color);
    r.mesh.material.opacity = heavy ? 0.4 : 0.24;
    r.life = r.maxLife = heavy ? 0.24 : 0.15;
    r.from = 0.08;
    r.to = size * (heavy ? 0.86 : 0.55);
    r.spin = (Math.random() - 0.5) * 2;
    r.mesh.scale.setScalar(0.1);
    r.ground = ground;
  }

  slashArc(position, color = 0xffcf9e, size = 1.2, rot = 0, flip = 1) {
    const s = this.slashes.find(o => o.life <= 0);
    if (!s) return;
    s.mesh.visible = true;
    s.mesh.position.copy(position);
    s.mesh.lookAt(this.camera.position);
    s.mesh.rotateZ(rot);
    s.mesh.scale.set(size * flip, size, size);
    s.mesh.material.color.set(color);
    s.mesh.material.opacity = 0.85;
    s.life = s.maxLife = 0.24;
    s.rot = rot;
  }

  impactLight(point, color, power) {
    const l = this.lights.find(o => o.life <= 0);
    if (!l) return;
    l.light.visible = true;
    l.light.position.copy(point);
    l.light.color.set(color);
    l.light.intensity = power;
    l.life = l.maxLife = 0.16;
    l.power = power;
  }

  speedPulse(worldPoint, heavy, color) {
    const v = worldPoint.clone().project(this.camera);
    const x = (v.x * 0.5 + 0.5) * this.w;
    const y = (-v.y * 0.5 + 0.5) * this.h;
    const count = heavy ? 20 : 8;
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      this.speedLines.push({
        x, y, angle,
        len: (heavy ? 80 : 36) + Math.random() * (heavy ? 220 : 90),
        width: 0.5 + Math.random() * (heavy ? 2 : 1),
        life: 1, maxLife: 0.16 + Math.random() * 0.12,
        color: Math.random() < 0.2 ? '#fff' : (color === 0xffd18b ? 'rgba(255,210,145,.75)' : 'rgba(255,185,145,.75)'),
        speed: 4 + Math.random() * 8,
      });
    }
    this.hitPulses.push({ x, y, life: 1, maxLife: heavy ? 0.34 : 0.2, radius: heavy ? 190 : 100, color: heavy ? '255,175,120' : '255,210,180' });
  }

  addTrauma(v) { this.trauma = Math.min(1, this.trauma + v); }
  addFov(v) { this.fovKick += v; }
  addRoll(v) { this.rollKick += v; }

  flash(kind = 'hit') {
    const el = this.flashEl;
    el.className = '';
    void el.offsetWidth;
    el.classList.add(kind);
  }

  damageNumber(pos, value, type = 'normal') {
    if (this.damageNumbers.length > 16) {
      const old = this.damageNumbers.shift();
      old.el.remove();
    }
    const el = document.createElement('div');
    el.className = `damage-number ${type}`;
    el.textContent = type === 'crit' ? `${value}` : `${value}`;
    if (type === 'crit') el.innerHTML = `${value}<small>CRIT</small>`;
    this.damageLayer.appendChild(el);
    this.damageNumbers.push({ el, pos: pos.clone().add(new THREE.Vector3((Math.random() - 0.5) * 0.5, 0.1, 0)), life: 1, maxLife: 0.85 });
  }

  bloodDecal(x, z, scale = 1, rot = Math.random() * Math.PI * 2) {
    if (this.decals.length > 20) {
      const d = this.decals.shift();
      this.scene.remove(d);
      d.material.dispose();
    }
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1.2 * scale, 0.9 * scale), new THREE.MeshBasicMaterial({
      map: Math.random() < 0.5 ? this.bloodTexture : this.bloodTexture2,
      transparent: true, opacity: 0.58, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3,
      color: 0xa09a90,
    }));
    m.rotation.x = -Math.PI / 2;
    m.rotation.z = rot;
    m.position.set(x, 0.016, z);
    this.scene.add(m);
    this.decals.push(m);
  }

  update(dt) {
    this.time += dt;
    // particles
    for (const pool of [this.sparks, this.blood]) {
      for (let i = 0; i < pool.max; i++) {
        const p = pool.particles[i];
        if (!p.alive) continue;
        p.life -= dt;
        if (p.life <= 0) {
          p.alive = false;
          pool.pos[i * 3 + 1] = -100;
          pool.alpha[i] = 0;
          continue;
        }
        const drag = Math.max(0, 1 - p.drag * dt);
        p.vx *= drag; p.vz *= drag;
        p.vy = p.vy * drag + p.gravity * dt;
        p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
        if (p.y < 0.02) { p.y = 0.02; p.vy *= -0.24; p.vx *= 0.55; p.vz *= 0.55; }
        const a = Math.max(0, p.life / p.maxLife);
        pool.pos[i * 3] = p.x; pool.pos[i * 3 + 1] = p.y; pool.pos[i * 3 + 2] = p.z;
        pool.col[i * 3] = p.color.r; pool.col[i * 3 + 1] = p.color.g; pool.col[i * 3 + 2] = p.color.b;
        pool.alpha[i] = a;
        pool.size[i] = p.size * (0.35 + a * 0.65);
      }
      pool.attrPos.needsUpdate = true;
      pool.attrCol.needsUpdate = true;
      pool.attrA.needsUpdate = true;
      pool.attrS.needsUpdate = true;
    }
    // rings
    for (const r of this.rings) {
      if (r.life <= 0) continue;
      r.life -= dt;
      if (r.life <= 0) { r.mesh.visible = false; continue; }
      const p = 1 - r.life / r.maxLife;
      const s = r.from + (r.to - r.from) * (1 - Math.pow(1 - p, 2));
      r.mesh.scale.setScalar(s);
      r.mesh.material.opacity = (1 - p) * (r.ground ? 0.26 : 0.38);
      if (r.ground) r.mesh.rotation.z += r.spin * dt;
    }
    for (const s of this.slashes) {
      if (s.life <= 0) continue;
      s.life -= dt;
      if (s.life <= 0) { s.mesh.visible = false; continue; }
      const p = 1 - s.life / s.maxLife;
      s.mesh.material.opacity = (1 - p) * 0.9;
      s.mesh.rotateZ(dt * 4.5 * (s.mesh.scale.x > 0 ? 1 : -1));
      s.mesh.scale.multiplyScalar(1 + dt * 1.4);
    }
    for (const l of this.lights) {
      if (l.life <= 0) continue;
      l.life -= dt;
      if (l.life <= 0) { l.light.visible = false; continue; }
      l.light.intensity = l.power * (l.life / l.maxLife);
    }
    // damage numbers
    for (let i = this.damageNumbers.length - 1; i >= 0; i--) {
      const d = this.damageNumbers[i];
      d.life -= dt;
      if (d.life <= 0) { d.el.remove(); this.damageNumbers.splice(i, 1); continue; }
      const p = d.life / d.maxLife;
      const v = d.pos.clone().project(this.camera);
      if (v.z > 1) { d.el.style.opacity = 0; continue; }
      const x = (v.x * 0.5 + 0.5) * this.w;
      const y = (-v.y * 0.5 + 0.5) * this.h;
      d.el.style.transform = `translate3d(${x}px, ${y - (1 - p) * 46}px, 0) translate(-50%, -50%) scale(${0.8 + p * 0.45})`;
      d.el.style.opacity = Math.min(1, p * 2.2);
    }
    // trauma and fov recovery
    this.trauma = Math.max(0, this.trauma - dt * 2.1);
    this.fovKick *= Math.exp(-dt * 9);
    this.rollKick *= Math.exp(-dt * 8);
    const t = this.trauma * this.trauma;
    const tt = this.time * 37;
    this.shakeOffset.set(
      (Math.sin(tt * 1.1) + Math.sin(tt * 2.3) * 0.4) * 0.12 * t,
      (Math.cos(tt * 1.4) + Math.sin(tt * 1.9) * 0.5) * 0.1 * t,
      (Math.sin(tt * 0.9) + Math.cos(tt * 2.6) * 0.4) * 0.06 * t,
    );
    this.drawOverlay(dt);
  }

  drawOverlay(dt) {
    const ctx = this.fx;
    ctx.clearRect(0, 0, this.w, this.h);
    ctx.globalCompositeOperation = 'lighter';
    for (let i = this.speedLines.length - 1; i >= 0; i--) {
      const l = this.speedLines[i];
      l.life -= dt / l.maxLife;
      if (l.life <= 0) { this.speedLines.splice(i, 1); continue; }
      const a = Math.min(1, l.life) * 0.55;
      const x2 = l.x + Math.cos(l.angle) * l.len;
      const y2 = l.y + Math.sin(l.angle) * l.len;
      ctx.strokeStyle = l.color;
      ctx.globalAlpha = a;
      ctx.lineWidth = l.width;
      ctx.beginPath(); ctx.moveTo(l.x, l.y); ctx.lineTo(x2, y2); ctx.stroke();
    }
    for (let i = this.hitPulses.length - 1; i >= 0; i--) {
      const p = this.hitPulses[i];
      p.life -= dt / p.maxLife;
      if (p.life <= 0) { this.hitPulses.splice(i, 1); continue; }
      const prog = 1 - p.life;
      ctx.globalAlpha = p.life * 0.5;
      const grad = ctx.createRadialGradient(p.x, p.y, p.radius * prog * 0.2, p.x, p.y, p.radius * (0.5 + prog));
      grad.addColorStop(0, `rgba(${p.color},0)`);
      grad.addColorStop(0.7, `rgba(${p.color},.18)`);
      grad.addColorStop(1, `rgba(${p.color},0)`);
      ctx.fillStyle = grad;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.radius * (0.5 + prog), 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  }
}
