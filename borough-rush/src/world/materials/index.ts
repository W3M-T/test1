import { MeshStandardNodeMaterial, type Material } from 'three/webgpu';
import { attribute, vec3 } from 'three/tsl';
import type { QualitySettings } from '@/render/quality';

export interface CityMaterials {
  facade: Material;
  /** Cheap version for distant chunks: same look, no interiors. Uses the same attributes. */
  facadeFar: Material;
  ground: Material;
  markings: Material;
  water: Material;
  dispose(): void;
}

/** STUB: flat colours. The city-look owner replaces the body and keeps the signature. */
export async function createCityMaterials(_q: QualitySettings): Promise<CityMaterials> {
  const facade = new MeshStandardNodeMaterial({ roughness: 0.8 });
  facade.colorNode = vec3(0.35, 0.31, 0.28).mul(attribute<'vec4'>('aInfo', 'vec4').x.div(16).add(0.5));
  const mats = {
    facade, facadeFar: facade.clone(),
    ground: new MeshStandardNodeMaterial({ color: 0x24262a, roughness: 0.6 }),
    markings: new MeshStandardNodeMaterial({ color: 0xc8c8c0, roughness: 0.7 }),
    water: new MeshStandardNodeMaterial({ color: 0x0a1a22, roughness: 0.1 }),
  };
  return { ...mats, dispose: () => Object.values(mats).forEach((m) => m.dispose()) };
}
