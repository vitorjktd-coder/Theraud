// Move library. Keys are partial pose overrides; missing joints inherit guard stance.
const g = (v) => v;

export const STYLES = {
  lin: {
    id: 'lin',
    name: 'LIN WEI',
    style: 'WING CHUN',
    city: 'HONG KONG',
    glyph: '詠',
    color: '#e43227',
    focus: '#ff5a3e',
    maxHealth: 100,
    speed: 3.35,
    reach: 1.62,
    moves: {
      light: [
        {
          id: 'chain1', name: 'CHAIN PUNCH', label: 'CHAIN PUNCH', duration: 0.36, hitAt: 0.15, damage: 8.2,
          range: 1.55, arc: 1.05, knockback: 0.35, hitstun: 0.32, lunge: 0.34, sound: 'whoosh',
          camera: { fov: -2.4, shake: 0.28, roll: -0.012, kick: 0.035, punch: 1 },
          keys: [
            [0.0, {}],
            [0.10, { chest: [-0.03, 0.34, 0.04], spine: [-0.06, 0.14, 0], shoulderR: [1.5, -0.06, -0.16], elbowR: [-0.1, 0, 0], wristR: [0, 0, 0], shoulderL: [1.18, 0.15, 0.5], elbowL: [-1.95, 0, 0], hipsY: -0.02 }],
            [0.19, { chest: [-0.03, 0.37, 0.04], spine: [-0.07, 0.15, 0], shoulderR: [1.56, -0.06, -0.1], elbowR: [0.02, 0, 0], wristR: [0, 0, 0], shoulderL: [1.18, 0.15, 0.5], elbowL: [-1.95, 0, 0], hipsY: -0.03 }],
            [0.27, { chest: [-0.02, 0.17, 0.02], spine: [-0.04, 0.06, 0], shoulderR: [1.28, -0.06, -0.3], elbowR: [-0.6, 0, 0], shoulderL: [1.18, 0.15, 0.5], elbowL: [-1.9, 0, 0] }],
            [0.36, {}],
          ],
        },
        {
          id: 'chain2', name: 'CHAIN PUNCH', label: 'CHAIN PUNCH', duration: 0.34, hitAt: 0.14, damage: 8.6,
          range: 1.58, arc: 1.1, knockback: 0.4, hitstun: 0.32, lunge: 0.32, sound: 'whoosh',
          camera: { fov: -2.2, shake: 0.3, roll: 0.012, kick: 0.03, punch: 1 },
          keys: [
            [0.0, {}],
            [0.09, { chest: [-0.03, -0.34, -0.04], spine: [-0.06, -0.15, 0], shoulderL: [1.52, 0.05, 0.16], elbowL: [-0.08, 0, 0], wristL: [0, 0, 0], shoulderR: [1.2, -0.12, -0.48], elbowR: [-1.9, 0, 0], hipsY: -0.02 }],
            [0.18, { chest: [-0.03, -0.38, -0.04], spine: [-0.07, -0.16, 0], shoulderL: [1.58, 0.05, 0.1], elbowL: [0.03, 0, 0], wristL: [0, 0, 0], shoulderR: [1.2, -0.12, -0.48], elbowR: [-1.9, 0, 0], hipsY: -0.03 }],
            [0.26, { chest: [-0.02, -0.18, -0.02], spine: [-0.04, -0.07, 0], shoulderL: [1.3, 0.05, 0.3], elbowL: [-0.55, 0, 0], shoulderR: [1.2, -0.12, -0.48], elbowR: [-1.9, 0, 0] }],
            [0.34, {}],
          ],
        },
        {
          id: 'chain3', name: 'PALM STRIKE', label: 'PALM STRIKE', duration: 0.48, hitAt: 0.2, damage: 13, range: 1.7,
          arc: 1.2, knockback: 1.8, hitstun: 0.5, lunge: 0.5, sound: 'heavy', heavy: true,
          camera: { fov: -5.5, shake: 0.58, roll: -0.026, kick: 0.08, punch: 1.3 },
          keys: [
            [0.0, {}],
            [0.1, { chest: [0.02, 0.1, 0], spine: [0.02, 0.04, 0], shoulderR: [0.9, -0.2, -0.55], elbowR: [-1.4, 0, 0], hipsY: -0.08 }],
            [0.22, { chest: [-0.14, 0.42, 0.02], spine: [-0.12, 0.2, 0], shoulderR: [1.46, -0.05, -0.1], elbowR: [0.12, 0, 0], wristR: [-0.5, 0, 0], shoulderL: [1.3, 0.1, 0.42], elbowL: [-1.75, 0, 0], hipsY: 0.0, thighL: [0.26, -0.08, 0], kneeL: [0.28, 0, 0] }],
            [0.3, { chest: [-0.1, 0.38, 0.02], spine: [-0.08, 0.18, 0], shoulderR: [1.43, -0.05, -0.12], elbowR: [0.05, 0, 0], wristR: [-0.5, 0, 0], shoulderL: [1.3, 0.1, 0.42], elbowL: [-1.75, 0, 0] }],
            [0.48, {}],
          ],
        },
      ],
      heavy: {
        id: 'trapknee', name: 'TRAP & KNEE', label: 'TRAP & KNEE', duration: 0.82, hitAt: 0.42, damage: 24,
        range: 1.6, arc: 1.25, knockback: 2.5, hitstun: 0.8, lunge: 0.42, sound: 'heavy', heavy: true,
        camera: { fov: -8, shake: 0.82, roll: 0.035, kick: 0.14, punch: 1.6 },
        keys: [
          [0.0, {}],
          [0.14, { chest: [-0.08, 0.28, 0], spine: [-0.06, 0.12, 0], shoulderR: [1.42, -0.1, -0.24], elbowR: [-0.48, 0, 0], shoulderL: [1.45, 0.1, 0.24], elbowL: [-0.5, 0, 0], hipsY: -0.06 }],
          [0.28, { chest: [-0.02, 0.2, 0], spine: [0.08, 0.08, 0], shoulderR: [1.5, -0.05, -0.16], elbowR: [-0.1, 0, 0], shoulderL: [1.5, 0.05, 0.16], elbowL: [-0.1, 0, 0], hipsY: -0.04, thighR: [0.55, 0.05, 0.06], kneeR: [0.8, 0, 0] }],
          [0.42, { chest: [0.08, 0.14, 0], spine: [0.16, 0.05, 0], shoulderR: [1.22, -0.12, -0.4], elbowR: [-0.7, 0, 0], shoulderL: [1.18, 0.12, 0.4], elbowL: [-0.8, 0, 0], hipsY: 0.12, thighR: [1.32, 0.06, 0.04], kneeR: [-1.38, 0, 0], footR: [0.5, 0, 0], thighL: [0.05, -0.06, 0], kneeL: [0.25, 0, 0] }],
          [0.52, { chest: [0.02, 0.18, 0], spine: [0.1, 0.06, 0], shoulderR: [1.3, -0.1, -0.35], elbowR: [-0.8, 0, 0], shoulderL: [1.3, 0.1, 0.35], elbowL: [-0.9, 0, 0], hipsY: 0.04, thighR: [0.8, 0.06, 0.04], kneeR: [-0.6, 0, 0], footR: [0.25, 0, 0] }],
          [0.68, { hipsY: -0.1, thighR: [-0.16, 0.08, 0.03], kneeR: [0.5, 0, 0], footR: [-0.25, 0, 0] }],
          [0.82, {}],
        ],
      },
      finisher: {
        id: 'wufinisher', name: 'THE LAST WORD', duration: 2.15, hitAt: 1.1, damage: 999,
        keys: [
          [0, {}],
          [0.15, { chest: [-0.06, 0.25, 0], shoulderR: [1.45, -0.1, -0.25], elbowR: [-0.3, 0, 0], shoulderL: [1.45, 0.1, 0.25], elbowL: [-0.3, 0, 0], hipsY: -0.06 }],
          [0.3, { chest: [-0.18, 0.44, 0.05], spine: [-0.15, 0.2, 0], shoulderR: [1.58, -0.06, -0.08], elbowR: [0.02, 0, 0], shoulderL: [1.52, 0.06, 0.12], elbowL: [-0.08, 0, 0], hipsY: -0.02 }],
          [0.42, { chest: [-0.1, 0.3, 0], spine: [-0.08, 0.12, 0], shoulderR: [1.0, -0.1, -0.4], elbowR: [-1.4, 0, 0], shoulderL: [1.55, 0.05, 0.1], elbowL: [-0.05, 0, 0], hipsY: -0.04 }],
          [0.55, { chest: [-0.1, 0.3, 0], spine: [-0.08, 0.12, 0], shoulderR: [1.0, -0.1, -0.4], elbowR: [-1.4, 0, 0], shoulderL: [1.55, 0.05, 0.1], elbowL: [-0.05, 0, 0], hipsY: -0.04 }],
          [0.7, { chest: [0.1, 0.15, 0], spine: [0.14, 0.05, 0], shoulderR: [1.2, -0.1, -0.4], elbowR: [-1.1, 0, 0], shoulderL: [1.2, 0.1, 0.4], elbowL: [-1.1, 0, 0], hipsY: 0.14, thighR: [1.3, 0.06, 0.04], kneeR: [-1.45, 0, 0], footR: [0.55, 0, 0] }],
          [0.78, { chest: [0.16, 0.1, 0], spine: [0.18, 0.02, 0], shoulderR: [1.18, -0.1, -0.42], elbowR: [-1.0, 0, 0], shoulderL: [1.18, 0.1, 0.42], elbowL: [-1.0, 0, 0], hipsY: 0.12, thighR: [1.35, 0.06, 0.04], kneeR: [-1.5, 0, 0], footR: [0.6, 0, 0] }],
          [0.92, { chest: [-0.18, 0.46, 0.04], spine: [-0.16, 0.2, 0], shoulderR: [1.56, -0.04, -0.06], elbowR: [0.05, 0, 0], wristR: [-0.4, 0, 0], shoulderL: [1.1, 0.1, 0.4], elbowL: [-1.8, 0, 0], hipsY: -0.06, thighR: [0.1, 0.06, 0.03], kneeR: [0.4, 0, 0] }],
          [1.1, { chest: [-0.2, 0.48, 0.04], spine: [-0.18, 0.21, 0], shoulderR: [1.6, -0.04, -0.05], elbowR: [0.08, 0, 0], wristR: [-0.4, 0, 0], shoulderL: [1.1, 0.1, 0.4], elbowL: [-1.8, 0, 0], hipsY: -0.08 }],
          [1.45, { chest: [-0.1, 0.2, 0], shoulderR: [1.4, -0.1, -0.3], elbowR: [-0.7, 0, 0], shoulderL: [1.2, 0.1, 0.4], elbowL: [-1.5, 0, 0] }],
          [2.15, {}],
        ],
      },
    },
  },
  kai: {
    id: 'kai',
    name: 'KAI SATO',
    style: 'SHOTOKAN KARATE',
    city: 'OSAKA',
    glyph: '空',
    color: '#e7b75d',
    focus: '#ffd483',
    maxHealth: 112,
    speed: 3.1,
    reach: 1.72,
    moves: {
      light: [
        {
          id: 'jab', name: 'KIZAMI ZUKI', label: 'JAB', duration: 0.34, hitAt: 0.14, damage: 8.8,
          range: 1.65, arc: 1.05, knockback: 0.45, hitstun: 0.3, lunge: 0.38, sound: 'whoosh',
          camera: { fov: -2.8, shake: 0.3, roll: 0.01, kick: 0.035, punch: 1 },
          keys: [
            [0, {}],
            [0.09, { chest: [-0.02, -0.28, 0], spine: [-0.06, -0.12, 0], shoulderL: [1.54, 0.05, 0.12], elbowL: [-0.08, 0, 0], shoulderR: [1.1, -0.1, -0.48], elbowR: [-1.9, 0, 0], hipsY: -0.03 }],
            [0.18, { chest: [-0.02, -0.32, 0], spine: [-0.07, -0.14, 0], shoulderL: [1.6, 0.05, 0.08], elbowL: [0.03, 0, 0], shoulderR: [1.1, -0.1, -0.48], elbowR: [-1.9, 0, 0], hipsY: -0.04 }],
            [0.27, { chest: [-0.01, -0.12, 0], spine: [-0.03, -0.04, 0], shoulderL: [1.3, 0.05, 0.3], elbowL: [-0.6, 0, 0] }],
            [0.34, {}],
          ],
        },
        {
          id: 'gyaku', name: 'GYAKU ZUKI', label: 'REVERSE PUNCH', duration: 0.46, hitAt: 0.2, damage: 12.5,
          range: 1.75, arc: 1.05, knockback: 1.3, hitstun: 0.42, lunge: 0.48, sound: 'heavy',
          camera: { fov: -4.5, shake: 0.46, roll: -0.018, kick: 0.06, punch: 1.2 },
          keys: [
            [0, {}],
            [0.1, { chest: [0.02, -0.34, 0], spine: [0.0, -0.2, 0], shoulderR: [0.8, -0.2, -0.55], elbowR: [-1.5, 0, 0], hips: [0.02, -0.12, 0], hipsY: -0.08 }],
            [0.2, { chest: [-0.08, 0.44, 0.03], spine: [-0.1, 0.22, 0], shoulderR: [1.58, -0.04, -0.08], elbowR: [0.04, 0, 0], shoulderL: [1.15, 0.12, 0.48], elbowL: [-1.85, 0, 0], hips: [0.02, 0.22, 0], hipsY: -0.05 }],
            [0.31, { chest: [-0.06, 0.4, 0.03], spine: [-0.08, 0.2, 0], shoulderR: [1.55, -0.04, -0.1], elbowR: [0.02, 0, 0], hips: [0.02, 0.2, 0] }],
            [0.46, {}],
          ],
        },
        {
          id: 'maegeri', name: 'MAE GERI', label: 'FRONT KICK', duration: 0.58, hitAt: 0.25, damage: 16,
          range: 1.95, arc: 1.15, knockback: 2.6, hitstun: 0.65, lunge: 0.36, sound: 'heavy', heavy: true,
          camera: { fov: -7, shake: 0.68, roll: 0.028, kick: 0.12, punch: 1.4 },
          keys: [
            [0, {}],
            [0.12, { chest: [0.02, 0.08, 0], spine: [0.05, 0.02, 0], shoulderR: [1.1, -0.1, -0.5], elbowR: [-1.8, 0, 0], shoulderL: [1.1, 0.1, 0.5], elbowL: [-1.8, 0, 0], hipsY: -0.08, thighR: [0.4, 0.08, 0.03], kneeR: [0.65, 0, 0] }],
            [0.25, { chest: [0.18, 0.02, 0], spine: [0.22, 0.02, 0], shoulderR: [1.05, -0.12, -0.52], elbowR: [-1.9, 0, 0], shoulderL: [1.05, 0.12, 0.52], elbowL: [-1.9, 0, 0], hipsY: 0.02, thighR: [1.52, 0.04, 0.03], kneeR: [-0.1, 0, 0], footR: [0.5, 0, 0], thighL: [-0.05, -0.06, 0], kneeL: [0.35, 0, 0] }],
            [0.34, { chest: [0.2, 0.0, 0], spine: [0.24, 0, 0], hipsY: 0.0, thighR: [1.45, 0.04, 0.03], kneeR: [-0.18, 0, 0], footR: [0.45, 0, 0], thighL: [-0.05, -0.06, 0], kneeL: [0.35, 0, 0] }],
            [0.46, { chest: [0.06, 0.06, 0], spine: [0.08, 0.02, 0], hipsY: -0.08, thighR: [0.55, 0.04, 0.03], kneeR: [0.75, 0, 0], footR: [-0.3, 0, 0] }],
            [0.58, {}],
          ],
        },
      ],
      heavy: {
        id: 'spinninghook', name: 'SPINNING HOOK KICK', label: 'SPINNING HOOK KICK', duration: 1.0, hitAt: 0.5, damage: 28,
        range: 2.15, arc: 1.5, knockback: 4.5, hitstun: 1.1, lunge: 0.55, sound: 'heavy', heavy: true,
        camera: { fov: -10, shake: 1.05, roll: 0.06, kick: 0.2, punch: 1.8, spin: true },
        keys: [
          [0, {}],
          [0.12, { chest: [0.04, -0.36, 0], spine: [0.06, -0.18, 0], shoulderR: [1.2, -0.2, -0.4], elbowR: [-1.3, 0, 0], shoulderL: [1.2, 0.2, 0.4], elbowL: [-1.3, 0, 0], hipsY: -0.1, thighR: [-0.1, 0.08, 0.04], kneeR: [0.55, 0, 0] }],
          [0.24, { chest: [0.02, -0.55, 0], spine: [0.04, -0.25, 0], shoulderR: [0.7, -0.4, -0.4], elbowR: [-0.7, 0, 0], shoulderL: [1.4, 0.2, 0.4], elbowL: [-0.7, 0, 0], hipsY: -0.04, spin: 0.18, thighR: [0.5, 0.1, 0.4], kneeR: [0.6, 0, 0] }],
          [0.38, { chest: [0.02, 0.1, 0.05], spine: [0.02, 0.06, 0], shoulderR: [0.8, -0.3, -0.7], elbowR: [-0.3, 0, 0], shoulderL: [1.1, 0.2, 0.6], elbowL: [-0.5, 0, 0], hipsY: 0.06, spin: 0.52, thighR: [0.85, 0.1, 0.9], kneeR: [0.15, 0, 0], footR: [0.2, 0, 0] }],
          [0.5, { chest: [0.04, 0.28, 0.08], spine: [0.02, 0.1, 0], shoulderR: [0.6, -0.5, -0.9], elbowR: [0.1, 0, 0], shoulderL: [0.9, 0.2, 0.8], elbowL: [-0.2, 0, 0], hipsY: 0.1, spin: 0.78, thighR: [1.1, 0.1, 1.15], kneeR: [0.0, 0, 0], footR: [0.15, 0, 0] }],
          [0.63, { chest: [0.02, 0.4, 0.05], spine: [0.0, 0.15, 0], shoulderR: [0.9, -0.3, -0.6], elbowR: [-0.3, 0, 0], shoulderL: [1.0, 0.2, 0.6], elbowL: [-0.4, 0, 0], hipsY: 0.0, spin: 0.96, thighR: [0.7, 0.1, 0.8], kneeR: [0.3, 0, 0], footR: [0.0, 0, 0] }],
          [0.78, { spin: 1.0, hipsY: -0.12, thighR: [0.1, 0.08, 0.15], kneeR: [0.5, 0, 0] }],
          [1.0, { spin: 1.0 }],
        ],
      },
      finisher: {
        id: 'axekick', name: 'IRON AXE', duration: 2.15, hitAt: 1.05, damage: 999,
        keys: [
          [0, {}],
          [0.16, { chest: [-0.02, -0.28, 0], spine: [0, -0.14, 0], shoulderR: [1.4, -0.1, -0.2], elbowR: [-0.5, 0, 0], shoulderL: [1.4, 0.1, 0.2], elbowL: [-0.5, 0, 0], hipsY: -0.06 }],
          [0.3, { chest: [-0.04, 0.3, 0], spine: [0.06, 0.15, 0], shoulderR: [1.5, -0.05, -0.1], elbowR: [0, 0, 0], shoulderL: [1.0, 0.15, 0.45], elbowL: [-1.6, 0, 0], hipsY: 0.05, thighR: [0.65, 0.08, 0.04], kneeR: [-0.1, 0, 0], footR: [0.3, 0, 0] }],
          [0.44, { chest: [0.12, 0.24, 0], spine: [0.18, 0.1, 0], shoulderR: [1.1, -0.1, -0.4], elbowR: [-0.6, 0, 0], shoulderL: [1.1, 0.1, 0.4], elbowL: [-0.8, 0, 0], hipsY: 0.14, thighR: [1.7, 0.08, 0.04], kneeR: [-1.65, 0, 0], footR: [0.7, 0, 0] }],
          [0.5, { chest: [0.2, 0.2, 0], spine: [0.24, 0.08, 0], shoulderR: [1.0, -0.1, -0.42], elbowR: [-0.7, 0, 0], shoulderL: [1.0, 0.1, 0.42], elbowL: [-0.9, 0, 0], hipsY: 0.18, thighR: [1.78, 0.08, 0.04], kneeR: [-1.72, 0, 0], footR: [0.75, 0, 0] }],
          [0.68, { chest: [-0.12, 0.3, 0.02], spine: [-0.12, 0.14, 0], shoulderR: [1.5, -0.05, -0.1], elbowR: [0.04, 0, 0], shoulderL: [1.15, 0.1, 0.42], elbowL: [-1.7, 0, 0], hipsY: -0.08, thighR: [0.1, 0.08, 0.03], kneeR: [0.4, 0, 0] }],
          [0.84, { chest: [-0.18, 0.36, 0.03], spine: [-0.16, 0.17, 0], shoulderR: [1.55, -0.04, -0.08], elbowR: [0.05, 0, 0], shoulderL: [1.12, 0.1, 0.42], elbowL: [-1.75, 0, 0], hipsY: -0.1 }],
          [1.15, { chest: [-0.12, 0.22, 0.02], spine: [-0.08, 0.1, 0], shoulderR: [1.4, -0.08, -0.25], elbowR: [-0.6, 0, 0], shoulderL: [1.2, 0.1, 0.4], elbowL: [-1.5, 0, 0] }],
          [2.15, {}],
        ],
      },
    },
  },
};

export const ENEMY_ATTACKS = {
  hook: {
    id: 'hook', duration: 0.66, hitAt: 0.34, windup: 0.34, damage: 9, range: 1.62, arc: 1.2,
    keys: [
      [0, {}],
      [0.16, { chest: [0, -0.3, 0], spine: [0, -0.14, 0], shoulderR: [1.25, -0.2, -0.55], elbowR: [-1.3, 0, 0], shoulderL: [1.05, 0.12, 0.5], elbowL: [-1.5, 0, 0], hipsY: -0.04 }],
      [0.34, { chest: [0, 0.38, 0], spine: [0, 0.18, 0], shoulderR: [1.45, 0.2, 0.15], elbowR: [-0.15, 0, 0], shoulderL: [1.05, 0.12, 0.5], elbowL: [-1.6, 0, 0], hipsY: -0.05 }],
      [0.46, { chest: [0, 0.3, 0], spine: [0, 0.14, 0], shoulderR: [1.3, 0.2, 0.25], elbowR: [-0.4, 0, 0] }],
      [0.66, {}],
    ],
  },
  machete: {
    id: 'machete', duration: 0.84, hitAt: 0.4, windup: 0.4, damage: 15, range: 2.0, arc: 1.3,
    keys: [
      [0, {}],
      [0.18, { chest: [0, -0.45, 0], spine: [0, -0.2, 0], shoulderR: [1.35, -0.45, -0.9], elbowR: [-1.5, 0, 0], wristR: [0, 0, -0.8], shoulderL: [1.2, 0.2, 0.5], elbowL: [-1.5, 0, 0], hipsY: -0.05 }],
      [0.3, { chest: [0, -0.5, 0], spine: [0, -0.22, 0], shoulderR: [1.5, -0.6, -1.0], elbowR: [-1.1, 0, 0], wristR: [0, 0, -1.0], shoulderL: [1.2, 0.2, 0.5], elbowL: [-1.5, 0, 0], hipsY: -0.02 }],
      [0.42, { chest: [0, 0.5, 0], spine: [0, 0.24, 0], shoulderR: [1.15, 0.65, 0.55], elbowR: [-0.3, 0, 0], wristR: [0, 0, 0.7], shoulderL: [1.1, 0.2, 0.5], elbowL: [-1.6, 0, 0], hipsY: -0.06 }],
      [0.56, { chest: [0, 0.4, 0], spine: [0, 0.18, 0], shoulderR: [1.0, 0.4, 0.3], elbowR: [-0.6, 0, 0], wristR: [0, 0, 0.3] }],
      [0.84, {}],
    ],
  },
  heavy: {
    id: 'enemyheavy', duration: 0.95, hitAt: 0.48, windup: 0.48, damage: 18, range: 1.75, arc: 1.25,
    keys: [
      [0, {}],
      [0.2, { chest: [0, -0.4, 0], spine: [0.02, -0.2, 0], shoulderR: [1.1, -0.25, -0.6], elbowR: [-1.7, 0, 0], shoulderL: [1.1, 0.25, 0.6], elbowL: [-1.7, 0, 0], hipsY: -0.12 }],
      [0.32, { chest: [0, -0.5, 0], spine: [0.04, -0.25, 0], shoulderR: [1.3, -0.35, -0.8], elbowR: [-1.5, 0, 0], shoulderL: [1.1, 0.25, 0.6], elbowL: [-1.7, 0, 0], hipsY: -0.16 }],
      [0.48, { chest: [0, 0.45, 0], spine: [0.1, 0.2, 0], shoulderR: [1.55, 0.3, 0.15], elbowR: [0.02, 0, 0], shoulderL: [1.1, 0.25, 0.6], elbowL: [-1.7, 0, 0], hipsY: -0.08 }],
      [0.64, { chest: [0, 0.3, 0], spine: [0.04, 0.12, 0], shoulderR: [1.35, 0.2, 0.3], elbowR: [-0.5, 0, 0] }],
      [0.95, {}],
    ],
  },
};

export function styleFor(id) {
  return STYLES[id] || STYLES.lin;
}
