import { fireEvent } from '@hass/common/dom/fire_event';
import { describe, expect, it, vi } from 'vitest';

describe('fireEvent', () => {
  it('dispatches and returns the same event with the supplied detail', () => {
    const element = document.createElement('div');
    const dispatch = vi.spyOn(element, 'dispatchEvent').mockReturnValue(true);
    const detail = { config: { title: 'Laundry' } };
    const event = fireEvent(element, 'config-changed', detail);

    expect(dispatch).toHaveBeenCalledExactlyOnceWith(event);
    expect(event).to.be.instanceOf(Event);
    expect(event.type).to.equal('config-changed');
    expect(event.detail).to.equal(detail);
    expect(event.bubbles).to.be.true;
    expect(event.composed).to.be.true;
    expect(event.cancelable).to.be.false;
  });

  it('uses an empty object when there is no detail', () => {
    const element = document.createElement('div');
    expect(fireEvent(element, 'close-controls').detail).to.deep.equal({});
  });

  it('honours explicit event options', () => {
    const element = document.createElement('div');
    const event = fireEvent(element, 'open-controls', undefined, {
      bubbles: false,
      composed: false,
      cancelable: true,
    });
    expect(event.bubbles).to.be.false;
    expect(event.composed).to.be.false;
    expect(event.cancelable).to.be.true;
  });

  it('dispatches haptic feedback on the window', () => {
    const listener = vi.fn();
    window.addEventListener('haptic', listener, { once: true });
    const event = fireEvent(window, 'haptic', 'success');
    expect(listener).toHaveBeenCalledExactlyOnceWith(event);
    expect(event.detail).to.equal('success');
  });
});
