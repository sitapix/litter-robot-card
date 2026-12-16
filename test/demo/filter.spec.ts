import { openDemoPage } from '@test/helpers/demo-page';
import { expect, it } from 'vitest';
import { entityOf, type House, ROBOT } from '../../demo/house';

it('shows the filter as due from a link whose full drawer also sets the status', async ({
  onTestFinished,
}) => {
  onTestFinished(openDemoPage('#waste=100&filter_due=true'));
  await import('../../src/index');
  const { restore } = await import('../../demo/links');
  const { createPreview } = await import('../../demo/preview');
  restore();
  const { home, update } = createPreview();
  update();
  const { states } = home.hass() as House;
  expect(states[entityOf('status_code', ROBOT)]?.state).not.toBe('rdy');
  const due = states[entityOf('next_filter_replacement', ROBOT)]!.state;
  expect(new Date(due).getTime()).toBeLessThan(Date.now());
});
