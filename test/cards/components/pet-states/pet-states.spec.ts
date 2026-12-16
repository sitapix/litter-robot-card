import {
  PET_COLORS,
  petColor,
  petInitial,
} from '@cards/components/pet-states/avatar';
import {
  type LitterRobotPetStates,
  visitsToday,
} from '@cards/components/pet-states/pet-states';
import type { HomeAssistant } from '@hass/types';
import { fixture } from '@open-wc/testing-helpers';
import type { PetReport } from '@type/types';
import { html, nothing } from 'lit';
import { beforeEach, describe, expect, it, vi } from 'vitest';

describe('pet-states.ts (LitterRobotPetStates)', () => {
  let mockHass: HomeAssistant;

  const pets: PetReport[] = [
    {
      id: 'pet-1',
      name: 'Ziggy',
      weight: 'sensor.ziggy_weight',
      visits: 'sensor.ziggy_visits',
    },
    { id: 'pet-2', name: 'Aster', weight: 'sensor.aster_weight' },
  ];

  /** The house with these sensor states. */
  const withStates = (states: Record<string, string>): HomeAssistant =>
    ({
      ...mockHass,
      states: Object.fromEntries(
        Object.entries(states).map(([entity_id, state]) => [
          entity_id,
          { entity_id, state, attributes: {} },
        ]),
      ),
    }) as unknown as HomeAssistant;

  beforeEach(() => {
    mockHass = {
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
    const el = (await fixture(
      html`<litter-robot-pet-states
        .hass=${mockHass}
        .pets=${pets}
      ></litter-robot-pet-states>`,
    )) as LitterRobotPetStates;

    el.hass = withStates({
      'sensor.ziggy_weight': '12.4',
      'sensor.ziggy_visits': '3',
    });
    await el.updateComplete;

    const rows = el.shadowRoot!.querySelectorAll('.pet');
    expect(rows).to.have.length(2);
    expect(rows[0]!.querySelector('.pet-name')?.textContent).to.equal('Ziggy');
    expect(rows[0]!.querySelectorAll('.pet-stat')).to.have.length(2);
    // Aster's weight has not arrived yet, so nothing is rendered for it
    expect(rows[1]!.querySelectorAll('.pet-stat')).to.have.length(0);
  });

  it('names both missing readings and clears each independently', async () => {
    const el = await fixture<LitterRobotPetStates>(html`
      <litter-robot-pet-states .hass=${withStates({
        'sensor.ziggy_weight': 'unknown',
        'sensor.ziggy_visits': 'unavailable',
      })} .pets=${pets}></litter-robot-pet-states>
    `);
    const missing = () =>
      [...el.shadowRoot!.querySelectorAll('[data-missing]')].map((button) =>
        button.textContent?.trim(),
      );
    expect(missing()).to.deep.equal([
      'Visits unavailable',
      'Weight unavailable',
    ]);
    el.hass = withStates({
      'sensor.ziggy_weight': 'unknown',
      'sensor.ziggy_visits': '0',
    });
    await el.updateComplete;
    expect(missing()).to.deep.equal(['Weight unavailable']);
  });

  it("draws again for its pets' sensors, and not for the rest of the house", async () => {
    const el = await fixture<LitterRobotPetStates>(
      html`<litter-robot-pet-states
        .hass=${withStates({ 'sensor.aster_weight': '4.1' })}
        .pets=${pets}
      ></litter-robot-pet-states>`,
    );
    const weight = () =>
      el.shadowRoot!.querySelectorAll('.pet')[1]!.querySelector('.pet-weight');

    el.hass = withStates({
      'sensor.aster_weight': '4.1',
      'light.kitchen': 'on',
    });
    // what it shows is unchanged, so it skips the redraw
    expect(await el.updateComplete).to.be.true;
    expect(weight()).to.exist;

    el.hass = withStates({});
    await el.updateComplete;
    expect(weight()).to.be.null;
  });

  it('confirms the first visit after the recorder writes it, even from zero', async () => {
    const id = 'sensor.ziggy_visits';
    const start = Date.parse('2026-12-09T12:00:00Z');
    const callWS = vi.fn(async () =>
      Date.now() < start + 5000
        ? {}
        : {
            [id]: [
              { s: '0', lu: start / 1000 - 60 },
              { s: '1', lu: start / 1000 },
            ],
          },
    );
    const host = await fixture('<div></div>');
    vi.useFakeTimers({
      now: start,
      toFake: [
        'Date',
        'setTimeout',
        'clearTimeout',
        'setInterval',
        'clearInterval',
      ],
    });
    try {
      const home = (state: string) =>
        ({
          ...withStates({ [id]: state }),
          callWS,
          config: { time_zone: 'UTC' },
          locale: { language: 'en', time_zone: 'server', time_format: '24' },
        }) as unknown as HomeAssistant;
      const list = document.createElement('litter-robot-pet-states');
      list.hass = home('0');
      list.pets = pets;
      list.showLast = true;
      host.append(list);
      await list.updateComplete;
      await vi.advanceTimersByTimeAsync(0);
      const last = () =>
        list.shadowRoot!.querySelector('.pet-last')?.textContent;
      expect(last()).toBeUndefined();
      expect(callWS).not.toHaveBeenCalled();
      list.hass = home('1');
      await list.updateComplete;
      await vi.advanceTimersByTimeAsync(5000);
      expect(last()).toBeUndefined();
      await vi.advanceTimersByTimeAsync(5000);
      expect(last()).toBe('Last visit 12:00');
      list.hass = home('0');
      await list.updateComplete;
      expect(last()).toBeUndefined();
    } finally {
      host.replaceChildren();
      vi.useRealTimers();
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
    el.hass = {
      ...mockHass,
      states: {
        'image.ziggy': {
          entity_id: 'image.ziggy',
          state: 'y',
          attributes: {
            entity_picture: '/api/image_proxy/image.ziggy?token=new',
          },
        },
      },
    } as unknown as HomeAssistant;
    await el.updateComplete;
    expect(photo.getAttribute('src')).to.equal(
      '/api/image_proxy/image.ziggy?token=new',
    );
    photo.dispatchEvent(new Event('load'));
    expect(photo.hidden).to.be.false;
  });

  it('words the visits count itself, whatever unit the sensor carries', () => {
    expect(visitsToday({ state: '3' })).to.equal('3 visits today');
    expect(visitsToday({ state: '1' })).to.equal('1 visit today');
    expect(visitsToday({ state: '0' })).to.equal('0 visits today');
  });

  it('leaves a sensor with no count to its plain state', () => {
    expect(visitsToday({ state: 'unavailable' })).to.equal(undefined);
    expect(visitsToday({ state: 'unknown' })).to.equal(undefined);
    expect(visitsToday({ state: '' })).to.equal(undefined);
  });
});
