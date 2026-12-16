import { type Config, STAT_ITEMS, type StatItem } from '@/types/config';
import type { DutyReport } from '@/types/types';

/** One stat as the details show it: the entity, and what of it to show. */
export type StatSlot = {
  key: StatItem;
  entity: string;
  content?: 'last_changed';
};

const statEntity = (item: StatItem, duty: DutyReport) =>
  duty[item === 'status_changed' ? 'status' : item];

/** Offer what any selected robot can report. Before selection offer every stat. */
export const statChoices = (...reports: DutyReport[]) => {
  const available = (item: StatItem) =>
    !reports.length || reports.some((duty) => !!statEntity(item, duty));
  return {
    options: STAT_ITEMS.filter(available),
  };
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
  (config?.stats ?? []).flatMap((item): StatSlot[] => {
    const entity = statEntity(item, duty);
    if (!entity) return [];
    return item === 'status_changed'
      ? [{ key: item, entity, content: 'last_changed' }]
      : [{ key: item, entity }];
  });
