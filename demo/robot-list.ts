import {
  mdiArrowDown,
  mdiArrowUp,
  mdiCheck,
  mdiPlus,
  mdiTrashCanOutline,
} from '@mdi/js';
import { html, nothing, render } from 'lit';
import { repeat } from 'lit/directives/repeat.js';
import { MODEL_LABELS } from '../src/common/robot-model';
import {
  addRobot,
  type DemoDraft,
  edit as editDraft,
  editedRobot,
  held,
  labelOf,
  moveRobot,
  type PreviewRobot,
  removeRobot,
  selectRobot,
} from './draft';
import { draft, show } from './form';

const host = document.querySelector<HTMLElement>('#robot-list')!;
const icon = (path: string) =>
  html`<svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20" fill="currentColor"><path d=${path}></path></svg>`;

/** Keep the same inputs in the document while typing, selecting or moving a row. */
export const drawRobots = (update: (field: string) => void) => {
  const now = draft();
  const { robots } = now;
  const selected = editedRobot(now);
  const name = labelOf(selected);
  const index = robots.findIndex((row) => row.number === selected.number);
  const edit = (row: PreviewRobot, model?: string) => {
    const chosen = selectRobot(draft(), row.number);
    show(model ? editDraft(chosen, 'model', model) : chosen);
    update(model ? 'model' : 'edit');
    host
      .querySelector<HTMLElement>('[aria-pressed="true"]')
      ?.scrollIntoView?.({ block: 'nearest' });
  };
  const changeList = (change: (from: DemoDraft) => DemoDraft) => {
    show(change(draft()));
    update('robots');
    const active = host.querySelector<HTMLElement>('[aria-pressed="true"]')!;
    active.focus({ preventScroll: true });
    active.scrollIntoView?.({ block: 'nearest' });
  };
  const title = (event: Event) => {
    event.stopPropagation();
    show(editDraft(draft(), 'title', (event.target as HTMLInputElement).value));
    update('title');
  };
  const tools = html`
    <div class="row robot-tools">
      <label>Title
        <input class="field" type="text" aria-label=${`Title for ${selected.name}`}
          placeholder=${selected.name} .value=${selected.values.title} @input=${title}>
      </label>
      <button type="button" aria-label=${`Move ${name} up`} title="Move up"
        ?disabled=${index === 0} @click=${() => changeList((from) => moveRobot(from, -1))}>
        ${icon(mdiArrowUp)}
      </button>
      <button type="button" aria-label=${`Move ${name} down`} title="Move down"
        ?disabled=${index === robots.length - 1} @click=${() => changeList((from) => moveRobot(from, 1))}>
        ${icon(mdiArrowDown)}
      </button>
      <button type="button" aria-label=${`Remove ${name}`} title="Remove robot"
        ?disabled=${robots.length === 1} @click=${() => changeList(removeRobot)}>
        ${icon(mdiTrashCanOutline)}
      </button>
    </div>`;
  const choice = (row: PreviewRobot) => html`
    <div class="row robot-choice">
      <button type="button" aria-pressed=${row.number === selected.number}
        aria-label=${`Edit ${labelOf(row)}`} @click=${() => edit(row)}>
        ${icon(mdiCheck)}<span>${labelOf(row)}</span>
      </button>
      <select aria-label=${`Preview model for ${labelOf(row)}`}
        @input=${(event: Event) => {
          event.stopPropagation();
          edit(row, (event.target as HTMLSelectElement).value);
        }}>
        ${Object.entries(MODEL_LABELS).map(
          ([value, text]) => html`
          <option value=${value} .selected=${row.values.model === value}>${text}</option>
        `,
        )}
      </select>
    </div>
    ${row.number === selected.number ? tools : nothing}`;
  render(
    html`
    <div class="robot-head">
      <h2>Litter-Robots</h2>
      <button type="button" id="add-robot" @click=${() => changeList(addRobot)}>
        ${icon(mdiPlus)} Add robot
      </button>
    </div>
    <div class="group">${repeat(robots, (row) => row.robot, choice)}</div>`,
    host,
  );
  const tab = held(now, 'tab');
  document.querySelector('#robot-scope')!.textContent =
    tab === 'layout' || tab === 'details'
      ? 'These settings apply to the whole card.'
      : tab === 'picture'
        ? `Picture size applies to all robots. Artwork and color apply to ${name}.`
        : `Editing ${name}. Select another robot by name to edit it.`;
};
