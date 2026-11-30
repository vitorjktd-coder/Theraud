import * as THREE from 'three';
import {
  makeWallTexture, makeFloorTexture, makeCeilingTexture, makeDoorTexture,
  makeBloodDecal, makeGraffiti, makeSignTexture, makeGlowTexture,
  makePosterTexture, makeTapeTexture,
} from './textures.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);

function box(w, h, d, mat, x, y, z, parent = null) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  if (parent) parent.add(m);
  return m;
}

function freeze(mesh) {
  mesh.updateMatrix();
  mesh.matrixAutoUpdate = false;
  return mesh;
}

function makePuddleTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(18,31,30,.75)');
  g.addColorStop(0.65, 'rgba(15,24,24,.35)');
  g.addColorStop(1, 'rgba(10,16,16,0)');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.ellipse(64, 64, 58, 38, 0, 0, Math.PI * 2); ctx.fill();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function buildWorld(scene, renderer) {
  const root = new THREE.Group();
  root.name = 'corridor';
  scene.add(root);

  const maxAniso = Math.min(4, renderer.capabilities.getMaxAnisotropy());

  const wallTex = makeWallTexture(4);
  wallTex.anisotropy = maxAniso;
  const wallTexB = makeWallTexture(11);
  wallTexB.anisotropy = maxAniso;
  const floorTex = makeFloorTexture(7);
  floorTex.anisotropy = maxAniso;
  const ceilTex = makeCeilingTexture(9);
  ceilTex.anisotropy = maxAniso;

  const wallMat = new THREE.MeshStandardMaterial({ map: wallTex, roughness: 0.92, metalness: 0.02 });
  const wallMatB = new THREE.MeshStandardMaterial({ map: wallTexB, roughness: 0.95, metalness: 0.02, color: 0xb2b4a4 });
  const floorMat = new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.72, metalness: 0.14, color: 0x9a9d91 });
  const ceilMat = new THREE.MeshStandardMaterial({ map: ceilTex, roughness: 1, metalness: 0, color: 0x878a7e });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0x222a24, roughness: 0.82, metalness: 0.12 });
  const darkMetal = new THREE.MeshStandardMaterial({ color: 0x1d2423, roughness: 0.5, metalness: 0.7 });
  const rustMetal = new THREE.MeshStandardMaterial({ color: 0x4a3428, roughness: 0.72, metalness: 0.5 });
  const porcelain = new THREE.MeshStandardMaterial({ color: 0x9b9d8e, roughness: 0.45, metalness: 0.05 });
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x3a2a1e, roughness: 0.88 });
  const paperMat = new THREE.MeshStandardMaterial({ color: 0xb8b09a, roughness: 0.95, side: THREE.DoubleSide });
  const blackMat = new THREE.MeshBasicMaterial({ color: 0x030404 });

  // ---------- shell ----------
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 42), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, 0, -7);
  root.add(freeze(floor));

  const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 42), ceilMat);
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.set(0, 4.2, -7);
  root.add(freeze(ceiling));

  const leftWall = box(0.28, 4.2, 42, wallMat, -3.34, 2.1, -7, root);
  leftWall.material = wallMat;
  freeze(leftWall);
  const rightWall = box(0.28, 4.2, 42, wallMatB, 3.34, 2.1, -7, root);
  freeze(rightWall);

  // wainscot panels
  const wainscotL = box(0.09, 1.1, 42, trimMat, -3.18, 0.56, -7, root); freeze(wainscotL);
  const wainscotR = box(0.09, 1.1, 42, trimMat, 3.18, 0.56, -7, root); freeze(wainscotR);
  const railL = box(0.14, 0.07, 42, new THREE.MeshStandardMaterial({ color: 0x5a4a35, roughness: 0.7 }), -3.14, 1.12, -7, root); freeze(railL);
  const railR = box(0.14, 0.07, 42, railL.material, 3.14, 1.12, -7, root); freeze(railR);

  // baseboards
  box(0.15, 0.14, 42, new THREE.MeshStandardMaterial({ color: 0x161a16, roughness: 0.9 }), -3.14, 0.07, -7, root);
  box(0.15, 0.14, 42, new THREE.MeshStandardMaterial({ color: 0x161a16, roughness: 0.9 }), 3.14, 0.07, -7, root);

  // concrete columns and ceiling beams
  const beamMat = new THREE.MeshStandardMaterial({ color: 0x3d3f36, roughness: 0.92 });
  for (let z = 11; z >= -21; z -= 4) {
    const beam = box(6.65, 0.2, 0.3, beamMat, 0, 4.05, z, root);
    freeze(beam);
    if (z !== 11) {
      const colL = box(0.24, 4.1, 0.32, beamMat, -3.12, 2.05, z, root);
      const colR = box(0.24, 4.1, 0.32, beamMat, 3.12, 2.05, z, root);
      freeze(colL); freeze(colR);
    }
  }

  // ---------- doors ----------
  const doorNumbers = [901, 903, 905, 907, 902, 904, 906, 908];
  const doorZ = [8.2, 2.8, -2.6, -8.0, 5.5, 0.0, -5.3, -10.7];
  const doorMats = doorNumbers.map((n, i) => new THREE.MeshStandardMaterial({ map: makeDoorTexture(String(n), i % 3), roughness: 0.82, metalness: 0.08 }));
  const doorFrameMat = new THREE.MeshStandardMaterial({ color: 0x2a2b25, roughness: 0.75 });
  for (let i = 0; i < 8; i++) {
    const side = i < 4 ? -1 : 1;
    const x = side * 3.14;
    const z = doorZ[i];
    const frame = new THREE.Group();
    frame.position.set(x, 0, z);
    frame.rotation.y = side < 0 ? Math.PI / 2 : -Math.PI / 2;
    const jambL = box(0.1, 2.3, 0.12, doorFrameMat, -0.57, 1.15, 0, frame);
    const jambR = box(0.1, 2.3, 0.12, doorFrameMat, 0.57, 1.15, 0, frame);
    const head = box(1.25, 0.12, 0.12, doorFrameMat, 0, 2.3, 0, frame);
    freeze(jambL); freeze(jambR); freeze(head);
    const door = new THREE.Mesh(new THREE.BoxGeometry(1.02, 2.18, 0.06), doorMats[i]);
    door.position.set(0, 1.09, 0.02);
    frame.add(freeze(door));
    root.add(freeze(frame));
  }

  // one door hanging open, a dark room beyond
  const openDoorFrame = new THREE.Group();
  openDoorFrame.position.set(-3.2, 0, -14.1);
  openDoorFrame.rotation.y = Math.PI / 2;
  const voidBox = box(1.25, 2.35, 2.2, blackMat, 0, 1.15, -1.1, openDoorFrame);
  freeze(voidBox);
  const openDoor = new THREE.Mesh(new THREE.BoxGeometry(1.04, 2.2, 0.07), doorMats[5]);
  openDoor.position.set(-0.45, 1.1, 0.5);
  openDoor.rotation.y = -0.85;
  openDoorFrame.add(openDoor);
  root.add(freeze(openDoorFrame));

  // ---------- ceiling lights ----------
  const fixtures = [];
  const lightZ = [10, 6, 2, -2, -6, -10, -14, -18, -21.5];
  const flickerStates = [0.2, 1, 0.62, 0.06, 1, 0.78, 0.1, 1, 0.45];
  const housingMat = new THREE.MeshStandardMaterial({ color: 0x252923, roughness: 0.5, metalness: 0.65 });
  const glowTex = makeGlowTexture('222,255,225');
  const redGlowTex = makeGlowTexture('255,55,30');
  const cyanGlowTex = makeGlowTexture('100,220,220');
  const pointLights = [];
  const activeLightZs = [10, 2, -6, -14, -21.5];
  const lightColors = [0xd9f2d4, 0xd9f2d4, 0xcfe8c8, 0xcfe8c8, 0xff321c];
  for (let i = 0; i < lightZ.length; i++) {
    const z = lightZ[i];
    const group = new THREE.Group();
    group.position.set(0, 3.93, z);
    const housing = box(0.24, 0.1, 1.9, housingMat, 0, 0.09, 0, group);
    freeze(housing);
    const tubeMat = new THREE.MeshStandardMaterial({
      color: 0xeafce6, emissive: 0xcfffc8, emissiveIntensity: flickerStates[i] * 4.5,
      roughness: 0.3, metalness: 0.1,
    });
    const tube = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.055, 1.62), tubeMat);
    tube.position.y = 0.035;
    group.add(tube);
    const end1 = box(0.15, 0.08, 0.1, housingMat, 0, 0.04, 0.88, group);
    const end2 = box(0.15, 0.08, 0.1, housingMat, 0, 0.04, -0.88, group);
    freeze(end1); freeze(end2);
    // hanging rods
    box(0.025, 0.24, 0.025, darkMetal, -0.25, 0.18, 0.6, group);
    box(0.025, 0.24, 0.025, darkMetal, 0.25, 0.18, 0.6, group);

    const glowMat = new THREE.SpriteMaterial({
      map: glowTex, color: i === 8 ? 0xff4422 : 0xd9ffd2, transparent: true,
      opacity: 0.15 + flickerStates[i] * 0.25, blending: THREE.AdditiveBlending, depthWrite: false,
    });
    const glow = new THREE.Sprite(glowMat);
    glow.scale.set(2.2, 0.85, 1);
    glow.position.y = 0.02;
    group.add(glow);

    const coneMat = new THREE.MeshBasicMaterial({
      color: i === 8 ? 0xff3a22 : 0xcfffd4, transparent: true, opacity: 0.017 + flickerStates[i] * 0.026,
      blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide,
    });
    const cone = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 1.55, 3.9, 12, 1, true), coneMat);
    cone.position.y = -1.95;
    group.add(cone);

    root.add(group);
    fixtures.push({ group, tubeMat, glowMat, coneMat, base: flickerStates[i], phase: i * 1.7, dead: flickerStates[i] < 0.12, z });

    if (activeLightZs.includes(z)) {
      const isRed = i === 8;
      const light = new THREE.PointLight(isRed ? 0xff2b18 : 0xe2f6da, isRed ? 17 : 14, isRed ? 9 : 11, 1.65);
      light.position.set(0, 3.6, z);
      scene.add(light);
      pointLights.push({ light, base: isRed ? 17 : 14, fixture: fixtures[fixtures.length - 1], phase: i * 0.9, red: isRed });
    }
  }

  // red exit sign at far end
  const exitGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: redGlowTex, color: 0xff2a18, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false }));
  exitGlow.position.set(0, 3.3, -21.6);
  exitGlow.scale.set(4.5, 2.2, 1);
  root.add(exitGlow);
  const exitMat = new THREE.MeshStandardMaterial({ map: makeSignTexture('EXIT', 'STAIRWELL 9', '#ff6b54'), emissive: 0xff2b18, emissiveIntensity: 2.3, roughness: 0.5 });
  const exitSign = new THREE.Mesh(new THREE.PlaneGeometry(1.25, 0.62), exitMat);
  exitSign.position.set(0, 3.42, -21.55);
  root.add(exitSign);

  // far elevator doors
  const elevatorMat = new THREE.MeshStandardMaterial({ color: 0x343b39, roughness: 0.48, metalness: 0.7 });
  const elevator = box(2.3, 2.55, 0.12, elevatorMat, 0, 1.28, -21.85, root);
  freeze(elevator);
  box(0.035, 2.3, 0.02, blackMat, 0, 1.28, -21.77, root);
  const elevatorGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0xffb364, transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false }));
  elevatorGlow.position.set(0.7, 2.7, -21.7);
  elevatorGlow.scale.set(0.8, 0.8, 1);
  root.add(elevatorGlow);

  // end wall
  const endWall = box(6.9, 4.2, 0.25, wallMatB, 0, 2.1, -21.98, root);
  freeze(endWall);
  // near wall (behind menu camera) to close the corridor
  const nearWall = box(6.9, 4.2, 0.25, wallMat, 0, 2.1, 13.9, root);
  freeze(nearWall);

  // ---------- pipes & cables ----------
  const pipeMat = new THREE.MeshStandardMaterial({ color: 0x4a4034, roughness: 0.58, metalness: 0.45 });
  const pipeGeo = new THREE.CylinderGeometry(0.055, 0.055, 38, 7);
  for (const [x, y, r] of [[2.85, 3.58, 0.045], [2.7, 3.45, 0.035], [-2.82, 3.52, 0.05]]) {
    const pipe = new THREE.Mesh(pipeGeo, pipeMat);
    pipe.rotation.x = Math.PI / 2;
    pipe.position.set(x, y, -6);
    root.add(freeze(pipe));
  }
  const cableMat = new THREE.MeshStandardMaterial({ color: 0x0c0e0c, roughness: 0.8 });
  for (let i = 0; i < 5; i++) {
    const pts = [];
    for (let z = 12; z > -20; z -= 4) {
      pts.push(V(-2.6 + i * 0.16, 3.82 - Math.sin((z + i * 3) * 0.55) * 0.12, z));
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 20, 0.012 + i * 0.003, 4, false), cableMat);
    root.add(freeze(tube));
  }

  // junction boxes / vents
  const ventMat = new THREE.MeshStandardMaterial({ color: 0x242b27, roughness: 0.6, metalness: 0.4 });
  for (let i = 0; i < 6; i++) {
    const z = 6 - i * 4.2;
    const side = i % 2 === 0 ? 1 : -1;
    const vent = box(0.08, 0.62, 0.9, ventMat, side * 3.17, 2.9, z, root);
    freeze(vent);
    for (let s = 0; s < 5; s++) {
      box(0.03, 0.03, 0.72, blackMat, side * 3.125, 2.68 + s * 0.1, z, root);
    }
  }
  for (let i = 0; i < 4; i++) {
    const side = i % 2 ? 1 : -1;
    const z = 3.5 - i * 6.4;
    box(0.14, 0.5, 0.38, ventMat, side * 3.17, 2.0, z, root);
    box(0.02, 0.16, 0.2, new THREE.MeshStandardMaterial({ color: 0x7a261e, emissive: 0x3b0a06, emissiveIntensity: 1 }), side * 3.09, 2.05, z, root);
  }

  // fire extinguisher
  const extMat = new THREE.MeshStandardMaterial({ color: 0x8c1a13, roughness: 0.55, metalness: 0.2 });
  const ext = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.58, 8), extMat);
  ext.position.set(-3.02, 0.38, 3.6);
  root.add(ext);
  box(0.05, 0.05, 0.12, darkMetal, -3.02, 0.7, 3.55, root);

  // ---------- graffiti & signs ----------
  const graffitiData = [
    { text: '武', x: -3.155, y: 2.35, z: 3.4, ry: Math.PI / 2, s: 2.2, color: '#b43a2e', vert: false },
    { text: 'NO WAY OUT', x: 3.155, y: 2.45, z: -3.5, ry: -Math.PI / 2, s: 2.4, color: '#c8bca4' },
    { text: '9F', x: 3.155, y: 2.0, z: 6.2, ry: -Math.PI / 2, s: 1.25, color: '#cf4c3e' },
    { text: '地獄', x: -3.155, y: 2.7, z: -11.0, ry: Math.PI / 2, s: 2.0, color: '#9f2a20' },
    { text: 'RUN', x: 3.155, y: 1.65, z: -15.4, ry: -Math.PI / 2, s: 1.25, color: '#c7bda8' },
  ];
  for (const g of graffitiData) {
    const mat = new THREE.MeshBasicMaterial({ map: makeGraffiti(g.text, g.color, g.vert), transparent: true, opacity: 0.9, depthWrite: false, side: THREE.DoubleSide });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(g.s, g.s), mat);
    m.position.set(g.x, g.y, g.z);
    m.rotation.y = g.ry;
    root.add(freeze(m));
  }

  const posterMat = new THREE.MeshStandardMaterial({ map: makePosterTexture(), roughness: 0.9 });
  for (const [x, z, ry, s] of [[3.15, -7.2, -Math.PI / 2, 0.55], [-3.15, 0.7, Math.PI / 2, 0.48], [3.15, 10.1, -Math.PI / 2, 0.5]]) {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(s, s * 1.5), posterMat);
    p.position.set(x, 2.25, z); p.rotation.y = ry;
    root.add(freeze(p));
  }
  const tapeMat = new THREE.MeshBasicMaterial({ map: makeTapeTexture(), transparent: true, opacity: 0.55 });
  for (const [x, y, z, ry] of [[3.14, 3.0, -7.2, -Math.PI / 2], [-3.14, 3.0, 0.7, Math.PI / 2]]) {
    const t = new THREE.Mesh(new THREE.PlaneGeometry(0.14, 0.6), tapeMat);
    t.position.set(x, y, z); t.rotation.y = ry;
    root.add(freeze(t));
  }

  // ---------- debris ----------
  const puddleTex = makePuddleTexture();
  const puddleMat = new THREE.MeshStandardMaterial({
    map: puddleTex, transparent: true, roughness: 0.08, metalness: 0.7,
    color: 0x3a4b48, depthWrite: false, opacity: 0.85, side: THREE.DoubleSide,
  });
  const puddlePositions = [[-1.8, 0.012, 6.4, 1.5, 0.8, 0.4], [1.4, 0.012, -1.8, 1.1, 0.5, 2.2], [-0.4, 0.012, -9.8, 1.8, 0.7, 1.1], [2.2, 0.012, -16.2, 0.8, 0.4, 0.8]];
  for (const [x, y, z, sx, sz, r] of puddlePositions) {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(sx, sz), puddleMat);
    p.rotation.x = -Math.PI / 2; p.rotation.z = r;
    p.position.set(x, y, z);
    root.add(freeze(p));
  }

  const bloodMat = new THREE.MeshBasicMaterial({ map: makeBloodDecal(12), transparent: true, opacity: 0.76, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
  const bloodPositions = [[1.9, 0.013, 1.2, 1.3, 0.9], [-0.9, 0.013, -4.5, 1.8, 1.2], [0.5, 0.013, -12.3, 2.1, 1.5], [-2.0, 0.013, -17.2, 1.4, 1.0], [2.6, 0.013, 7.4, 0.9, 0.7]];
  for (const [x, y, z, sx, sz] of bloodPositions) {
    const b = new THREE.Mesh(new THREE.PlaneGeometry(sx, sz), bloodMat);
    b.rotation.x = -Math.PI / 2; b.rotation.z = Math.random() * 6;
    b.position.set(x, y, z);
    root.add(freeze(b));
  }
  // blood smear on wall
  const wallBlood = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 2.3), new THREE.MeshBasicMaterial({ map: makeBloodDecal(19), transparent: true, opacity: 0.5, depthWrite: false }));
  wallBlood.position.set(3.14, 1.35, 2.3); wallBlood.rotation.y = -Math.PI / 2; wallBlood.rotation.z = 0.3;
  root.add(freeze(wallBlood));

  // scattered papers
  const paperGeo = new THREE.PlaneGeometry(0.21, 0.3);
  for (let i = 0; i < 26; i++) {
    const p = new THREE.Mesh(paperGeo, paperMat);
    p.rotation.x = -Math.PI / 2;
    p.rotation.z = Math.random() * Math.PI;
    p.position.set((Math.random() - 0.5) * 5.8, 0.015 + Math.random() * 0.004, 10 - Math.random() * 29);
    root.add(freeze(p));
  }

  // trash bags
  const bagMat = new THREE.MeshStandardMaterial({ color: 0x101311, roughness: 0.35, metalness: 0.15 });
  for (let i = 0; i < 8; i++) {
    const g = new THREE.Group();
    const s = 0.18 + Math.random() * 0.15;
    const bag = new THREE.Mesh(new THREE.IcosahedronGeometry(s, 1), bagMat);
    bag.scale.y = 0.8 + Math.random() * 0.3;
    bag.position.y = s * 0.7;
    g.add(bag);
    g.position.set((i % 2 ? 1 : -1) * (2.55 + Math.random() * 0.35), 0, 9 - Math.random() * 27);
    root.add(g);
  }

  // cardboard boxes
  const cardMat = new THREE.MeshStandardMaterial({ color: 0x7b6244, roughness: 0.95 });
  for (const [x, z, s, r] of [[-2.55, 5.6, 0.42, 0.2], [2.6, -8.7, 0.5, -0.15], [-2.7, -15.6, 0.36, 0.4], [2.5, 9.1, 0.3, 0.1]]) {
    const b = new THREE.Mesh(new THREE.BoxGeometry(s, s * 0.85, s * 0.8), cardMat);
    b.position.set(x, s * 0.42, z); b.rotation.y = r;
    root.add(freeze(b));
  }

  // broken chair
  const chair = new THREE.Group();
  chair.position.set(2.3, 0, -12.2); chair.rotation.y = -0.5; chair.rotation.z = 0.12;
  const legGeo = new THREE.BoxGeometry(0.05, 0.48, 0.05);
  for (const [x, z] of [[-0.2, -0.2], [0.2, -0.2], [-0.2, 0.2], [0.2, 0.2]]) {
    const leg = new THREE.Mesh(legGeo, darkMetal); leg.position.set(x, 0.24, z); chair.add(leg);
  }
  const seat = box(0.48, 0.05, 0.46, woodMat, 0, 0.5, 0, chair);
  const back = box(0.48, 0.55, 0.05, woodMat, 0, 0.8, 0.2, chair); back.rotation.x = -0.2;
  root.add(chair);

  // shell casings
  const brass = new THREE.MeshStandardMaterial({ color: 0xa88945, roughness: 0.3, metalness: 0.85 });
  const casingGeo = new THREE.CylinderGeometry(0.008, 0.008, 0.035, 5);
  for (let i = 0; i < 18; i++) {
    const c = new THREE.Mesh(casingGeo, brass);
    c.rotation.z = Math.PI / 2; c.rotation.y = Math.random() * 6;
    c.position.set((Math.random() - 0.5) * 4.4, 0.018, -15 + Math.random() * 12);
    root.add(freeze(c));
  }

  // broken fluorescent on floor
  const broken = new THREE.Group();
  broken.position.set(-1.2, 0.02, -7.4); broken.rotation.y = 0.6;
  const brokenTube = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.06, 1.3), new THREE.MeshStandardMaterial({ color: 0xcbd8c2, roughness: 0.2, emissive: 0x9bffb0, emissiveIntensity: 0.15 }));
  broken.add(brokenTube);
  for (let i = 0; i < 5; i++) {
    const shard = new THREE.Mesh(new THREE.TetrahedronGeometry(0.04 + Math.random() * 0.04), brokenTube.material);
    shard.position.set((Math.random() - 0.5) * 1.2, 0.02, (Math.random() - 0.5) * 0.8);
    shard.rotation.set(Math.random() * 3, Math.random() * 3, Math.random() * 3);
    broken.add(shard);
  }
  root.add(broken);

  // ---------- dust ----------
  const dustCount = 320;
  const dustPos = new Float32Array(dustCount * 3);
  const dustSpeed = new Float32Array(dustCount);
  const dustPhase = new Float32Array(dustCount);
  const dustSize = new Float32Array(dustCount);
  for (let i = 0; i < dustCount; i++) {
    dustPos[i * 3] = (Math.random() - 0.5) * 5.8;
    dustPos[i * 3 + 1] = 0.15 + Math.random() * 3.9;
    dustPos[i * 3 + 2] = 12 - Math.random() * 33;
    dustSpeed[i] = 0.08 + Math.random() * 0.35;
    dustPhase[i] = Math.random() * Math.PI * 2;
    dustSize[i] = 0.35 + Math.random() * 1.1;
  }
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
  dustGeo.setAttribute('aSpeed', new THREE.BufferAttribute(dustSpeed, 1));
  dustGeo.setAttribute('aPhase', new THREE.BufferAttribute(dustPhase, 1));
  dustGeo.setAttribute('aSize', new THREE.BufferAttribute(dustSize, 1));
  const dustMat = new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uPixelRatio: { value: Math.min(devicePixelRatio, 1.1) } },
    vertexShader: `
      uniform float uTime; uniform float uPixelRatio;
      attribute float aSpeed; attribute float aPhase; attribute float aSize;
      varying float vAlpha;
      void main() {
        vec3 p = position;
        p.y += sin(uTime * aSpeed + aPhase) * 0.13;
        p.x += cos(uTime * aSpeed * 0.6 + aPhase) * 0.08;
        p.z += sin(uTime * aSpeed * 0.4 + aPhase * 2.0) * 0.1;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = aSize * uPixelRatio * (42.0 / max(1.0, -mv.z));
        vAlpha = smoothstep(0.8, 3.0, -mv.z) * (0.35 + 0.65 * (0.5 + 0.5 * sin(uTime * 1.7 + aPhase)));
      }
    `,
    fragmentShader: `
      varying float vAlpha;
      void main() {
        float d = length(gl_PointCoord - 0.5);
        if (d > 0.5) discard;
        float a = smoothstep(0.5, 0.05, d) * vAlpha * 0.22;
        gl_FragColor = vec4(0.86, 0.92, 0.78, a);
      }
    `,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  });
  const dust = new THREE.Points(dustGeo, dustMat);
  dust.frustumCulled = false;
  root.add(dust);

  // ---------- lights ----------
  const hemi = new THREE.HemisphereLight(0x6e8a86, 0x120e0b, 0.92);
  scene.add(hemi);
  const fill = new THREE.DirectionalLight(0x9bb8ad, 0.46);
  fill.position.set(2.4, 5.2, 7);
  scene.add(fill);
  const backFill = new THREE.DirectionalLight(0x6b3a2e, 0.22);
  backFill.position.set(-3, 3.2, -12);
  scene.add(backFill);
  const redEnd = new THREE.PointLight(0xff2b18, 20, 11, 1.8);
  redEnd.position.set(0, 2.7, -20.5);
  scene.add(redEnd);

  // cool shaft from open doorway
  const doorwayGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: cyanGlowTex, color: 0x55c9c5, transparent: true, opacity: 0.23, blending: THREE.AdditiveBlending, depthWrite: false }));
  doorwayGlow.position.set(-3.0, 1.1, -14.1);
  doorwayGlow.scale.set(1.6, 2.2, 1);
  root.add(doorwayGlow);
  const doorwayLight = new THREE.PointLight(0x54b9b4, 6, 5.5, 1.9);
  doorwayLight.position.set(-2.55, 1.6, -14.1);
  scene.add(doorwayLight);

  scene.background = new THREE.Color(0x070b0b);
  scene.fog = new THREE.FogExp2(0x080d0d, 0.033);

  const menuSpot = new THREE.SpotLight(0xffd9bb, 40, 12, 0.5, 0.6, 1.7);
  menuSpot.position.set(1.1, 4.0, 9.0);
  menuSpot.target.position.set(0.8, 1.0, 4.2);
  scene.add(menuSpot, menuSpot.target);
  menuSpot.intensity = 0;

  const menuRim = new THREE.SpotLight(0xff3d27, 16, 8, 0.6, 0.7, 1.8);
  menuRim.position.set(-1.8, 2.9, 2.0);
  menuRim.target.position.set(0.6, 1.1, 4.3);
  scene.add(menuRim, menuRim.target);
  menuRim.intensity = 0;

  // faint foreground haze planes
  const hazeMat = new THREE.MeshBasicMaterial({ color: 0xb9d6c6, transparent: true, opacity: 0.012, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  for (let i = 0; i < 3; i++) {
    const haze = new THREE.Mesh(new THREE.PlaneGeometry(6.2, 4), hazeMat);
    haze.position.set(0, 2.1, -2 - i * 7);
    root.add(haze);
  }

  let time = 0;
  const flickerTmp = { v: 0 };
  function update(dt, elapsed) {
    time += dt;
    dustMat.uniforms.uTime.value = elapsed;
    for (let i = 0; i < fixtures.length; i++) {
      const f = fixtures[i];
      let v = f.base;
      if (f.dead) {
        v = 0.02 + (Math.random() < 0.004 ? 0.35 : 0);
      } else if (f.base < 0.8) {
        const n = Math.sin(elapsed * 17 + f.phase) * Math.sin(elapsed * 5.3 + f.phase * 2) + Math.sin(elapsed * 41 + f.phase * 4) * 0.3;
        v = f.base * (0.45 + 0.55 * Math.max(0, n));
        if (Math.sin(elapsed * 0.37 + f.phase) > 0.97) v *= 0.15;
      } else {
        v = f.base * (0.92 + Math.sin(elapsed * 31 + f.phase) * 0.04 + Math.sin(elapsed * 2.1 + f.phase) * 0.05);
      }
      flickerTmp.v = v;
      f.tubeMat.emissiveIntensity = 0.35 + v * 5.2;
      f.glowMat.opacity = 0.025 + v * 0.34;
      f.coneMat.opacity = 0.004 + v * 0.032;
    }
    for (const p of pointLights) {
      const fv = p.fixture.tubeMat.emissiveIntensity / 5.5;
      p.light.intensity = p.base * (0.12 + fv * 0.95);
    }
    redEnd.intensity = 17 + Math.sin(elapsed * 1.6) * 3.2 + Math.sin(elapsed * 7.3) * 0.7;
    doorwayLight.intensity = 5.2 + Math.sin(elapsed * 3.1) * 0.7;
    exitGlow.material.opacity = 0.45 + Math.sin(elapsed * 1.3) * 0.1;
    if (menuSpot.intensity > 0) menuRim.intensity = 14 + Math.sin(elapsed * 2.2) * 2.5;
  }

  function setMenuLighting(active) {
    menuSpot.intensity = active ? 52 : 0;
    menuRim.intensity = active ? 16 : 0;
  }

  return { root, update, fixtures, pointLights, setMenuLighting, menuSpot, menuRim, bounds: { minX: -2.35, maxX: 2.35, minZ: -18.2, maxZ: 9.6 } };
}
