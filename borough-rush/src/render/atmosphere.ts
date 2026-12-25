import {
  Color, DataTexture, DataUtils, DirectionalLight, EquirectangularReflectionMapping, HalfFloatType, HemisphereLight, Scene, Vector3,
} from 'three/webgpu';
import {
  color as tslColor, exp, float, fog, mix, positionView, positionWorld, smoothstep, uniform, vec3,
} from 'three/tsl';
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js';
import type { PlayerView, TimeOfDay } from '@/core/contracts';
import { assetUrl } from '@/core/assets';

export interface TodPreset {
  hdr: string;
  /** Direction towards the sun or moon. */
  sunDir: [number, number, number];
  sun: number; sunIntensity: number;
  /** Mean sky luminance after normalising the HDRI, for lighting and for the visible sky. */
  envLuma: number; skyLuma: number;
  fog: number; fogDensity: number;
  exposure: number;
  /** 0 = lamps, windows and signs off, 1 = full night. */
  cityLights: number;
  /** 0 dry .. 1 standing water. */
  wetness: number;
}

export const TOD: Record<TimeOfDay, TodPreset> = {
  dusk:   { hdr: 'dusk',   sunDir: [-0.75, 0.16, 0.35], sun: 0xffa070, sunIntensity: 0.25, envLuma: 0.09, skyLuma: 0.16, fog: 0x2a3448, fogDensity: 0.00028, exposure: 1.0, cityLights: 0.9, wetness: 0.85 },
  night:  { hdr: 'night',  sunDir: [0.4, 0.7, 0.3],     sun: 0x8fa8d8, sunIntensity: 0.25, envLuma: 0.022, skyLuma: 0.02, fog: 0x131a28, fogDensity: 0.0003, exposure: 1.25, cityLights: 1, wetness: 0.9 },
  golden: { hdr: 'golden', sunDir: [-0.8, 0.3, 0.45],   sun: 0xffc48a, sunIntensity: 4.2, envLuma: 0.7, skyLuma: 0.8, fog: 0xc9a88c, fogDensity: 0.0002, exposure: 0.8, cityLights: 0.35, wetness: 0.2 },
  noon:   { hdr: 'noon',   sunDir: [0.45, 0.8, 0.35],   sun: 0xfff3e0, sunIntensity: 4.5, envLuma: 1.1, skyLuma: 1.0, fog: 0xa9bfd6, fogDensity: 0.00014, exposure: 0.7, cityLights: 0.03, wetness: 0.05 },
};

/** Global shader inputs. Materials import these so that one preset change relights everything. */
export const env = {
  cityLights: uniform(0.9),
  wetness: uniform(0.85),
  time: uniform(0),
  sunDir: uniform(new Vector3(0, 1, 0)),
  fogColor: uniform(new Color(0x2a3448)),
  fogDensity: uniform(0.00028),
};

/** Solid-angle-weighted mean luminance of the upper hemisphere. HDRI exposures vary by 100x. */
function meanLuminance(tex: DataTexture): number {
  const { data, width, height } = tex.image as { data: ArrayLike<number>; width: number; height: number };
  const half = tex.type === HalfFloatType;
  const get = (i: number): number => (half ? DataUtils.fromHalfFloat(data[i]) : data[i]);
  let sum = 0, weight = 0;
  for (let y = 0; y < height; y += 8) {
    // HDRLoader flips rows: the zenith is the last one.
    const lat = (y / height - 0.5) * Math.PI;
    if (Math.sin(tex.flipY ? lat : -lat) < 0) continue;
    const w = Math.cos(lat);
    for (let x = 0; x < width; x += 8) {
      const i = (y * width + x) * 4;
      sum += w * Math.min(50, 0.2126 * get(i) + 0.7152 * get(i + 1) + 0.0722 * get(i + 2)); weight += w;
    }
  }
  return Math.max(1e-4, sum / weight);
}

const SHADOW_RANGE = 90;

export class Atmosphere {
  readonly sun = new DirectionalLight(0xffffff, 1);
  private readonly hemi = new HemisphereLight(0x9fb4d0, 0x2a2622, 0.02);
  private cache = new Map<string, DataTexture>();
  preset: TodPreset = TOD.dusk;

  constructor(private scene: Scene, shadowSize: number) {
    this.setShadowSize(shadowSize);
    const c = this.sun.shadow.camera;
    c.left = c.bottom = -SHADOW_RANGE; c.right = c.top = SHADOW_RANGE; c.near = 1; c.far = 700;
    this.sun.shadow.bias = -0.0004; this.sun.shadow.normalBias = 0.06;
    scene.add(this.sun, this.sun.target, this.hemi);
    // Exponential haze that thickens near street level, where the steam and exhaust sit.
    const dist = positionView.length();
    const low = smoothstep(220, 0, positionWorld.y).mul(0.7).add(0.5);
    const amount = float(1).sub(exp(dist.mul(env.fogDensity).mul(low).negate()));
    scene.fogNode = fog(mix(env.fogColor, vec3(1, 0.62, 0.32), env.cityLights.mul(0.16).mul(smoothstep(160, 0, positionWorld.y))), amount.min(0.96));
    void tslColor;
  }

  setShadowSize(size: number): void {
    this.sun.castShadow = size > 0;
    if (size > 0) { this.sun.shadow.mapSize.set(size, size); this.sun.shadow.map?.dispose(); this.sun.shadow.map = null; }
  }

  async set(tod: TimeOfDay): Promise<TodPreset> {
    const p = TOD[tod];
    let tex = this.cache.get(p.hdr);
    if (!tex) {
      tex = await new HDRLoader().loadAsync(assetUrl(`sky/${p.hdr}.hdr`));
      tex.mapping = EquirectangularReflectionMapping;
      this.cache.set(p.hdr, tex);
    }
    this.preset = p;
    this.scene.environment = tex; this.scene.background = tex;
    const mean = meanLuminance(tex);
    this.scene.environmentIntensity = p.envLuma / mean; this.scene.backgroundIntensity = p.skyLuma / mean;
    this.sun.color.set(p.sun); this.sun.intensity = p.sunIntensity;
    env.sunDir.value.fromArray(p.sunDir).normalize();
    env.fogColor.value.set(p.fog); env.fogDensity.value = p.fogDensity;
    env.cityLights.value = p.cityLights; env.wetness.value = p.wetness;
    return p;
  }

  /** Centre the shadow frustum on the view about to render, snapped to texels so edges do not crawl. */
  focus(view: PlayerView): void {
    const texel = (SHADOW_RANGE * 2) / Math.max(1, this.sun.shadow.mapSize.x);
    const t = this.sun.target.position.copy(view.focus);
    t.x = Math.round(t.x / texel) * texel; t.y = Math.round(t.y / texel) * texel; t.z = Math.round(t.z / texel) * texel;
    this.sun.position.copy(env.sunDir.value).multiplyScalar(350).add(t);
    this.sun.target.updateMatrixWorld(); this.sun.updateMatrixWorld();
  }
}
