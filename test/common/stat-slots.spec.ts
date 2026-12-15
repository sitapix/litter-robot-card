import { resolveStatSlots } from '@common/stat-slots';
import type { DutyReport } from '@type/types';
import { describe, expect, it } from 'vitest';

describe('stat-slots.ts', () => {
  const duty: DutyReport = {
    name: 'LR',
    waste_drawer: 'sensor.waste',
    litter_level: 'sensor.litter',
    reset: null,
    status: 'sensor.status',
    last_seen: 'sensor.last_seen',
    total_cycles: 'sensor.total_cycles',
    hopper_status: 'sensor.hopper_status',
    hopper_connected: 'binary_sensor.hopper_connected',
  };

  it('shows no stats until the owner chooses them', () => {
    expect(resolveStatSlots(undefined, duty)).to.be.empty;
    expect(resolveStatSlots({ device_id: 'd1', stats: [] }, duty)).to.be.empty;
  });

  it('keeps the robot’s own weight, filter and scoop readings in the chosen order', () => {
    const lr5 = {
      ...duty,
      scoops_saved: 'sensor.scoops',
      pet_weight: 'sensor.weight',
      next_filter_replacement: 'sensor.filter',
    };
    expect(
      resolveStatSlots(
        {
          device_id: 'lr5',
          stats: ['next_filter_replacement', 'scoops_saved', 'pet_weight'],
        },
        lr5,
      ),
    ).to.deep.equal([
      { key: 'next_filter_replacement', entity: 'sensor.filter' },
      { key: 'scoops_saved', entity: 'sensor.scoops' },
      { key: 'pet_weight', entity: 'sensor.weight' },
    ]);
  });

  it('uses configured stats when set', () => {
    const slots = resolveStatSlots(
      { device_id: 'd1', stats: ['last_seen', 'status'] },
      duty,
    );
    expect(slots.map((slot) => slot.key)).to.deep.equal([
      'last_seen',
      'status',
    ]);
  });

  it('resolves entity-backed stat slots from duty', () => {
    const slots = resolveStatSlots(
      {
        device_id: 'd1',
        stats: ['last_seen', 'status_changed', 'total_cycles'],
      },
      duty,
    );
    expect(slots).to.deep.equal([
      { key: 'last_seen', entity: 'sensor.last_seen' },
      {
        key: 'status_changed',
        entity: 'sensor.status',
        content: 'last_changed',
      },
      { key: 'total_cycles', entity: 'sensor.total_cycles' },
    ]);
  });

  it('resolves hopper stat slots and omits them when absent', () => {
    const slots = resolveStatSlots(
      { device_id: 'd1', stats: ['hopper_status', 'hopper_connected'] },
      duty,
    );
    expect(slots).to.deep.equal([
      { key: 'hopper_status', entity: 'sensor.hopper_status' },
      { key: 'hopper_connected', entity: 'binary_sensor.hopper_connected' },
    ]);

    const noHopper = resolveStatSlots(
      { device_id: 'd1', stats: ['hopper_status', 'hopper_connected'] },
      { name: duty.name },
    );
    expect(noHopper).to.have.length(0);
  });

  it('omits unavailable stat slots', () => {
    const slots = resolveStatSlots(
      {
        device_id: 'd1',
        stats: ['total_cycles', 'status_changed', 'last_seen'],
      },
      { name: duty.name, status: 'sensor.status' },
    );
    expect(slots).to.have.length(1);
    expect(slots[0]?.key).to.equal('status_changed');
  });
});
