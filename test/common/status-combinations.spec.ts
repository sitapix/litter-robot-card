import { statusLine } from '@common/status-line';
import { scoopDroppings } from '@delegates/utils/scoop-droppings';
import type { HomeAssistant } from '@hass/types';
import { MODEL_KEYS } from '@type/config';
import { describe, expect, it } from 'vitest';
import { entityOf, house, ROBOT } from '../../demo/house';

const cleaning = 'binary_sensor.cleaning_due';
const hardware = [
  'drawer_removed',
  'bonnet_removed',
  'laser_dirty',
  'power_status',
];
const overdue = '2020-01-01T00:00:00Z';

describe('simultaneous warnings', () => {
  for (const model of MODEL_KEYS) {
    it(`shows each independent warning once and in order on ${model}`, () => {
      const home = house({ model, diagnostics: true, hopper: true });
      const hass = home as unknown as HomeAssistant;
      const duty = scoopDroppings(hass, { device_id: ROBOT })!;
      const supported = hardware
        .map((key) => entityOf(key))
        .filter((id) => home.states[id]);
      const filter = duty.next_filter_replacement;
      const hopper = duty.hopper_status;
      const sensors = [...supported, ...(filter ? [filter] : []), cleaning];
      const statuses = ['rdy', 'ccc', 'br', 'csi', 'ccp', 'offline', 'dfs'];
      if (model === 'lr3') statuses.push('df1', 'df2');

      // Each sensor can raise its own alert. The robot and the hopper
      // each report only one status at a time.
      for (let mask = 0; mask < 2 ** sensors.length; mask++) {
        const raised = new Set(
          sensors.filter((_, index) => mask & (1 << index)),
        );
        const alerts = supported.filter((id) => raised.has(id));
        for (const id of supported) {
          const power = id === duty.power_status;
          home.states[id]!.state = raised.has(id) !== power ? 'on' : 'off';
        }
        if (filter)
          home.states[filter]!.state = raised.has(filter) ? overdue : 'unknown';
        home.states[cleaning] = {
          ...home.states[duty.status!]!,
          entity_id: cleaning,
          state: raised.has(cleaning) ? 'on' : 'off',
        };
        for (const hopperState of hopper
          ? ['ready', 'litter_low', 'jammed', 'offline']
          : ['ready']) {
          if (hopper) home.states[hopper]!.state = hopperState;
          for (const status of statuses) {
            home.states[duty.status!]!.state = status;
            const { chips } = statusLine(duty, hass, {
              cleaning_entity: cleaning,
            });
            const filterDue = filter && raised.has(filter);
            const redundant =
              (['rdy', 'ccc'].includes(status) &&
                (alerts.length || filterDue)) ||
              (status === 'br' && alerts.includes(entityOf('bonnet_removed')));
            const expected = [...alerts];
            if (!redundant) expected.push(duty.status!);
            if (hopper && hopperState !== 'ready') expected.push(hopper);
            if (filterDue) expected.push(filter);
            if (raised.has(cleaning)) expected.push(cleaning);
            expect(
              chips.map(({ entity }) => entity),
              [status, hopperState, ...raised].join(', '),
            ).to.deep.equal(expected);
          }
        }
      }
    });
  }
});
