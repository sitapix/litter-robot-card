import '@cards/components/toilet-levels/levels';
import { fixture } from '@open-wc/testing-helpers';
import { expect } from 'chai';
import { html } from 'lit';

type LitterRobotRobotLevels =
  HTMLElementTagNameMap['litter-robot-robot-levels'];

describe('levels.ts', () => {
  describe('LitterRobotRobotLevels', () => {
    it('should default entity ids to null and draw nothing without a sensor', async () => {
      const row = await fixture<LitterRobotRobotLevels>(
        html`<litter-robot-robot-levels></litter-robot-robot-levels>`,
      );
      expect(row.litter_level).to.be.null;
      expect(row.waste_drawer).to.be.null;
      expect(row.shadowRoot?.querySelector('.levels')).to.be.null;
    });

    it('should give a lone gauge the whole row', async () => {
      // a Litter-Robot 3 has a waste drawer sensor and no litter sensor
      const row = await fixture<LitterRobotRobotLevels>(
        html`<litter-robot-robot-levels
          .waste_drawer=${'sensor.waste'}
        ></litter-robot-robot-levels>`,
      );
      const gauges = row.shadowRoot?.querySelectorAll('litter-robot-gauge');
      expect(gauges?.length).to.equal(1);
      expect(gauges?.[0]?.getAttribute('kind')).to.equal('waste');
      expect(
        row.shadowRoot?.querySelector('.levels')?.classList.contains('single'),
      ).to.be.true;
    });

    it('should render both gauges with passed entity ids', async () => {
      const row = await fixture<LitterRobotRobotLevels>(
        html`<litter-robot-robot-levels
          .litter_level=${'sensor.litter'}
          .waste_drawer=${'sensor.waste'}
        ></litter-robot-robot-levels>`,
      );

      const gauges = row.shadowRoot?.querySelectorAll('litter-robot-gauge');
      expect(gauges?.length).to.equal(2);
      const [litterGauge, wasteGauge] = gauges ?? [];
      if (!litterGauge || !wasteGauge) {
        throw new Error('Expected two litter-robot-gauge elements');
      }
      expect(litterGauge.getAttribute('kind')).to.equal('litter');
      expect(wasteGauge.getAttribute('kind')).to.equal('waste');
    });
  });
});
