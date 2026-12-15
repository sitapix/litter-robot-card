import { moreInfoTooltip } from '@hass/panels/lovelace/common/compute-tooltip';
import type { HomeAssistant } from '@hass/types';
import { describe, expect, it } from 'vitest';

describe('compute-tooltip.ts', () => {
  const hass = {
    states: {
      'sensor.status': {
        entity_id: 'sensor.status',
        state: 'rdy',
        attributes: { friendly_name: 'Status' },
        last_changed: '2024-01-01T00:00:00+00:00',
      },
    },
    localize: (key: string, values?: Record<string, unknown>) => {
      switch (key) {
        case 'ui.panel.lovelace.cards.picture-elements.tap':
          return 'Tap:';
        case 'ui.panel.lovelace.cards.picture-elements.more_info':
          return `Show more info: ${values?.['name'] ?? ''}`;
        default:
          return key;
      }
    },
  } as unknown as HomeAssistant;

  it('names the entity a tap opens', () => {
    expect(moreInfoTooltip(hass, 'sensor.status')).to.equal(
      'Tap:Show more info: Status',
    );
  });

  it('falls back to the entity id for an entity with no state', () => {
    expect(moreInfoTooltip(hass, 'sensor.missing')).to.equal(
      'Tap:Show more info: sensor.missing',
    );
  });
});
