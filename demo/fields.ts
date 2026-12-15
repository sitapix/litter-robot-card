import { faceActions } from '../src/common/action-reading';
import { localizeIn } from '../src/common/localize';
import { MODEL_LABELS } from '../src/common/robot-model';
import { statChoices } from '../src/common/stat-slots';
import { offeredChoices, viewOf } from '../src/config/view';
import { type Config, type ControlsStyle, PICTURES } from '../src/types/config';
import type { DutyReport } from '../src/types/types';
import { controls, form, read, write } from './form';
import { canFitHopper, type Model, ROBOT, ROBOT_NAME } from './house';
import { type CardKind, type DemoSettings, settingsFor } from './settings';

const CONTROL_HINTS: Record<ControlsStyle, string> = {
  card: 'Settings cover the card. Scroll inside it to reach every setting.',
  popup:
    'Popup opens a sheet on a phone and a popover beside the ⋯ button elsewhere.',
  popover: 'Settings open beside the ⋯ button.',
  sheet: 'Settings slide up from the bottom of the screen.',
};

export const labels = (): void => {
  for (const name of ['litter', 'waste']) {
    const output = form.elements.namedItem(
      `${name}-value`,
    ) as HTMLOutputElement;
    output.value = `${read(name)}%`;
    // the slider's track is filled as far as its thumb
    controls(name)[0]!.style.setProperty(
      '--share',
      String(Number(read(name)) / 100),
    );
  }
};

/** Only the sensors this device has can be changed in the preview. */
const deviceFields = (model: Model, duty: DutyReport): void => {
  const fields = {
    hopper: canFitHopper(model),
    litter: !!duty.litter_level,
    filter_due: !!duty.next_filter_replacement,
    power_warning: !!duty.power_status,
    laser_dirty: !!duty.laser_dirty,
  };
  for (const [key, available] of Object.entries(fields)) {
    const input = controls(key)[0]!;
    input.disabled = !available;
    input.closest<HTMLElement>('.row')!.hidden = !available;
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
    read('picture') !== 'none' && picture !== model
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
const pictureFields = (model: Model): void => {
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
    read('picture') === 'none'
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

const statFields = (kind: CardKind, duty: DutyReport): string[] => {
  const { options } = statChoices(duty);
  const selected: string[] = [];
  for (const box of controls('stats')) {
    box.disabled = !options.some((key) => key === box.value);
    box.closest('label')!.hidden = box.disabled;
    if (!box.disabled && box instanceof HTMLInputElement && box.checked)
      selected.push(box.value);
  }
  const optional = selected.filter(
    (key) => key === 'total_cycles' || key === 'hopper_connected',
  );
  const statsHint = document.querySelector<HTMLElement>('#stats-hint')!;
  statsHint.hidden = kind !== 'full' || !optional.length;
  statsHint.textContent = `Enable ${optional.map((key) => (key === 'total_cycles' ? 'Total cycles' : 'Hopper connected')).join(' and ')} on your robot in Home Assistant to see ${optional.length === 1 ? 'this stat' : 'these stats'}.`;
  return selected;
};

const pictureSizes = (kind: CardKind): void => {
  // a layout offers the pictures it has room for; one it has none for gives
  // way to the one the card would draw in its place
  const selected = read('picture');
  const picture = PICTURES.find((value) => value === selected);
  const sized: Config = {
    device_id: ROBOT,
    layout: kind === 'pets' ? 'full' : kind,
    ...(picture && { picture }),
  };
  const pictures: readonly string[] = offeredChoices(sized, 'picture');
  for (const input of controls('picture')) {
    input.disabled = !pictures.includes(input.value);
  }
  if (!pictures.includes(selected)) {
    write('picture', viewOf(sized).picture);
  }
};

const showSettings = ({ kind, offered, listOnly }: DemoSettings): void => {
  // the compact card has no details
  if (kind === 'compact' && read('tab') === 'details') write('tab', 'layout');
  const tab = read('tab');
  document.querySelector<HTMLElement>('#tabs')!.hidden = kind === 'pets';
  // a part shows only for the cards it changes, under its tab, and, for one
  // of the card's settings, while the card offers it. The pet card has no
  // tabs: all of its settings show at once.
  switchHint(
    'hopper_status',
    'hopper-status-hint',
    offered.has('hopper_status') && read('hopper_status') === 'attention',
  );
  // The standalone card needs the list when it has no trend to show.
  controls('show_pets')[0]!.disabled = listOnly;
  if (listOnly) write('show_pets', 'true');
  switchHint('show_pets', 'pet-list-hint', listOnly);
  for (const part of form.querySelectorAll<HTMLElement>(
    '[data-for], [data-tab], [data-setting]',
  )) {
    const { for: cards, tab: under, setting } = part.dataset;
    part.hidden =
      (!!cards && !cards.split(' ').includes(kind)) ||
      (!!under && kind !== 'pets' && !under.split(' ').includes(tab)) ||
      (!!setting && !offered.has(setting));
  }
  (controls('title')[0] as HTMLInputElement).placeholder =
    kind === 'pets' ? 'Pets' : ROBOT_NAME;
};

/** Settle the available choices before reading the card's settings. */
export const updateFields = (model: Model, duty: DutyReport): DemoSettings => {
  const kind = read('card') as CardKind;
  deviceFields(model, duty);
  const stats = statFields(kind, duty);
  pictureSizes(kind);
  const settings = settingsFor(kind, model, duty, stats);
  showSettings(settings);
  const { picture, offered } = settings;
  if (picture) {
    const menu = offered.has('controls_style');
    const actions = offered.has('button_style');
    modelHint(duty, model, picture, actions, menu);
    pictureFields(picture);
    document.querySelector<HTMLElement>('#controls-hint')!.hidden =
      !menu && actions;
    document.querySelector('#actions-hint')!.textContent =
      !actions && !menu
        ? 'Turn on the settings button to reach actions from ⋯ without showing them on the card.'
        : '';
    document.querySelector('#style-hint')!.textContent = menu
      ? CONTROL_HINTS[read('controls_style') as ControlsStyle]
      : '';
  }
  return settings;
};
