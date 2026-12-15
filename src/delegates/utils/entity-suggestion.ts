import { viewerLanguage } from '@common/frontend-hass';
import { localize, setLanguage } from '@common/localize';
import {
  isPetImageEntity,
  isPetVisitsEntity,
  isPetWeightEntity,
  LITTERROBOT_PLATFORM,
} from '@common/pet-entities';
import type { EntityRegistryDisplayEntry } from '@hass/data/entity/entity_registry';
import type { CustomCardSuggestion } from '@hass/data/lovelace_custom_cards';
import { getDevice } from '@hass/delegates/retrievers/device';
import type { HomeAssistant } from '@hass/types';
import { herdKitties } from './herd-kitties';

/** Prefer a robot whose entities are still unused on this dashboard. */
export const suggestedRobot = (
  hass: HomeAssistant,
  unused: string[],
  used: string[],
): string => {
  const robots = Object.values(hass.devices).filter(
    (device) =>
      device.identifiers?.some(([domain]) => domain === LITTERROBOT_PLATFORM) &&
      device.model?.includes('Litter-Robot'),
  );
  if (robots.length < 2) return robots[0]?.id ?? '';
  const deviceOf = (id: string) => hass.entities[id]?.device_id;
  const onDashboard = new Set(used.map(deviceOf));
  const available = new Set(unused.map(deviceOf));
  return (
    robots.find(({ id }) => available.has(id) && !onDashboard.has(id)) ??
    robots[0]!
  ).id;
};

/**
 * Whether this Litter-Robot entity belongs to a pet (weight or visits). Weight
 * needs a live state for its device class; visits does not.
 */
const isLitterRobotPetEntity = (
  hass: HomeAssistant,
  entity: EntityRegistryDisplayEntry,
): boolean =>
  entity.platform === LITTERROBOT_PLATFORM &&
  (isPetVisitsEntity(entity) ||
    (!!hass.states?.[entity.entity_id] && isPetWeightEntity(hass, entity)));

/**
 * Suggest a Whisker card when the picker is given a Litter-Robot entity.
 *
 * Resolves the entity to its device and only suggests when that device is
 * owned by the `litterrobot` integration, so the card stays out of the picker
 * for unrelated entities. Pet sensors are left to {@link getPetEntitySuggestion}.
 * The card is configured by `device_id`, so the suggested config maps the
 * entity back to its device.
 *
 * @returns the full and the compact card for Litter-Robot entities, otherwise `null`.
 */
export const getEntitySuggestion = (
  hass: HomeAssistant,
  entityId: string,
): CustomCardSuggestion[] | null => {
  const entity = hass.entities[entityId];
  if (!entity?.device_id) return null;
  if (isPetImageEntity(entity) || isLitterRobotPetEntity(hass, entity))
    return null;

  const device = getDevice(hass, entity.device_id);
  if (!device) return null;

  const isLitterRobot = device.identifiers.some(
    ([integration]) => integration === LITTERROBOT_PLATFORM,
  );
  if (!isLitterRobot) return null;

  // the picker may ask before any card has been given the house
  setLanguage(viewerLanguage(hass));
  const config = { type: 'custom:litter-robot-card', device_id: device.id };
  return [
    { label: localize('suggestion.full'), config },
    {
      label: localize('suggestion.compact'),
      config: { ...config, layout: 'compact' },
    },
  ];
};

/**
 * Suggest the pet card for a pet’s weight, visits or photo.
 *
 * Each pet is its own device, and the card is configured by those device ids,
 * so the suggestion holds the picked pet alone.
 *
 * @returns a suggestion for pet entities, otherwise `null`.
 */
export const getPetEntitySuggestion = (
  hass: HomeAssistant,
  entityId: string,
): CustomCardSuggestion | null => {
  const entity = hass.entities[entityId];
  if (!entity?.device_id) return null;
  if (isPetImageEntity(entity)) {
    // A photo alone does not establish that the device is a pet.
    if (
      entity.platform !== LITTERROBOT_PLATFORM ||
      herdKitties(hass, [entity.device_id])[0]?.image !== entityId
    )
      return null;
  } else if (!isLitterRobotPetEntity(hass, entity)) return null;

  const device = getDevice(hass, entity.device_id);
  if (!device) return null;

  return {
    config: {
      type: 'custom:litter-robot-pet-card',
      pets: [device.id],
    },
  };
};
