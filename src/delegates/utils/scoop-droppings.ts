import type { DutyReport } from '@/types/types';
import { localize } from '@common/localize';
import { mapEntitiesByTranslationKey } from '@common/map-entities';
import {
  deviceName,
  isPetVisitsEntity,
  isPetWeightEntity,
  litterRobotEntities,
} from '@common/pet-entities';
import { graphPresentation } from '@delegates/utils/graph-config';
import { getDevice } from '@hass/delegates/retrievers/device';
import type { HomeAssistant } from '@hass/types';
import type { Config } from '@type/config';

/**
 * Get Litter Robot state from Home Assistant for the configured device.
 * Returns mock state when no real device/entities exist (e.g. preview).
 */
export const scoopDroppings = (
  hass: HomeAssistant,
  config: Config,
): DutyReport | undefined => {
  const device = getDevice(hass, config.device_id);
  if (!device) return undefined;

  // a hidden graph never renders, so skip collecting its entities entirely
  const wantsWeight = graphPresentation(config.chonk) !== 'off';
  const wantsVisits = graphPresentation(config.visits) !== 'off';

  const litterRobotState: Partial<DutyReport> = {
    name: deviceName(hass, config.device_id) ?? localize('name.robot'),
    model: device.model ?? null,
    serial_number: device.serial_number ?? null,
    kitties: wantsWeight ? [...(config.chonk?.kitties ?? [])] : [],
    visits: wantsVisits ? [...(config.visits?.kitties ?? [])] : [],
  };

  litterRobotEntities(hass).forEach((entity) => {
    // if this entity belongs to the configured device, map it
    if (entity.device_id === config.device_id) {
      mapEntitiesByTranslationKey(entity, litterRobotState);
      return;
    }

    // otherwise, auto-detect pet weight entities from other devices, unless
    // the user configured their own
    const isPetWeight = wantsWeight && isPetWeightEntity(hass, entity);
    if (isPetWeight && !config.chonk?.kitties?.length) {
      litterRobotState.kitties!.push(entity.entity_id);
    }

    // same for the per-pet daily visit counters
    const isPetVisits = wantsVisits && isPetVisitsEntity(entity);
    if (isPetVisits && !config.visits?.kitties?.length) {
      litterRobotState.visits!.push(entity.entity_id);
    }
  });

  // Found pets are listed by name, as the pet list is: the registry's own
  // order is arbitrary, and the graphs would not match the list above them.
  // An order the user configured is theirs to keep.
  const byPetName = (a: string, b: string) =>
    petNameOf(hass, a).localeCompare(petNameOf(hass, b));
  if (!config.chonk?.kitties?.length) litterRobotState.kitties!.sort(byPetName);
  if (!config.visits?.kitties?.length) litterRobotState.visits!.sort(byPetName);

  return litterRobotState as DutyReport;
};

const petNameOf = (hass: HomeAssistant, entityId: string): string =>
  deviceName(hass, hass.entities?.[entityId]?.device_id) ?? '';
