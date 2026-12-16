import type { PetReport } from '@/types/types';
import { hassUrl } from '@common/frontend-hass';
import { petName } from '@common/pet-entities';
import type { HomeAssistant } from '@hass/types';
import { css, html, nothing, type TemplateResult } from 'lit';
import { styleMap } from 'lit/directives/style-map.js';

/**
 * First letter of a pet's name, shown in its avatar when the pet has no
 * photo (or the photo fails to load).
 * @param {string} name - The pet's name
 * @returns {string} An uppercase initial
 */
export const petInitial = (name: string): string =>
  [...name.trim()][0]?.toUpperCase() ?? '?';

/** An avatar's background and the text color that reads on it. */
export interface PetColor {
  background: string;
  text: string;
}

/**
 * Avatar colors from the Okabe–Ito palette, which stays distinguishable under
 * the common forms of color blindness. Ordered so neighbours also differ in
 * lightness, and each carries the text color that contrasts with it.
 */
export const PET_COLORS: readonly PetColor[] = [
  { background: '#0072b2', text: '#fff' },
  { background: '#e69f00', text: '#000' },
  { background: '#cc79a7', text: '#000' },
  { background: '#009e73', text: '#000' },
  { background: '#56b4e9', text: '#000' },
  { background: '#d55e00', text: '#000' },
  { background: '#f0e442', text: '#000' },
];

/**
 * Avatar color for the pet at a given position. Assigning by position gives
 * each pet its own color until the palette runs out.
 * @param {number} index - The pet's position in the list
 * @returns {PetColor} The avatar colors
 */
export const petColor = (index: number): PetColor =>
  PET_COLORS[index % PET_COLORS.length]!;

/**
 * A pet's avatar: its photo from the Whisker app when the integration
 * provides one, drawn over a tinted initial that shows through when there is
 * no photo or it fails to load. Home Assistant signs the photo's link and
 * replaces it every five minutes, so a component that keeps the avatar on
 * show hands over the image entity's state as it stands now.
 * @param {HomeAssistant} hass - The Home Assistant instance
 * @param {PetReport} pet - The pet
 * @param {number} index - The pet's position in the list, which picks its color
 * @param {object} [image] - The state of the pet's image entity; read from
 * `hass` when left out
 * @returns {TemplateResult} The avatar
 */
export const petAvatar = (
  hass: HomeAssistant,
  pet: PetReport,
  index: number,
  image: { attributes: Record<string, unknown> } | undefined = pet.image
    ? hass.states[pet.image]
    : undefined,
): TemplateResult => {
  const path = image?.attributes['entity_picture'];
  const picture =
    typeof path === 'string' && path ? hassUrl(hass, path) : undefined;
  const color = petColor(index);
  return html`<span
    class="pet-avatar"
    style=${styleMap({
      '--pet-color': color.background,
      '--pet-on-color': color.text,
    })}
    aria-hidden="true"
    >${petInitial(petName(pet, hass))}${
      picture
        ? html`<img
            src=${picture}
            alt=""
            loading="lazy"
            @load=${(ev: Event) => {
              (ev.target as HTMLImageElement).hidden = false;
            }}
            @error=${(ev: Event) => {
              // a link that expired is replaced by the entity's next state,
              // and the photo shows again once that one loads
              (ev.target as HTMLImageElement).hidden = true;
            }}
          />`
        : nothing
    }</span
  >`;
};

/**
 * Styles for the markup `petAvatar()` renders; every component that shows an
 * avatar composes them, so the size and photo treatment stay in step.
 */
export const petAvatarStyles = css`
  /* the photo covers the initial; if it fails to load it is hidden */
  .pet-avatar {
    position: relative;
    flex-shrink: 0;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    inline-size: 28px;
    block-size: 28px;
    overflow: clip;
    border-radius: 50%;
    background: var(--pet-color, #0072b2);
    color: var(--pet-on-color, #fff);
    font-size: var(--_lr-type-caption);
    font-weight: var(--_lr-weight-semibold);
    line-height: var(--_lr-leading-solid);
  }

  .pet-avatar img {
    position: absolute;
    inset: 0;
    inline-size: 100%;
    block-size: 100%;
    object-fit: cover;
  }

  .pet-avatar img[hidden] {
    display: none;
  }
`;

/**
 * Declarations for the separator between two rows that lead with an avatar:
 * a hairline inset to where the names start (the avatar and its 12px gap).
 * Goes on the second row's `::before`; the row must be positioned.
 */
export const avatarRowSeparator = css`
  content: '';
  position: absolute;
  inset-block-start: 0;
  inset-inline: 40px 0;
  border-block-start: var(--_lr-divider);
`;
