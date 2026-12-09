import { DEFAULT_STATS, type Config, type StatItem } from '@/types/config';
import type { DutyReport } from '@/types/types';

/** One stat as the details show it: the entity, and what of it to show. */
export type StatSlot = {
  key: StatItem;
  entity: string;
  content?: 'last_changed';
};

/**
 * The configured stats the robot has an entity for, in order. Each stat is
 * the duty report's entity of the same name, but for `status_changed`: when
 * the status last changed.
 * @param {Config | undefined} config - The card config
 * @param {DutyReport} duty - The robot's resolved entities
 * @returns {StatSlot[]} The stats to show
 */
export const resolveStatSlots = (
  config: Config | undefined,
  duty: DutyReport,
): StatSlot[] =>
  // an empty list is a choice: no stats. Only an absent one means the default.
  (config?.stats ?? DEFAULT_STATS).flatMap((item): StatSlot[] => {
    if (item === 'status_changed') {
      return duty.status
        ? [{ key: item, entity: duty.status, content: 'last_changed' }]
        : [];
    }
    const entity = duty[item satisfies keyof DutyReport];
    return entity ? [{ key: item, entity }] : [];
  });
