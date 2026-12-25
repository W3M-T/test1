import { vec3 } from 'three/tsl';
import type { Node } from 'three/webgpu';

/**
 * Light from lamps, shop fronts and signs at a world position. Every lit material adds
 * `albedo * cityLight(positionWorld)` to its emissive, which stands in for thousands of real lights.
 * STUB: the city-look owner replaces the body. Keep the signature.
 */
export function cityLight(_worldPos: Node<'vec3'>): Node<'vec3'> {
  return vec3(0, 0, 0) as unknown as Node<'vec3'>;
}
