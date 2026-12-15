import { CardReader } from '@cards/components/card-reader';
import { setLanguage } from '@common/localize';
import type { HomeAssistant } from '@hass/types';
import type { ReactiveControllerHost } from 'lit';
import { beforeEach, describe, expect, it, type Mock, vi } from 'vitest';

describe('card-reader.ts', () => {
  interface Config {
    device_id: string;
  }
  interface Snapshot {
    device: string;
    watched: string[];
  }

  let host: ReactiveControllerHost & { requestUpdate: Mock };
  let workOut: Mock;
  let reader: CardReader<Config, Snapshot>;

  /** A house: its registries, and its states. */
  const house = (
    states: Record<string, string> = {},
    registries: { entities?: object; devices?: object } = {},
  ): HomeAssistant =>
    ({
      language: 'en',
      entities: registries.entities ?? REGISTRY,
      devices: registries.devices ?? DEVICES,
      states: Object.fromEntries(
        Object.entries(states).map(([entity_id, state]) => [
          entity_id,
          { entity_id, state, attributes: {} },
        ]),
      ),
    }) as unknown as HomeAssistant;
  const REGISTRY = {};
  const DEVICES = {};

  beforeEach(() => {
    setLanguage('en');
    host = { requestUpdate: vi.fn() } as unknown as typeof host;
    // a snapshot that keeps its identity while nothing in it changed
    workOut = vi.fn(
      (_hass: HomeAssistant, config: Config, previous?: Snapshot): Snapshot =>
        previous?.device === config.device_id
          ? previous
          : { device: config.device_id, watched: ['sensor.status'] },
    );
    reader = new CardReader<Config, Snapshot>(host, workOut);
  });

  it('works nothing out until it has both a config and a hass', () => {
    expect(reader.snapshot).to.be.undefined;
    reader.setConfig({ device_id: 'lr-1' });
    expect(workOut).not.toHaveBeenCalled();
    reader.setHass(house());
    expect(reader.snapshot).to.deep.equal({
      device: 'lr-1',
      watched: ['sensor.status'],
    });
  });

  it('works the snapshot out again for a new config, and ignores an equal one', () => {
    reader.setConfig({ device_id: 'lr-1' });
    reader.setHass(house());
    host.requestUpdate.mockClear();

    expect(reader.setConfig({ device_id: 'lr-1' })).to.be.false;
    expect(host.requestUpdate).not.toHaveBeenCalled();

    expect(reader.setConfig({ device_id: 'lr-2' })).to.be.true;
    expect(reader.snapshot?.device).to.equal('lr-2');
    expect(host.requestUpdate).toHaveBeenCalled();
  });

  it('works the snapshot out again only when the registries change', () => {
    reader.setConfig({ device_id: 'lr-1' });
    reader.setHass(house());
    workOut.mockClear();

    reader.setHass(house({ 'light.kitchen': 'on' }));
    expect(workOut).not.toHaveBeenCalled();

    reader.setHass(house({}, { entities: {} }));
    expect(workOut).toHaveBeenCalledOnce();
    reader.setHass(house({}, { devices: {} }));
    expect(workOut).toHaveBeenCalledTimes(2);
  });

  it('asks for a redraw only when an entity the card reads changes', () => {
    reader.setConfig({ device_id: 'lr-1' });
    const before = house({ 'sensor.status': 'rdy' });
    reader.setHass(before);
    host.requestUpdate.mockClear();

    // as Home Assistant does, an entity that did not change keeps its state
    const kitchen = house({ 'light.kitchen': 'on' }).states;
    const lit = { ...before, states: { ...before.states, ...kitchen } };
    reader.setHass(lit);
    expect(host.requestUpdate, 'another entity').not.toHaveBeenCalled();

    reader.setHass({ ...lit, ...house({ 'sensor.status': 'ccp' }) });
    expect(host.requestUpdate, 'the status').toHaveBeenCalled();
  });

  it('asks for no redraw when the snapshot worked out again is the same', () => {
    reader.setConfig({ device_id: 'lr-1' });
    const before = house();
    reader.setHass(before);
    const snapshot = reader.snapshot;
    host.requestUpdate.mockClear();

    reader.setHass({ ...before, entities: {} } as HomeAssistant);
    expect(workOut).toHaveBeenCalledTimes(2);
    expect(reader.snapshot).to.equal(snapshot);
    expect(host.requestUpdate).not.toHaveBeenCalled();
  });

  it('asks for a redraw when the viewer’s language changes', () => {
    reader.setConfig({ device_id: 'lr-1' });
    reader.setHass(house());
    host.requestUpdate.mockClear();

    reader.setHass({ ...house(), language: 'de' } as HomeAssistant);
    expect(host.requestUpdate).toHaveBeenCalled();
  });

  it('keeps the hass and config it was last given', () => {
    const hass = house();
    reader.setConfig({ device_id: 'lr-1' });
    reader.setHass(hass);
    expect(reader.hass).to.equal(hass);
    expect(reader.config).to.deep.equal({ device_id: 'lr-1' });
  });
});
