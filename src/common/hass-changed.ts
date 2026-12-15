import { recorderTimeZone } from '@common/frontend-hass';
import type { HomeAssistant } from '@hass/types';

/**
 * Home Assistant hands over a new `hass` whenever anything in the house
 * changes. Says whether the change touched one of these entities, how their
 * states are worded (the language, the viewer's number and time formats,
 * Home Assistant's own state formatting, the server's time zone), or the
 * connection the recorder is read through.
 * @param {HomeAssistant} previous - The `hass` before the change
 * @param {HomeAssistant} hass - The `hass` after it
 * @param {(string | null | undefined)[]} ids - The entities a view draws from
 * @returns {boolean} True when the view has something new to draw
 */
export const entitiesChanged = (
  previous: HomeAssistant,
  hass: HomeAssistant,
  ids: readonly (string | null | undefined)[],
): boolean =>
  previous.language !== hass.language ||
  previous.locale !== hass.locale ||
  previous.formatEntityState !== hass.formatEntityState ||
  previous.connection !== hass.connection ||
  recorderTimeZone(previous) !== recorderTimeZone(hass) ||
  ids.some((id) => id && previous.states?.[id] !== hass.states?.[id]);

/**
 * The `hass` a component had before an update that brought a new `hass` and
 * nothing else: the one kind of update its `shouldUpdate` may sit out.
 * @param {ReadonlyMap<PropertyKey, unknown>} changed - What Lit says changed
 * @returns {HomeAssistant | undefined} The earlier `hass`, or undefined when
 * anything else changed too, or there was no `hass` before
 */
export const soleHassChange = (
  changed: ReadonlyMap<PropertyKey, unknown>,
): HomeAssistant | undefined =>
  changed.size === 1
    ? (changed.get('hass') as HomeAssistant | undefined)
    : undefined;
