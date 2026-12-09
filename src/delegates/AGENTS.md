# AGENTS.md - Delegates

This folder contains business logic, retrievers, action handlers, and data-processing helpers.

- Keep delegate code independent from Lit rendering whenever practical.
- Prefer pure functions for transforms, filtering, sorting, and state calculations.
- Keep Home Assistant API access behind the `@hass/*` (`src/hass/`) retrievers.
- Add or update focused unit tests when changing behavior here.
- Do not move UI concerns into delegates; return data that cards can render.

## Duty report

`utils/scoop-droppings.ts` builds the card's `DutyReport` from the device registry and entity translation keys via `getDevice()` and `mapEntitiesByTranslationKey()`. It passes through `model` and `serial_number` from the device entry — the card uses those for robot artwork, not for entity mapping.

Entity-to-field mapping lives in `src/common/map-entities.ts`. The report holds the robot's own entities only; components read their live states from the `hass` the card hands down.

Pet sensors live on **other** devices than the configured robot, so they are found per pet by `herdKitties` (below), not mapped by key. The two heuristics differ because upstream registers them differently:

- **weight** — no `translation_key`, matched on `device_class: weight`.
- **visits** — no device class, matched on `translation_key: visits_today`.

A graph plots the pets' sensors unless its section lists `entities` (`graphEntities` in `utils/graph-config.ts`). Both heuristics live in `src/common/pet-entities.ts` so both cards agree on what counts as a pet sensor.

## Pets

`utils/herd-kitties.ts` exposes `herdKitties(hass, pets?)` for both cards. Each pet is its own device, so pet sensors are grouped by `device_id` and the device name is the pet's name; passing device ids narrows the result. Returns `PetReport[]`, sorted by name.

## Graph config

`utils/graph-config.ts` exposes `graphPresentation(section)` (`off` until set), `graphEntities(section, pets, metric)` and `buildGraphConfig(entities, type, options, defaults)`, a pure builder returning the `history-graph` or `statistics-graph` config that `litter-robot-pet-graph` wraps. Each metric's defaults are `GRAPH_DEFAULTS` in `src/types/config.ts`.
