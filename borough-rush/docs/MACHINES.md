# Portion 2 brief: the machines

Twelve anti-grav racers (`src/vehicles/roster.ts`). No wheels. They should look like a current hypercar maker and an
aircraft maker built a racing class together: sculpted painted bodywork over exposed carbon, metal and thruster hardware.
Not toys, not spaceships. Each must be identifiable from its silhouette alone at 100 m.

| id | design |
|---|---|
| vesper | Balanced wedge, twin side pods, low rear wing. Racing red over black. The poster car. |
| kestrel | Tiny central pod, forward-swept winglets, exposed spine, single ring thruster. |
| ironclad | Broad armoured slab, tugboat rivets, twin stacked rear turbines, bull-nose intake. |
| meridian | Long-bonnet grand tourer, fastback canopy, chrome beltline, four slim thrusters. |
| hornet | Short, angular, mismatched panels, big exposed engine behind the seat, stencil numbers. |
| sable | Low manta shape, wide flat tail, split rear fins, black with violet edge lights. |
| comet | Needle nose, one huge rear engine bell, tail fin, 1950s seaside livery. |
| bulwark | Square shoulders, heavy side skirts, roll cage, plough front splitter. |
| heron | Wide thin gull wings, drooped tips, glass bubble nose. |
| taxi | A yellow cab reborn: roof light, checker stripe, boxy cabin, four corner lift pods. |
| obsidian | Knife-thin catamaran twin hull with a bridge cockpit, teal glow. |
| marlowe | Art Deco streamliner, long flutes, riveted fuselage, porthole vents, cream over green. |

## Reference pictures

`pipeline/art/out/craft-<id>-{front,side,rear}.jpg` and `cockpit-01..04.jpg`. Model from these: proportions, surfaces,
wear and hardware. The front view decides when views disagree. They are references, so fix these on the model:

- No wheels, landing legs, badges, logos or lettering on anything, even where a picture shows them.
- taxi: wheels become four ducted lift fans on steel arms; the nose becomes flat and square with four round lamps, so
  that it resembles no real car.
- comet: one engine bell, not two. heron: skids become lift pads. vesper and bulwark rear views: ignore the tyres.
- Cockpits: aircraft yoke instead of a round wheel; the driver's gloved hands are optional.

## GLB node contract (public/assets/vehicles/<id>.glb)

+Z is forward, +Y up, origin at the centre of the footprint at body mid-height; metres; dimensions from the roster.

- `EXT_LOD0` (60-90k tris), `EXT_LOD1` (~15k), `EXT_LOD2` (~2.5k): exterior.
- `COCKPIT`: interior seen from the driver's eye (40-60k tris): dash, yoke, pillars, seat edges, canopy frame, mirrors.
- Empties: `EYE` (driver's eye), `NOSE` (bumper camera), `THRUST_0..n` (nozzle centres, -Z is exhaust, scale = radius),
  `HEADLIGHT_L/R`, `TAIL_L/R`, `HOVER_0..3` (lift pads), `ITEM` (item mount at the rear).
- Movable: `YOKE` (turns about local Z), `FLAP_L/R` (air brakes, about X), `FIN_L/R`.
- `SCREEN_MAIN`, `SCREEN_LEFT`, `SCREEN_RIGHT`: flat quads with 0-1 UVs; the game draws live instruments on them.
- Material names the game replaces: `PAINT_A`, `PAINT_B`, `CARBON`, `METAL`, `DARK`, `GLASS`, `SEAT`, `TRIM`,
  `EMIT_WHITE`, `EMIT_RED`, `EMIT_GLOW`, `EMIT_THRUST`, `SCREEN`. Vertex colour R = baked AO.
