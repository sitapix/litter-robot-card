import '../src/index';
import { editedRobot, reflect as reflectDraft } from './draft';
import { defineStandIns } from './elements';
import { labels } from './fields';
import { draft, form, report, show } from './form';
import { remember, restore } from './links';
import { createPreview } from './preview';
import { drawRobots } from './robot-list';
import { showYaml } from './yaml';

/**
 * The demo page: the card as it ships, on a house that exists only here.
 * Each edit goes to the demo draft, which updates the house's readings, the
 * card's configuration and the shared link. The link uses the same names and
 * values as the card's YAML.
 */
restore();
const { home, update } = createPreview();
defineStandIns(() => home.language);
let settings: ReturnType<typeof update>;
const refresh = (field?: string) => {
  settings = update(field);
  if (settings.kind === 'group') drawRobots(refresh);
  remember(settings);
};
refresh();

// the house moving on by itself (a cycle running its course) moves the draft
const reflect = (id: string, changes: Record<string, string>) => {
  show(reflectDraft(draft(), id, changes));
  labels(draft());
  remember(settings);
};
home.filterChanged = (robot) => reflect(robot.robot, { filter_due: 'false' });
home.stepped = (robot, status) => {
  const litter = robot.read('litter_level');
  reflect(robot.robot, {
    status,
    waste: robot.read('waste_drawer'),
    ...(litter && { litter }),
  });
};

// on the whole page: the choices above the preview belong to the form
// without being inside it. The card handles what is typed inside it.
document.addEventListener('input', (event) => {
  const input = event.target as HTMLInputElement;
  if (input.form !== form) return;
  report(input.name);
  refresh(input.name);
});
form.addEventListener('submit', (event) => event.preventDefault());
document
  .querySelector('#visit')!
  .addEventListener('click', () => home.visit(editedRobot(draft()).robot));
document
  .querySelector('#get-yaml')!
  .addEventListener('click', () => showYaml(settings.config, draft()));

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

// The screenshot script gives the same household to the editor and controls.
Object.assign(window, { demo: { home } });
