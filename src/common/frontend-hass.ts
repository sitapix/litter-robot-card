import { memo } from '@common/memo';
import type { HomeAssistant } from '@hass/types';

/**
 * Parts of the frontend's `hass` object that the vendored `HomeAssistant`
 * type does not declare. Read them through the helpers below so the gap is
 * described once rather than cast at every use.
 */
interface FrontendHass {
  /** Resolves a path against the Home Assistant server. */
  hassUrl?: (path: string) => string;
  config?: { time_zone?: string };

  locale?: {
    /** The viewer's clock preference: '12', '24', or a follow-locale value. */
    time_format?: string;

    /** Whose clock times are shown on: 'local' (the browser's) or 'server'. */
    time_zone?: string;
  };
}

/** Recorder groups daily statistics in the server's time zone. */
export const recorderTimeZone = (hass: HomeAssistant): string | undefined =>
  (hass as FrontendHass).config?.time_zone;

/**
 * Resolves a server path (an `entity_picture`, say) to a URL that loads from
 * wherever the dashboard is shown.
 * @param {HomeAssistant} hass - The Home Assistant instance
 * @param {string} path - A path served by Home Assistant
 * @returns {string} The URL to load
 */
export const hassUrl = (hass: HomeAssistant, path: string): string =>
  (hass as FrontendHass).hassUrl?.(path) ?? path;

/** The language the viewer reads Home Assistant in. */
export const viewerLanguage = (hass: HomeAssistant): string | undefined =>
  hass.locale?.language ?? hass.language;

/**
 * Formats a time of day the way the viewer's Home Assistant profile does.
 * @param {HomeAssistant} hass - The Home Assistant instance
 * @param {number} time - Milliseconds since the epoch
 * @returns {string} The time of day
 */
export const formatTime = (hass: HomeAssistant, time: number): string => {
  const format = (hass as FrontendHass).locale?.time_format;
  const hour12 = format === '12' ? true : format === '24' ? false : undefined;

  const timeZone =
    (hass as FrontendHass).locale?.time_zone === 'server'
      ? recorderTimeZone(hass)
      : undefined;
  const language = viewerLanguage(hass);
  return memo(
    timeFormats,
    `${language}|${hour12}|${timeZone}`,
    () =>
      new Intl.DateTimeFormat(language, {
        hour: 'numeric',
        minute: '2-digit',
        hour12,
        timeZone,
      }),
  ).format(time);
};

const timeFormats = new Map<string, Intl.DateTimeFormat>();
const dateFormats = new Map<string, Intl.DateTimeFormat>();

/**
 * Formats a calendar date in the viewer's language and the server's time zone.
 * @param {HomeAssistant} hass - The Home Assistant instance
 * @param {number} time - Milliseconds since the epoch
 * @returns {string} The date, such as "Jan 2, 2027"
 */
export const formatDate = (hass: HomeAssistant, time: number): string => {
  const language = viewerLanguage(hass);
  const timeZone = recorderTimeZone(hass);
  return memo(
    dateFormats,
    `${language}|${timeZone}`,
    () => new Intl.DateTimeFormat(language, { dateStyle: 'medium', timeZone }),
  ).format(time);
};

const weekdayFormats = new Map<string | undefined, Intl.DateTimeFormat>();

/**
 * Names a day of the week in the viewer's language.
 * @param {HomeAssistant} hass - The Home Assistant instance
 * @param {number} index - The day, counted from Monday as 0
 * @returns {string} The day's name, such as "Monday"
 */
export const formatWeekday = (hass: HomeAssistant, index: number): string => {
  const language = viewerLanguage(hass);
  const format = memo(
    weekdayFormats,
    language,
    () =>
      new Intl.DateTimeFormat(language, { weekday: 'long', timeZone: 'UTC' }),
  );
  // January 1, 2024 was a Monday. UTC keeps weekday names stable in every zone.
  return format.format(Date.UTC(2024, 0, 1 + index));
};
