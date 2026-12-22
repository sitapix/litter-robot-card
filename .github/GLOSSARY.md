# Glossary

The words this codebase uses for its domain and for its main modules. Use them as written: in code, comments, tests and docs. When a new module names a concept not listed here, add it.

## Installing the card

- **Release package** (`packageCard()`) — The main JavaScript resource, its imports, translations, editors and robot pictures. The ZIP and the loose files in `dist/release/` contain the same build.

## The house

- **Robot** — One Litter-Robot (3, 4, 5, 5 Pro or Evo), registered in Home Assistant by the `litterrobot` integration as one device. Each robot is chosen by `device_id`. _Avoid_: device (except for the registry entry), litter box (that is one of its entities).

- **Duty report** (`DutyReport`) — The robot's entity ids, by what they mean (`status`, `litter_level`, `waste_drawer`, …), plus its name, model and serial number. Built by `scoopDroppings()` from the registries. It holds ids, never states: a part reads states from `hass`.

- **Pet** (`PetReport`) — One cat, which the integration registers as a device of its own, with a weight sensor, a `visits_today` counter and a photo. Found by `herdKitties()`. The device supplies the name. When drawing a name or avatar, `petName()` supplies the translated fallback for an unnamed pet or the current sensor name for a separate scale.

- **The household's pets** — Every pet the integration reports, sorted by name, or the ones a pet card names. A pet's place in this list picks its avatar's colour, in every list the card shows.

- **Status** — The robot's `status_code`, read through `litterRobotEffectiveStatus()`: a robot that is off the cloud reads as `offline`, whatever it last reported. Each code is described once in `litterrobot-status.ts`.

- **Level** — How full something is: the litter in the globe (`litter`) or the waste drawer (`waste`).

- **Hopper** — The LitterHopper, an add-on that refills the litter. A robot may report one fitted, or not (`hopperFitted()`); a reading that drops out leaves what was last confirmed.

## What a card reads

- **Grouped card** — A robot card with at least two entries in `robots`, in display order. It shows one row per robot and, on Full, a single activity panel for the household.

- **Robot reading** (`RobotReading`) — What one robot on a card draws from: its name on this card, its settings with the card’s shared ones, the view, its duty report, its stats and the entities its face reads. A card of one robot has one reading; a grouped card has one for each row.

- **Robot face** (`RobotFace`) — One robot’s picture, title, status line, gauges, actions and device controls, drawn from its robot reading. The single robot card and each robot row draw the same face.

- **Preview robot** (`PreviewRobot`) — One simulated robot in the demo. Its number keeps the model, readings and card settings together when its row moves.

- **Demo draft** (`DemoDraft`) — Everything the demo page has been told, as one plain value: the card shown, what every preview shares, each card's own settings and each preview robot's values. Pure functions in `demo/draft.ts` apply an edit, show another card, add, move or remove a robot row, and turn the draft into a shared link and back. The form shows the draft and reports edits to it.

- **Robot simulator** (`RobotSimulator`) — One robot of the demo household: its cycle steps, timers and finished cycles. It reads and writes its states through the household.

- **Robot row** (`RobotRow`) — One robot’s compact face on a grouped card. It draws its own robot reading and keeps its own status clock, device controls and last LitterHopper reading.

- **Card snapshot** (`robotSnapshot()`, `petSnapshot()`) — Everything a card works out from Home Assistant's registries: a robot reading for each robot, the pets, their grouped trends, each separate graph’s plotted sensors and the watched entities. It is worked out again only when the registries change (`makeupChanged()`) or the card's config does, and keeps the identity of every part that did not change.

- **Activity panel reading** (`activityReading()`) — What the activity panel holds for a card snapshot and config: the heading of the row that opens it, whether it opens as a sheet or in the card, and its sections in order (the pet list, today’s log, the graphs, each robot’s stats). There is none on the compact layout or when every section would be empty.

- **Localized element** (`LocalizedElement`) — A card, editor or part that draws again when the viewer’s translation arrives. English is available while it loads and for any missing words.
- **Card reader** (`CardReader`) — What a card hands its `hass` and its config to. It keeps the card snapshot, sets the viewer's language, and asks the card to draw again only for news.

- **Watched entities** — Every entity a card or one of its parts reads. A part gets a new `hass` only when its card draws again, so the card draws again when one of these changes (`entitiesChanged()`).

- **Plotted sensor** (`PlottedSensor`) — A sensor a graph plots, with the pet it is drawn as and its place, which picks the avatar's colour. A pet's own sensor is drawn as that pet; any other sensor is named after its device and placed after the pets.

- **Grouped trend** — A trend shown in the full robot card’s pet rows, covering 7 or 30 complete days. A trend with a chosen sensor list, a collapsed heading or no visible pet list has its own section. The pet card always uses separate sections.
- **Pet week** (`petWeek()`) — One cat’s daily average weights and visit counts aligned by date for the selected period. Each average includes only days with data for that metric. Both kinds of trend use `weeklyVisits()` to sum recorded counts and say how many days contributed when some are missing.
- **Week cursor** (`WeekCursor`) — Where a reader is on a pet week’s charts: the rolling page on show, its length of 7 or 30 days, the selected day, and the day previewed under a hover or a drag. Both charts share one cursor. A drag selects the day it ends on, a tap selects or clears the pressed day, and a page never ends after today.
- **Recorder read** (`RecorderRead`), **recorder view** — One element's read of Home Assistant's recorder (today's visits, a pet's week), kept current as the sensors, the day, the time zone and the connection change. A view (`ACTIVITY_TODAY`, `LAST_VISITS`, `PET_WEEK`) says what is asked, how long an answer is kept, and what counts as news.

## Editing a card

- **Editor form** (`EditorForm`) — The values and fields the visual editor shows, including the defaults for the current layout and graphs. An **editor section** groups related fields and shows a summary when closed. Both cards draw their forms with `renderEditor()`. A **field edit** (`EditorEdit`) applies just the changed field to the latest saved choices.

- **Demo settings** (`DemoSettings`) — The card, available settings, picture, stats and saved config for one preview. The demo uses them to update the form, render the card, share a link and export YAML.

## What a card shows

- **Robot picture** (`robotPicture()`) — The photo of the robot, with or without its hopper. The reader's picture settings decide; the detected model fills in only where a setting is `auto`.

- **Status clock** (`StatusClock`) — Wakes the card when the next minute of a wait begins, a sleep end passes or a filter reminder comes due. The status line decides the next time.

- **Activity panel** — Today’s visits and completed cycles, the household’s pets and any selected graphs and stats. By default the full card expands in place on desktop and opens a full-screen sheet on phones.

- **Last visit** (`lastVisit()`) — The household’s latest visit today, shown on the closed activity row. It belongs to the household because a visit counter does not say which robot was used.

- **Status line** (`statusLine()`), **chip** — The readings under the title. Each chip gets its own line. Alerts precede the robot’s status, then the hopper and cleaning reminder follow it. For example, **Refill LitterHopper** sits below **Ready** on both layouts.

- **Level reading** (`levelReading()`) — What a level gauge says: whether the level is reported, how full to draw it, its severity, its cue (`low`, `full`, …), whether it is the last level of a robot out of reach (`stale`), whether it carries a warning or fault sign, and its caption.

- **Device controls** (`deviceControls()`) — The settings a robot offers, grouped as its controls panel lists them, with the action buttons first while the card's face hides them; nothing when it offers none, so there is nothing to open.

- **Robot controls** (`RobotControls`) — The ⋯ button in the card's title and the panel it opens: in the card, or over the dashboard as a popover or sheet (`controls_style`). It keeps whether the panel is open, what opened it, and where focus goes back to.

- **Sheet pull** (`SheetPull`) — The maths of pulling the controls sheet down with a finger: when a pull takes the sheet, how far it follows, and whether letting go closes it or springs it back.
- **Panel frame** (`PanelFrame`) — What the device controls panel and the activity panel share: a heading, a close button and a scrolling list of rows. A sheet holds a panel by its frame.
- **Drag owner** — A part inside a sheet that takes drags for its own, so a press on it never begins a sheet pull: a form control, a Home Assistant slider, or an element marked `data-own-drag`.

## Sending to the robot

- **Pending setting** (`PendingSetting`) — A setting the reader changed that has not reached the robot yet. The new value shows at once, is sent once it has rested, and stays on show until the robot reports it or time runs out; a failed one is dropped.

- **Setting line** (`SettingLine`) — Settings that reach one device one command at a time (the night light and its mode). While one is sending, the others wait.

- **Action reading** (`actionReading()`) — What an action button says and does: its words and sign, whether it is busy or locked, whether a tap has to be confirmed by a second, whether it is the main button, and the service a tap calls. Worked out from the robot's status and the button's own request.

- **Sent request** (`SentRequest`) — An action button's request (start a cycle, reset the drawer) goes from sending to sent or failed, after a second tap where the action asks for one. The robot face keeps one per action in `ActionRequests` so closing the menu leaves the request in place.
