import { faceActions } from '../src/common/action-reading';
import { localizeIn } from '../src/common/localize';
import { MODEL_LABELS } from '../src/common/robot-model';
import { statChoices } from '../src/common/stat-slots';
import type { ControlsStyle } from '../src/types/config';
import type { DutyReport } from '../src/types/types';
import {
  type DemoDraft,
  held,
  kindOf,
  offeredSizes,
  previewRobots,
} from './draft';
import { controls, form } from './form';
import { type Model, ROBOT_NAME } from './house';
import { type DemoSettings, settingsFor } from './settings';

const CONTROL_HINTS: Record<ControlsStyle, string> = {
  card: 'Settings cover the card. Scroll inside it to reach every setting.',
  popup:
    'Popup opens a sheet on a phone and a popover beside the ⋯ button elsewhere.',
  popover: 'Settings open beside the ⋯ button.',
  sheet: 'Settings slide up from the bottom of the screen.',
};

/**
 * Writes each level beside its slider and fills the slider's track.
 * @param {DemoDraft} draft - The demo draft
 */
export const labels = (draft: DemoDraft): void => {
  for (const name of ['litter', 'waste']) {
    const level = held(draft, name);
    const output = form.elements.namedItem(
      `${name}-value`,
    ) as HTMLOutputElement;
    output.value = `${level}%`;
    // the slider's track is filled as far as its thumb
    controls(name)[0]!.style.setProperty(
      '--share',
      String(Number(level) / 100),
    );
  }
};

/** Only the sensors this device has can be changed in the preview. */
const deviceFields = (model: Model, absent: ReadonlySet<string>): void => {
  for (const key of [
    'hopper',
    'litter',
    'filter_due',
    'power_warning',
    'laser_dirty',
  ]) {
    const input = controls(key)[0]!;
    input.disabled = absent.has(key);
    input.closest<HTMLElement>('.row')!.hidden = input.disabled;
  }
  for (const input of controls('status')) {
    if (input.value !== 'df1' && input.value !== 'df2') continue;
    input.disabled = model !== 'lr3';
    input.closest('label')!.hidden = input.disabled;
  }
  document.querySelector('#device-hint')!.textContent =
    model === 'lr3'
      ? 'The LR3 estimates drawer fill from cycles. Mark drawer empty resets the count. It has no litter level sensor.'
      : model === 'lr4'
        ? '“Reset robot” clears errors and may start a cycle. The LR4 checks the drawer during each cycle.'
        : 'These readings are simulated. On your dashboard they come from Home Assistant.';
};

/** Describe the same actions the card found, even when the picture shows another robot. */
const modelHint = (
  shown: string,
  duty: DutyReport,
  model: Model,
  picture: Model,
  actions: boolean,
  menu: boolean,
): void => {
  const drawer = faceActions(duty).includes('reset_waste_drawer');
  const buttons = drawer
    ? '“Start cycle” and “Mark drawer empty”'
    : '“Start cycle”';
  let message = `Home Assistant provides ${buttons} for this model.`;
  if (!actions) {
    message = menu
      ? `Open ⋯ for ${buttons}.`
      : 'Action buttons are hidden. Turn them on in Layout.';
  } else if (model === 'lr4' && !drawer) {
    message =
      'The LR4 checks the drawer automatically, so it has no “Mark drawer empty” button.';
  }
  const hint = document.querySelector('#model-actions')!;
  const override = document.querySelector<HTMLElement>('#picture-override')!;
  const difference =
    shown !== 'none' && picture !== model
      ? localizeIn('en', 'editor.help.override', {
          robot: MODEL_LABELS[model],
          picture: MODEL_LABELS[picture],
        })!
      : '';
  // Avoid repeating the live announcement while typing a title or moving a slider.
  if (hint.textContent !== message) hint.textContent = message;
  if (override.textContent !== difference) {
    override.textContent = difference;
    override.hidden = !difference;
  }
};

/** Finishes follow the picture even when it differs from the preview model. */
const pictureFields = (model: Model, shown: string): void => {
  const lr3 = model === 'lr3';
  for (const input of controls('color')) {
    const dark = input.value === 'black';
    input.nextElementSibling!.textContent = lr3
      ? dark
        ? 'Grey'
        : 'Beige'
      : dark
        ? 'Black'
        : 'White';
  }
  const hint = document.querySelector<HTMLElement>('#picture-hint')!;
  hint.textContent =
    shown === 'none'
      ? 'Choose a picture size to set the artwork and color.'
      : lr3
        ? 'In YAML, white means Beige and black means Grey.'
        : '';
  hint.hidden = !hint.textContent;
};

/** Keep a switch's visible hint and its screen reader description together. */
const switchHint = (name: string, id: string, show: boolean): void => {
  const input = controls(name)[0]!;
  const hint = document.getElementById(id)!;
  hint.hidden = !show;
  if (show) input.setAttribute('aria-describedby', id);
  else input.removeAttribute('aria-describedby');
};

const statFields = (draft: DemoDraft, robots: DutyReport[]): void => {
  const kind = kindOf(draft);
  const { options } = statChoices(...robots);
  for (const box of controls('stats')) {
    box.disabled = !options.some((key) => key === box.value);
    box.closest('label')!.hidden = box.disabled;
  }
  const optional = held(draft, 'stats')
    .split(',')
    .filter(
      (key) =>
        (key === 'total_cycles' || key === 'hopper_connected') &&
        options.includes(key),
    );
  const statsHint = document.querySelector<HTMLElement>('#stats-hint')!;
  statsHint.hidden = (kind !== 'full' && kind !== 'group') || !optional.length;
  statsHint.textContent = `Enable ${optional.map((key) => (key === 'total_cycles' ? 'Total cycles' : 'Hopper connected')).join(' and ')} on your robot in Home Assistant to see ${optional.length === 1 ? 'this stat' : 'these stats'}.`;
};

/** A layout offers the pictures and settings styles it has room for. */
const pictureSizes = (draft: DemoDraft): void => {
  const { pictures, styles } = offeredSizes(draft);
  const style = controls('controls_style')[0] as HTMLSelectElement;
  for (const option of style.options)
    option.disabled = !styles.includes(option.value);
  for (const input of controls('picture')) {
    input.disabled = !pictures.includes(input.value);
  }
};

const showSettings = (
  draft: DemoDraft,
  { kind, offered, listOnly }: DemoSettings,
): void => {
  const tab = held(draft, 'tab');
  document.querySelector<HTMLElement>('#tabs')!.hidden = kind === 'pets';
  // a part shows only for the cards it changes, under its tab, and, for one
  // of the card's settings, while the card offers it. The pet card has no
  // tabs: all of its settings show at once.
  switchHint(
    'hopper_status',
    'hopper-status-hint',
    offered.has('hopper_status') &&
      held(draft, 'hopper_status') === 'attention',
  );
  // The standalone card needs the list when it has no trend to show.
  document.querySelector<HTMLElement>('#pet-list-hint')!.hidden = !listOnly;
  for (const part of form.querySelectorAll<HTMLElement>(
    '[data-for], [data-tab], [data-setting]',
  )) {
    const { for: cards, tab: under, setting } = part.dataset;
    part.hidden =
      (!!cards && !cards.split(' ').includes(kind)) ||
      (!!under && kind !== 'pets' && !under.split(' ').includes(tab)) ||
      (listOnly && setting === 'show_pets') ||
      (!!setting && !offered.has(setting));
  }
  (controls('title')[0] as HTMLInputElement).placeholder =
    kind === 'pets' ? 'Pets' : ROBOT_NAME;
};

/**
 * Shows a settled draft's choices, visibility and hints in the form.
 * @param {DemoDraft} draft - The demo draft, already settled
 * @param {DutyReport[]} robots - The duty report of each robot the preview shows
 * @returns {DemoSettings} The demo settings the draft comes to
 */
export const updateFields = (
  draft: DemoDraft,
  robots: DutyReport[],
): DemoSettings => {
  const model = held(draft, 'model') as Model;
  const duty = robots[previewRobots(draft).findIndex((row) => row.editing)]!;
  const settings = settingsFor(draft, robots);
  deviceFields(model, settings.absent);
  statFields(draft, robots);
  pictureSizes(draft);
  showSettings(draft, settings);
  const { picture, offered } = settings;
  if (picture) {
    const shown = held(draft, 'picture');
    const menu = offered.has('controls_style');
    const actions = offered.has('button_style');
    modelHint(shown, duty, model, picture, actions, menu);
    pictureFields(picture, shown);
    document.querySelector<HTMLElement>('#controls-hint')!.hidden =
      !menu && actions;
    document.querySelector('#actions-hint')!.textContent =
      !actions && !menu
        ? 'Turn on the settings button to reach actions from ⋯ without showing them on the card.'
        : '';
    document.querySelector('#style-hint')!.textContent = menu
      ? CONTROL_HINTS[held(draft, 'controls_style') as ControlsStyle]
      : '';
  }
  return settings;
};
