import { computeDomain } from '@hass/common/entity/compute_domain';
import type { EntityRegistryDisplayEntry } from '@hass/data/entity/entity_registry';
import type { HomeAssistant } from '@hass/types';

/** Integration platform that owns Litter Robot / pet entities. */
export const LITTERROBOT_PLATFORM = 'litterrobot';

/** Entity domain of the photo the integration provides for each pet. */
const PET_IMAGE_DOMAIN = 'image';

/**
 * The integration's entities per entity registry. Home Assistant hands out a
 * new `hass` on every state change but replaces `hass.entities` only when
 * the registry itself changes, so the registry is filtered once per version
 * rather than on each update by each caller.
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
 * Whether what the robots and pets are made of may differ between two `hass`.
 * Home Assistant hands out a new `hass` on every state change, but the
 * devices, their entities and their names change only with the registries;
 * the one thing read from a state is which keyless sensors weigh a pet. A
 * card hands itself the `hass` it already holds when its configuration
 * changes, to have everything worked out again; that reads as a change too.
 * @param {HomeAssistant | undefined} previous - The `hass` before, if any
 * @param {HomeAssistant} hass - The `hass` now
 * @returns {boolean} True when the robots and pets have to be worked out again
 */
export const makeupChanged = (
  previous: HomeAssistant | undefined,
  hass: HomeAssistant,
): boolean =>
  !previous ||
  previous === hass ||
  previous.entities !== hass.entities ||
  previous.devices !== hass.devices ||
  litterRobotEntities(hass).some(
    (entity) =>
      entity.translation_key === undefined &&
      previous.states[entity.entity_id] !== hass.states[entity.entity_id] &&
      isPetWeightEntity(previous, entity) !== isPetWeightEntity(hass, entity),
  );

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
