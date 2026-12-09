import { choiceOptions } from '../src/cards/editors/choice-fields';
import { TRANSLATED_LANGUAGES } from '../src/common/localize';
import {
  accessoryFamily,
  artworkChoice,
  DEFAULT_MODEL,
  isStandardLr5,
  MODEL_LABELS,
  type ModelKey,
} from '../src/common/robot-model';
import '../src/index';
import { CONFIG_DEFAULTS, type RobotArtwork } from '../src/types/config';
import { defineStandIns } from './elements';
import { Home } from './home';
import { entityOf, ROBOT, type Model } from './house';

/**
 * The demo page: the card as it ships, on a house that exists only here.
 * The form is the single source of what is shown; every change to it is
 * turned into the house's readings and the card's configuration, and kept
 * in the address so a view can be shared.
 */

type CardKind = 'robot' | 'mini' | 'pets';

type CardElement = HTMLElement & {
  setConfig(config: object): void;
  hass: object;
};

defineStandIns();

const form = document.querySelector<HTMLFormElement>('#controls')!;
const frame = document.querySelector<HTMLElement>('#frame')!;
const toast = document.querySelector<HTMLElement>('#toast')!;
const dialog = document.querySelector<HTMLDialogElement>('#yaml-dialog')!;
// the choices are the card's own, so the page offers what the editor does
const fill = (name: string, options: { label: string; value: string }[]) => {
  const select = form.elements.namedItem(name) as HTMLSelectElement;
  for (const { label, value } of options) select.add(new Option(label, value));
  return select;
};
const rampSelect = fill('ramp', choiceOptions('ramp'));
fill('artwork', choiceOptions('artwork'));
// each language under its own name, as a profile's language picker lists them
fill(
  'language',
  TRANSLATED_LANGUAGES.map((value) => ({
    value,
    label: new Intl.DisplayNames([value], { type: 'language' }).of(value)!,
  })),
);
fill(
  'model',
  Object.entries(MODEL_LABELS).map(([value, label]) => ({ value, label })),
).value = DEFAULT_MODEL;

const field = (name: string): string =>
  String(new FormData(form).get(name) ?? '');
const checked = (name: string): boolean =>
  (form.elements.namedItem(name) as HTMLInputElement).checked;

// some choices sit above the preview, outside the form they belong to
const choose = (name: string, value: string): void => {
  const input = Array.from(form.elements).find(
    (element): element is HTMLInputElement =>
      element instanceof HTMLInputElement &&
      element.name === name &&
      element.value === value,
  );
  if (input) input.checked = true;
};

const hasPhoto = (kind: CardKind): boolean =>
  (kind === 'robot' && checked('image')) ||
  (kind === 'mini' && checked('mini_image'));

/** The model chosen for the picture, when it is not left to the robot. */
const artwork = (): ModelKey | undefined =>
  artworkChoice({ artwork: field('artwork') as RobotArtwork });

const hasAccessoryPhoto = (kind: CardKind): boolean =>
  !!accessoryFamily(field('model'), undefined, artwork()) && hasPhoto(kind);

const hasAnimatedPhoto = (kind: CardKind): boolean =>
  kind === 'robot' &&
  hasPhoto(kind) &&
  isStandardLr5(field('model'), undefined, artwork());

/** Restores a shared view from the address, then the visitor's own theme. */
const restore = (): void => {
  const saved = new URLSearchParams(location.hash.slice(1));
  for (const element of Array.from(form.elements)) {
    const input = element as HTMLInputElement | HTMLSelectElement;
    if (!input.name || !saved.has(input.name)) continue;
    const value = saved.get(input.name)!;
    if (input instanceof HTMLInputElement && input.type === 'radio') {
      input.checked = input.value === value;
    } else if (input instanceof HTMLInputElement && input.type === 'checkbox') {
      input.checked = value === '1';
    } else {
      input.value = value;
    }
  }
  if (rampSelect.selectedIndex < 0) rampSelect.value = 'none';
  if (!saved.has('theme')) {
    choose(
      'theme',
      matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light',
    );
  }
};

const remember = (): void => {
  const view = new URLSearchParams();
  for (const element of Array.from(form.elements)) {
    const input = element as HTMLInputElement | HTMLSelectElement;
    if (!input.name || input instanceof HTMLOutputElement) continue;
    if (input instanceof HTMLInputElement && input.type === 'radio') {
      if (input.checked) view.set(input.name, input.value);
    } else if (input instanceof HTMLInputElement && input.type === 'checkbox') {
      view.set(input.name, input.checked ? '1' : '0');
    } else {
      view.set(input.name, input.value);
    }
  }
  history.replaceState(null, '', `#${view}`);
};

/** The card's configuration for what the form shows, without its device. */
const configOf = (kind: CardKind): Record<string, unknown> => {
  const trend = (name: string) => ({
    presentation: checked(name) ? 'trend' : 'off',
  });
  if (kind === 'pets') {
    return {
      type: 'custom:litter-robot-pet-card',
      display: checked('weight') || checked('visits') ? 'both' : 'states',
      chonk: trend('weight'),
      visits: trend('visits'),
    };
  }
  const features = (
    kind === 'mini'
      ? ['mini_image', 'mini_actions']
      : ['tank_gauges', 'animate_cleaning', 'expand_details']
  ).filter(
    (name) =>
      checked(name) && (name !== 'animate_cleaning' || hasAnimatedPhoto(kind)),
  );
  if (kind === 'robot' && !checked('image')) features.unshift('hide_image');
  if (kind === 'robot' && !checked('pets')) features.push('hide_pets');
  if (field('hopper') && checked('hopper_status'))
    features.push('hopper_status');
  const accessories = hasAccessoryPhoto(kind);
  return {
    type: 'custom:litter-robot-card',
    device_id: ROBOT,
    ...(field('color') === 'black' ? { color: 'black' } : {}),
    ...(hasPhoto(kind) && artwork() ? { artwork: artwork() } : {}),
    ...(kind === 'robot' && checked('image') && field('picture') === 'small'
      ? { picture_size: 'small' }
      : {}),
    ...(kind === 'robot' && checked('image') && field('picture') === 'right'
      ? { picture_side: 'right' }
      : {}),
    ...(accessories && field('ramp') !== CONFIG_DEFAULTS.ramp
      ? { ramp: field('ramp') }
      : {}),
    ...(accessories &&
    field('hopper_artwork') !== CONFIG_DEFAULTS.hopper_artwork
      ? { hopper_artwork: field('hopper_artwork') }
      : {}),
    ...(kind === 'mini' ? { mini: true } : {}),
    ...(kind === 'mini' && checked('mini_side_by_side')
      ? { mini_levels: 'side_by_side' }
      : {}),
    ...(features.length ? { features } : {}),
    ...(field('button_style') === 'filled' ? { button_style: 'filled' } : {}),
    ...(field('controls_style') !== CONFIG_DEFAULTS.controls_style
      ? { controls_style: field('controls_style') }
      : {}),
    ...(kind === 'robot' && checked('weight')
      ? { chonk: trend('weight') }
      : {}),
    ...(kind === 'robot' && checked('visits')
      ? { visits: trend('visits') }
      : {}),
  };
};

const yamlOf = (value: unknown, indent = ''): string =>
  Object.entries(value as Record<string, unknown>)
    .map(([key, item]) => {
      if (Array.isArray(item)) {
        return `${indent}${key}:\n${item.map((entry) => `${indent}  - ${entry}`).join('\n')}`;
      }
      if (typeof item === 'object' && item !== null) {
        return `${indent}${key}:\n${yamlOf(item, `${indent}  `)}`;
      }
      return `${indent}${key}: ${String(item)}`;
    })
    .join('\n');

const houseOptions = () => ({
  model: field('model') as Model,
  hopper: field('hopper') !== '',
  dark: field('theme') === 'dark',
});

restore();
const home = new Home(houseOptions());
let card: CardElement | undefined;
let kind: CardKind | undefined;
let built = JSON.stringify(houseOptions());

home.changed = (hass) => {
  if (card) card.hass = hass;
};
// the house moving on by itself (a cycle running its course) moves the form
home.stepped = (status) => {
  choose('status', status);
  for (const name of ['litter', 'waste']) {
    const reading = home.read(
      name === 'litter' ? 'litter_level' : 'waste_drawer',
    );
    (form.elements.namedItem(name) as HTMLInputElement).value = reading;
  }
  labels();
  remember();
};

const labels = (): void => {
  for (const name of ['litter', 'waste']) {
    const output = form.elements.namedItem(
      `${name}-value`,
    ) as HTMLOutputElement;
    output.value = `${field(name)}%`;
    // the slider's track is filled as far as its thumb
    (form.elements.namedItem(name) as HTMLInputElement).style.setProperty(
      '--share',
      String(Number(field(name)) / 100),
    );
  }
};

/** Makes the house and the card match the form. */
const apply = (changed?: string): void => {
  const next = field('card') as CardKind;
  // the pet card has nothing to simulate: its settings are all there is
  const tab = next === 'pets' ? 'layout' : field('tab');
  document.querySelector<HTMLElement>('#tabs')!.hidden = next === 'pets';
  // a setting shows only under its tab, and only for the cards it changes
  const showPhoto = hasPhoto(next);
  for (const part of form.querySelectorAll<HTMLElement>(
    '[data-for], [data-tab], [data-photo]',
  )) {
    const { for: cards, tab: under, photo } = part.dataset;
    part.hidden =
      (!!cards && !cards.split(' ').includes(next)) ||
      (!!under && !under.split(' ').includes(tab)) ||
      (photo !== undefined && !showPhoto);
  }
  const showAccessories = hasAccessoryPhoto(next);
  document.querySelector<HTMLElement>('#ramp-option')!.hidden =
    !showAccessories;
  document.querySelector<HTMLElement>('#hopper-artwork-option')!.hidden =
    !showAccessories;
  document.querySelector<HTMLElement>('#motion-option')!.hidden =
    !hasAnimatedPhoto(next);
  document.documentElement.dataset.theme = field('theme');
  frame.style.setProperty('--column', `${field('width')}px`);
  labels();

  home.language = field('language') || 'en';
  const options = JSON.stringify(houseOptions());
  if (options !== built) {
    built = options;
    home.rebuild(houseOptions());
  }

  // a status picked by hand ends whatever the house was doing
  if (!changed || changed === 'status') {
    const status = field('status');
    home.settle();
    home.set({
      online: status === 'offline' ? 'off' : 'on',
      sleeping: status === 'sleeping' ? 'on' : 'off',
      status_code: ['offline', 'sleeping'].includes(status) ? 'rdy' : status,
    });
  }
  home.set({
    litter_level: field('litter'),
    waste_drawer: field('waste'),
    hopper_status: field('hopper'),
  });
  // a hopper that is working says nothing unless asked to: the switch that
  // asks only means something once one is fitted
  document.querySelector<HTMLElement>('#hopper-always')!.hidden =
    field('hopper') === '' || next === 'pets';

  const tag = next === 'pets' ? 'litter-robot-pet-card' : 'litter-robot-card';
  if (!card || card.localName !== tag) {
    card = document.createElement(tag) as CardElement;
    card.setConfig(configOf(next));
    card.hass = home.hass();
    frame.replaceChildren(card);
  } else {
    card.setConfig(configOf(next));
    // the pet card reads its configuration when it is next given the house
    card.hass = home.hass();
  }
  kind = next;
  remember();
};

// on the page, not the form: the choices above the preview belong to the
// form without being inside it. What is typed inside the card is not ours.
document.addEventListener('input', (event) => {
  const input = event.target as HTMLInputElement;
  if (input.form === form) apply(input.name);
});
form.addEventListener('submit', (event) => event.preventDefault());
document.querySelector('#visit')!.addEventListener('click', () => home.visit());

// what a tap on a reading would open on a dashboard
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

document.querySelector('#get-yaml')!.addEventListener('click', () => {
  const config = { ...configOf(kind ?? 'robot') };
  if ('device_id' in config) config.device_id = 'YOUR_DEVICE_ID';
  document.querySelector('#yaml')!.textContent = yamlOf(config);
  document.querySelector('#yaml-note')!.textContent =
    'device_id' in config
      ? 'Paste this into a manual card. Replace YOUR_DEVICE_ID with your robot’s device id, or add the card from the picker and choose the robot there.'
      : 'Paste this into a manual card. It lists every pet the integration reports.';
  document.querySelector('#copied')!.textContent = '';
  dialog.showModal();
});
dialog.addEventListener('click', (event) => {
  if (event.target === dialog) dialog.close();
});
document.querySelector('#copy')!.addEventListener('click', () => {
  const text = document.querySelector('#yaml')!.textContent ?? '';
  void navigator.clipboard.writeText(text).then(
    () => {
      document.querySelector('#copied')!.textContent = 'Copied';
    },
    () => {
      document.querySelector('#copied')!.textContent =
        'Select the text to copy it';
    },
  );
});

apply();
// kept for the browser tests, which read what the page is showing
Object.assign(window, {
  demo: { home, status: () => home.read('status_code'), entityOf },
});
