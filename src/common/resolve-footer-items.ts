import { DEFAULT_FOOTER, type Config, type FooterItem } from '@/types/config';
import type { DutyReport } from '@/types/types';

export type FooterSlot = {
  key: FooterItem;
  entity: string;
  content?: 'last_changed';
};

const footerItemToProperty = {
  last_seen: 'last_seen',
  pet_weight: 'pet_weight',
  total_cycles: 'total_cycles',
  scoops_saved: 'scoops_saved',
  litter_level: 'litter_level',
  waste_drawer: 'waste_drawer',
  status: 'status',
  hopper_status: 'hopper_status',
  hopper_connected: 'hopper_connected',
} as const satisfies Record<
  Exclude<FooterItem, 'status_changed'>,
  keyof DutyReport
>;

/** Resolves all configured footer items, omitting unavailable entries. */
export const resolveFooterSlots = (
  config: Config | undefined,
  duty: DutyReport,
): FooterSlot[] => {
  // an empty list is a choice: no footer. Only an absent one means the default.
  const items = config?.footer ?? DEFAULT_FOOTER;

  return items.flatMap((item): FooterSlot[] => {
    if (item === 'status_changed') {
      const status = duty.status;
      return status
        ? [{ key: item, entity: status, content: 'last_changed' as const }]
        : [];
    }

    const entityId = duty[footerItemToProperty[item]];
    return entityId ? [{ key: item, entity: entityId }] : [];
  });
};
