import type { Features } from '@type/config';

/**
 * Whether a card's configuration turns a feature on. A card that has no
 * configuration yet has none of them on.
 * @param {object} config - The card's configuration, once it has one
 * @param {Features} feature - The feature flag
 * @returns {boolean} True when the feature is listed
 */
export const hasFeature = (
  config: { features?: readonly Features[] } | null | undefined,
  feature: Features,
): boolean => !!config?.features?.includes(feature);
