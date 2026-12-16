import type { PetReport } from '@/types/types';
import {
  cyclesFromHistory,
  readActivity,
  visitsFromHistory,
} from '@delegates/utils/visit-log';
import type { HomeAssistant } from '@hass/types';
import { describe, expect, it, vi } from 'vitest';

describe('visit-log.ts', () => {
  const pets: PetReport[] = [
    { id: 'a', name: 'Ada', visits: 'sensor.ada_visits' },
    { id: 'b', name: 'Bo', visits: 'sensor.bo_visits' },
    { id: 'c', name: 'Cy' },
  ];

  it('lists each counter increase as a visit, most recent first', () => {
    const visits = visitsFromHistory(
      {
        'sensor.ada_visits': [
          { s: '0', lu: 100 },
          { s: '1', lu: 200 },
          { s: '2', lu: 400 },
        ],
        'sensor.bo_visits': [
          { s: '0', lu: 100 },
          { s: '1', lu: 300 },
        ],
      },
      pets,
      0,
    );

    expect(visits).to.deep.equal([
      { time: 400_000, petIndex: 0 },
      { time: 300_000, petIndex: 1 },
      { time: 200_000, petIndex: 0 },
    ]);
  });

  it('lists a counter that jumps as that many visits', () => {
    const visits = visitsFromHistory(
      {
        'sensor.ada_visits': [
          { s: '2', lu: 100 },
          { s: '4', lu: 200 },
        ],
      },
      pets,
      0,
    );

    expect(visits).to.deep.equal([
      { time: 200_000, petIndex: 0 },
      { time: 200_000, petIndex: 0 },
    ]);
  });

  it('prefers last_changed over last_updated when both are present', () => {
    const visits = visitsFromHistory(
      {
        'sensor.ada_visits': [
          { s: '0', lu: 100 },
          { s: '1', lu: 250, lc: 200 },
        ],
      },
      pets,
      0,
    );
    expect(visits[0]?.time).to.equal(200_000);
  });

  it('does not count the starting state, resets, or unavailable gaps', () => {
    const visits = visitsFromHistory(
      {
        'sensor.ada_visits': [
          // state at the start of the window: 3 visits from before it
          { s: '3', lu: 100 },
          // midnight reset
          { s: '0', lu: 200 },
          { s: 'unavailable', lu: 300 },
          // back from unavailable at the same count
          { s: '0', lu: 400 },
          { s: '1', lu: 500 },
        ],
      },
      pets,
      0,
    );
    expect(visits.map((visit) => visit.time)).to.deep.equal([500_000]);
  });

  it('counts a visit that arrives in the same report as the midnight reset', () => {
    // yesterday ended on 3; the first report after midnight already says 1
    const visits = visitsFromHistory(
      {
        'sensor.ada_visits': [
          { s: '3', lu: 50 },
          { s: '1', lu: 120 },
          { s: '2', lu: 300 },
        ],
      },
      pets,
      100_000,
    );
    expect(visits).to.deep.equal([
      { time: 300_000, petIndex: 0 },
      { time: 120_000, petIndex: 0 },
    ]);
  });

  it('ignores changes before the given start time', () => {
    const visits = visitsFromHistory(
      {
        'sensor.ada_visits': [
          { s: '0', lu: 100 },
          { s: '1', lu: 200 },
          { s: '2', lu: 300 },
        ],
      },
      pets,
      250_000,
    );
    expect(visits.map((visit) => visit.time)).to.deep.equal([300_000]);
  });

  it('returns nothing when no history is recorded', () => {
    expect(visitsFromHistory({}, pets, 0)).to.deep.equal([]);
  });

  it('counts a cycle as finished when cycling goes straight to a settled status', () => {
    // the afternoon recorded on a real Litter-Robot 5: one cycle interrupted
    // twice before it finished, then a clean one
    const finished = cyclesFromHistory(
      [
        { s: 'rdy', lu: 100 },
        { s: 'cst', lu: 200 },
        { s: 'ccp', lu: 300 },
        { s: 'csi', lu: 310 },
        { s: 'ccp', lu: 320 },
        { s: 'csi', lu: 330 },
        { s: 'ccp', lu: 340 },
        { s: 'rdy', lu: 350 },
        { s: 'cst', lu: 400 },
        { s: 'ccp', lu: 500 },
        { s: 'df1', lu: 510 },
        { s: 'unavailable', lu: 600 },
        { s: 'rdy', lu: 610 },
      ],
      0,
    );

    expect(finished).to.deep.equal([350_000, 510_000]);
    expect(cyclesFromHistory(undefined, 0)).to.deep.equal([]);
    expect(
      cyclesFromHistory(
        [
          { s: 'ccp', lu: 10 },
          { s: 'rdy', lu: 20 },
        ],
        30_000,
      ),
    ).to.deep.equal([]);
  });

  it('counts LR3 completion and drawer codes once and LR4 returning straight to idle or full', () => {
    for (const end of ['ccc', 'df1', 'df2', 'dfs', 'rdy']) {
      const states = ['ccp', 'csi', 'ccp', end, 'rdy'].map((s, lu) => ({
        s,
        lu,
      }));
      expect(cyclesFromHistory(states, 0), end).to.deep.equal([3000]);
    }
    for (const end of ['sdf', 'pd', 'br', 'otf', 'offline']) {
      const states = ['ccp', end, 'rdy'].map((s, lu) => ({ s, lu }));
      expect(cyclesFromHistory(states, 0), end).to.be.empty;
    }
  });

  it('merges visits and finished cycles, most recent first', async () => {
    const start = 1_765_238_400;
    const callWS = vi.fn().mockResolvedValue({
      'sensor.ada_visits': [
        { s: '0', lu: start },
        { s: '1', lu: start + 1 },
      ],
      'sensor.robot_status': [
        { s: 'ccp', lu: start + 2 },
        { s: 'rdy', lu: start + 3 },
      ],
    });

    expect(
      await readActivity(
        { callWS } as unknown as HomeAssistant,
        pets,
        ['sensor.robot_status'],
        start * 1000,
      ),
    ).to.deep.equal([
      {
        kind: 'cycle',
        status: 'sensor.robot_status',
        time: (start + 3) * 1000,
      },
      { kind: 'visit', time: (start + 1) * 1000, petIndex: 0 },
    ]);
    expect(callWS).toHaveBeenCalledOnce();
    expect(callWS.mock.calls[0]![0]).to.deep.include({
      start_time: new Date(start * 1000).toISOString(),
      entity_ids: [
        'sensor.ada_visits',
        'sensor.bo_visits',
        'sensor.robot_status',
      ],
    });
  });
});
