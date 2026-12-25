/**
 * Shared contracts. Every subsystem talks through these types and nothing else.
 *
 * World frame: metres, Y up. The Manhattan street grid is rotated so avenues run along Z.
 *   -Z = uptown, +Z = downtown, +X = east side, -X = west side.
 * Origin (0,0,0) = 5th Ave & 42nd St (lat 40.753513, lon -73.980900). See core/geo.ts.
 * Street level is y = 0 everywhere; water is y = -2.
 *
 * Changing a type here affects several owners: ask the lead first.
 */
import type { Object3D, PerspectiveCamera, Quaternion, Scene, Vector3 } from 'three/webgpu';

// ---------------------------------------------------------------- surfaces and collision

export const enum Surface { Road = 0, Sidewalk = 1, Grass = 2, Water = 3, Roof = 4, Skyway = 5, Ramp = 6 }

export interface SurfaceHit {
  /** Distance travelled along -up from the query point to the surface. */
  distance: number;
  x: number; y: number; z: number;
  nx: number; ny: number; nz: number;
  surface: Surface;
  /** 0 = none, 1 = boost pad. Only track ribbons set it. */
  boost: number;
}

/** Something a craft can hover over. The city, each course ribbon and each ramp is one provider. */
export interface SurfaceProvider {
  /**
   * Cast from (px,py,pz) along -up for at most maxDist. Writes `out` and returns true on a hit.
   * Must not allocate: it runs several times per craft per physics step.
   */
  sampleSurface(px: number, py: number, pz: number, ux: number, uy: number, uz: number, maxDist: number, out: SurfaceHit): boolean;
}

export interface Contact {
  /** Push-out direction (unit) and depth in metres. */
  nx: number; ny: number; nz: number;
  depth: number;
}

export interface SolidProvider {
  /** Resolve a sphere against walls. Writes the deepest contact. Must not allocate. */
  collideSphere(x: number, y: number, z: number, radius: number, out: Contact): boolean;
}

export interface WorldQuery extends SurfaceProvider, SolidProvider {
  addSurface(p: SurfaceProvider): void;
  removeSurface(p: SurfaceProvider): void;
  addSolid(p: SolidProvider): void;
  removeSolid(p: SolidProvider): void;
}

// ---------------------------------------------------------------- vehicles

/** Handling numbers. All craft share one physics model; only this data differs. */
export interface VehicleSpec {
  id: string;
  name: string;
  maker: string;
  tagline: string;
  /** GLB under public/assets/vehicles/. */
  model: string;
  mass: number;          // kg, 700-2100
  topSpeed: number;      // m/s without boost, 95-125
  accel: number;         // m/s^2 at launch, 22-42
  grip: number;          // 0-1, how fast sideways velocity is bled off
  steer: number;         // rad/s yaw authority at mid speed
  driftGain: number;     // mini-turbo charge multiplier
  boostPower: number;    // m/s added at full boost
  shield: number;        // energy pool, 60-140
  glide: number;         // 0-1 lift while airborne
  hoverHeight: number;   // m, 0.9-1.4
  halfLength: number; halfWidth: number; halfHeight: number;
  colors: { paintA: number; paintB: number; glow: number };
}

export interface VehicleInput {
  steer: number;       // -1 left .. 1 right
  throttle: number;    // 0..1
  brake: number;       // 0..1
  pitch: number;       // -1 nose down .. 1 nose up, used in the air
  drift: boolean;      // hold to slide and charge a mini-turbo
  boost: boolean;      // spend energy
  strafe: number;      // -1..1 side thrusters / side attack
  useItem: boolean;
  lookBack: boolean;
}

export interface VehicleState {
  index: number;
  specId: string;
  position: Vector3;
  orientation: Quaternion;
  velocity: Vector3;
  angularVelocity: Vector3;
  grounded: boolean;
  surface: Surface;
  hover: number;         // current distance to the surface
  speed: number;         // |velocity| m/s
  energy: number;
  driftDir: -1 | 0 | 1;
  driftCharge: number;   // 0..3, tier = floor
  boostTime: number;     // s left
  boostStrength: number; // m/s
  airTime: number;
  spinTime: number;      // s of lost control left after a hit
  shieldTime: number;    // s of item shield left
  /** Smoothed visuals so that rendering never re-derives them. */
  roll: number; pitchVis: number; thrust: number; steerVis: number;
}

export type GameEvent =
  | { type: 'boost'; vehicle: number; tier: number }
  | { type: 'driftTier'; vehicle: number; tier: number }
  | { type: 'land'; vehicle: number; speed: number }
  | { type: 'jump'; vehicle: number }
  | { type: 'scrape'; vehicle: number; force: number; x: number; y: number; z: number }
  | { type: 'bump'; vehicle: number; other: number; force: number }
  | { type: 'hit'; vehicle: number; by: number; item: string }
  | { type: 'itemGet'; vehicle: number; item: string }
  | { type: 'itemUse'; vehicle: number; item: string }
  | { type: 'token'; vehicle: number; count: number }
  | { type: 'lap'; vehicle: number; lap: number; time: number }
  | { type: 'finish'; vehicle: number; place: number; time: number }
  | { type: 'countdown'; n: number }
  | { type: 'respawn'; vehicle: number };

// ---------------------------------------------------------------- views

export type CameraMode = 'chase' | 'far' | 'cockpit' | 'nose';

/** One player's slice of the screen, in CSS pixels, origin top-left. */
export interface ViewRect { x: number; y: number; w: number; h: number }

export interface PlayerView {
  index: number;
  camera: PerspectiveCamera;
  rect: ViewRect;
  mode: CameraMode;
  /** World point the shadow map should centre on. */
  focus: Vector3;
}

/**
 * Object layers. A view's camera always sees DEFAULT. COCKPIT_0 + i is seen only by player i and
 * only in cockpit mode; EXTERIOR_0 + i is hidden from player i in cockpit mode.
 */
export const Layer = { DEFAULT: 0, COCKPIT_0: 8, EXTERIOR_0: 16 } as const;

// ---------------------------------------------------------------- systems

export type Quality = 'low' | 'medium' | 'high' | 'ultra';
export type TimeOfDay = 'dusk' | 'night' | 'golden' | 'noon';

export interface FrameInfo {
  /** Seconds since the last rendered frame, clamped. */
  dt: number;
  time: number;
  /** 0..1 between the last two physics steps, for interpolation. */
  alpha: number;
  views: readonly PlayerView[];
}

/** Anything that lives in the scene and updates once per rendered frame. */
export interface RenderSystem {
  readonly name: string;
  init?(scene: Scene): Promise<void> | void;
  update(frame: FrameInfo): void;
  dispose?(): void;
}

export type { Object3D };
