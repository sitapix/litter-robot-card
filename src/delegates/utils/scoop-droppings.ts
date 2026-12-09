import type { DutyReport } from '@/types/types';
import { localize } from '@common/localize';
import { mapEntitiesByTranslationKey } from '@common/map-entities';
import { deviceName, litterRobotEntities } from '@common/pet-entities';
import { getDevice } from '@hass/delegates/retrievers/device';
import type { HomeAssistant } from '@hass/types';
import type { Config } from '@type/config';

/**
 * The configured robot's entities, by what each one is. The household's pets
 * are their own devices, found by `herdKitties`.
 * @param {HomeAssistant} hass - The Home Assistant instance
 * @param {Config} config - The card config
 * @returns {DutyReport | undefined} The robot, or `undefined` without its device
 */
export const scoopDroppings = (
  hass: HomeAssistant,
  config: Config,
): DutyReport | undefined => {
  const device = getDevice(hass, config.device_id);
  if (!device) return undefined;

  const litterRobotState: Partial<DutyReport> = {
    name: deviceName(hass, config.device_id) ?? localize('name.robot'),
    model: device.model ?? null,
    serial_number: device.serial_number ?? null,
  };

  for (const entity of litterRobotEntities(hass)) {
    if (entity.device_id === config.device_id) {
      mapEntitiesByTranslationKey(entity, litterRobotState);
    }
  }

  return litterRobotState as DutyReport;
};
