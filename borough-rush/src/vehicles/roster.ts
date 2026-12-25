import type { VehicleSpec } from '@/core/contracts';

/**
 * Twelve craft. Every stat trades against another: total "budget" is about equal, so the choice is about feel.
 * Silhouettes and names are original. `design` in docs/MACHINES.md is the brief for the Blender model.
 */
const craft = (id: string, name: string, maker: string, tagline: string, n: [mass: number, top: number, accel: number, grip: number, steer: number, drift: number, boost: number, shield: number, glide: number], size: [l: number, w: number, h: number], colors: [number, number, number]): VehicleSpec => ({
  id, name, maker, tagline, model: `vehicles/${id}.glb`,
  mass: n[0], topSpeed: n[1], accel: n[2], grip: n[3], steer: n[4], driftGain: n[5], boostPower: n[6], shield: n[7], glide: n[8],
  hoverHeight: 1.1, halfLength: size[0] / 2, halfWidth: size[1] / 2, halfHeight: size[2] / 2,
  colors: { paintA: colors[0], paintB: colors[1], glow: colors[2] },
});

export const ROSTER: readonly VehicleSpec[] = [
  craft('vesper',    'Vesper',     'Halden Works',   'The all-rounder. Never your problem.',           [1150, 108, 32, 0.72, 1.55, 1.0, 34, 100, 0.5],  [5.4, 2.6, 1.3], [0xb3121d, 0x14161a, 0x57b8ff]),
  craft('kestrel',   'Kestrel',    'Aerie',          'Featherweight. Turns before you think of it.',   [780, 100, 39, 0.86, 1.95, 1.05, 30, 66, 0.72],   [4.7, 2.5, 1.1], [0xf2f3f0, 0xff6a13, 0xffb066]),
  craft('ironclad',  'Ironclad 9', 'Dry Dock Co.',   'Two tonnes of right of way.',                    [2050, 114, 23, 0.6, 1.22, 0.8, 32, 140, 0.25],   [6.1, 3.2, 1.7], [0x2f3b2c, 0xc9a227, 0xff8a3c]),
  craft('meridian',  'Meridian GT','Halden Works',   'Long legs for long avenues.',                    [1320, 122, 26, 0.64, 1.35, 0.9, 38, 92, 0.42],   [6.0, 2.5, 1.2], [0x0d2a4f, 0xc0c6cc, 0x7fd4ff]),
  craft('hornet',    'Hornet',     'Canal St. Speed','Built in a garage. Bites.',                      [900, 103, 42, 0.7, 1.72, 1.15, 33, 70, 0.48],    [4.6, 2.4, 1.2], [0xffc400, 0x101010, 0xffe08a]),
  craft('sable',     'Sable',      'Nocturne',       'Drifts first. Apologises never.',                [1050, 106, 31, 0.52, 1.8, 1.45, 34, 84, 0.46],   [5.2, 2.7, 1.15],[0x0b0b0d, 0x6a1bd1, 0xc48bff]),
  craft('comet',     'Comet 77',   'Coney Dynamics', 'All thruster, some brakes.',                     [980, 112, 34, 0.56, 1.45, 0.95, 46, 72, 0.4],    [5.5, 2.3, 1.2], [0x9fd8d2, 0xe8483a, 0xff9d5c]),
  craft('bulwark',   'Bulwark',    'Dry Dock Co.',   'Shields up, elbows out.',                        [1750, 107, 27, 0.74, 1.35, 0.85, 31, 132, 0.3],  [5.6, 3.1, 1.6], [0x8c8f94, 0xd43a1a, 0x6bffb0]),
  craft('heron',     'Heron',      'Aerie',          'Off the ramp and gone.',                         [860, 105, 33, 0.72, 1.6, 1.0, 32, 76, 1.0],      [5.6, 3.4, 1.0], [0xdfe9ef, 0x1f6fb2, 0x9fe8ff]),
  craft('taxi',      'Off Duty',   'Canal St. Speed','Medallion revoked. Meter still running.',        [1400, 109, 30, 0.68, 1.45, 1.05, 34, 108, 0.38], [5.5, 2.8, 1.5], [0xf7b500, 0x18181a, 0xfff0b0]),
  craft('obsidian',  'Obsidian R', 'Nocturne',       'Top speed is the whole pitch.',                  [1240, 125, 23, 0.58, 1.3, 0.85, 36, 80, 0.36],   [5.9, 2.4, 1.05],[0x17181c, 0x00b3a4, 0x3dffe6]),
  craft('marlowe',   'Marlowe',    'Coney Dynamics', 'Old money, new physics.',                        [1500, 110, 28, 0.8, 1.42, 0.92, 33, 110, 0.4],   [6.0, 2.7, 1.35],[0x0f3d2e, 0xd8c9a3, 0xffd9a0]),
];

export const specById = (id: string): VehicleSpec => {
  const s = ROSTER.find((v) => v.id === id);
  if (!s) throw new Error(`Unknown craft "${id}"`);
  return s;
};
