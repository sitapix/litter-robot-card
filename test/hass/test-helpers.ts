import type { HassEntity } from '@hass/ws/types';

/** Build a {@link HassEntity} from a full `entity_id` (e.g. `sensor.foo_bar`). */
export const createState = (
  entityId: string,
  state: string,
  attributes: HassEntity['attributes'] = {},
): HassEntity => {
  return {
    entity_id: entityId,
    state,
    attributes,
    last_changed: '0',
    last_updated: '0',
  };
};
