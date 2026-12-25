import type { Quality } from '@/core/contracts';

export interface QualitySettings {
  /** Render scale per axis for 1, 2, 3 and 4 views. */
  scale: [number, number, number, number];
  ssr: boolean; ssrScale: number; ssrQuality: number;
  ao: boolean; aoSamples: number;
  bloom: boolean;
  /** Temporal AA; FXAA is used when off. */
  traa: boolean;
  motionBlur: boolean;
  shadowSize: number; // 0 = off
  /** World streaming radii in metres. */
  nearDist: number; midDist: number; farDist: number;
  propDist: number;
  interiorMapping: boolean;
  anisotropy: number;
}

export const QUALITY: Record<Quality, QualitySettings> = {
  low:    { scale: [0.75, 0.75, 0.7, 0.7], ssr: false, ssrScale: 0.5, ssrQuality: 0, ao: false, aoSamples: 0, bloom: true, traa: false, motionBlur: false, shadowSize: 0, nearDist: 250, midDist: 700, farDist: 5000, propDist: 140, interiorMapping: false, anisotropy: 2 },
  medium: { scale: [1, 0.9, 0.8, 0.8], ssr: true, ssrScale: 0.5, ssrQuality: 0.25, ao: false, aoSamples: 8, bloom: true, traa: true, motionBlur: false, shadowSize: 1024, nearDist: 350, midDist: 1000, farDist: 8000, propDist: 220, interiorMapping: true, anisotropy: 4 },
  high:   { scale: [1, 1, 0.9, 0.9], ssr: true, ssrScale: 0.5, ssrQuality: 0.4, ao: true, aoSamples: 12, bloom: true, traa: true, motionBlur: true, shadowSize: 2048, nearDist: 500, midDist: 1400, farDist: 12000, propDist: 320, interiorMapping: true, anisotropy: 8 },
  ultra:  { scale: [1, 1, 1, 1], ssr: true, ssrScale: 1, ssrQuality: 0.6, ao: true, aoSamples: 16, bloom: true, traa: true, motionBlur: true, shadowSize: 4096, nearDist: 700, midDist: 2000, farDist: 14000, propDist: 450, interiorMapping: true, anisotropy: 16 },
};

/** Four views cost four scene passes, so each extra player steps the effects down one notch. */
export function settingsFor(q: Quality, views: number): QualitySettings {
  const s = { ...QUALITY[q] };
  if (views >= 2) { s.motionBlur = false; s.ssrScale = Math.min(s.ssrScale, 0.5); s.shadowSize = Math.min(s.shadowSize, 2048); }
  if (views >= 3) { s.ao = false; s.ssrQuality = Math.min(s.ssrQuality, 0.25); s.nearDist *= 0.7; s.midDist *= 0.7; s.propDist *= 0.7; s.shadowSize = Math.min(s.shadowSize, 1024); }
  return s;
}
