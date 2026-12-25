import {
  AgXToneMapping, LinearSRGBColorSpace, Mesh, MeshBasicNodeMaterial, NoToneMapping, OrthographicCamera, PlaneGeometry,
  Scene, SRGBColorSpace, Vector2, WebGPURenderer,
} from 'three/webgpu';
import { texture, uv, vec2 } from 'three/tsl';
import type { PlayerView, Quality, ViewRect } from '@/core/contracts';
import { settingsFor, type QualitySettings } from './quality';
import { ViewPipeline } from './viewPipeline';

/** Owns the GPU device, one ViewPipeline per player, and the final composite. */
export class GameRenderer {
  readonly gpu: WebGPURenderer;
  readonly pipelines: ViewPipeline[] = [];
  settings: QualitySettings = settingsFor('high', 1);
  quality: Quality = 'high';
  /** Runs just before each view renders. Lighting uses it to re-centre the shadow map. */
  onBeforeView: ((view: PlayerView) => void)[] = [];
  private views: readonly PlayerView[] = [];
  private composite = new Scene();
  private quads: Mesh[] = [];
  private ortho = new OrthographicCamera(0, 1, 1, 0, -1, 1);
  private css = new Vector2(1, 1);

  constructor(private canvas: HTMLCanvasElement, opts: { forceWebGL?: boolean } = {}) {
    this.gpu = new WebGPURenderer({ canvas, antialias: false, forceWebGL: opts.forceWebGL ?? false, powerPreference: 'high-performance' });
    this.gpu.toneMapping = AgXToneMapping;
    this.gpu.outputColorSpace = SRGBColorSpace;
    this.gpu.info.autoReset = false;
  }

  async init(): Promise<void> {
    await this.gpu.init();
  }

  /** Rebuild pipelines. Call on player-count or quality change, never per frame. */
  configure(scene: Scene, views: readonly PlayerView[], quality: Quality): void {
    this.pipelines.splice(0).forEach((p) => p.dispose());
    this.quads.splice(0).forEach((m) => { this.composite.remove(m); m.geometry.dispose(); (m.material as MeshBasicNodeMaterial).dispose(); });
    this.quality = quality;
    this.settings = settingsFor(quality, Math.max(1, views.length));
    this.views = views;
    for (const v of views) {
      const p = new ViewPipeline(this.gpu, scene, v.camera, this.settings);
      this.pipelines.push(p);
      const mat = new MeshBasicNodeMaterial({ depthTest: false, depthWrite: false });
      mat.colorNode = texture(p.target.texture, vec2(uv().x, uv().y.oneMinus())); // targets are stored top-down
      const quad = new Mesh(new PlaneGeometry(1, 1), mat);
      quad.frustumCulled = false;
      this.quads.push(quad);
      this.composite.add(quad);
    }
    this.resize();
  }

  resize(): void {
    const w = this.canvas.clientWidth || innerWidth, h = this.canvas.clientHeight || innerHeight;
    this.css.set(w, h);
    this.gpu.setPixelRatio(Math.min(devicePixelRatio, 2));
    this.gpu.setSize(w, h, false);
    const rects = layoutViews(this.views.length, w, h);
    const s = this.settings.scale[Math.max(0, this.views.length - 1)] * Math.min(devicePixelRatio, 2);
    this.views.forEach((v, i) => {
      Object.assign(v.rect, rects[i]);
      v.camera.aspect = v.rect.w / v.rect.h;
      v.camera.updateProjectionMatrix();
      this.pipelines[i].setSize(v.rect.w * s, v.rect.h * s);
      const q = this.quads[i];
      q.scale.set(v.rect.w / w, v.rect.h / h, 1);
      q.position.set((v.rect.x + v.rect.w / 2) / w, 1 - (v.rect.y + v.rect.h / 2) / h, 0);
    });
  }

  render(): void {
    this.gpu.info.reset();
    this.views.forEach((v, i) => {
      for (const f of this.onBeforeView) f(v);
      this.pipelines[i].render();
    });
    // The view targets already hold display-referred sRGB, so the composite must not convert again.
    const tm = this.gpu.toneMapping;
    this.gpu.toneMapping = NoToneMapping;
    this.gpu.outputColorSpace = LinearSRGBColorSpace;
    this.gpu.render(this.composite, this.ortho);
    this.gpu.toneMapping = tm;
    this.gpu.outputColorSpace = SRGBColorSpace;
  }
}

const GAP = 4;
/** 1: full. 2: stacked. 3: one wide on top, two below. 4: quad. */
export function layoutViews(n: number, w: number, h: number): ViewRect[] {
  const hw = (w - GAP) / 2, hh = (h - GAP) / 2;
  if (n <= 1) return [{ x: 0, y: 0, w, h }];
  if (n === 2) return [{ x: 0, y: 0, w, h: hh }, { x: 0, y: hh + GAP, w, h: hh }];
  if (n === 3) return [{ x: 0, y: 0, w, h: hh }, { x: 0, y: hh + GAP, w: hw, h: hh }, { x: hw + GAP, y: hh + GAP, w: hw, h: hh }];
  return [{ x: 0, y: 0, w: hw, h: hh }, { x: hw + GAP, y: 0, w: hw, h: hh }, { x: 0, y: hh + GAP, w: hw, h: hh }, { x: hw + GAP, y: hh + GAP, w: hw, h: hh }];
}
