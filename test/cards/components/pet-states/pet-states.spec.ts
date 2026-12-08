import {
  PET_COLORS,
  petColor,
  petInitial,
} from '@cards/components/pet-states/avatar';
import {
  LitterRobotPetStates,
  visitsToday,
} from '@cards/components/pet-states/pet-states';
import type { HomeAssistant } from '@hass/types';
import { fixture } from '@open-wc/testing-helpers';
import type { CardHelpers } from '@type/lovelace';
import type { PetReport } from '@type/types';
import { expect } from 'chai';
import { html, nothing } from 'lit';
import { stub, useFakeTimers } from 'sinon';

const RESUBSCRIBE_DEBOUNCE_MS = 50;

describe('pet-states.ts (LitterRobotPetStates)', () => {
  let mockHass: HomeAssistant;
  let capturedSubscribeCallback: ((ev: unknown) => void) | null;

  const pets: PetReport[] = [
    {
      id: 'pet-1',
      name: 'Ziggy',
      weight: 'sensor.ziggy_weight',
      visits: 'sensor.ziggy_visits',
    },
    { id: 'pet-2', name: 'Aster', weight: 'sensor.aster_weight' },
  ];

  const deliverState = (entityId: string, state: string) => {
    capturedSubscribeCallback?.({
      a: { [entityId]: { s: state, a: {}, c: '', lc: 0, lu: 0 } },
      c: {},
    });
  };

  beforeEach(() => {
    globalThis.litterRobotCardHelpers = {
      createCardElement: stub(),
      createRowElement: stub(),
      createHuiElement: stub().callsFake(() => document.createElement('div')),
    } as CardHelpers;

    capturedSubscribeCallback = null;
    mockHass = {
      connection: {
        subscribeMessage: (callback: (ev: unknown) => void) => {
          capturedSubscribeCallback = callback;
          return Promise.resolve(() => {});
        },
      },
      localize: (key: string) => key,
      states: {},
    } as unknown as HomeAssistant;
  });

  it('renders nothing without pets', async () => {
    const el = (await fixture(
      html`<litter-robot-pet-states
        .hass=${mockHass}
      ></litter-robot-pet-states>`,
    )) as LitterRobotPetStates;

    expect(el.render()).to.equal(nothing);
  });

  it('renders a row per pet, with only the metrics that have state', async () => {
    const clock = useFakeTimers();
    try {
      const el = (await fixture(
        html`<litter-robot-pet-states
          .hass=${mockHass}
          .pets=${pets}
        ></litter-robot-pet-states>`,
      )) as LitterRobotPetStates;

      // subscribes to every pet sensor
      expect(el.entities).to.deep.equal([
        'sensor.ziggy_weight',
        'sensor.ziggy_visits',
        'sensor.aster_weight',
      ]);

      clock.tick(RESUBSCRIBE_DEBOUNCE_MS);
      deliverState('sensor.ziggy_weight', '12.4');
      deliverState('sensor.ziggy_visits', '3');
      await el.updateComplete;

      const rows = el.shadowRoot!.querySelectorAll('.pet');
      expect(rows).to.have.length(2);
      expect(rows[0]!.querySelector('.pet-name')?.textContent).to.equal(
        'Ziggy',
      );
      expect(rows[0]!.querySelectorAll('.pet-stat')).to.have.length(2);
      // Aster's weight has not arrived yet, so nothing is rendered for it
      expect(rows[1]!.querySelectorAll('.pet-stat')).to.have.length(0);
    } finally {
      clock.restore();
    }
  });

  it('derives an avatar initial from any pet name', () => {
    expect(petInitial('  ziggy')).to.equal('Z');
    expect(petInitial('Émile')).to.equal('É');
    expect(petInitial('🐈 Cat')).to.equal('🐈');
    expect(petInitial('')).to.equal('?');
  });

  it('gives each pet a distinct color until the palette wraps', () => {
    const backgrounds = PET_COLORS.map(
      (_, index) => petColor(index).background,
    );
    expect(new Set(backgrounds).size).to.equal(PET_COLORS.length);
    expect(petColor(PET_COLORS.length)).to.equal(PET_COLORS[0]);
  });

  it('shows the pet photo over the initial when the pet has one', async () => {
    mockHass.states = {
      'image.ziggy': {
        entity_id: 'image.ziggy',
        state: 'x',
        attributes: { entity_picture: '/api/image_proxy/image.ziggy?token=t' },
      },
    } as unknown as HomeAssistant['states'];

    const el = await fixture<LitterRobotPetStates>(
      html`<litter-robot-pet-states
        .hass=${mockHass}
        .pets=${[{ ...pets[0]!, image: 'image.ziggy' }, pets[1]!]}
      ></litter-robot-pet-states>`,
    );

    const avatars = [...el.shadowRoot!.querySelectorAll('.pet-avatar')];
    expect(avatars[0]?.querySelector('img')?.getAttribute('src')).to.equal(
      '/api/image_proxy/image.ziggy?token=t',
    );
    expect(avatars[0]?.textContent?.trim()).to.equal('Z');
    expect(avatars[1]?.querySelector('img')).to.be.null;

    // a photo that fails to load leaves the initial
    const photo = avatars[0]!.querySelector('img')!;
    photo.dispatchEvent(new Event('error'));
    expect(photo.hidden).to.be.true;

    // Home Assistant replaces the signed link every five minutes. The list
    // watches the image entity, so the photo follows it and shows again.
    (el as unknown as { states: Record<string, unknown> }).states = {
      'image.ziggy': {
        entity_id: 'image.ziggy',
        state: 'y',
        attributes: {
          entity_picture: '/api/image_proxy/image.ziggy?token=new',
        },
      },
    };
    await el.updateComplete;
    expect(photo.getAttribute('src')).to.equal(
      '/api/image_proxy/image.ziggy?token=new',
    );
    photo.dispatchEvent(new Event('load'));
    expect(photo.hidden).to.be.false;
  });

  it('words the visits count itself, whatever unit the sensor carries', () => {
    const base = { entity_id: 'sensor.v', attributes: {} };
    expect(visitsToday({ ...base, state: '3' })).to.equal('3 visits today');
    expect(
      visitsToday({
        ...base,
        state: '1',
        attributes: { unit_of_measurement: 'visits' },
      }),
    ).to.equal('1 visit today');
    expect(visitsToday({ ...base, state: '0' })).to.equal('0 visits today');
  });

  it('leaves a sensor with no count to its plain state', () => {
    const base = { entity_id: 'sensor.v', attributes: {} };
    expect(visitsToday({ ...base, state: 'unavailable' })).to.equal(undefined);
    expect(visitsToday({ ...base, state: 'unknown' })).to.equal(undefined);
    expect(visitsToday({ ...base, state: '' })).to.equal(undefined);
  });
});
