import type { PetReport } from '@/types/types';
import { localize } from '@common/localize';
import {
  deviceName,
  isPetImageEntity,
  isPetVisitsEntity,
  isPetWeightEntity,
  litterRobotEntities,
} from '@common/pet-entities';
import type { HomeAssistant } from '@hass/types';

/** Name used when a pet device has none of its own. */

/**
 * Collects the household's pets from Home Assistant. The integration gives each
 * pet its own device, so entities are grouped by `device_id` and the device
 * name is the pet's name.
 *
 * @param {HomeAssistant} hass - The Home Assistant instance
 * @param {string[]} [pets] - Pet device ids to keep; all pets when omitted
 * @returns {PetReport[]} One entry per pet, sorted by name
 */
export const herdKitties = (
  hass: HomeAssistant,
  pets?: string[],
): PetReport[] => {
  const wanted = pets?.length ? new Set(pets) : undefined;
  const byDevice = new Map<string, PetReport>();
  // photo entity per device; only kept for devices that turn out to be pets
  const images = new Map<string, string>();

  litterRobotEntities(hass).forEach((entity) => {
    const deviceId = entity.device_id;
    if (!deviceId || (wanted && !wanted.has(deviceId))) return;

    if (isPetImageEntity(entity)) {
      images.set(deviceId, entity.entity_id);
      return;
    }

    const weight = isPetWeightEntity(hass, entity);
    if (!weight && !isPetVisitsEntity(entity)) return;

    const pet = byDevice.get(deviceId) ?? {
      id: deviceId,
      name: deviceName(hass, deviceId) ?? localize('name.pet'),
    };

    if (weight) {
      pet.weight = entity.entity_id;
    } else {
      pet.visits = entity.entity_id;
    }

    byDevice.set(deviceId, pet);
  });

  byDevice.forEach((pet) => {
    const image = images.get(pet.id);
    if (image) pet.image = image;
  });

  return [...byDevice.values()].sort((a, b) => a.name.localeCompare(b.name));
};

/**
 * Names every sensor a list of pets reads. A component that subscribes when
 * it is mounted is keyed on this, so a pet arriving later is picked up.
 */
export const petKey = (pets: PetReport[]): string =>
  pets
    .map((pet) => `${pet.id}:${pet.weight}:${pet.visits}:${pet.image}`)
    .join('|');
