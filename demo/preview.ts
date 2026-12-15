import equal from 'fast-deep-equal';
import { scoopDroppings } from '../src/delegates/utils/scoop-droppings';
import type { HomeAssistant } from '../src/hass/types';
import type { DutyReport } from '../src/types/types';
import { labels, updateFields } from './fields';
import { initial, read, write } from './form';
import { drawerStatus, Home } from './home';
import { canFitHopper, type Model, ROBOT } from './house';
import type { DemoSettings } from './settings';
import { paint } from './theme';

type CardElement = HTMLElement & {
  setConfig(config: object): void;
  hass: object;
};
const frame = document.querySelector<HTMLElement>('#frame')!;

const houseOptions = () => {
  const model = read('model') as Model;
  return {
    model,
    hopper: canFitHopper(model) && !!read('hopper'),
    diagnostics: true,
    dark: read('theme') === 'dark',
  };
};

/** Keep the drawer slider and status in agreement after a change or reload. */
const syncDrawer = (model: Model, changed?: string): void => {
  const status = read('status');
  if (!['rdy', 'df1', 'df2', 'dfs'].includes(status)) return;
  const examples: Record<string, string> = {
    rdy: initial.get('waste')!,
    df1: '85',
    df2: '95',
    dfs: '100',
  };
  const picked = changed === 'status' || (!changed && status !== 'rdy');
  if (picked && drawerStatus(Number(read('waste')), model) !== status)
    write('waste', examples[status]!);
  write('status', drawerStatus(Number(read('waste')), model));
};

const updateReadings = (
  home: Home,
  model: Model,
  duty: DutyReport,
  changed?: string,
): void => {
  if (!changed || changed === 'filter_due' || changed === 'model') {
    home.set({
      next_filter_replacement: new Date(
        Date.now() + (read('filter_due') === 'true' ? -1 : 14) * 86_400_000,
      ).toISOString(),
    });
  }
  const status = read('status');
  syncDrawer(model, changed);
  labels();
  if (!changed || changed === 'status' || status !== read('status')) {
    home.settle();
  }
  // Some robots can only report that they are offline through their status.
  // Reapply it when changing models, even if the chosen state hasn't changed.
  const current = read('status');
  if (current === 'sleeping' && home.read('sleeping') !== 'on') {
    const end = new Date();
    end.setHours(end.getHours() + 2, 0, 0, 0);
    home.set({ sleep_mode_end_time: end.toISOString() });
  }
  home.set({
    power_status: read('power_warning') === 'true' ? 'off' : 'on',
    laser_dirty: read('laser_dirty') === 'true' ? 'on' : 'off',
    online: current === 'offline' ? 'off' : 'on',
    sleeping: current === 'sleeping' ? 'on' : 'off',
    status_code:
      current === 'sleeping' || (current === 'offline' && duty.online)
        ? 'rdy'
        : current,
    litter_level: read('litter'),
    waste_drawer: read('waste'),
    hopper_status: read('hopper'),
    hopper_connected: read('hopper') === 'disabled' ? 'off' : 'on',
  });
};

/** Keep the same card and household through edits to their settings. */
export const createPreview = () => {
  let built = houseOptions();
  const home = new Home(built);
  let card: CardElement | undefined;
  const report = () =>
    scoopDroppings(home.hass() as HomeAssistant, { device_id: ROBOT })!;
  let duty = report();
  home.changed = (hass) => {
    if (card) card.hass = hass;
  };

  const update = (changed?: string): DemoSettings => {
    home.language = read('language') || 'en';
    const options = houseOptions();
    if (!equal(options, built)) {
      built = options;
      home.rebuild(options);
      duty = report();
    }

    const settings = updateFields(options.model, duty);
    paint(read('theme'), read('accent'));
    frame.style.setProperty('--column', `${read('width')}px`);
    updateReadings(home, options.model, duty, changed);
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
    return settings;
  };

  return { home, update };
};
