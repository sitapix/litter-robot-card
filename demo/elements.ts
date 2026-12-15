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
import { litterRobotPlainLabel } from '../src/common/litterrobot-status';
import { capitalizeFirstLetter } from '../src/hass/common/string/capitalize-first-letter';
import type { HassEntity } from '../src/hass/ws/types';
import { entityOf } from './house';

/**
 * The elements the card takes from Home Assistant's own frontend, as
 * plain ones, so the card can draw on a page that is not a dashboard.
 */

/**
 * What Home Assistant's translations call the states the card leaves to it,
 * in each language the card speaks: the robot's status where the card has
 * no words of its own, and the globe light's modes.
 */
const WORDS: Record<string, Record<string, string>> = {
  en: {
    ccc: 'Clean cycle complete',
    br: 'Bonnet removed',
    csf: 'Cat sensor fault',
    pwrd: 'Powering down',
    pwru: 'Powering up',
    unknown: 'Unknown',
    unavailable: 'Unavailable',
    connected: 'Connected',
    disconnected: 'Disconnected',
    litter_low: 'Litter low',
    motor_fault_short: 'Motor shorted',
    rdy: 'Ready',
    cd: 'Cat detected',
    dfs: 'Drawer full',
    p: 'Paused',
    auto: 'Auto',
    on: 'On',
    off: 'Off',
  },
  de: {
    ccc: 'Reinigung beendet',
    br: 'Haube abgenommen',
    csf: 'Katzensensor defekt',
    pwrd: 'Wird ausgeschaltet',
    pwru: 'Wird eingeschaltet',
    unknown: 'Unbekannt',
    unavailable: 'Nicht verfügbar',
    connected: 'Verbunden',
    disconnected: 'Getrennt',
    litter_low: 'Wenig Streu',
    motor_fault_short: 'Kurzschluss am Motor',
    enabled: 'Aktiviert',
    disabled: 'Deaktiviert',
    empty: 'Leer',
    jammed: 'Blockiert',
    rdy: 'Bereit',
    cd: 'Katze erkannt',
    dfs: 'Schublade voll',
    p: 'Pausiert',
    auto: 'Automatisch',
    on: 'An',
    off: 'Aus',
  },
  fr: {
    ccc: 'Cycle terminé',
    br: 'Capot retiré',
    csf: 'Défaut du capteur de chat',
    pwrd: 'Arrêt en cours',
    pwru: 'Démarrage',
    unknown: 'Inconnu',
    unavailable: 'Indisponible',
    connected: 'Connecté',
    disconnected: 'Déconnecté',
    litter_low: 'Litière basse',
    motor_fault_short: 'Court-circuit du moteur',
    enabled: 'Activé',
    disabled: 'Désactivé',
    empty: 'Vide',
    jammed: 'Bloqué',
    offline: 'Hors ligne',
    rdy: 'Prêt',
    cd: 'Chat détecté',
    dfs: 'Tiroir plein',
    p: 'En pause',
    auto: 'Automatique',
    on: 'Activé',
    off: 'Désactivé',
  },
  nl: {
    ccc: 'Cyclus voltooid',
    br: 'Kap verwijderd',
    csf: 'Fout in kattensensor',
    pwrd: 'Wordt uitgeschakeld',
    pwru: 'Wordt ingeschakeld',
    unknown: 'Onbekend',
    unavailable: 'Niet beschikbaar',
    connected: 'Verbonden',
    disconnected: 'Niet verbonden',
    litter_low: 'Weinig grit',
    motor_fault_short: 'Kortsluiting in de motor',
    enabled: 'Ingeschakeld',
    disabled: 'Uitgeschakeld',
    empty: 'Leeg',
    jammed: 'Vastgelopen',
    rdy: 'Gereed',
    cd: 'Kat gedetecteerd',
    dfs: 'Lade vol',
    p: 'Gepauzeerd',
    auto: 'Automatisch',
    on: 'Aan',
    off: 'Uit',
  },
  es: {
    ccc: 'Ciclo completado',
    br: 'Cubierta retirada',
    csf: 'Fallo del sensor de gato',
    pwrd: 'Apagando',
    pwru: 'Encendiendo',
    unknown: 'Desconocido',
    unavailable: 'No disponible',
    connected: 'Conectado',
    disconnected: 'Desconectado',
    litter_low: 'Queda poca arena',
    motor_fault_short: 'Cortocircuito del motor',
    enabled: 'Activado',
    disabled: 'Desactivado',
    empty: 'Vacío',
    jammed: 'Atascado',
    offline: 'Sin conexión',
    rdy: 'Listo',
    cd: 'Gato detectado',
    dfs: 'Cajón lleno',
    p: 'En pausa',
    auto: 'Automático',
    on: 'Encendido',
    off: 'Apagado',
  },
};

const STATUS_ENTITY = entityOf('status_code');

/** The languages Home Assistant writes "72 %" in, with a space before the sign. */
const BLANK_BEFORE_PERCENT = ['cs', 'de', 'fi', 'fr', 'sk', 'sv'];

// Home Assistant's selectUnit switches before rounding would show 60.
// Beyond hours it counts calendar boundaries in the viewer's time zone.
const ago = (time: number, language: string): string => {
  const relative = new Intl.RelativeTimeFormat(language, { numeric: 'auto' });
  const now = Date.now();
  const seconds = (time - now) / 1000;
  if (Math.abs(seconds) < 59)
    return relative.format(Math.round(seconds), 'second');
  const minutes = seconds / 60;
  if (Math.abs(minutes) < 59)
    return relative.format(Math.round(minutes), 'minute');
  const hours = minutes / 60;
  const then = new Date(time);
  const today = new Date(now);
  const day = (date: Date) =>
    Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86_400_000;
  const days = day(then) - day(today);
  if (Math.abs(hours) < 22 || !days)
    return relative.format(Math.round(hours), 'hour');
  // Of the demo's five languages, only English starts its week on Sunday.
  const first = language === 'en' ? 0 : 1;
  const week = (date: Date) => day(date) - ((date.getDay() + 7 - first) % 7);
  const weeks = (week(then) - week(today)) / 7;
  if (Math.abs(days) < 5 || !weeks) return relative.format(days, 'day');
  const years = then.getFullYear() - today.getFullYear();
  const months = years * 12 + then.getMonth() - today.getMonth();
  if (Math.abs(weeks) < 4 || !months) return relative.format(weeks, 'week');
  if (Math.abs(months) < 11 || !years) return relative.format(months, 'month');
  return relative.format(years, 'year');
};

/**
 * An entity's state as Home Assistant would word it.
 * @param {HassEntity} entity - The entity
 * @param {string} [state] - A state other than its current one
 * @param {string} [language] - The viewer's language
 * @returns {string} The words
 */
export const say = (
  entity: HassEntity,
  state = entity.state,
  language = 'en',
): string => {
  const { unit_of_measurement: unit, device_class: kind } = entity.attributes;
  if (kind === 'timestamp' && !Number.isNaN(Date.parse(state)))
    return ago(Date.parse(state), language);
  const number = state === '' ? Number.NaN : Number(state);
  if (Number.isFinite(number)) {
    const value = new Intl.NumberFormat(language).format(number);
    if (!unit) return value;
    const blank = unit !== '%' || BLANK_BEFORE_PERCENT.includes(language);
    return `${value}${blank ? ' ' : ''}${unit}`;
  }
  if (entity.entity_id === STATUS_ENTITY) {
    const label = litterRobotPlainLabel(state, language);
    if (label) return label;
  }
  const word =
    kind === 'connectivity' && (state === 'on' || state === 'off')
      ? state === 'on'
        ? 'connected'
        : 'disconnected'
      : state === 'ready'
        ? 'rdy'
        : state;
  return (
    WORDS[language]?.[word] ??
    WORDS['en']?.[word] ??
    capitalizeFirstLetter(state)
  );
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

/** Keeps the demo's relative times current while the robot is offline. */
const watchClock = (draw: () => void) => {
  const clock = window.setInterval(draw, 1000);
  return () => window.clearInterval(clock);
};

/** Defines the Home Assistant elements the demo needs. */
export const defineStandIns = (language: () => string): void => {
  define(
    'ha-card',
    class extends HTMLElement {
      constructor() {
        super();
        this.attachShadow({
          mode: 'open',
        }).innerHTML = `<style>:host { display: block; position: relative; box-sizing: border-box;
            border-radius: var(--ha-card-border-radius, 12px);
            border: var(--ha-card-border-width, 1px) solid
              var(--ha-card-border-color, var(--divider-color));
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
        this.attachShadow({
          mode: 'open',
        }).innerHTML = `<style>:host { display: inline-flex; inline-size: var(--mdc-icon-size, 24px);
            block-size: var(--mdc-icon-size, 24px); }
            svg { inline-size: 100%; block-size: 100%; fill: currentColor; }</style>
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
    'hui-timestamp-display',
    class extends HTMLElement {
      private time?: Date;
      private stop?: () => void;

      set ts(time: Date) {
        this.time = time;
        this.draw();
      }

      connectedCallback(): void {
        this.stop = watchClock(() => this.draw());
      }

      disconnectedCallback(): void {
        this.stop?.();
      }

      private draw(): void {
        if (!this.time) return;
        const words = ago(this.time.getTime(), language());
        if (this.textContent !== words) this.textContent = words;
      }
    },
  );
  define(
    'state-display',
    class extends HTMLElement {
      private entity?: HassEntity;
      private shown: string | string[] | undefined;
      private language = 'en';

      set hass(hass: { language?: string }) {
        this.language = hass.language ?? 'en';
        this.draw();
      }

      set stateObj(entity: HassEntity) {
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
              ? ago(Date.parse(this.entity![part]), this.language)
              : say(this.entity!, undefined, this.language),
          )
          .join(', ');
      }
    },
  );
};
