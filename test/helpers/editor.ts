import { fixture } from '@open-wc/testing-helpers';
import type { LitElement } from 'lit';

/** Drive a mounted editor through the control the viewer gets for each field. */
export const mountEditor = async (editor: LitElement) => {
  const host = await fixture('<div></div>');
  host.append(editor);
  await editor.updateComplete;
  return async (name: string, value: unknown, section?: string) => {
    const parent = section ? `[data-section="${section}"] ` : '';
    const field = editor.shadowRoot!.querySelector(
      `${parent}[data-field="${name}"]`,
    );
    const control = field?.querySelector<HTMLInputElement | HTMLSelectElement>(
      'input, select',
    );
    if (control?.type === 'radio') {
      field!
        .querySelector<HTMLInputElement>(`input[value="${value}"]`)!
        .click();
    } else if (control?.type === 'checkbox') {
      (control as HTMLInputElement).checked = Boolean(value);
      control.dispatchEvent(new Event('change'));
    } else if (control) {
      control.value = String(value);
      control.dispatchEvent(
        new Event(control.type === 'text' ? 'input' : 'change'),
      );
    } else {
      const picker = field?.querySelector('ha-form');
      if (!picker) throw new Error(`Missing editor field ${name}`);
      picker.dispatchEvent(
        new CustomEvent('value-changed', {
          detail: { value: value === undefined ? {} : { [name]: value } },
        }),
      );
    }
    await editor.updateComplete;
  };
};
