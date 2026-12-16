import { dump, floatCoreTag, intCoreTag, YAML11_SCHEMA } from 'js-yaml';
import { MODEL_LABELS } from '../src/common/robot-model';
import { type DemoDraft, held, labelOf } from './draft';
import { type Accent, themeOf } from './theme';

const dialog = document.querySelector<HTMLDialogElement>('#yaml-dialog')!;

// Quote text that either YAML version would read as a number or a switch,
// so a title such as 1e3 stays text wherever the config is pasted.
const QUOTING = YAML11_SCHEMA.withTags([intCoreTag, floatCoreTag]);

// Home Assistant's YAML editor uses YAML 1.1 and expands repeated values.
// Keep sample names and models outside the YAML so the UI can round-trip it.
const robotGuide = (
  rows: readonly { device_id: string }[],
  draft: DemoDraft,
) => {
  const guide = document.querySelector<HTMLElement>('#yaml-robots')!;
  guide.hidden = !rows.length;
  guide.replaceChildren();
  rows.forEach(({ device_id }, index) => {
    const row = draft.robots[index]!;
    const id = document.createElement('dt');
    id.textContent = device_id;
    const name = document.createElement('dd');
    const model = document.createElement('span');
    model.textContent = MODEL_LABELS[row.values.model];
    name.append(labelOf(row), model);
    guide.append(id, name);
  });
};

/**
 * Opens the YAML dialog for a preview's config, with placeholder device ids.
 * @param {Record<string, unknown>} preview - The preview's config
 * @param {DemoDraft} draft - The demo draft the config came from
 */
export const showYaml = (
  preview: Record<string, unknown>,
  draft: DemoDraft,
): void => {
  const config = { ...preview };
  if ('device_id' in config) config['device_id'] = 'YOUR_DEVICE_ID';
  const rows = Array.isArray(config['robots'])
    ? config['robots'].map((robot, index) => ({
        ...robot,
        device_id: `YOUR_DEVICE_ID_${index + 1}`,
      }))
    : [];
  if (rows.length) config['robots'] = rows;
  robotGuide(rows, draft);
  document.querySelector('#yaml')!.textContent = dump(config, {
    schema: QUOTING,
    noRefs: true,
  }).trimEnd();
  document.querySelector('#yaml-note')!.textContent =
    'robots' in config
      ? 'Paste into a manual card. In the visual editor, open each missing robot and choose Assign device. You can also replace the device IDs in the YAML.'
      : 'device_id' in config
        ? 'Paste into a manual card and select your robot in the visual editor, or replace YOUR_DEVICE_ID in the YAML. Home Assistant detects the model.' +
          (config['artwork']
            ? ' The artwork setting changes only the picture.'
            : '')
        : 'Paste into a manual card. It uses all your pets by default. You can choose specific pets in the visual editor.';
  const accent = held(draft, 'accent') as Accent | '';
  document.querySelector<HTMLElement>('#theme-part')!.hidden = !accent;
  document.querySelector('#theme-yaml')!.textContent = accent
    ? themeOf(accent)
    : '';
  document.querySelector('#copied')!.textContent = '';
  dialog.showModal();
  dialog.querySelector('.sheet-content')!.scrollTop = 0;
};

dialog.addEventListener('click', (event) => {
  if (event.target === dialog) dialog.close();
});
for (const button of document.querySelectorAll<HTMLElement>('[data-copy]')) {
  button.addEventListener('click', async () => {
    const said = document.querySelector('#copied')!;
    const code = document.getElementById(button.dataset['copy']!)!;
    try {
      await navigator.clipboard.writeText(code.textContent ?? '');
      said.textContent = button.dataset['done'] ?? 'Copied';
    } catch {
      window.getSelection()?.selectAllChildren(code);
      said.textContent = 'Text selected. Use Copy.';
    }
  });
}
