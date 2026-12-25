/**
 * City data layout shared by the pipeline (Python), the mesher, the materials and the props.
 * This file is the contract between the three city owners.
 */

/** Building looks. The pipeline picks one from year, height, footprint and district. */
export const enum Style {
  BrickTenement = 0,    // pre-1935, 4-7 floors, red/brown brick, fire escapes
  BrownstoneRow = 1,    // pre-1910, 3-5 floors, stoops
  LimestonePrewar = 2,  // 1900-1940, 8-20 floors, cornices
  BrickPrewarTower = 3, // 1910-1940, 12-30 floors
  ArtDecoTower = 4,     // 1925-1940, over 100 m
  CastIron = 5,         // SoHo and Tribeca lofts, large arched windows
  WhiteBrick = 6,       // 1950-1975 residential slab
  ConcreteBrutal = 7,   // 1960-1985
  StripWindow = 8,      // 1950-1980 office, horizontal ribbon windows
  BlackSteelGlass = 9,  // International Style, dark mullions
  CurtainBlue = 10,     // 1985+, blue-green glass
  CurtainClear = 11,    // 2005+, clear low-iron glass
  CurtainBronze = 12,   // 1970-1990
  ModernResidential = 13, // 2000+, mixed panel and glass
  Industrial = 14,      // garages, warehouses, low west side
  SupertallGlass = 15,  // 2005+, over 250 m
}
export const STYLE_COUNT = 16;

/**
 * Building mesh attributes (one merged geometry per chunk, chunk-local positions):
 *   position  f32x3
 *   normal    snorm8x4
 *   aWall     f32x4  u = metres along this wall from its left edge, v = metres above street,
 *                    wall length in metres, building height in metres
 *   aInfo     u8x4 (not normalised)  style, seed, kind, ground-floor type
 */
export const enum WallKind { Wall = 0, Roof = 1, Parapet = 2 }
export const enum GroundFloor { None = 0, Retail = 1, Lobby = 2, Residential = 3, Garage = 4, NeonRetail = 5,
  /** Closed down: tagged roll-gate or plywood over the glass, dead sign, no light. */
  Shuttered = 6 }

/**
 * Ground mesh attributes: position f32x3, normal snorm8x4,
 *   aGround u8x4: Surface enum, seed, 0, 0. The material maps by world XZ.
 * Marking mesh attributes: position f32x3 (3 cm above the road), uv f32x2 = metres along, metres across from centre,
 *   aMark u8x4: Mark enum, half-width in decimetres, seed, 0.
 */
export const enum Mark { LaneDash = 0, DoubleYellow = 1, EdgeLine = 2, Crosswalk = 3, StopBar = 4, BusLane = 5, BikeLane = 6, Arrow = 7 }

/** Prop placement record: type u8, variant u8, flags u16, x f32, y f32, z f32, yaw f32, scale f32. */
export const enum Prop {
  StreetLight = 0, TrafficLight = 1, Hydrant = 2, TreeSmall = 3, TreeLarge = 4, SubwayEntrance = 5, NewsStand = 6,
  TrashCan = 7, Bench = 8, Mailbox = 9, BusShelter = 10, ParkedTaxi = 11, ParkedSedan = 12, ParkedSuv = 13, ParkedVan = 14,
  WaterTower = 15, Hvac = 16, ScaffoldShed = 17, SteamStack = 18, FoodCart = 19, Billboard = 20, FireEscape = 21,
  Awning = 22, RoofAntenna = 23, StreetSign = 24, Cone = 25,
  /** Curbside black bags and boxes, 1-4 m long. */
  TrashPile = 26, Dumpster = 27, Barricade = 28, StrippedCar = 29,
}
export const PROP_COUNT = 30;
export interface PropInstance { type: Prop; variant: number; flags: number; x: number; y: number; z: number; yaw: number; scale: number }

export interface CityManifest {
  version: number;
  chunkSize: number;
  regionChunks: number;
  /** World-space bounds in metres. */
  bounds: { x0: number; z0: number; x1: number; z1: number };
  regions: { rx: number; rz: number; file: string; bytes: number }[];
  /** Top-down map of artificial light, RGB = colour and strength of light falling on a point at street level. */
  light: { file: string; x0: number; z0: number; x1: number; z1: number };
  counts: Record<string, number>;
  attribution: string;
}
