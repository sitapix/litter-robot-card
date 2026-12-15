import { moreInfo } from '@hass/events/more-info';
import {
  beforeEach,
  describe,
  expect,
  it,
  type MockInstance,
  vi,
} from 'vitest';

describe('more-info.ts', () => {
  let element: HTMLElement;
  let dispatchStub: MockInstance<HTMLElement['dispatchEvent']>;

  beforeEach(() => {
    element = document.createElement('div');
    dispatchStub = vi.spyOn(element, 'dispatchEvent').mockReturnValue(true);
  });

  it('should fire a hass-more-info event with the entity id', () => {
    moreInfo(element, 'light.test');

    expect(dispatchStub).toHaveBeenCalledOnce();

    const [event] = dispatchStub.mock.calls[0]!;
    expect(event.type).to.equal('hass-more-info');
    expect(event).to.have.deep.property('detail', { entityId: 'light.test' });
  });

  it('should not fire when entity id is missing', () => {
    moreInfo(element, null);
    moreInfo(element, undefined);
    moreInfo(element, '');

    expect(dispatchStub).not.toHaveBeenCalled();
  });
});
