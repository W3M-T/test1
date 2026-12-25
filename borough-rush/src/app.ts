import { PerspectiveCamera, Scene, Vector3 } from 'three/webgpu';
import type { FrameInfo, PlayerView, Quality, RenderSystem, TimeOfDay } from '@/core/contracts';
import { FixedLoop } from '@/core/loop';
import { Atmosphere, env } from '@/render/atmosphere';
import { GameRenderer } from '@/render/renderer';

/** Owns the scene, the clock and the list of systems. Game modes and test scenes both build on it. */
export class App {
  readonly scene = new Scene();
  readonly renderer: GameRenderer;
  readonly loop = new FixedLoop();
  atmosphere!: Atmosphere;
  views: PlayerView[] = [];
  /** Called at 120 Hz. */
  onStep: (dt: number) => void = () => {};
  /** Called after physics and before systems update. */
  onFrame: (frame: FrameInfo) => void = () => {};
  frames = 0;
  private systems: RenderSystem[] = [];
  private last = 0;

  constructor(canvas: HTMLCanvasElement, opts: { forceWebGL?: boolean } = {}) {
    this.renderer = new GameRenderer(canvas, opts);
  }

  async init(tod: TimeOfDay, quality: Quality): Promise<void> {
    await this.renderer.init();
    this.renderer.quality = quality;
    this.atmosphere = new Atmosphere(this.scene, 0);
    await this.setTimeOfDay(tod);
    this.renderer.onBeforeView.push((v) => this.atmosphere.focus(v));
    addEventListener('resize', () => this.renderer.resize());
  }

  async setTimeOfDay(tod: TimeOfDay): Promise<void> {
    const p = await this.atmosphere.set(tod);
    this.renderer.pipelines.forEach((v) => (v.exposure.value = p.exposure));
  }

  setViews(count: number, quality: Quality = this.renderer.quality): PlayerView[] {
    this.views = Array.from({ length: count }, (_, index) => ({
      index, camera: new PerspectiveCamera(70, 16 / 9, 0.08, 16000),
      rect: { x: 0, y: 0, w: 1, h: 1 }, mode: 'chase' as const, focus: new Vector3(),
    }));
    this.renderer.configure(this.scene, this.views, quality);
    this.atmosphere.setShadowSize(this.renderer.settings.shadowSize);
    this.renderer.pipelines.forEach((v) => (v.exposure.value = this.atmosphere.preset.exposure));
    return this.views;
  }

  async add<T extends RenderSystem>(system: T): Promise<T> {
    await system.init?.(this.scene);
    this.systems.push(system);
    return system;
  }
  remove(system: RenderSystem): void {
    this.systems = this.systems.filter((s) => s !== system);
    system.dispose?.();
  }

  /** One rendered frame. Exposed so that tests can drive time by hand. */
  tick(dt: number): void {
    const alpha = this.loop.advance(dt, this.onStep);
    env.time.value = this.loop.time;
    const frame: FrameInfo = { dt, time: this.loop.time, alpha, views: this.views };
    this.onFrame(frame);
    for (const s of this.systems) s.update(frame);
    this.renderer.render();
    this.frames++;
  }

  start(): void {
    this.last = performance.now();
    this.renderer.gpu.setAnimationLoop((now: number) => {
      const dt = Math.min(0.1, Math.max(0, (now - this.last) / 1000));
      this.last = now;
      this.tick(dt);
    });
  }
  stop(): void { void this.renderer.gpu.setAnimationLoop(null); }
}
