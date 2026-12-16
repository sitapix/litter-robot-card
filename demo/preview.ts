import equal from 'fast-deep-equal';
import { scoopDroppings } from '../src/delegates/utils/scoop-droppings';
import type { HomeAssistant } from '../src/hass/types';
import type { DutyReport } from '../src/types/types';
import {
  held,
  houseOptions,
  kindOf,
  previewRobots,
  type RobotValues,
  settle,
} from './draft';
import { labels, updateFields } from './fields';
import { draft, show } from './form';
import { Home, type RobotSimulator } from './home';
import type { DemoSettings } from './settings';
import { paint } from './theme';

type CardElement = HTMLElement & {
  setConfig(config: object): void;
  hass: object;
};
const frame = document.querySelector<HTMLElement>('#frame')!;

/** Scroll just the card preview. Keep the settings in reach on phones. */
const showSelectedRow = (card: HTMLElement) => {
  const now = draft();
  if (!card.isConnected || kindOf(now) !== 'group') return;
  const scene = frame.parentElement!;
  const row =
    card.shadowRoot?.querySelectorAll('litter-robot-row')[
      previewRobots(now).findIndex((item) => item.editing)
    ];
  if (!row) {
    scene.scrollTop = 0;
    return;
  }
  const bounds = scene.getBoundingClientRect();
  const box = row.getBoundingClientRect();
  if (box.top < bounds.top || box.height > bounds.height)
    scene.scrollTop += box.top - bounds.top - 8;
  else if (box.bottom > bounds.bottom)
    scene.scrollTop += box.bottom - bounds.bottom + 8;
};

/** Gives a simulated robot the readings its preview robot holds. */
const updateReadings = (
  robot: RobotSimulator,
  duty: DutyReport,
  values: RobotValues,
  changed?: string,
  statusChanged = false,
): void => {
  const value = (name: keyof RobotValues) => values[name];
  if (
    !changed ||
    changed === 'filter_due' ||
    changed === 'model' ||
    changed === 'robots'
  ) {
    robot.set({
      next_filter_replacement: new Date(
        Date.now() + (value('filter_due') === 'true' ? -1 : 14) * 86_400_000,
      ).toISOString(),
    });
  }
  if (statusChanged || changed === 'status') robot.settle();
  const current = value('status');
  if (current === 'sleeping' && robot.read('sleeping') !== 'on') {
    const end = new Date();
    end.setHours(end.getHours() + 2, 0, 0, 0);
    robot.set({ sleep_mode_end_time: end.toISOString() });
  }
  robot.set({
    power_status: value('power_warning') === 'true' ? 'off' : 'on',
    laser_dirty: value('laser_dirty') === 'true' ? 'on' : 'off',
    online: current === 'offline' ? 'off' : 'on',
    sleeping: current === 'sleeping' ? 'on' : 'off',
    status_code:
      current === 'sleeping' || (current === 'offline' && duty.online)
        ? 'rdy'
        : current,
    litter_level: value('litter'),
    waste_drawer: value('waste'),
    hopper_status: value('hopper'),
    hopper_connected: value('hopper') === 'disabled' ? 'off' : 'on',
  });
};

/** Keep the same card and household through edits to their settings. */
export const createPreview = () => {
  let built = houseOptions(draft());
  const home = new Home(built);
  let card: CardElement | undefined;
  const reports = () => {
    const hass = home.hass() as HomeAssistant;
    return previewRobots(draft()).map(
      ({ robot }) => scoopDroppings(hass, { device_id: robot })!,
    );
  };
  let robots = reports();
  home.changed = (hass) => {
    if (card) card.hass = hass;
  };

  const update = (changed?: string): DemoSettings => {
    const before = draft();
    show(settle(before, changed));
    const now = draft();
    home.language = held(now, 'language') || 'en';
    const multiple = kindOf(now) === 'group';
    const statusChanged = held(now, 'status') !== held(before, 'status');
    labels(now);
    const options = houseOptions(now);
    const rebuilt = !equal(options, built);
    if (rebuilt) {
      built = options;
      home.rebuild(options);
    }
    if (rebuilt || changed === 'robots' || changed === 'card')
      robots = reports();

    const settings = updateFields(now, robots);
    paint(held(now, 'theme'), held(now, 'accent'));
    frame.style.setProperty('--column', `${held(now, 'width')}px`);
    // The robot being edited takes the edit. The others only need their
    // readings again after the household was rebuilt or the list changed.
    previewRobots(now).forEach((row, index) => {
      if (row.editing || !changed || rebuilt || changed === 'robots') {
        updateReadings(
          home.device(row.robot)!,
          robots[index]!,
          row.values,
          row.editing ? changed : 'robots',
          row.editing && statusChanged,
        );
      }
    });
    const { tag } = settings;
    const current =
      card?.localName === tag
        ? card
        : (document.createElement(tag) as CardElement);
    current.setConfig(settings.config);
    current.hass = home.hass();
    if (card !== current) {
      card = current;
      frame.replaceChildren(card);
    }
    if (
      multiple &&
      (!changed || ['robots', 'model', 'edit', 'card'].includes(changed))
    ) {
      // Read the rows once their nested components have rendered too.
      requestAnimationFrame(() => showSelectedRow(current));
    }
    return settings;
  };

  return { home, update };
};
