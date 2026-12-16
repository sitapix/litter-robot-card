import type { PetReport } from '@/types/types';
import type { HistoryLength } from '@common/day';
import { petWeek, seriesFor } from '@delegates/utils/pet-history';
import type { PetTrend } from '@delegates/utils/pet-trend';
import { PET_WEEK } from '@delegates/utils/recorder-views';
import type { HomeAssistant } from '@hass/types';
import type { PetMetric } from '@type/config';
import type { HassElement } from '../hass-element';
import { RecorderRead } from '../recorder-read';

interface HistoryQuery {
  pet: PetReport;
  trends: Record<PetMetric, string[]>;
  length: HistoryLength;
  before: number;
}

/**
 * Translate batched recorder answers into one pet's daily series. Only
 * complete daily statistics belong here. Individual visits can cover just
 * part of a day and would be a separate read for the selected date.
 */
export function petHistory(
  host: HassElement,
  query: () => HistoryQuery | undefined,
) {
  const reader = (metric: PetMetric) =>
    new RecorderRead(host, PET_WEEK, () => {
      const q = query();
      const id = q?.pet[metric];
      if (!q || !id || !q.trends[metric].includes(id)) return undefined;
      return {
        entities: q.trends[metric],
        metric,
        length: q.length,
        before: q.before,
      };
    });
  const weight = reader('weight');
  const visits = reader('visits');
  const reads = [weight, visits];
  let last:
    | {
        weight: PetTrend | undefined;
        visits: PetTrend | undefined;
        pet: PetReport;
        page: ReturnType<typeof petWeek>;
      }
    | undefined;

  return {
    hassChanged: (previous: HomeAssistant) =>
      reads.some((r) => r.hassChanged(previous)),
    get pending() {
      return reads.some((r) => r.pending && !r.value);
    },
    get failed() {
      return reads.some((r) => r.error !== undefined);
    },
    retry() {
      for (const read of reads) if (read.error !== undefined) read.retry();
    },
    // Scrubbing only moves a cursor. Reuse the aligned days and their summary.
    page(pet: PetReport) {
      if (
        !last ||
        last.pet !== pet ||
        last.weight !== weight.value ||
        last.visits !== visits.value
      ) {
        last = {
          pet,
          weight: weight.value,
          visits: visits.value,
          page: petWeek(
            seriesFor(weight.value, pet.weight),
            seriesFor(visits.value, pet.visits),
          ),
        };
      }
      return last.page;
    },
  };
}
