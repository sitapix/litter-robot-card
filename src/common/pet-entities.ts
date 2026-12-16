import { localize } from '@common/localize';
import { computeDomain } from '@hass/common/entity/compute_domain';
import type { EntityRegistryDisplayEntry } from '@hass/data/entity/entity_registry';
import type { HomeAssistant } from '@hass/types';
import type { PetReport } from '@type/types';

/** Integration platform that owns Litter Robot / pet entities. */
export const LITTERROBOT_PLATFORM = 'litterrobot';

/** Entity domain of the photo the integration provides for each pet. */
const PET_IMAGE_DOMAIN = 'image';

/**
 * The integration's entities per entity registry. Home Assistant hands out a
 * new `hass` on every state change but replaces `hass.entities` only when
 * the registry itself changes, so each version is filtered once, for every
 * caller.
 */
const byRegistry = new WeakMap<
  HomeAssistant['entities'],
  EntityRegistryDisplayEntry[]
>();

/**
 * Every entity the Litter-Robot integration registered: the robots' and the
 * pets'.
 * @param {HomeAssistant} hass - The Home Assistant instance
 * @returns {EntityRegistryDisplayEntry[]} The entities, in registry order
 */
export const litterRobotEntities = (
  hass: HomeAssistant,
): EntityRegistryDisplayEntry[] => {
  let entities = byRegistry.get(hass.entities);
  if (!entities) {
    entities = Object.values(hass.entities).filter(
      (entity) => entity.platform === LITTERROBOT_PLATFORM,
    );
    byRegistry.set(hass.entities, entities);
  }
  return entities;
};

/**
 * Each robot's vacuum entity. The integration registers one for every robot
 * and none for a pet, so its devices are the robots.
 * @param {HomeAssistant} hass - The Home Assistant instance
 * @returns {Map<string, string>} The vacuum entity id by device id
 */
export const robotVacuums = (hass: HomeAssistant): Map<string, string> => {
  const vacuums = new Map<string, string>();
  for (const { entity_id, device_id } of litterRobotEntities(hass)) {
    if (
      device_id &&
      !vacuums.has(device_id) &&
      computeDomain(entity_id) === 'vacuum'
    )
      vacuums.set(device_id, entity_id);
  }
  return vacuums;
};

/** Sensor device class for pet weight entities. */
const WEIGHT_DEVICE_CLASS = 'weight';

/**
 * Translation key for the per-pet daily visit counter. Unlike pet weight (which
 * upstream registers with no translation key, hence the device-class check
 * below), `visits_today` carries no device class but does have a stable key.
 */
const VISITS_TRANSLATION_KEY = 'visits_today';

/**
 * Whether an entity is a pet's weight sensor. The robot's own `pet_weight`
 * sensor has a translation key, so it never matches here.
 */
export const isPetWeightEntity = (
  hass: HomeAssistant,
  entity: EntityRegistryDisplayEntry,
): boolean =>
  entity.translation_key === undefined &&
  hass.states[entity.entity_id]?.attributes.device_class ===
    WEIGHT_DEVICE_CLASS;

/** Whether an entity is a pet's daily visit counter. */
export const isPetVisitsEntity = (
  entity: EntityRegistryDisplayEntry,
): boolean => entity.translation_key === VISITS_TRANSLATION_KEY;

/** Whether an entity is a pet's photo from the Whisker app. */
export const isPetImageEntity = (entity: EntityRegistryDisplayEntry): boolean =>
  computeDomain(entity.entity_id) === PET_IMAGE_DOMAIN;

/**
 * A device's name: the one the user gave it in Home Assistant, else the
 * integration's.
 * @param {HomeAssistant} hass - The Home Assistant instance
 * @param {string} [deviceId] - The device
 * @returns {string | undefined} The name, when the device has one
 */
export const deviceName = (
  hass: HomeAssistant,
  deviceId?: string | null,
): string | undefined => {
  const device = deviceId ? hass.devices?.[deviceId] : undefined;
  return device?.name_by_user || device?.name || undefined;
};

/** A pet's translated fallback or a separate sensor's live name can change
 * without a registry change. Resolve both when drawing the name or initial. */
export const petName = (pet: PetReport, hass?: HomeAssistant): string => {
  if (pet.name) return pet.name;
  const entity = pet.nameEntity;
  return entity
    ? hass?.states?.[entity]?.attributes.friendly_name || entity
    : localize('name.pet');
};
