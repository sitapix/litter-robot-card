import '@cards/components/toilet-levels/levels';
import { fixture } from '@open-wc/testing-helpers';
import { expect } from 'chai';
import { html } from 'lit';

type LitterRobotLevels = HTMLElementTagNameMap['litter-robot-levels'];

describe('levels.ts', () => {
  describe('LitterRobotLevels', () => {
    it('draws nothing without a sensor', async () => {
      const row = await fixture<LitterRobotLevels>(
        html`<litter-robot-levels></litter-robot-levels>`,
      );
      expect(row.shadowRoot?.querySelector('.levels')).to.be.null;
    });

    it('draws a lone gauge for a robot with one level sensor', async () => {
      // a Litter-Robot 3 has a waste drawer sensor and no litter sensor
      const row = await fixture<LitterRobotLevels>(
        html`<litter-robot-levels
          .wasteEntity=${'sensor.waste'}
        ></litter-robot-levels>`,
      );
      const gauges = row.shadowRoot?.querySelectorAll('litter-robot-gauge');
      expect(gauges?.length).to.equal(1);
      expect(gauges?.[0]?.getAttribute('kind')).to.equal('waste');
      expect(gauges?.[0]?.entity).to.equal('sensor.waste');
    });

    it('hands each gauge its sensor, the house and how to draw', async () => {
      const hass = { states: {} } as never;
      const row = await fixture<LitterRobotLevels>(
        html`<litter-robot-levels
          .hass=${hass}
          .litterEntity=${'sensor.litter'}
          .wasteEntity=${'sensor.waste'}
          .litterStateEntity=${'sensor.litter_state'}
          .wasteCueSaid=${true}
          .tanks=${true}
          layout="inline"
        ></litter-robot-levels>`,
      );

      const [litter, waste, ...rest] = [
        ...(row.shadowRoot?.querySelectorAll('litter-robot-gauge') ?? []),
      ];
      expect(rest).to.be.empty;
      expect(litter?.kind).to.equal('litter');
      expect(litter?.entity).to.equal('sensor.litter');
      expect(litter?.stateEntity).to.equal('sensor.litter_state');
      expect(litter?.cueSaid).to.be.false;
      expect(waste?.kind).to.equal('waste');
      expect(waste?.entity).to.equal('sensor.waste');
      expect(waste?.stateEntity).to.be.null;
      expect(waste?.cueSaid).to.be.true;
      for (const gauge of [litter, waste]) {
        expect(gauge?.hass).to.equal(hass);
        expect(gauge?.tanks).to.be.true;
        expect(gauge?.inline).to.be.true;
      }
    });
  });
});
