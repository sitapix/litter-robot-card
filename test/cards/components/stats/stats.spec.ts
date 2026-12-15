import '@cards/components/stats/stats';
import { resolveStatSlots } from '@common/stat-slots';
import type { HomeAssistant } from '@hass/types';
import { fixture } from '@open-wc/testing-helpers';
import type { DutyReport } from '@type/types';
import { html } from 'lit';
import { describe, expect, it } from 'vitest';

type LitterRobotStats = HTMLElementTagNameMap['litter-robot-stats'];

describe('stats.ts (LitterRobotStats)', () => {
  const hass = { states: {}, language: 'en' } as unknown as HomeAssistant;
  const duty: DutyReport = {
    name: 'LR',
    waste_drawer: null,
    litter_level: null,
    reset: null,
    total_cycles: 'sensor.total_cycles',
    status: 'sensor.status',
    last_seen: 'sensor.last_seen',
  };

  const mount = (
    slots = resolveStatSlots(
      {
        device_id: 'r',
        stats: ['total_cycles', 'status_changed', 'last_seen'],
      },
      duty,
    ),
  ) =>
    fixture<LitterRobotStats>(
      html`<litter-robot-stats
        .hass=${hass}
        .slots=${slots}
      ></litter-robot-stats>`,
    );

  it('renders nothing without stats', async () => {
    const el = await mount([]);
    expect(el.shadowRoot?.querySelector('.stats')).to.be.null;
  });

  it('renders a litter-robot-stat for each selected stat', async () => {
    const el = await mount();
    expect(el.shadowRoot?.querySelector('.stats')).to.exist;
    const stats = [...el.shadowRoot!.querySelectorAll('litter-robot-stat')];
    expect(stats.map((stat) => stat.stat.key)).to.deep.equal([
      'total_cycles',
      'status_changed',
      'last_seen',
    ]);
    expect(stats.every((stat) => stat.hass === hass)).to.be.true;
  });

  it('renders only the configured stats', async () => {
    const el = await mount(
      resolveStatSlots({ device_id: 'd1', stats: ['last_seen'] }, duty),
    );
    expect(el.shadowRoot?.querySelectorAll('litter-robot-stat')).to.have.length(
      1,
    );
  });
});
