import { controlSymbol, renderSign } from '@cards/components/control-symbol';
import { localize } from '@common/localize';
import type { HaFormSelector } from '@hass/components/ha-form/types';
import type { HomeAssistant } from '@hass/types';
import { html, nothing, type TemplateResult } from 'lit';
import { live } from 'lit/directives/live.js';
import { repeat } from 'lit/directives/repeat.js';

export interface EditorField extends HaFormSelector {
  hint?: string;
  placeholder?: string;
}

export interface EditorSection {
  name: string;
  label: string;
  icon: string;
  summary: string;
  schema: EditorField[];
  /** Read these values under the section name or from its binding. */
  nested?: boolean;
}

export interface EditorForm<T> {
  /** Values to display, including defaults and only the available choices. */
  data: T;
  /** A field backed by a list item or a selection of items. */
  bind?: (
    name: string,
    section?: string,
  ) => { value: unknown; edit: (value: unknown) => EditorEdit<T> } | undefined;
  schema: (EditorField | EditorSection)[];
}

/** Apply one field to the latest config, even before the next render. */
export type EditorEdit<T> = (config: T) => T;

export const titleField = (placeholder: string): EditorField => ({
  name: 'title',
  label: localize('editor.title'),
  selector: { text: {} },
  placeholder,
});

const fieldLabel = (field: HaFormSelector) => field.label;

/**
 * A copy of the saved settings with one field changed. An emptied or blank
 * field leaves the YAML altogether.
 * @param {O | undefined} saved - The settings as saved
 * @param {string} name - The field
 * @param {unknown} value - What the form holds for it now
 * @returns {O} The settings to save
 */
export const withField = <O extends object>(
  saved: O | undefined,
  name: string,
  value: unknown,
): O => {
  const next: Record<string, unknown> = { ...saved, [name]: value };
  if (value == null || (typeof value === 'string' && !value.trim()))
    delete next[name];
  return next as O;
};

/** Home Assistant's number box reports what was typed, even outside its
 * range. Saving that would fail validation and close the visual editor. */
const inRange = (field: EditorField, value: unknown): unknown => {
  const range = 'number' in field.selector && field.selector.number;
  if (!range || typeof value !== 'number') return value;
  return Math.min(
    Math.max(value, range.min ?? -Infinity),
    range.max ?? Infinity,
  );
};

const control = (
  hass: HomeAssistant,
  field: EditorField,
  value: unknown,
  change: (value: unknown) => void,
  hintId: string | typeof nothing,
): TemplateResult => {
  const { name, label, selector } = field;
  if ('text' in selector) {
    return html`<label class="setting title">
      <span class="name">${label}</span>
      <input
        type="text"
        aria-describedby=${hintId}
        dir="auto"
        placeholder=${field.placeholder ?? ''}
        .value=${live(String(value ?? ''))}
        @input=${(event: Event) => change((event.target as HTMLInputElement).value)}
      />
    </label>`;
  }
  if ('boolean' in selector) {
    return html`<label class="setting">
      <span class="name">${label}</span>
      <input
        type="checkbox"
        role="switch"
        aria-describedby=${hintId}
        .checked=${live(!!value)}
        @change=${(event: Event) => change((event.target as HTMLInputElement).checked)}
      />
    </label>`;
  }
  if ('select' in selector && selector.select && !selector.select.multiple) {
    const options = selector.select.options.map((option) =>
      typeof option === 'string' ? { value: option, label: option } : option,
    );
    if (name === 'layout') {
      return html`<div
        class="setting layout"
        role="radiogroup"
        aria-label=${label}
        aria-describedby=${hintId}
      >
        <span class="name">${label}</span>
        <div class="segments">
          ${options.map(
            (option) =>
              html`<label>
                <input
                  type="radio"
                  name=${name}
                  value=${option.value}
                  .checked=${live(option.value === value)}
                  @change=${() => change(option.value)}
                />
                <span>${option.label}</span>
              </label>`,
          )}
        </div>
      </div>`;
    }
    return html`<label class="setting wraps picker-row">
      <span class="name">${label}</span>
      <span class="value" aria-hidden="true"
        >${options.find((option) => option.value === value)?.label}</span
      >
      <span class="indicator" aria-hidden="true"
        >${controlSymbol('picker', 12)}</span
      >
      <select
        aria-label=${label}
        aria-describedby=${hintId}
        @change=${(event: Event) => change((event.target as HTMLSelectElement).value)}
      >
        ${options.map(
          (option) =>
            html`<option
              value=${option.value}
              .selected=${live(option.value === value)}
            >
              ${option.label}
            </option>`,
        )}
      </select>
    </label>`;
  }

  // Keep Home Assistant's search, filters, reordering and number validation.
  // Each form owns just its field, including when the picker clears it.
  return html`<ha-form
    role=${field.hint ? 'group' : nothing}
    aria-describedby=${hintId}
    .hass=${hass}
    .data=${{ [name]: value }}
    .schema=${[field]}
    .computeLabel=${fieldLabel}
    @value-changed=${(
      event: CustomEvent<{ value: Record<string, unknown> }>,
    ) => {
      event.stopPropagation();
      change(inRange(field, event.detail.value[name]));
    }}
  ></ha-form>`;
};

/** Keep the same control focused when another field appears or disappears. */
export const renderEditor = <T extends object>(
  hass: HomeAssistant,
  { data, schema, bind }: EditorForm<T>,
  save: (edit: EditorEdit<T>) => void,
): TemplateResult => {
  const values = data as Record<string, unknown>;
  const draw = (field: EditorField, section?: string) => {
    const binding = bind?.(field.name, section);
    const source = section
      ? (values[section] as Record<string, unknown>)
      : values;
    const change = (value: unknown) =>
      save(
        binding
          ? binding.edit(value)
          : (config) => {
              const current = config as Record<string, unknown>;
              const saved = section
                ? (current[section] as object | undefined)
                : current;
              const next = withField(saved, field.name, value);
              return section ? { ...config, [section]: next } : (next as T);
            },
      );
    const hintId = field.hint
      ? `hint-${section ?? 'card'}-${field.name}`
      : nothing;
    return html`<div data-field=${field.name}>
      ${control(hass, field, binding ? binding.value : source[field.name], change, hintId)}
      ${field.hint ? html`<p id=${hintId}>${field.hint}</p>` : nothing}
    </div>`;
  };
  return html`<div class="editor" ?data-dark=${hass.themes?.darkMode}>
    ${repeat(
      schema,
      (entry) => entry.name,
      (entry) => {
        if (!('schema' in entry)) return draw(entry);
        return html`<details data-section=${entry.name}>
          <summary>
            ${renderSign(entry)}
            <span class="caption">
              <span>${entry.label}</span>
              <span class="summary-value">${entry.summary}</span>
            </span>
            ${controlSymbol('chevron', 16)}
          </summary>
          <div class="fields">
            ${repeat(
              entry.schema,
              (field) => field.name,
              (field) => draw(field, entry.nested ? entry.name : undefined),
            )}
          </div>
        </details>`;
      },
    )}
  </div>`;
};
