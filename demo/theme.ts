import { capitalizeFirstLetter } from '../src/hass/common/string/capitalize-first-letter';

/**
 * Accents a theme might give the card, each with a shade for a light theme
 * and one for a dark theme, where a dark label reads better on its fill.
 */
const ACCENTS = {
  orange: { light: '#c93400', dark: '#ff9f0a' },
  green: { light: '#1e7d36', dark: '#30d158' },
  purple: { light: '#8944ab', dark: '#bf5af2' },
  pink: { light: '#d30f45', dark: '#ff375f' },
  teal: { light: '#0071a4', dark: '#40c8e0' },
} as const;

export type Accent = keyof typeof ACCENTS;

/** The accents by name, in the order the page offers them. */
export const ACCENT_NAMES = Object.keys(ACCENTS) as Accent[];

/** The card's own accent, when the theme gives none. */
const SYSTEM_BLUE = { light: '#005cc8', dark: '#0091ff' };

export const addSwatches = (): void => {
  // the card's own blue, then the accents
  for (const [value, shades] of [
    ['', SYSTEM_BLUE],
    ...Object.entries(ACCENTS),
  ] as const) {
    const name = value ? capitalizeFirstLetter(value) : 'Default';
    const swatch = document.createElement('label');
    swatch.title = name;
    const radio = Object.assign(document.createElement('input'), {
      type: 'radio',
      name: 'accent',
      value,
      checked: !value,
    });
    radio.setAttribute('aria-label', name);
    const dot = document.createElement('span');
    dot.style.setProperty('--light', shades.light);
    dot.style.setProperty('--dark', shades.dark);
    swatch.append(radio, dot);
    document.querySelector('#accents')!.append(swatch);
  }
};

/** A theme giving the card an accent, with a shade for each mode. */
export const themeOf = (accent: Accent): string => {
  const { light, dark } = ACCENTS[accent];
  return [
    `Litter-Robot ${accent}:`,
    '  modes:',
    '    light:',
    `      litter-robot-accent-color: '${light}'`,
    '    dark:',
    `      litter-robot-accent-color: '${dark}'`,
    `      litter-robot-on-accent-color: '#000'`,
  ].join('\n');
};

/** Gives the page the theme's accent, where Home Assistant puts a theme's variables. */
export const paint = (theme: string, color: string): void => {
  document.documentElement.dataset['theme'] = theme;
  const accent = ACCENTS[color as Accent] as
    | (typeof ACCENTS)[Accent]
    | undefined;
  const dark = theme === 'dark';
  const { style } = document.documentElement;
  if (accent) {
    style.setProperty(
      '--litter-robot-accent-color',
      dark ? accent.dark : accent.light,
    );
  } else {
    style.removeProperty('--litter-robot-accent-color');
  }
  if (accent && dark) {
    style.setProperty('--litter-robot-on-accent-color', '#000');
  } else {
    style.removeProperty('--litter-robot-on-accent-color');
  }
};
