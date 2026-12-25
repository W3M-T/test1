# Open world brief

The city is the game. Races are one thing you can do in it. There is no mode-select screen between the player and
Manhattan: you start in the street, and every activity starts and ends there without a loading screen.

## Rules

1. **Free roam is the default state.** Boot, pick a craft, and you are hovering at your garage.
2. **Activities live at places.** Drive into a marker and hold a button to start. Quit and you are where you stopped.
3. **Each split-screen player is independent.** Players roam apart, join each other's activity, or ignore it.
4. **Everything drivable is reachable:** streets, piers, parks, rooftops, skyway ribbons, the river surface.
5. **Exploring pays.** Tokens and unlocks come from the city as well as from races.

## Activities (all data-driven: one JSON record per place, so more can be added without code)

| activity | what it is |
|---|---|
| Street race | Pull up beside a rival craft, flash lights, race to a point you can both see. Any route. |
| Circuit race | The kart-style race with items, on streets and skyway. Starts at its real start line. |
| Fare | Off-meter cab job: people who cannot call a real cab. Get them there, ask nothing, or do ask. |
| Pursuit | Run from or chase a marked craft through traffic. |
| Stunt | Rooftop jumps, glide distance, gaps between towers, near misses, drift zones. |
| Speed trap | Cameras on avenues with a best speed per player. |
| Delivery | Sealed cargo for people who do not forgive scratches. |
| Tag / King of the block | Couch party games for 2-4 players in a few blocks. |

## Discovery

- Hidden subway tokens on roofs, under bridges and in alleys; a set per neighbourhood.
- Landmarks unlock as fast-travel points when visited.
- Neighbourhoods fill in on the map as they are driven; each has a completion meter.

## The city reacts

- Ground traffic with yellow cabs that brake, swerve and honk; signals they obey. Few pedestrians at this hour; they
  jump clear and cannot be run over.
- Rival craft and patrol craft roam. Rivals can be challenged; patrols can be bought, dodged or outrun. Time of day moves; rain comes and goes.

## Progression

Tokens buy craft, paint and parts at the garage. A save per player profile in local storage.

## Constraints on other portions

- Race code must start and stop inside the running world: no scene reload, no global state.
- Map, HUD and save data are per player, not per game.
- Traffic, rivals and activities simulate at full rate near a player and coarsely elsewhere.
