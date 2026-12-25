/** WGS84 to game frame. pipeline/city/geo.py must use the same constants. */
export const ORIGIN_LAT = 40.753513;
export const ORIGIN_LON = -73.9809;
/** Clockwise angle from true north to "uptown", in degrees. */
export const GRID_ROTATION_DEG = 28.99;

const M_PER_DEG_LAT = 111_049;
const M_PER_DEG_LON = 111_320 * Math.cos((ORIGIN_LAT * Math.PI) / 180);
const A = (GRID_ROTATION_DEG * Math.PI) / 180;
const S = Math.sin(A), C = Math.cos(A);

export function lonLatToWorld(lon: number, lat: number): { x: number; z: number } {
  const east = (lon - ORIGIN_LON) * M_PER_DEG_LON;
  const north = (lat - ORIGIN_LAT) * M_PER_DEG_LAT;
  return { x: east * C - north * S, z: -(east * S + north * C) };
}

export const CHUNK_SIZE = 256;
export const REGION_CHUNKS = 4; // one file per 4x4 chunks
export const chunkOf = (v: number): number => Math.floor(v / CHUNK_SIZE);
