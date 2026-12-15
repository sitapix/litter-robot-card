import { read } from './form';
import { type Accent, themeOf } from './theme';

const dialog = document.querySelector<HTMLDialogElement>('#yaml-dialog')!;

// Only the title is free text. Double quotes keep it a string even when
// it looks like a number, a boolean, or another YAML key.
const yamlOf = (value: unknown, indent = ''): string =>
  Object.entries(value as Record<string, unknown>)
    .map(([key, item]) => {
      if (Array.isArray(item)) {
        if (!item.length) return `${indent}${key}: []`;
        return `${indent}${key}:\n${item.map((entry) => `${indent}  - ${entry}`).join('\n')}`;
      }
      if (typeof item === 'object' && item !== null) {
        return `${indent}${key}:\n${yamlOf(item, `${indent}  `)}`;
      }
      return `${indent}${key}: ${key === 'title' ? JSON.stringify(item) : String(item)}`;
    })
    .join('\n');

export const showYaml = (preview: Record<string, unknown>): void => {
  const config = { ...preview };
  if ('device_id' in config) config['device_id'] = 'YOUR_DEVICE_ID';
  document.querySelector('#yaml')!.textContent = yamlOf(config);
  document.querySelector('#yaml-note')!.textContent =
    'device_id' in config
      ? 'Paste this into a manual card and replace YOUR_DEVICE_ID with your robot’s device ID. Home Assistant supplies the model and readings.' +
        (config['artwork']
          ? ' The artwork setting changes only the picture.'
          : '')
      : 'Paste this into a manual card. It lists every pet the integration reports.';
  const accent = read('accent') as Accent | '';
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
