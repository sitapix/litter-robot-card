import { renderPetHistory } from '@cards/components/pet-graph/pet-graph';
import type { HomeAssistant } from '@hass/types';
import { fixture } from '@open-wc/testing-helpers';
import type { LitElement, TemplateResult } from 'lit';
import { describe, expect, it, vi } from 'vitest';

describe('graph headings', () => {
  for (const presentation of ['trend', 'history', 'statistics'] as const) {
    it(`keeps the viewer's choice for ${presentation} until collapsed changes`, async () => {
      const hass = {
        callWS: vi.fn().mockResolvedValue({}),
      } as unknown as HomeAssistant;
      const graph = await fixture<LitElement & { collapsed: boolean }>(
        renderPetHistory(hass, 'weight', { presentation, collapsed: true }, [
          {
            entity: 'sensor.weight',
            pet: { id: 'ada', name: 'Ada' },
            place: 0,
          },
        ]) as TemplateResult,
      );
      const root = graph.shadowRoot!;
      const button = root.querySelector('button')!;
      const body = root.getElementById(button.getAttribute('aria-controls')!)!;
      expect(body.hidden).to.be.true;
      button.click();
      await graph.updateComplete;
      graph.requestUpdate();
      await graph.updateComplete;
      expect(button.getAttribute('aria-expanded')).to.equal('true');
      expect(body.hidden).to.be.false;

      graph.collapsed = false;
      await graph.updateComplete;
      graph.collapsed = true;
      await graph.updateComplete;
      expect(button.getAttribute('aria-expanded')).to.equal('false');
      expect(body.hidden).to.be.true;
    });
  }
});
