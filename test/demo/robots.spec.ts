import { openDemoPage } from '@test/helpers/demo-page';
import { expect, it } from 'vitest';
import { entityOf, type House, sample } from '../../demo/house';

it('restores a reordered robot list and keeps readings and artwork with their device', async ({
  onTestFinished,
}) => {
  const link =
    '#card=group&order=6,2,4,3,5&edit=4&r6.model=lr3&r6.title=Patio&r6.waste=63&r4.model=lr5-pro&r4.color=black&r4.hopper=ready&r4.artwork=lr4&r4.hopper_artwork=installed&r3.status=ccp&picture=none&show_controls=false&controls_style=sheet&button_style=filled&stats=hopper_connected,total_cycles';
  onTestFinished(openDemoPage(link));
  await import('../../src/index');
  const { restore, remember } = await import('../../demo/links');
  const { createPreview } = await import('../../demo/preview');
  restore();
  const { home, update } = createPreview();
  const settings = update();
  expect(settings.config).toEqual({
    type: 'custom:litter-robot-card',
    picture: 'none',
    show_controls: false,
    controls_style: 'sheet',
    button_style: 'filled',
    stats: ['hopper_connected', 'total_cycles'],
    robots: [
      { device_id: 'robot_6-device', title: 'Patio' },
      { device_id: 'hall-device', color: 'black' },
      {
        device_id: 'basement-device',
        color: 'black',
        artwork: 'lr4',
        hopper_artwork: 'installed',
      },
      { device_id: 'office-device' },
      { device_id: 'guest-device' },
    ],
  });
  const { states, devices } = home.hass() as House;
  const reading = (number: number, key: string) =>
    states[entityOf(key, sample(number).robot)]?.state;
  expect(devices['robot-device']).toBeUndefined();
  expect(devices['robot_6-device']).toMatchObject({ model: 'Litter-Robot 3' });
  expect(reading(6, 'waste_drawer')).toBe('63');
  expect(reading(6, 'litter_level')).toBeUndefined();
  expect(reading(4, 'hopper_status')).toBe('ready');
  expect(reading(3, 'status_code')).toBe('ccp');
  expect(reading(4, 'status_code')).toBe('rdy');
  expect(
    Object.keys(states).filter((key) => key.endsWith('_visits_today')),
  ).toHaveLength(2);
  remember(settings);
  const restored = new URLSearchParams(location.hash.slice(1));
  for (const [key, value] of new URLSearchParams(link.slice(1)))
    expect(restored.get(key)).toBe(value);
});
