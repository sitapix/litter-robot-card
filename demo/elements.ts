import {
  mdiAlertOctagon,
  mdiArchiveOffOutline,
  mdiAutorenew,
  mdiBroom,
  mdiCat,
  mdiCheckCircle,
  mdiCheckCircleOutline,
  mdiCloudOffOutline,
  mdiDeleteAlert,
  mdiHandBackLeftOff,
  mdiHelpCircleOutline,
  mdiMotionSensorOff,
  mdiPauseCircle,
  mdiPaw,
  mdiPowerOff,
  mdiPowerOn,
  mdiPowerStandby,
  mdiTimerOutline,
  mdiTrashCanOutline,
} from '@mdi/js';
import type { EntityState } from './house';

/**
 * The three elements the card takes from Home Assistant's own frontend, as
 * plain ones, so the card can draw on a page that is not a dashboard.
 */

/** What the integration's translations call a state. */
const WORDS: Record<string, string> = {
  rdy: 'Ready',
  ccp: 'Clean cycle in progress',
  ccc: 'Clean cycle complete',
  cst: 'Clean cycle wait time triggered',
  cd: 'Cat detected',
  p: 'Clean cycle paused',
  df1: 'Drawer almost full: 2 cycles left',
  dfs: 'Drawer full',
  pd: 'Pinch detect',
  enabled: 'Enabled',
  unknown: 'Unknown',
};

const relative = new Intl.RelativeTimeFormat('en', { numeric: 'auto' });

const ago = (time: number): string => {
  const seconds = Math.round((time - Date.now()) / 1000);
  if (Math.abs(seconds) < 45) return 'just now';
  if (Math.abs(seconds) < 3600)
    return relative.format(Math.round(seconds / 60), 'minute');
  if (Math.abs(seconds) < 86_400)
    return relative.format(Math.round(seconds / 3600), 'hour');
  return relative.format(Math.round(seconds / 86_400), 'day');
};

/**
 * An entity's state as Home Assistant would word it.
 * @param {EntityState} entity - The entity
 * @param {string} [state] - A state other than its current one
 * @returns {string} The words
 */
export const say = (entity: EntityState, state = entity.state): string => {
  const { unit_of_measurement: unit, device_class: kind } =
    entity.attributes as {
      unit_of_measurement?: string;
      device_class?: string;
    };
  if (kind === 'timestamp' && !Number.isNaN(Date.parse(state)))
    return ago(Date.parse(state));
  if (unit) return `${state}${unit === '%' ? '' : ' '}${unit}`;
  return WORDS[state] ?? state.charAt(0).toUpperCase() + state.slice(1);
};

const ICONS: Record<string, string> = {
  'alert-octagon': mdiAlertOctagon,
  'archive-off-outline': mdiArchiveOffOutline,
  autorenew: mdiAutorenew,
  broom: mdiBroom,
  cat: mdiCat,
  'check-circle': mdiCheckCircle,
  'check-circle-outline': mdiCheckCircleOutline,
  'cloud-off-outline': mdiCloudOffOutline,
  'delete-alert': mdiDeleteAlert,
  'hand-back-left-off': mdiHandBackLeftOff,
  'help-circle-outline': mdiHelpCircleOutline,
  'motion-sensor-off': mdiMotionSensorOff,
  'pause-circle': mdiPauseCircle,
  paw: mdiPaw,
  'power-off': mdiPowerOff,
  'power-on': mdiPowerOn,
  'power-standby': mdiPowerStandby,
  'timer-outline': mdiTimerOutline,
  'trash-can-outline': mdiTrashCanOutline,
};

const define = (tag: string, element: CustomElementConstructor): void => {
  if (!customElements.get(tag)) customElements.define(tag, element);
};

/** Defines `ha-card`, `ha-icon` and `state-display` where the page lacks them. */
export const defineStandIns = (): void => {
  define(
    'ha-card',
    class extends HTMLElement {
      constructor() {
        super();
        this.attachShadow({ mode: 'open' }).innerHTML =
          `<style>:host { display: block; position: relative; box-sizing: border-box;
            border-radius: var(--ha-card-border-radius, 12px);
            border: 1px solid var(--ha-card-border-color, var(--divider-color));
            background: var(--card-background-color);
            color: var(--primary-text-color); }</style><slot></slot>`;
      }
    },
  );
  define(
    'ha-icon',
    class extends HTMLElement {
      static readonly observedAttributes = ['icon'];

      constructor() {
        super();
        this.attachShadow({ mode: 'open' }).innerHTML =
          `<style>:host { display: inline-flex; width: var(--mdc-icon-size, 24px);
            height: var(--mdc-icon-size, 24px); }
            svg { width: 100%; height: 100%; fill: currentColor; }</style>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path /></svg>`;
      }

      attributeChangedCallback(): void {
        const name = this.getAttribute('icon')?.replace(/^mdi:/, '') ?? '';
        this.shadowRoot!.querySelector('path')!.setAttribute(
          'd',
          ICONS[name] ?? '',
        );
      }
    },
  );
  define(
    'state-display',
    class extends HTMLElement {
      private entity?: EntityState;
      private shown?: string | string[];

      set stateObj(entity: EntityState) {
        this.entity = entity;
        this.draw();
      }

      /** What of the entity to show: its state, or when that last changed. */
      set content(content: string | string[] | undefined) {
        this.shown = content;
        this.draw();
      }

      private draw(): void {
        if (!this.entity) return;
        this.textContent = [this.shown ?? 'state']
          .flat()
          .map((part) =>
            part === 'last_changed' || part === 'last_updated'
              ? ago(Date.parse(this.entity![part]))
              : say(this.entity!),
          )
          .join(' · ');
      }
    },
  );
};
