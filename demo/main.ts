import '../src/index';
import { defineStandIns } from './elements';
import { labels } from './fields';
import { form, hopperChoices, write } from './form';
import { entityOf } from './house';
import { followLayout, remember, restore } from './links';
import { createPreview } from './preview';
import { showYaml } from './yaml';

/**
 * The demo page: the card as it ships, on a house that exists only here.
 * The form is the single source of what is shown; every change to it is
 * turned into the house's readings and the card's configuration, and kept
 * in the address so a view can be shared. Each of the card's settings is
 * named and valued as the YAML has it, so the address reads like the YAML.
 */
restore();
const { home, update } = createPreview();
defineStandIns(() => home.language);
let settings = update();
remember(settings);

// the house moving on by itself (a cycle running its course) moves the form
home.filterChanged = () => {
  write('filter_due', 'false');
  remember(settings);
};
home.stepped = (status) => {
  write('status', status);
  const litter = home.read('litter_level');
  if (litter) write('litter', litter);
  write('waste', home.read('waste_drawer'));
  labels();
  remember(settings);
};

// on the whole page: the choices above the preview belong to the form
// without being inside it. The card handles what is typed inside it.
document.addEventListener('input', (event) => {
  const input = event.target as HTMLInputElement;
  if (input.form !== form) return;
  if (input.name === 'card') followLayout();
  if (input.name === 'model') hopperChoices();
  settings = update(input.name);
  remember(settings);
});
form.addEventListener('submit', (event) => event.preventDefault());
document.querySelector('#visit')!.addEventListener('click', () => home.visit());
document
  .querySelector('#get-yaml')!
  .addEventListener('click', () => showYaml(settings.config));

// What a tap on a reading would open on a dashboard.
const toast = document.querySelector<HTMLElement>('#toast')!;
let hide: ReturnType<typeof setTimeout> | undefined;
document.addEventListener('hass-more-info', (event) => {
  const { entityId } = (event as CustomEvent<{ entityId: string }>).detail;
  toast.textContent = `On a dashboard, this opens the details for ${entityId}.`;
  toast.hidden = false;
  clearTimeout(hide);
  hide = setTimeout(() => {
    toast.hidden = true;
  }, 3200);
});

// kept for the browser tests, which read what the page is showing
Object.assign(window, {
  demo: { home, status: () => home.read('status_code'), entityOf },
});
