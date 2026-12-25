import {
  HalfFloatType, NoColorSpace, RenderPipeline, RenderTarget, RGFormat, SRGBColorSpace, UnsignedByteType, Vector2,
  type Node, type PerspectiveCamera, type Scene, type WebGPURenderer,
} from 'three/webgpu';
import {
  packNormalToRGB, unpackRGBToNormal, Fn, float, getViewPosition, metalness, mix, mrt, normalView, output, pass,
  renderOutput, roughness, sample, screenUV, smoothstep, uniform, uv, vec2, vec3, vec4, velocity,
} from 'three/tsl';
import { bloom } from 'three/addons/tsl/display/BloomNode.js';
import { fxaa } from 'three/addons/tsl/display/FXAANode.js';
import { ao } from 'three/addons/tsl/display/GTAONode.js';
import { motionBlur } from 'three/addons/tsl/display/MotionBlur.js';
import { ssr } from 'three/addons/tsl/display/SSRNode.js';
import { traa } from 'three/addons/tsl/display/TRAANode.js';
import type { QualitySettings } from './quality';

/**
 * One player's whole render chain: G-buffer pass, SSR, AO, bloom, TRAA, grade, tone map.
 * It renders into its own target so that every screen-space effect sees only that player's image.
 * The three.js effect nodes size themselves from renderer.getDrawingBufferSize(); `render` points
 * that call at this view's size while the chain runs.
 */
export class ViewPipeline {
  readonly target: RenderTarget;
  /** 0..1, driven by speed and boost. */
  readonly speedFx = uniform(0);
  /** 0..1 white-out for hits. */
  readonly flash = uniform(0);
  readonly exposure = uniform(1);
  private readonly pipeline: RenderPipeline;
  private readonly size = new Vector2(1, 1);
  private readonly nodes: { dispose?: () => void }[] = [];

  constructor(private renderer: WebGPURenderer, scene: Scene, readonly camera: PerspectiveCamera, q: QualitySettings) {
    this.target = new RenderTarget(1, 1, { type: UnsignedByteType, depthBuffer: false });
    this.target.texture.colorSpace = NoColorSpace; // display-referred values, written as they are

    const scenePass = pass(scene, camera);
    // normal.rgb is the packed view normal; "surf" is roughness and metalness.
    scenePass.setMRT(mrt({
      output,
      normal: vec4(packNormalToRGB(normalView), 1),
      surf: vec4(roughness, metalness, 0, 1),
      velocity,
    }));
    scenePass.getTexture('normal').type = UnsignedByteType;
    scenePass.getTexture('surf').type = UnsignedByteType;
    const vel = scenePass.getTexture('velocity');
    vel.type = HalfFloatType; vel.format = RGFormat;
    this.nodes.push(scenePass);

    const color = scenePass.getTextureNode('output');
    const depth = scenePass.getTextureNode('depth');
    const surf = scenePass.getTextureNode('surf');
    const velo = scenePass.getTextureNode('velocity');
    const normalTex = scenePass.getTextureNode('normal');
    const viewNormal = sample((p) => unpackRGBToNormal(normalTex.sample(p).rgb));

    let hdr: Node<'vec4'> = color as unknown as Node<'vec4'>;

    if (q.ao) {
      const aoPass = ao(depth, viewNormal, camera);
      aoPass.resolutionScale = 0.5;
      aoPass.samples.value = q.aoSamples;
      aoPass.radius.value = 1.6;
      this.nodes.push(aoPass);
      const k = aoPass.getTextureNode().sample(screenUV).r;
      // Emissive pixels must not be darkened, so AO fades out with luminance.
      const lum = hdr.rgb.dot(vec3(0.2126, 0.7152, 0.0722));
      hdr = vec4(hdr.rgb.mul(mix(k, float(1), smoothstep(0.6, 2.5, lum))), 1) as unknown as Node<'vec4'>;
    }

    if (q.ssr) {
      // Anything smoother than ~0.45 reflects: wet asphalt, glass, car paint. No material flag needed.
      const mask = smoothstep(0.45, 0.22, surf.r);
      const refl = ssr(color, depth, viewNormal, { metalnessNode: mask as never, roughnessNode: surf.r as never, camera });
      refl.resolutionScale = q.ssrScale;
      refl.quality.value = q.ssrQuality;
      refl.maxDistance.value = 60;
      refl.thickness.value = 0.6;
      refl.maxLuminance.value = 12;
      this.nodes.push(refl);
      const invProj = uniform(camera.projectionMatrixInverse);
      const fresnel = Fn(() => {
        const p = getViewPosition(screenUV, depth.sample(screenUV).r, invProj);
        const ndv = viewNormal.sample(screenUV).dot(p.normalize().negate()).clamp(0, 1);
        const f0 = mix(float(0.05), float(0.65), surf.g);
        return f0.add(f0.oneMinus().mul(ndv.oneMinus().pow(5)));
      })();
      const r = refl.getTextureNode().sample(screenUV);
      hdr = vec4(hdr.rgb.mul(r.a.mul(fresnel).mul(0.6).oneMinus()).add(r.rgb.mul(fresnel).mul(mask)), 1) as unknown as Node<'vec4'>;
    }

    if (q.traa) {
      const t = traa(hdr as never, depth, velo, camera);
      this.nodes.push(t);
      hdr = t as unknown as Node<'vec4'>;
    }
    if (q.motionBlur) hdr = motionBlur(hdr, velo.mul(0.6), 8 as never) as unknown as Node<'vec4'>;
    if (q.bloom) {
      const b = bloom(hdr as never, 0.26, 0.65, 1.0);
      this.nodes.push(b);
      hdr = hdr.add(b) as unknown as Node<'vec4'>;
    }

    // Grade: exposure, vignette that tightens with speed, hit flash.
    const d = uv().sub(0.5).mul(vec2(1.05, 1)).length();
    const vig = smoothstep(0.95, mix(float(0.42), float(0.3), this.speedFx), d);
    const graded = hdr.rgb.mul(this.exposure).mul(mix(float(0.62), float(1), vig)).add(this.flash.mul(1.5));

    this.pipeline = new RenderPipeline(renderer);
    this.pipeline.outputColorTransform = false;
    // AgX is flat by design; this puts filmic contrast and colour back after the tone map.
    const mapped = renderOutput(vec4(graded, 1), renderer.toneMapping, SRGBColorSpace).rgb;
    const curved = mix(mapped, mapped.mul(mapped).mul(float(3).sub(mapped.mul(2))), 0.55);
    const luma = curved.dot(vec3(0.2126, 0.7152, 0.0722));
    const display = vec4(mix(vec3(luma), curved, 1.28).clamp(0, 1), 1);
    this.pipeline.outputNode = (q.traa ? display : fxaa(display as never)) as never;
  }

  setSize(w: number, h: number): void {
    this.size.set(Math.max(2, Math.floor(w)), Math.max(2, Math.floor(h)));
    this.target.setSize(this.size.x, this.size.y);
  }

  render(): void {
    const r = this.renderer;
    const original = r.getDrawingBufferSize;
    r.getDrawingBufferSize = ((t: Vector2) => t.copy(this.size)) as typeof original;
    r.setRenderTarget(this.target);
    try {
      this.pipeline.render();
    } finally {
      r.setRenderTarget(null);
      r.getDrawingBufferSize = original;
    }
  }

  dispose(): void {
    this.nodes.forEach((n) => n.dispose?.());
    this.pipeline.dispose();
    this.target.dispose();
  }
}
