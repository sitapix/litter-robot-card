# AGENTS.md - Delegates

This folder contains business logic, retrievers, action handlers, and data-processing helpers.

- Keep delegate code independent from Lit rendering whenever practical.
- Prefer pure functions for transforms, filtering, sorting, and state calculations.
- Keep Home Assistant API access behind the `@hass/*` (`src/hass/`) retrievers.
- Add or update focused unit tests when changing behavior here.
- Do not move UI concerns into delegates; return data that cards can render.

## Duty report

`utils/scoop-droppings.ts` builds the card's `DutyReport` from the device registry and the robot's entities: `FIELD_BY_KEY` files each one under its field by its translation key, and the sleep schedule's keys group by day. It passes through `model` and `serial_number` from the device entry, and the card picks the robot artwork from them. Test it through `scoopDroppings(hass, config)`.

The report holds the robot's own entities only; components read their live states from the `hass` the card hands down.

Pet sensors live on **other** devices than the configured robot, so `herdKitties` (below) finds them per pet. The two heuristics differ because upstream registers them differently:

- **weight** — no `translation_key`, matched on `device_class: weight`.
- **visits** — no device class, matched on `translation_key: visits_today`.

A graph plots the pets' sensors unless its section lists `entities` (`graphEntities` in `utils/graph-config.ts`). Both heuristics live in `src/common/pet-entities.ts` so both cards agree on what counts as a pet sensor.

## Pets

`utils/herd-kitties.ts` exposes `herdKitties(hass, pets?)` for both cards. Each pet is its own device, so pet sensors are grouped by `device_id` and the device name is the pet's name; passing device ids narrows the result. Returns `PetReport[]`, sorted by name.

## What a card reads

`utils/card-snapshot.ts` is the one place a card works out what it reads from the registries: `robotSnapshot(hass, config, previous)` (a robot reading for each robot on the card, with its duty report, name, settings and stats; the pets where the layout has room for them; each graph's plotted sensors with their pets) and `petSnapshot(hass, config, previous)` (the pets and what each graph plots). Each also lists `watched`, every entity a part of the card reads, which the card redraws for. The card's `CardReader` (`src/cards/components/card-reader.ts`) asks again only when its config changes or `makeupChanged()`, beside the snapshots, says the registries did, passing its last snapshot: every part that did not change keeps its identity, and so does the whole snapshot, so nothing is drawn again for it. Test it against the demo's `house()`.

`utils/activity-reading.ts` decides what the activity panel holds from a robot card's snapshot, its config and the current states: `activityReading()` returns the heading, how the panel opens and its sections, or nothing. The card draws it, and asks it again each render because sections come and go with states.

The snapshot keeps automatic, expanded trends in `trends` when the full robot card shows the pet list. Separate graphs stay in `plotted`, including explicit sensor lists in the chosen order. Resolve fallback names with `petName()` at draw time because a sensor’s friendly name or the viewer’s language can change with the same registries.

`graphEntities(undefined, household, metric)` in `utils/graph-config.ts` lists every pet's sensor for the metric. Both editors reuse the household for the graph pickers. The hint names only the pets the card follows by default.

## Recorder reads

`utils/recorder-views.ts` holds one configuration per recorder view: its question (everything the read depends on, including units and the server's day and zone; the shared key is built from it), how long a read is kept, the read, the sensors that bear on it, and for the visit log what counts as news with its settle and commit times. The pet list’s `LAST_VISITS` watches the same counter changes as `ACTIVITY_TODAY` even at zero. It skips the history request until a counter is positive. The pure transforms stay in `visit-log.ts`, `pet-trend.ts` and `pet-history.ts`.

## Graph config

`utils/graph-config.ts` exposes `graphPresentation(section)` (defaults to `trend`), `graphEntities(section, pets, metric)`, `plottedSensors(hass, entities, pets)` and `buildGraphConfig(entities, type, options, defaults)`. `plottedSensors` pairs each sensor with the pet it is drawn as and its `place`, which picks the avatar's colour: a listed pet's own sensor takes that pet and its place in the card's lists; any other sensor is named after its device and placed after the pets, one place per device. The snapshot keeps these as `plotted`, so no part looks a sensor's pet up itself. `buildGraphConfig` is a pure builder returning the `history-graph` or `statistics-graph` config that `litter-robot-pet-graph` wraps. Each metric's defaults are `GRAPH_DEFAULTS` in `src/types/config.ts`.
